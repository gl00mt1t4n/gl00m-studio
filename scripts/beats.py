#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = [
#   "librosa>=0.10.2",
#   "numpy>=1.26",
#   "soundfile>=0.12",
# ]
# ///
"""
Extract beat, bar, onset, and energy-drop timestamps from any audio track
into a Remotion-ready `.beats.json` file.

Examples:
  uv run scripts/beats.py public/audio/track.mp3
  uv run scripts/beats.py ~/Downloads/song.mp3 --start 42 --end 65 --out public/audio/edit_cut.mp3 --verify
"""

from __future__ import annotations

import argparse
import json
import subprocess
from pathlib import Path

import librosa
import numpy as np
import soundfile as sf


def probe_duration(path: Path) -> float:
    out = subprocess.check_output(
        [
            "ffprobe",
            "-v",
            "error",
            "-show_entries",
            "format=duration",
            "-of",
            "default=noprint_wrappers=1:nokey=1",
            str(path),
        ],
        text=True,
    ).strip()
    return float(out)


def slice_audio(
    src: Path,
    dst: Path,
    start: float | None,
    end: float | None,
    fade_in: float,
    fade_out: float,
    tail_pad: float = 0.0,
) -> Path:
    """Slice audio with ffmpeg and apply smooth musical fades + optional end-card tail silence."""
    dst.parent.mkdir(parents=True, exist_ok=True)
    cmd = ["ffmpeg", "-y", "-loglevel", "error"]
    if start is not None:
        cmd += ["-ss", f"{start:.3f}"]
    cmd += ["-i", str(src)]
    duration: float | None = None
    if end is not None:
        duration = end - (start or 0.0)
        if duration <= 0:
            raise ValueError(f"--end ({end}) must be greater than --start ({start or 0.0})")
        cmd += ["-t", f"{duration:.3f}"]
    else:
        duration = max(0.0, probe_duration(src) - (start or 0.0))

    filters: list[str] = []
    if fade_in > 0:
        filters.append(f"afade=t=in:st=0:d={fade_in:.3f}:curve=qsin")
    if fade_out > 0 and duration > fade_out:
        filters.append(f"afade=t=out:st={duration - fade_out:.3f}:d={fade_out:.3f}:curve=qsin")
    if tail_pad > 0:
        filters.append(f"apad=pad_dur={tail_pad:.3f}")
    if filters:
        cmd += ["-af", ",".join(filters)]

    cmd.append(str(dst))
    subprocess.run(cmd, check=True)
    return dst


def extract_words(audio_path: Path) -> list[dict]:
    """Optional word-level lyric/speech timestamps via local faster-whisper or whisper."""
    try:
        from faster_whisper import WhisperModel  # type: ignore

        model = WhisperModel("base", device="cpu", compute_type="int8")
        segments, _ = model.transcribe(str(audio_path), word_timestamps=True)
        words: list[dict] = []
        for seg in segments:
            for w in getattr(seg, "words", None) or []:
                text = (w.word or "").strip()
                if text:
                    words.append({"word": text, "start": round(float(w.start), 4), "end": round(float(w.end), 4)})
        return words
    except ImportError:
        pass

    try:
        import whisper  # type: ignore

        model = whisper.load_model("base")
        res = model.transcribe(str(audio_path), word_timestamps=True)
        words = []
        for seg in res.get("segments", []):
            for w in seg.get("words", []):
                text = (w.get("word") or "").strip()
                if text:
                    words.append({"word": text, "start": round(float(w["start"]), 4), "end": round(float(w["end"]), 4)})
        return words
    except ImportError:
        print("WARN: --words requested, but neither `faster-whisper` nor `openai-whisper` is installed; skipping words.")
        return []


def detect_drops(
    y: np.ndarray,
    sr: int,
    hop_length: int,
    max_drops: int = 5,
    min_gap_sec: float = 2.0,
) -> list[float]:
    """Find major bass/energy jumps spaced at least `min_gap_sec` apart."""
    # Focus on low-end + overall onset strength for edit-style drops
    rms = librosa.feature.rms(y=y, hop_length=hop_length)[0]
    onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop_length)

    # Positive energy delta: where loudness jumps sharply compared to previous ~0.5s
    win = max(1, int(0.5 * sr / hop_length))
    kernel = np.ones(win) / win
    smooth_rms = np.convolve(rms, kernel, mode="same")
    prev_rms = np.concatenate([np.zeros(win), smooth_rms[:-win]])
    rms_jump = np.maximum(0.0, smooth_rms - prev_rms)

    # Normalize & combine with onset sharpness
    norm_jump = rms_jump / (rms_jump.max() + 1e-8)
    norm_onset = onset_env / (onset_env.max() + 1e-8)
    score = 0.65 * norm_jump + 0.35 * norm_onset

    times = librosa.frames_to_time(np.arange(len(score)), sr=sr, hop_length=hop_length)
    order = np.argsort(score)[::-1]

    picked: list[float] = []
    for idx in order:
        t = float(times[idx])
        if t < 0.25:
            continue
        if all(abs(t - p) >= min_gap_sec for p in picked):
            picked.append(round(t, 4))
        if len(picked) >= max_drops:
            break
    return sorted(picked)


