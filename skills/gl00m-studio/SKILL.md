---
name: gl00m-studio
version: 1.0.0
description: End-to-end 5-stage directing & production skill for gl00m studio — a deterministic 60fps Remotion motion-graphics engine directed by coding agents. Covers beat-sheet scripting, audio-first track auditioning & percussive beat mapping, reusable theme presets, kinetic directing with 6 studio primitives, and pixel-measured motion diagnostics + design-blind critic loops.
---

# gl00m studio — 5-Stage Directing Pipeline

**Primitives reference:** [PRIMITIVES.md](../../PRIMITIVES.md)  
**Default output:** `out/<slug>.mp4`

Run the 5 stages in order whenever directing a new short-form motion-graphics drop (`12–20s`, 60fps), pausing only at the human creative gates (track pick, visual look, 720p preview review).

## Stage Map

| Stage | Playbook | Gate |
|---|---|---|
| **1 · Beat-Sheet** | [references/01-beat-sheet.md](references/01-beat-sheet.md) | Lock 1-sentence thesis + 4–6 proof-backed beats |
| **2 · Music & Audition** | [references/02-music-crate.md](references/02-music-crate.md) | Audition sliced `.wav` previews by ear; `crate.py pick` promotes winner & auto-wipes losers |
| **3 · Look & Theme Preset** | [references/03-look-type.md](references/03-look-type.md) | Reuse a saved preset (`src/lib/themes/`) or extract tokens via `designlang` / Juice |
| **4 · Directing & Casting** | [references/04-directing-casting.md](references/04-directing-casting.md) | Direction pitch (open briefs) → frontier model builds with 6 primitives, pure music only, musical escalation & `>= 1.2s` rock-still outro |
| **5 · Critic Loop & Render** | [references/05-critic-render.md](references/05-critic-render.md) | 720p60 preview → `scripts/time-overview.ts` → design-blind pixel critic (`CONVERGED: YES/NO`) → polish → user watch gate → 1080p60 final |

## Global Rules
- **Show the real system, never corporate slides:** Every beat must carry real code, real diffs, real metrics, or real visual proof.
- **Pure music only:** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track.
- **Verify with your own eyes:** Always inspect `time-overview.ts` contact sheets and rendered pixels before handing a video to the user.
