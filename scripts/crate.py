#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.11"
# dependencies = []
# ///
"""
Audio-first Music Picker & Crate CLI for gl00m studio.

Fetches candidate tracks via yt-dlp (or local files), slices exact audition
windows into `studio/crate/audition/`, generates a zero-server HTML player +
terminal ffplay auditioner, and promotes the chosen track into `public/audio/`
with full `beats.py --verify` beat-mapping.

Examples:
  uv run scripts/crate.py fetch "Daft Punk Technologic audio" --id technologic --artist "Daft Punk" --title "Technologic" --start 62 --end 77 --bpm 128 --vibe "robotic electro" --lyric "Write it, cut it, paste it, save it" --tie "Agent editing frames on every verb"
  uv run scripts/crate.py play all
  uv run scripts/crate.py play 1
  uv run scripts/crate.py pick technologic --out studio_drop
  uv run scripts/crate.py clean
"""

from __future__ import annotations

import argparse
import html
import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

STUDIO_DIR = Path(__file__).resolve().parent.parent
CRATE_DIR = STUDIO_DIR / "crate"
AUDITION_DIR = CRATE_DIR / "audition"
PUBLIC_AUDIO_DIR = STUDIO_DIR / "public" / "audio"
MANIFEST_PATH = AUDITION_DIR / "manifest.json"
HTML_PATH = AUDITION_DIR / "index.html"


def fmt_mmss(sec: float) -> str:
    total = int(round(sec))
    return f"{total // 60}:{total % 60:02d}"


def load_manifest() -> list[dict]:
    if not MANIFEST_PATH.exists():
        return []
    return json.loads(MANIFEST_PATH.read_text(encoding="utf-8"))


def save_manifest(items: list[dict]) -> None:
    AUDITION_DIR.mkdir(parents=True, exist_ok=True)
    MANIFEST_PATH.write_text(json.dumps(items, indent=2) + "\n", encoding="utf-8")
    write_html_player(items)


def write_html_player(items: list[dict]) -> None:
    cards = []
    for idx, it in enumerate(items, start=1):
        esc = html.escape
        window = f"{fmt_mmss(it['start'])}–{fmt_mmss(it['end'])} ({it['duration']:.1f}s)"
        bpm_txt = f"{it['bpm']} BPM" if it.get("bpm") else "BPM TBD"
        lyric_html = (
            f"<div class='meta-row'><span>LYRIC</span><code>{esc(it['lyric'])}</code></div>"
            if it.get("lyric")
            else ""
        )
        tie_html = (
            f"<div class='meta-row'><span>TIE-IN</span><p>{esc(it['tie'])}</p></div>"
            if it.get("tie")
            else ""
        )
        cards.append(
            f"""
            <article class="card">
              <div class="top">
                <div class="num">{idx:02d}</div>
                <div class="title-block">
                  <h2>{esc(it['artist'])} — {esc(it['title'])}</h2>
                  <div class="tags">
                    <span>{esc(it.get('vibe') or 'untagged')}</span>
                    <span>{esc(bpm_txt)}</span>
                    <span>{esc(window)}</span>
                    <span>id: {esc(it['id'])}</span>
                  </div>
                </div>
              </div>
              <audio controls preload="metadata" src="./{esc(it['file'])}"></audio>
              {lyric_html}
              {tie_html}
              <div class="cmd">uv run scripts/crate.py pick {esc(it['id'])} --out &lt;slug&gt;</div>
            </article>
            """
        )

    doc = f"""<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>gl00m studio · Audition Crate</title>
  <style>
    :root {{ color-scheme: dark; }}
    * {{ box-sizing: border-box; }}
    body {{
      margin: 0; padding: 32px 24px 64px;
      background: #000; color: #f5f5f5;
      font: 14px/1.5 ui-monospace, SFMono-Regular, Menlo, monospace;
      max-width: 900px; margin-inline: auto;
    }}
    header {{ border-bottom: 1px solid rgba(255,255,255,.16); padding-bottom: 16px; margin-bottom: 24px; }}
    h1 {{ margin: 0 0 6px; font-size: 18px; letter-spacing: .08em; text-transform: uppercase; }}
    .sub {{ color: #94949e; margin: 0; font-size: 12px; }}
    .grid {{ display: grid; gap: 16px; }}
    .card {{ border: 1px solid rgba(255,255,255,.14); padding: 18px; background: #070707; }}
    .top {{ display: flex; gap: 14px; align-items: baseline; margin-bottom: 12px; }}
    .num {{ color: #94949e; font-size: 12px; min-width: 24px; }}
    h2 {{ margin: 0 0 6px; font-size: 16px; font-weight: 600; }}
    .tags {{ display: flex; flex-wrap: wrap; gap: 8px; color: #94949e; font-size: 11px; }}
    .tags span {{ border: 1px solid rgba(255,255,255,.12); padding: 2px 6px; }}
    audio {{ width: 100%; margin: 8px 0 12px; height: 36px; }}
    .meta-row {{ display: grid; grid-template-columns: 72px 1fr; gap: 10px; margin: 6px 0; font-size: 12px; }}
    .meta-row span {{ color: #94949e; letter-spacing: .06em; }}
    .meta-row p, .meta-row code {{ margin: 0; color: #e2e2e8; font-family: inherit; }}
    .cmd {{ margin-top: 12px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,.08); color: #94949e; font-size: 11px; }}
  </style>
</head>
<body>
  <header>
    <h1>gl00m studio · Audition Crate</h1>
    <p class="sub">{len(items)} sliced preview(s) · click play to compare · only one plays at a time</p>
  </header>
  <main class="grid">
    {''.join(cards) if cards else '<p class="sub">No audition clips yet.</p>'}
  </main>
  <script>
    const players = Array.from(document.querySelectorAll('audio'));
    players.forEach((p) => p.addEventListener('play', () => {{
      players.forEach((o) => {{ if (o !== p) o.pause(); }});
    }}));
  </script>
</body>
</html>
"""
    HTML_PATH.write_text(doc, encoding="utf-8")


