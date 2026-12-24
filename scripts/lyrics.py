#!/usr/bin/env -S uv run --with faster-whisper --with numpy
"""Extract deterministic word-level timestamps & frame numbers from a sliced WAV track.

Usage:
  uv run --with faster-whisper --with numpy scripts/lyrics.py public/audio/<slug>.wav \
    [--out public/audio/<slug>.lyrics.json] [--fps 60] [--model small.en] [--prompt "..."]
"""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract word-level timestamps & frame numbers for lyric-sync.")
    parser.add_argument("audio", type=Path, help="Path to input audio file (e.g. public/audio/<slug>.wav)")
    parser.add_argument("--out", type=Path, default=None, help="Output JSON path (default: <audio>.lyrics.json)")
    parser.add_argument("--fps", type=int, default=60, help="Composition frame rate (default: 60)")
    parser.add_argument("--model", type=str, default="small.en", help="Whisper model size (default: small.en)")
    parser.add_argument("--prompt", type=str, default="", help="Optional initial_prompt with known lyrics to improve alignment")
    args = parser.parse_args()

    audio_path: Path = args.audio
    if not audio_path.exists():
        raise FileNotFoundError(f"Audio file not found: {audio_path}")

    out_path: Path = args.out or audio_path.with_suffix(".lyrics.json")

    raw = subprocess.check_output([
        "ffmpeg", "-v", "error", "-i", str(audio_path),
        "-ac", "1", "-ar", "16000", "-f", "f32le", "-",
    ])
    pcm = np.frombuffer(raw, dtype=np.float32)

    model = WhisperModel(args.model, device="cpu", compute_type="int8")
    segments, _info = model.transcribe(
        pcm,
        word_timestamps=True,
        vad_filter=False,
        initial_prompt=args.prompt or None,
    )

    words = []
    for seg in segments:
        for w in (seg.words or []):
            words.append({
                "word": w.word.strip(),
                "start": round(w.start, 3),
                "end": round(w.end, 3),
                "frame": int(round(w.start * args.fps)),
            })

    payload = {
        "audio": audio_path.name,
        "fps": args.fps,
        "words": words,
    }
    out_path.parent.mkdir(parents=True, exist_ok=True)
    out_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")

    print(f"OK [{len(words)} words] -> {out_path}")
    for w in words:
        print(f"  t={w['start']:6.3f}s (f={w['frame']:4d}) -> {w['end']:6.3f}s : {w['word']}")


if __name__ == "__main__":
    main()
