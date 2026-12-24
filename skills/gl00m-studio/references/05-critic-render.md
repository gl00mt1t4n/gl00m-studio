# Stage 5 · Motion Diagnostic, Design-Blind Critic & Render

Never ship a video that was only checked as isolated stills. Stage 5 closes the motion-blindspot with pixel-measured timeline diagnostics and a design-blind critic loop before final rendering.

## 1. Fast 720p60 Preview Render (Rolling-Window ETA)
```bash
pnpm render src/index.ts <CompositionId> out/<slug>_preview_1.mp4 --scale=0.67 --concurrency=50%
```

## 2. Pixel-Measured Motion Diagnostic (`scripts/time-overview.ts`)
Run `time-overview.ts` (Node built-ins + `ffmpeg`/`ffprobe` only, ~4–6s) on every preview:
```bash
npx tsx scripts/time-overview.ts \
  --video out/<slug>_preview_1.mp4 \
  --out out/overview_<slug>_v1 \
  --title "<CompositionId> v1"
```
Outputs:
- `overview-*.png`: full timeline contact sheets + 2-scale motion curve + **red boxes** (jittering holds) + **orange boxes** (`<1s` short-lived flashes).
- `settle-*.png`: full-res frames auto-extracted at every resting beat.
- `overview.json`: exact `final_hold_s`, `blank_stretches`, `max_flashes_per_s`, `hold_still_changing`, `short_lived_content`, and `segments`.

**Immediate red flags:**
- `final_hold_s < 1.0` → end card cuts off too fast.
- `slow` segment band during a high-energy musical escalation (e.g. snare pickup / drop).
- `hold_still_changing` non-empty → unwanted drift/jitter during a held title.

## 3. Design-Blind Critic Loop
Spawn a **fresh** subagent as the design-blind aesthetic critic:
- **Integrity Rule:** Give it ONLY the brief + `out/overview_<slug>_v1/` (`overview-*.png`, `settle-*.png`, `overview.json`) + the rendered `.mp4` (so it can pull native-res crops via `ffmpeg`). It **NEVER** reads `.tsx`, `.ts`, or design docs.
- **Verdict Format:**
  - `FIRST LOOK` (3–4 sentences: hierarchy, palette coherence, motion arc, brief landing).
  - Numbered defects (`id | where_when | claim | severity: high | med | low`) — pixel-grounded phenomena ONLY, zero code prescriptions.
  - `OVERALL` + final line `CONVERGED: YES` or `CONVERGED: NO`.
- If `CONVERGED: NO`, hand the verbatim defect list + any user notes back to the builder for a targeted polish pass, re-render 720p60, and re-verify with `time-overview.ts`.

## 4. User Review Gate → 1080p60 Final Master
Once the user approves the 720p60 preview, render the 1080p60 master:
```bash
pnpm render src/index.ts <CompositionId> out/<slug>.mp4 --concurrency=50%
```
