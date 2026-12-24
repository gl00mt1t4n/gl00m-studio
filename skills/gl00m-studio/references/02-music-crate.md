# Stage 2 · Audio, Beats & Speech Alignment *(Optional)*

> **Skip this stage completely** if Stage 1 chose **silent / visual-only** or a standalone component sandbox.

Music or speech dictates cut cadence, so when a video uses audio, lock the audio track **before** layout and animation.

---

## Mode A · Music-Driven Videos

### Step 1 · Curate 3–5 Candidate Slices
Propose 3–5 concrete tracks across 2–3 distinct vibe lanes, each with Artist, Title, BPM, exact slice window (`--start` / `--end`), and why its rhythm fits the beat-sheet.

### Step 2 · Fetch & Slice Audition Clips (`scripts/crate.py`)
```bash
uv run scripts/crate.py fetch "<Artist> <Title> Provided to YouTube" \
  --id <short_slug> \
  --artist "<Artist>" --title "<Title>" \
  --start <sec> --end <sec> --bpm <bpm> \
  --vibe "<vibe tag>" \
  --lyric "<vocal hook or instrumental note>" \
  --tie "<1-line edit tie-in>"
```
You can also pass any local `.wav` / `.mp3` file directly instead of a YouTube search query.

### Step 3 · Audition by Ear & Promote the Winner
Open the sliced clips in `crate/audition/` so the human director picks by ear, then promote:
```bash
uv run scripts/crate.py pick <winning_id> \
  --slug <video_slug> \
  --fade-out 1.0 --tail-pad 1.5
```
`crate.py pick` automatically:
1. Slices `public/audio/<video_slug>.wav` with a smooth `qsin` fade-out + optional `--tail-pad` silence for the end card.
2. Runs **percussive beat tracking** (`librosa.effects.percussive`) to write `public/audio/<video_slug>.beats.json` (`bpm`, `duration`, `beats`, `bars`, `drops`, `onsets`).
3. Auto-wipes `crate/audition/` so unchosen tracks never pile up locally.

---

## Mode B · Voiceover / AI TTS / Lyric Alignment (`scripts/lyrics.py`)
Whenever the video uses **voiceover narration** (recorded or AI TTS) or a vocal track where you want surgical, frame-accurate word hits:
```bash
uv run --with faster-whisper --with numpy scripts/lyrics.py public/audio/<video_slug>.wav \
  --fps 60 \
  --prompt "<optional script or known lyrics for sharper alignment>"
```
Writes `public/audio/<video_slug>.lyrics.json` (`words: [{ word, start, end, frame }]`) so Stage 4 choreography can snap scene transitions, captions, and callouts directly to spoken words.