def write_verify_wav(
    y: np.ndarray,
    sr: int,
    beats: list[float],
    drops: list[float],
    out_path: Path,
) -> None:
    """Mix crisp audible click-track (ticks on beats, low ping on drops) for ear-check."""
    beat_clicks = librosa.clicks(times=beats, sr=sr, length=len(y), click_freq=1200.0, click_duration=0.04)
    drop_clicks = (
        librosa.clicks(times=drops, sr=sr, length=len(y), click_freq=440.0, click_duration=0.14)
        if drops
        else np.zeros_like(y)
    )
    mixed = 0.72 * y + 0.35 * beat_clicks + 0.55 * drop_clicks
    peak = np.max(np.abs(mixed)) + 1e-8
    if peak > 0.98:
        mixed = mixed / peak * 0.98
    sf.write(str(out_path), mixed, sr)


def main() -> None:
    parser = argparse.ArgumentParser(description="Extract beats/bars/onsets/drops for Remotion.")
    parser.add_argument("audio", type=Path, help="Input audio file (.mp3, .wav, .flac, etc.)")
    parser.add_argument("--start", type=float, default=None, help="Slice start time in seconds")
    parser.add_argument("--end", type=float, default=None, help="Slice end time in seconds")
    parser.add_argument("--fade-in", type=float, default=0.05, help="Fade-in seconds on slice (default: 0.05)")
    parser.add_argument("--fade-out", type=float, default=1.00, help="Smooth musical fade-out seconds on slice (default: 1.00)")
    parser.add_argument("--tail-pad", type=float, default=0.0, help="Optional trailing silence seconds after fade-out for end-card hold")
    parser.add_argument("--out", type=Path, default=None, help="Output audio path when slicing/fading")
    parser.add_argument("--bpm-hint", type=float, default=None, help="Optional BPM prior for beat tracker")
    parser.add_argument("--max-drops", type=int, default=5, help="Max energy drops to record (default: 5)")
    parser.add_argument("--words", action="store_true", help="Extract optional word-level timestamps via local Whisper")
    parser.add_argument("--verify", action="store_true", help="Write a click-track .verify.wav to ear-check sync")
    args = parser.parse_args()

    src = args.audio.expanduser().resolve()
    if not src.exists():
        raise FileNotFoundError(f"Audio file not found: {src}")

    target_audio = src
    if args.start is not None or args.end is not None or args.out is not None or args.tail_pad > 0:
        dst = (
            args.out.expanduser().resolve()
            if args.out is not None
            else src.with_name(f"{src.stem}.clip{src.suffix}")
        )
        target_audio = slice_audio(src, dst, args.start, args.end, args.fade_in, args.fade_out, args.tail_pad)
        print(f"Processed audio -> {target_audio}")

    hop_length = 512
    y, sr = librosa.load(str(target_audio), sr=None, mono=True)
    duration = float(librosa.get_duration(y=y, sr=sr))

    # Track beats on the percussive stem so kicks/snares lock tightly instead of drifting onto synths/hi-hats.
    y_perc = librosa.effects.percussive(y)
    beat_kwargs: dict = {"y": y_perc, "sr": sr, "hop_length": hop_length}
    if args.bpm_hint is not None:
        beat_kwargs["start_bpm"] = args.bpm_hint

    tempo, beat_frames = librosa.beat.beat_track(**beat_kwargs)
    bpm = float(np.atleast_1d(tempo)[0])
    beats = [round(float(t), 4) for t in librosa.frames_to_time(beat_frames, sr=sr, hop_length=hop_length)]
    bars = beats[::4]

    onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop_length)
    onset_frames = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop_length)
    onsets = [round(float(t), 4) for t in librosa.frames_to_time(onset_frames, sr=sr, hop_length=hop_length)]

    drops = detect_drops(y, sr, hop_length=hop_length, max_drops=args.max_drops)

    payload: dict = {
        "audio": target_audio.name,
        "bpm": round(bpm, 2),
        "duration": round(duration, 4),
        "beats": beats,
        "bars": bars,
        "drops": drops,
        "onsets": onsets,
        "markers": {},
    }
    if args.words:
        words = extract_words(target_audio)
        if words:
            payload["words"] = words

    json_path = target_audio.with_suffix(".beats.json")
    json_path.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
    print(f"Wrote {json_path} (bpm={payload['bpm']}, duration={payload['duration']}s, beats={len(beats)}, bars={len(bars)}, drops={len(drops)}, onsets={len(onsets)})")

    if args.verify:
        verify_path = target_audio.with_suffix(".verify.wav")
        write_verify_wav(y, sr, beats, drops, verify_path)
        print(f"Wrote verify click-track -> {verify_path}")


if __name__ == "__main__":
    main()