def download_or_resolve(query: str, tmpdir: Path) -> tuple[Path, str]:
    local = Path(query).expanduser()
    if local.exists():
        return local, str(local)

    is_url = query.startswith(("http://", "https://"))
    target = query if is_url else f"ytsearch5:{query}"
    out_tpl = str(tmpdir / "raw.%(ext)s")
    cmd = [
        "yt-dlp",
        "--no-playlist",
        "--no-warnings",
        "-f",
        "bestaudio/best",
        "-o",
        out_tpl,
        "--print",
        "after_move:filepath",
        "--print",
        "webpage_url",
    ]
    if not is_url:
        cmd += ["--match-filter", "age_limit=0", "--max-downloads", "1", "--ignore-errors"]
    cmd.append(target)
    # Note: yt-dlp exits 101 when --max-downloads 1 stops after the first match.
    res = subprocess.run(cmd, capture_output=True, text=True, check=False)
    if res.returncode not in (0, 101):
        raise subprocess.CalledProcessError(res.returncode, cmd, res.stdout, res.stderr)
    lines = [ln.strip() for ln in res.stdout.splitlines() if ln.strip()]
    if len(lines) < 2:
        raise RuntimeError(f"yt-dlp did not return expected output:\n{res.stdout}\n{res.stderr}")
    url, filepath = lines[0], Path(lines[-1])
    if not filepath.exists():
        matches = list(tmpdir.glob("raw.*"))
        if not matches:
            raise RuntimeError(f"Downloaded file not found in {tmpdir}")
        filepath = matches[0]
    return filepath, url


