# Stage 2 · Audio-First Music Picker & Beat Mapping

Music dictates cut cadence, so track selection always runs **before** layout and animation.

## Step 1 · Curate 3–5 Candidate Slices
Propose 3–5 concrete tracks across 2–3 distinct vibe lanes, each with Artist, Title, BPM, exact 15–16s slice window (`--start` / `--end`), and why its rhythm fits the beat-sheet.

## Step 2 · Fetch & Slice Audition Clips (`scripts/crate.py`)
```bash
uv run scripts/crate.py fetch "<Artist> <Title> Provided to YouTube" \
  --id <short_slug> \
  --artist "<Artist>" --title "<Title>" \
  --start <sec> --end <sec> --bpm <bpm> \
  --vibe "<vibe tag>" \
  --lyric "<vocal hook or instrumental note>" \
  --tie "<1-line edit tie-in>"
```
You can also pass any local `.wav` / `.mp3` file directly instead of a search query. `crate.py` slices clean audition windows into gitignored `crate/audition/<id>.wav` and generates a zero-server `crate/audition/index.html` player.

## Step 3 · Audition by Ear & Promote the Winner
Play the candidates (`uv run scripts/crate.py play all` or open `crate/audition/index.html`). Once the user picks `<id>`, promote it with a smooth musical outro and end-card silence tail:

```bash
uv run scripts/crate.py pick <id> --out <video_slug> --fade-out 1.0 --tail-pad 1.5 --verify
```

This single command:
1. Slices `public/audio/<video_slug>.wav` with a smooth `qsin` fade-out + optional `--tail-pad` silence for the end card.
2. Runs **percussive beat tracking** (`librosa.effects.percussive`) to write `public/audio/<video_slug>.beats.json` (`bpm`, `duration`, `beats`, `bars`, `drops`, `onsets`, plus optional `--words` via local Whisper).
3. Auto-wipes `crate/audition/` so unchosen tracks never pile up locally.
