# gl00m studio — Agent Instructions

This repository is a self-contained deterministic 60fps Remotion motion-graphics studio directed by coding agents.

## How to Direct a Video
Read and follow [skills/gl00m-studio/SKILL.md](skills/gl00m-studio/SKILL.md) (5-stage pipeline: Beat-Sheet → Audio-First Crate → Look & Theme Preset → Directing & Casting → Motion Diagnostic, Design-Blind Critic & Render).

## Core References & Indexed Catalog (ALWAYS Dig First)
Before writing scene code, read [docs/ARSENAL.md](docs/ARSENAL.md) and search the full studio catalog rather than hand-coding generic primitives from scratch:
- **Master Arsenal Index:** [docs/ARSENAL.md](docs/ARSENAL.md) (6 primitives, 940 `remocn.dev` components, 30 Paper Shaders + `ShaderMount` GLSL, Three.js + `drei`, `@remotion/paths` / `noise` / `transitions`, `lucide-react`)
- **Studio Primitives API:** [PRIMITIVES.md](PRIMITIVES.md)
- **940 `remocn.dev` Components:** [docs/remocn-index.tsv](docs/remocn-index.tsv) (`pnpm catalog search <keyword>` → `pnpm catalog add <name>`, re-skinned to the active theme)
- **Themes:** `src/lib/theme.ts` (default) and `src/lib/themes/studio_noir.ts`
- **Verification:** Always run `pnpm typecheck && pnpm test` after edits, and `pnpm render` + `npx tsx scripts/time-overview.ts` before presenting a preview.

## Non-Negotiable Rules
1. **Pure music only:** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track.
2. **Design-blind QA:** Always run `scripts/time-overview.ts` and a fresh code-blind critic pass (pixels only — never show it `.tsx` code) before final 1080p60 rendering.
3. **Rock-still end card:** Slice tracks with `--fade-out 1.0 --tail-pad 1.5` and hold the final lockup rock-still for `>= 1.2s` (`final_hold_s`).