def slice_to_wav(src: Path, dst: Path, start: float, end: float, fade_in: float, fade_out: float) -> float:
    duration = end - start
    if duration <= 0:
        raise ValueError(f"--end ({end}) must be greater than --start ({start})")
    dst.parent.mkdir(parents=True, exist_ok=True)
    filters = []
    if fade_in > 0:
        filters.append(f"afade=t=in:st=0:d={fade_in:.3f}:curve=qsin")
    if fade_out > 0 and duration > fade_out:
        filters.append(f"afade=t=out:st={duration - fade_out:.3f}:d={fade_out:.3f}:curve=qsin")
    cmd = [
        "ffmpeg",
        "-y",
        "-loglevel",
        "error",
        "-ss",
        f"{start:.3f}",
        "-i",
        str(src),
        "-t",
        f"{duration:.3f}",
        "-ar",
        "44100",
        "-ac",
        "2",
    ]
    if filters:
        cmd += ["-af", ",".join(filters)]
    cmd.append(str(dst))
    subprocess.run(cmd, check=True)
    return duration


def cmd_fetch(args: argparse.Namespace) -> None:
    AUDITION_DIR.mkdir(parents=True, exist_ok=True)
    clip_name = f"{args.id}.wav"
    clip_path = AUDITION_DIR / clip_name

    with tempfile.TemporaryDirectory(prefix="crate-fetch-") as td:
        src_path, source_url = download_or_resolve(args.query, Path(td))
        duration = slice_to_wav(src_path, clip_path, args.start, args.end, args.fade_in, args.fade_out)

    items = [it for it in load_manifest() if it["id"] != args.id]
    items.append(
        {
            "id": args.id,
            "artist": args.artist,
            "title": args.title,
            "file": clip_name,
            "start": args.start,
            "end": args.end,
            "duration": round(duration, 2),
            "bpm": args.bpm,
            "vibe": args.vibe,
            "lyric": args.lyric,
            "tie": args.tie,
            "source": source_url,
        }
    )
    save_manifest(items)
    print(f"OK [{args.id}] {args.artist} — {args.title} ({fmt_mmss(args.start)}–{fmt_mmss(args.end)}) -> {clip_path}")


def resolve_item(items: list[dict], key: str) -> dict:
    if key.isdigit():
        idx = int(key) - 1
        if 0 <= idx < len(items):
            return items[idx]
    for it in items:
        if it["id"] == key:
            return it
    raise SystemExit(f"Track '{key}' not found. Run `crate.py list` to see available clips.")


def cmd_list(_: argparse.Namespace) -> None:
    items = load_manifest()
    if not items:
        print("Audition crate is empty.")
        return
    for idx, it in enumerate(items, start=1):
        print(
            f"[{idx}] {it['id']:14s} | {it['artist']} — {it['title']} "
            f"({fmt_mmss(it['start'])}–{fmt_mmss(it['end'])}, {it.get('bpm') or '?'} BPM)"
        )
        if it.get("lyric"):
            print(f"    lyric:  {it['lyric']}")
        if it.get("tie"):
            print(f"    tie-in: {it['tie']}")
    print(f"\nBrowser player: file://{HTML_PATH}")


def cmd_play(args: argparse.Namespace) -> None:
    items = load_manifest()
    if not items:
        raise SystemExit("Audition crate is empty.")
    targets = items if (not args.target or args.target == "all") else [resolve_item(items, args.target)]
    for idx, it in enumerate(targets, start=1):
        clip = AUDITION_DIR / it["file"]
        print(f"\n▶ [{idx}/{len(targets)}] {it['artist']} — {it['title']}  (id: {it['id']}, {it.get('bpm') or '?'} BPM)")
        if it.get("lyric"):
            print(f"  lyric:  {it['lyric']}")
        if it.get("tie"):
            print(f"  tie-in: {it['tie']}")
        print("  (press 'q' in ffplay or Ctrl-C to stop)")
        try:
            subprocess.run(["ffplay", "-nodisp", "-autoexit", "-loglevel", "error", str(clip)], check=False)
        except KeyboardInterrupt:
            print("\nStopped.")
            break


