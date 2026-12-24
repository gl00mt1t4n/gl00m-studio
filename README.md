<div align="center">

<img src="docs/banner.jpg" alt="gl00m studio — deterministic agentic video studio in code" width="100%" />

<br />

# gl00m studio

**An agentic video studio in code.**  
*Any video, built from components. Zero After Effects. Zero generative video slop.*

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=for-the-badge" alt="MIT License" /></a>
  <a href="https://remotion.dev"><img src="https://img.shields.io/badge/engine-Remotion%2060fps-111111?style=for-the-badge" alt="Remotion 60fps" /></a>
  <a href="skills/gl00m-studio/SKILL.md"><img src="https://img.shields.io/badge/agent%20skill-Claude%20%7C%20Codex%20%7C%20Cursor%20%7C%20OMP-111111?style=for-the-badge" alt="Agent Skill" /></a>
</p>

<p>
  <a href="#quickstart">Quickstart</a> &nbsp;·&nbsp;
  <a href="#how-it-works">How It Works</a> &nbsp;·&nbsp;
  <a href="#the-arsenal">The Arsenal</a> &nbsp;·&nbsp;
  <a href="PRIMITIVES.md">Primitives</a> &nbsp;·&nbsp;
  <a href="docs/ARSENAL.md">Full Index</a>
</p>

</div>

---

<!-- Tip: To embed an inline playable video on GitHub, drag-and-drop your rendered .mp4 into the GitHub web editor here and replace this comment with the generated GitHub asset URL. -->

### Built With `gl00m-studio` — Frames From `StudioDropOneLight`

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/showcase/01_sky.jpg" alt="Deterministic Bayer WebGL sky" width="100%" /><br />
      <sub><b>Deterministic WebGL & Shaders</b><br />1-bit Bayer & cross-hatch lighting in GLSL</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/02_critic.jpg" alt="Pixel-measured code-blind QA" width="100%" /><br />
      <sub><b>Pixel-Measured Code-Blind QA</b><br />Automated motion curve + critic triage</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/03_code.jpg" alt="Real code & 3D scene composition" width="100%" /><br />
      <sub><b>Real Code, Zero Hallucinations</b><br />Editable TypeScript, bit-identical renders</sub>
    </td>
  </tr>
</table>

---

## Why `gl00m-studio`?

Generative video models hallucinate text, warp UI, and can't be diffed in Git. **`gl00m-studio`** is the deterministic alternative: a **component-driven 60fps video engine** paired with a **portable [Agent Skill](skills/gl00m-studio/SKILL.md)** so coding agents can direct, beat-sync, critique from rendered pixels, and render **any kind of video** in pure TypeScript + WebGL.

- **Launch drops & feature teasers** (`16:9` / `9:16`, beat-synced & lyric-aligned)
- **Technical explainers & changelogs** (real code diffs, architecture diagrams, live terminal/app recordings)
- **Product demos & walkthroughs** (screen recordings composited with camera moves, zooms, and callouts)
- **Voiceover & narration essays** (Whisper word-level alignment snaps scenes & captions directly to speech)
- **Silent README loops & standalone visual components** (skip audio completely — prototype shaders, 3D rigs, or kinetic UI in isolation)

> **Change line 42. Re-render frame 214. Get bit-identical output.**

---

## Quickstart

**Prerequisites:** Node 20+, `pnpm`, `ffmpeg` + `ffprobe` *(optional: `uv` + `yt-dlp` for audio slicing, beat tracking, and Whisper speech sync)*.

### Option 1 · Clone & Direct Immediately *(Recommended)*
```bash
git clone https://github.com/gl00mt1t4n/gl00m-studio.git
cd gl00m-studio
pnpm install
pnpm doctor  # checks ffmpeg, uv, yt-dlp & prints exact install fixes if anything is missing
pnpm check   # typecheck + invariant tests + proof-frame smoke render
```

Open **any coding agent** (Claude Code, Codex, Cursor, OpenCode, OMP) inside `gl00m-studio/`. It automatically loads `AGENTS.md`, `CLAUDE.md`, and `skills/gl00m-studio/SKILL.md` — just tell it what you want to make:

```text
"Let's direct a 30-second product walkthrough for my repo."
"Help me prototype a 5-second silent WebGL title card."
"Make a 15-second 60fps launch drop synced to a track."
```

On first run, your agent runs `pnpm doctor` (offering to install anything missing) and walks you through a 2-minute **Stage 0 Identity Setup** to create *your* own private, gitignored `IDENTITY.md` — so your videos look uniquely yours, never like a shared template.

### Option 2 · Install the Skill Globally
```bash
npx skills add gl00mt1t4n/gl00m-studio
```

---

## How It Works

Your coding agent directs *with* you across lightweight visual checkpoints — never as a black box:

