# gl00m studio — Agent Instructions

This repository is a deterministic, component-driven 60fps [Remotion](https://remotion.dev) visual & video studio directed by coding agents — built for **any video or still** (launch drops, technical explainers, product demos, vertical shorts, voiceover essays, posters, ads, OG cards, or standalone visual components), rendered from real code with zero generative slop.

## First-Run Setup (Auto-Handle Dependencies)
On a new machine or fresh clone, run `pnpm doctor` first. If any required tool (`node`, `pnpm`, `ffmpeg`, `node_modules`) or needed optional audio tool (`uv`, `yt-dlp`) is missing, **offer to install it for the user** using the hints `pnpm doctor` prints so the user only has to think about the video — never setup or plumbing.

## Visual & Brand Identity (Stage 0 — READ FIRST)
Before pitching directions, writing scene code, or critiquing rendered frames:
1. **Check for [IDENTITY.md](IDENTITY.md) and `identities/*.md`:**
   - If multiple profiles exist under `identities/` (e.g. `personal.md`, `business.md`, `school.md`), ask which identity to use for this piece (or **one-off scratch mode**, which skips saved identities and auto-promotion).
   - Otherwise, if `IDENTITY.md` exists, **every spawned agent MUST read it** and view any visual reference images it points to under `docs/identity/`.
2. **First-run setup (if neither exists yet):** Do NOT invent a generic look. Using [IDENTITY.example.md](IDENTITY.example.md), ask if they want a single `IDENTITY.md`, a named profile in `identities/<name>.md` (for personal vs. business vs. school), or a one-off piece; gather 1–3 visual reference images/links or aesthetic keywords, save refs to `docs/identity/`, and write their local identity file (gitignored by default) before starting Stage 1.

## How to Direct a Video or Still
Read and follow [skills/gl00m-studio/SKILL.md](skills/gl00m-studio/SKILL.md):
- **Stage 0:** Identity Check / First-Run Setup (`IDENTITY.md`, `identities/<profile>.md`, or one-off)
- **Stage 1:** Creative Brief & Format Discussion (always discuss what the piece should *be and look like* first — **full video**, **still / poster / ad**, or **standalone component**, resolution/aspect ratio, duration, and audio mode: **music**, **voiceover**, or **silent**)
- **Stage 2:** Audio / Speech Sync *(optional — `crate.py` + `beats.py` for music, `lyrics.py` for voiceover/vocal sync, or skip completely for stills, silent demos & visual components)*
- **Stage 3:** Identity & Palette Options (pitch 3 palettes A / B / C)
- **Stage 4:** Component-Driven Directing & Full Arsenal + Styleboard Check
- **Stage 5:** Video QA (`scripts/time-overview.ts` + code-blind critic → 1080p60) **or** Still QA (`remotion still` PNG + code-blind critic → final high-res PNG)

## Full Creative Freedom Within the Identity (Promote-on-Use)
1. **Use Anything Across the Full Arsenal:** Directors have full creative freedom to use any combination of [PRIMITIVES.md](PRIMITIVES.md) (`src/primitives/`) and [docs/ARSENAL.md](docs/ARSENAL.md) (940 `remocn.dev` components via [docs/remocn-index.tsv](docs/remocn-index.tsv), 30 Paper Shaders + `ShaderMount` GLSL, Three.js + `drei`, `@remotion/paths` / `noise` / `transitions`, `lucide-react`, `<OffthreadVideo>` live footage) — as long as the **final rendered state** stays cleanly within `IDENTITY.md` + the video's active palette.
2. **Auto-Promote Winners:** Never pre-convert all 940 components. Once the human approves a finished video at Gate 4, automatically promote any genuinely reusable winners into local `src/primitives/` and note what was added in the wrap-up (easy veto: drop or rebuild later if the user asks).
3. **Themes:** `src/lib/theme.ts` (neutral default) or a fresh per-video palette in `src/lib/themes/<name>.ts` pitched to the human director.
4. **Verification:** Always run `pnpm typecheck && pnpm test` after edits, and `pnpm render` + `npx tsx scripts/time-overview.ts` before presenting a preview.

## Non-Negotiable Rules
1. **Keep the human director in the loop:** Always discuss the brief first, then pause at the 4 gates: (1) Direction + 3 Palette options, (2) 4-Still Styleboard check before full render, (3) Critic defect triage with the human before polishing, (4) 720p60 watch gate → 1080p60 master + auto-promote reusable winners.
2. **No cheap SFX clutter over music:** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track.
3. **Identity-aware, code-blind QA:** Always run `scripts/time-overview.ts` and a fresh code-blind critic pass (views `IDENTITY.md`, its visual references, and rendered pixels ONLY — never `.tsx` code), then triage its notes with the human before polishing.
4. **Clean endings:** For full videos, hold the final lockup rock-still for `>= 1.2s` (`final_hold_s`); when slicing music, use `--fade-out 1.0 --tail-pad 1.5`.