def cmd_pick(args: argparse.Namespace) -> None:
    items = load_manifest()
    it = resolve_item(items, args.target)
    src = AUDITION_DIR / it["file"]
    if not src.exists():
        raise SystemExit(f"Missing clip file: {src}")

    PUBLIC_AUDIO_DIR.mkdir(parents=True, exist_ok=True)

    out_wav = PUBLIC_AUDIO_DIR / f"{args.out}.wav"
    if args.fade_out > 0 or args.tail_pad > 0:
        beats_cmd = [
            "uv",
            "run",
            str(STUDIO_DIR / "scripts" / "beats.py"),
            str(src),
            "--out",
            str(out_wav),
            "--fade-in",
            "0.0",
            "--fade-out",
            f"{args.fade_out:.3f}",
            "--tail-pad",
            f"{args.tail_pad:.3f}",
            "--verify",
        ]
    else:
        shutil.copy2(src, out_wav)
        beats_cmd = ["uv", "run", str(STUDIO_DIR / "scripts" / "beats.py"), str(out_wav), "--verify"]

    if it.get("bpm"):
        beats_cmd += ["--bpm-hint", str(it["bpm"])]
    if args.words:
        beats_cmd += ["--words"]
    subprocess.run(beats_cmd, cwd=str(STUDIO_DIR), check=True)

    if AUDITION_DIR.exists():
        shutil.rmtree(AUDITION_DIR)
    print(f"PICKED [{it['id']}] -> {out_wav} (+ .beats.json + .verify.wav; cleaned audition crate)")


def cmd_clean(_: argparse.Namespace) -> None:
    if AUDITION_DIR.exists():
        shutil.rmtree(AUDITION_DIR)
        print(f"Cleared {AUDITION_DIR}")
    else:
        print("Audition crate already empty.")


def main() -> None:
    p = argparse.ArgumentParser(description="gl00m studio audio-first Music Picker & Crate CLI")
    sub = p.add_subparsers(dest="cmd", required=True)

    pf = sub.add_parser("fetch", help="Download & slice an audition preview")
    pf.add_argument("query", help="YouTube search query, URL, or local audio path")
    pf.add_argument("--id", required=True, help="Short slug id (e.g. technologic)")
    pf.add_argument("--artist", required=True)
    pf.add_argument("--title", required=True)
    pf.add_argument("--start", type=float, required=True, help="Slice start seconds")
    pf.add_argument("--end", type=float, required=True, help="Slice end seconds")
    pf.add_argument("--bpm", type=float, default=None)
    pf.add_argument("--vibe", default="")
    pf.add_argument("--lyric", default="")
    pf.add_argument("--tie", default="")
    pf.add_argument("--fade-in", type=float, default=0.05)
    pf.add_argument("--fade-out", type=float, default=0.30)
    pf.set_defaults(fn=cmd_fetch)

    pl = sub.add_parser("list", help="List current audition clips")
    pl.set_defaults(fn=cmd_list)

    pp = sub.add_parser("play", help="Play audition clip(s) via ffplay")
    pp.add_argument("target", nargs="?", default="all", help="Clip id, 1-based index, or 'all'")
    pp.set_defaults(fn=cmd_play)

    pk = sub.add_parser("pick", help="Promote chosen clip to public/audio/ and run beats.py --verify")
    pk.add_argument("target", help="Clip id or 1-based index")
    pk.add_argument("--out", required=True, help="Output stem in public/audio/<out>.wav")
    pk.add_argument("--fade-out", type=float, default=1.0, help="Smooth qsin outro fade-out seconds (default: 1.0, 0 to disable)")
    pk.add_argument("--tail-pad", type=float, default=0.0, help="Optional silence tail seconds after fade-out for end-card hold")
    pk.add_argument("--words", action="store_true", help="Extract optional word-level timestamps via local Whisper")
    pk.set_defaults(fn=cmd_pick)

    pc = sub.add_parser("clean", help="Clear audition directory")
    pc.set_defaults(fn=cmd_clean)

    args = p.parse_args()
    args.fn(args)


if __name__ == "__main__":
    try:
        main()
    except subprocess.CalledProcessError as exc:
        sys.stderr.write(f"Command failed ({exc.returncode}): {exc.cmd}\n")
        if exc.stderr:
            sys.stderr.write(exc.stderr + "\n")
        sys.exit(exc.returncode)
