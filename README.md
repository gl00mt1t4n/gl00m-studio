# gl00m studio

**Videos directed by coding agents. Zero After Effects.**

`gl00m-studio` is a deterministic 60fps [Remotion](https://remotion.dev) motion-graphics engine **and** a portable 5-stage [Agent Skill](skills/gl00m-studio/SKILL.md). Clone it, open Claude Code / Codex / Cursor / OpenCode inside the folder, and let your coding agent direct, beat-sync, critique from rendered pixels, and render 1080p60 motion-graphics drops end-to-end.

---

## Why It Doesn't Look Like AI Slop

Most AI-generated motion graphics fail for three reasons: random timing, generic purple/cyan palettes, and agents that only check 2–3 static stills without ever seeing motion. `gl00m-studio` fixes all three:

1. **Audio-first beat & snare mapping (`scripts/crate.py`, `scripts/beats.py`):** Audition real track slices by ear, extract percussive beats/bars/onsets/drops via `librosa.effects.percussive`, and slice smooth `qsin` fade-outs with a silence tail (`--fade-out 1.0 --tail-pad 1.5`) so end cards actually land.
2. **Full visual arsenal (`src/primitives/`, 30 GPU shaders, Three.js 3D, live footage):** 6 deterministic cinematography primitives + all 30 GPU shaders & custom GLSL `ShaderMount` from `@paper-design/shaders-react` (`LiquidMetal`, `FlutedGlass`, `MeshGradient`, `GodRays`, `HalftoneCmyk`, `LensDistortion`, etc.) + `@remotion/three` / `@react-three/fiber` for real 3D scenes + `<OffthreadVideo>` for live software footage.
3. **Pixel-measured motion diagnostics + design-blind critic (`scripts/time-overview.ts`):** Every 720p preview is decoded pixel-by-pixel into a contact sheet + 2-scale motion curve (`overview-*.png`, `settle-*.png`, `overview.json`). A **fresh, code-blind critic agent** inspects *only* the rendered pixels (never the `.tsx` code) and returns `{where_when, claim, severity}` defects until the piece converges.

```text
Stage 1: Beat-Sheet (1-sentence thesis + 4–6 proof beats)
   ↓
Stage 2: Audio-First Crate (crate.py fetch → audition → pick + percussive beats.py)
   ↓
Stage 3: Look & Theme Preset (src/lib/themes/<name>.ts — strict palette discipline)
   ↓
Stage 4: Directing & Casting (6 primitives + pure music + musical escalation + >=1.2s outro)
   ↓
Stage 5: 720p60 Preview → time-overview.ts → Design-Blind Pixel Critic → Polish → 1080p60 Master
```

---

## Quickstart & Installing the Skill

**Prerequisites:** Node 20+, `pnpm`, `uv` (Python 3.11+ for `beats.py`/`crate.py`), `ffmpeg` + `ffprobe`, and `yt-dlp` (optional, for `crate.py fetch`).

### Option 1 · Clone & Direct Immediately (Recommended — Zero Plugin Needed)
```bash
git clone https://github.com/gl00mt1t4n/gl00m-studio.git
cd gl00m-studio
pnpm install
pnpm check   # typecheck + invariant tests + proof-frame smoke render
```
Open **any coding agent** (Claude Code, Codex, Cursor, OpenCode, etc.) inside `gl00m-studio/`. It automatically loads `AGENTS.md` / `CLAUDE.md` and `skills/gl00m-studio/SKILL.md` — just prompt:

> *"Use gl00m-studio to direct a 15-second 60fps launch video for my project..."*

### Option 2 · Install the Agent Skill Globally
If you want the `gl00m-studio` directing skill registered globally across your coding agents:
```bash
npx skills add gl00mt1t4n/gl00m-studio
```

---

## Studio Primitives (`PRIMITIVES.md`)

| Primitive | File | What It Does |
|---|---|---|
| **Beats & Curves** | `src/lib/beats.ts` | Frame-exact `beatToFrame`, `barToFrame`, `dropToFrame`, `onsetDecay`, forward-only `beatIntegral` |
| **Camera** | `src/primitives/Camera.tsx` | Keyframed 2D/2.5D pan/zoom/rotate/tilt, hit-stops, micro-shake, zoom punch, velocity motion blur |
| **ImpactFlash** | `src/primitives/ImpactFlash.tsx` | Full-frame invert, slash/slice cleave, camera shutter slam, chromatic split |
| **DitherBg** | `src/primitives/DitherBg.tsx` | Deterministic WebGL Bayer/halftone warp shader driven by beat integrals |
| **DitherImage** | `src/primitives/DitherImage.tsx` | 1-bit Bayer 4×4 and manga halftone image plates |
| **Wiper** | `src/primitives/Wiper.tsx` | Hard-edge directional / diagonal wipes between scenes or plates |
| **MorphShape** | `src/primitives/MorphShape.tsx` | Deterministic `flubber` SVG path morphs (1→1, 1→4 split, 4→1 combine) |
| **30 Paper Shaders + GLSL** | `@paper-design/shaders-react` | `LiquidMetal`, `FlutedGlass`, `MeshGradient`, `GrainGradient`, `GodRays`, `HalftoneCmyk`, `LensDistortion`, `Metaballs`, `NeuroNoise`, `Voronoi`, `ShaderMount`, and 19 more |
| **Real 3D WebGL** | `@remotion/three` + `three` | Deterministic `<ThreeCanvas>` 3D scenes, camera fly-throughs, extruded geometry, and 3D product planes |
| **940 `remocn.dev` Components** | `docs/remocn-index.tsv` | Local searchable index (`pnpm catalog search <q>` → `pnpm catalog add <name>`) of kinetic text, transitions, shaders, and UI/chart props |

See [docs/ARSENAL.md](docs/ARSENAL.md) for the complete master index (including `@react-three/drei`, `@remotion/paths`, `@remotion/noise`, `@remotion/transitions`, `lucide-react`, and custom GLSL `ShaderMount`) and [PRIMITIVES.md](PRIMITIVES.md) for full prop tables.

---

## Useful Commands

```bash
# Slice a local track (or use crate.py to audition candidates) with percussive beat-mapping + smooth outro
uv run scripts/beats.py path/to/track.mp3 --start 14 --end 30 --fade-out 1.0 --tail-pad 1.5 --out public/audio/my_drop.wav

# Render with accurate rolling-window steady-state ETA (no cold-start 40m spikes)
pnpm render src/index.ts StudioDropOpusV2 out/preview.mp4 --scale=0.67 --concurrency=50%

# Measure motion curve, flash rate, final hold, and settle frames from rendered pixels
npx tsx scripts/time-overview.ts --video out/preview.mp4 --out out/overview --title "My Drop v1"

# Search or install any of the 940 indexed remocn.dev components
pnpm catalog search lens
pnpm catalog add lens-zoom

# Open Remotion Studio interactively
pnpm dev
```

---

## Credits & License

- `scripts/time-overview.ts` and the design-blind critic loop protocol are adapted from [Zane-0x5a/remotion-director](https://github.com/Zane-0x5a/remotion-director).
- Released under the [MIT License](LICENSE).