```mermaid
flowchart LR
  S0["0 · Setup & Identity\npnpm doctor + IDENTITY.md"] --> S1["1 · Brief & Format\nLook, ratio, audio mode"]
  S1 --> S2["2 · Audio / Speech\nBeats, Whisper, or skip"]
  S2 --> S3["3 · Palette Pitch\n3 options (A / B / C)"]
  S3 --> S4["4 · Direct & Cast\n4-Still Styleboard check"]
  S4 --> S5["5 · Pixel QA & Render\nCode-blind critic -> 1080p60"]
```

1. **Your Own Visual Identity ([IDENTITY.example.md](IDENTITY.example.md)):** No cookie-cutter look. `IDENTITY.md` and `docs/identity/` are gitignored by default so your brand stays private and portable across every video you make.
2. **Flexible Audio (`scripts/crate.py`, `beats.py`, `lyrics.py`):** Percussive beat/snare/drop tracking via `librosa`, Whisper word-level alignment for voiceovers or vocals, or **skip Stage 2 entirely** for silent demos and standalone visual components.
3. **Pixel-Measured, Code-Blind QA (`scripts/time-overview.ts`):** Every preview is decoded pixel-by-pixel into contact sheets, a 2-scale motion curve, flash-rate checks, and settle frames. A **fresh, code-blind critic agent** inspects *only* the rendered pixels (never `.tsx` code) and surfaces real visual defects for you to triage before polishing.

---

## The Arsenal

| Layer | Where | What You Get |
|---|---|---|
| **Beats & Curves** | `src/lib/beats.ts` | Frame-exact `beatToFrame`, `barToFrame`, `dropToFrame`, `onsetDecay`, forward-only `beatIntegral` |
| **Camera** | `src/primitives/Camera.tsx` | Keyframed 2D/2.5D pan/zoom/rotate/tilt, hit-stops, micro-shake, zoom punch, velocity motion blur |
| **ImpactFlash** | `src/primitives/ImpactFlash.tsx` | Full-frame invert, slash/slice cleave, camera shutter slam, chromatic split |
| **DitherBg & DitherImage** | `src/primitives/DitherBg.tsx` | Deterministic WebGL Bayer 4×4 / halftone shaders & 1-bit image plates |
| **Wiper & MorphShape** | `src/primitives/Wiper.tsx` | Hard-edge directional/diagonal wipes + deterministic `flubber` SVG path morphs |
| **30 GPU Shaders + GLSL** | `@paper-design/shaders-react` | `LiquidMetal`, `FlutedGlass`, `MeshGradient`, `GodRays`, `HalftoneCmyk`, `LensDistortion`, custom `ShaderMount` |
| **Real 3D WebGL** | `@remotion/three` + `three` | Deterministic `<ThreeCanvas>` 3D scenes, camera fly-throughs, extruded geometry, and 3D product planes |
| **940 `remocn.dev` Components** | `docs/remocn-index.tsv` | Local searchable index (`pnpm catalog search <q>` → `pnpm catalog add <name>`) of UI, code, charts, transitions, and kinetic type |
| **Reference Showcase** | `src/videos/StudioDropOneLight.tsx` | Full end-to-end 1080p60 WebGL + canvas production you can read and study |

See [PRIMITIVES.md](PRIMITIVES.md) for prop tables and [docs/ARSENAL.md](docs/ARSENAL.md) for the complete index.

---

<details>
<summary><b>CLI Reference & Useful Commands</b></summary>

```bash
# Check environment prerequisites & print install hints
pnpm doctor

# Render a self-contained proof composition (rolling-window steady-state ETA)
pnpm render src/index.ts DitherWiperProof out/preview.mp4 --scale=0.67 --gl=angle --concurrency=4

# Measure motion curve, flash rate, final hold, and settle frames from rendered pixels
npx tsx scripts/time-overview.ts --video out/preview.mp4 --out out/overview --title "Preview v1"

# Slice a music track with percussive beat-mapping + smooth outro
uv run scripts/beats.py path/to/track.mp3 --start 14 --end 30 --fade-out 1.0 --tail-pad 1.5 --out public/audio/my_video.wav

# Word-level speech / vocal timestamp alignment (Whisper)
uv run --with faster-whisper --with numpy scripts/lyrics.py public/audio/my_video.wav --fps 60

# Search or install any of the 940 indexed remocn.dev components
pnpm catalog search chart
pnpm catalog add code-morph

# Open Remotion Studio interactively
pnpm dev
```

</details>

---

## Credits & License

- `scripts/time-overview.ts` and the code-blind critic loop protocol are adapted from [Zane-0x5a/remotion-director](https://github.com/Zane-0x5a/remotion-director).
- Released under the [MIT License](LICENSE).
