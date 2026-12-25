# Stage 5 · Motion Diagnostic, Design-Blind Critic & Render

Never ship a video that was only checked as isolated stills. Stage 5 closes the motion-blindspot with pixel-measured timeline diagnostics and a design-blind critic loop before final rendering.

## 0. Fast-Path for Stills, Posters & Ads (`remotion still`)
If Stage 1 chose a **still / poster / ad** (1-frame composition), skip `time-overview.ts` and render a high-res PNG directly:
```bash
pnpm exec remotion still <CompositionId> out/<slug>_v1.png --frame=0 --gl=angle
```
Send `out/<slug>_v1.png` + the active identity (if any) + brief to the **fresh code-blind critic** (same `FIRST LOOK` + numbered defects format, checking typography hierarchy, margins, contrast, alignment, and identity fit) → triage with the human → polish → export final `out/<slug>.png`.

---

## 1. Fast 720p60 Preview Render (Rolling-Window ETA)
```bash
# Use --gl=angle --concurrency=4 for WebGL / Three.js / heavy shader scenes
pnpm render src/index.ts <CompositionId> out/<slug>_preview_1.mp4 --scale=0.67 --gl=angle --concurrency=4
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
- `final_hold_s < 1.0` → end card cuts off too fast (for full videos).
- `slow` segment band during an intended high-energy moment.
- `hold_still_changing` non-empty → unwanted drift/jitter during a held title or diagram.

## 3. Human Gate 3 · Identity-Aware, Code-Blind Critic Triage
Spawn a **fresh** subagent as the identity-aware, code-blind aesthetic critic:
- **Integrity Rule:** Give it ONLY:
  1. `IDENTITY.md` + any visual references cited in `docs/identity/`,
  2. The video brief + chosen palette,
  3. `out/overview_<slug>_v1/` (`overview-*.png`, `settle-*.png`, `overview.json`) + the rendered `.mp4` (for native-res crops via `ffmpeg`).
  It **NEVER** reads `.tsx`, `.ts`, or source code.
- **Verdict Format:**
  - `FIRST LOOK` (3–4 sentences: visual identity alignment, hierarchy, palette coherence, motion arc, brief landing).
  - Numbered defects (`id | where_when | claim | severity: high | med | low`) — pixel-grounded phenomena ONLY, zero code prescriptions.
  - `OVERALL` + final line `CONVERGED: YES` or `CONVERGED: NO`.
- **Human Triage Before Polishing:** Present the critic's defect list to the human director first (*"Which of these do you agree with, which are intentional style choices to keep, and anything else you want adjusted?"*) before sending the approved list to the builder for a polish pass.

## 4. Human Gate 4 · Watch Gate → 1080p60 Master & House Kit Promotion
1. Once the human approves the 720p60 preview, render the 1080p60 master directly into `~/Videos/gl00m-studio-out/` (`remotion.config.ts` defaults to `--crf=21` for crisp 1080p60 without bloated bitrates; override with `--crf=18` if archival quality is needed):
```bash
mkdir -p ~/Videos/gl00m-studio-out && pnpm render src/index.ts <CompositionId> ~/Videos/gl00m-studio-out/<slug>.mp4 --gl=angle --concurrency=4
```
2. **Auto-Clean Preview Scratch:** Once the 1080p60 master is verified, automatically delete the superseded 720p preview (`out/<slug>_preview*.mp4`, `out/<slug>_720p*.mp4`), `out/overview_<slug>_*`, and `out/stills/<slug>/` so `out/` stays empty between projects.
3. **Auto-Promote Reusable Winners:** Automatically extract any genuinely reusable winners (shaders, 3D rigs, adapted components) from the approved video into local `src/primitives/` and list what was added in the wrap-up so the user's personal kit compounds automatically (easy veto: drop or rebuild anytime if the user asks).
