<div align="center">

<img src="docs/banner.jpg" alt="gl00m studio" width="100%" />

<br />

# gl00m studio

*A video studio in code, directed by coding agents.*

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT License" /></a>
  <a href="https://remotion.dev"><img src="https://img.shields.io/badge/remotion-60fps-111111?style=flat-square" alt="Remotion 60fps" /></a>
  <a href="skills/gl00m-studio/SKILL.md"><img src="https://img.shields.io/badge/skill-Claude%20%7C%20Codex%20%7C%20Cursor%20%7C%20OMP-111111?style=flat-square" alt="Agent Skill" /></a>
</p>

<p>
  <a href="#quickstart">Quickstart</a> &nbsp;·&nbsp;
  <a href="#pipeline">Pipeline</a> &nbsp;·&nbsp;
  <a href="#arsenal">Arsenal</a> &nbsp;·&nbsp;
  <a href="#render-speeds">Render Speeds</a> &nbsp;·&nbsp;
  <a href="PRIMITIVES.md">Primitives</a>
</p>

</div>

---

`gl00m-studio` is a deterministic 60fps [Remotion](https://remotion.dev) video studio built for coding agents. Instead of keyframing by hand in After Effects or rolling dice on generative video models, you direct and your agent builds any video—launch drops, technical explainers, product demos, voiceover essays, or standalone visual components—from real React components, shaders, 3D scenes, and screen recordings, locked to your own private visual identity.

> **If you're a coding agent, read [AGENTS.md](AGENTS.md) first.**

---

<!-- To embed an inline playable video on GitHub, drag-and-drop your .mp4 into the GitHub web editor here. -->

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/showcase/01_sky.jpg" alt="WebGL and GLSL scene" width="100%" /><br />
      <sub><code>01</code> · WebGL + GLSL scene</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/02_critic.jpg" alt="Pixel-measured QA" width="100%" /><br />
      <sub><code>02</code> · Pixel-measured QA</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/03_code.jpg" alt="TypeScript composition" width="100%" /><br />
      <sub><code>03</code> · TypeScript composition</sub>
    </td>
  </tr>
</table>

<p align="center"><sub>Frames from <a href="src/videos/StudioDropOneLight.tsx"><code>StudioDropOneLight</code></a>, directed by this studio for its own release.</sub></p>

---

## Quickstart

Clone the studio, install dependencies, and open your coding agent inside the folder:

```bash
git clone https://github.com/gl00mt1t4n/gl00m-studio.git
cd gl00m-studio
pnpm install
pnpm doctor  # checks node, pnpm, ffmpeg, uv, yt-dlp and prints install hints
pnpm check   # typecheck + unit tests + smoke renders
```

Open Claude Code, Codex, Cursor, OpenCode, or OMP inside `gl00m-studio/` and tell it what you want to make. It reads `AGENTS.md` and `skills/gl00m-studio/SKILL.md` automatically, helps install anything missing from `pnpm doctor`, and runs a quick first-time **Stage 0** setup to create your own private, gitignored `IDENTITY.md`.

*(Optional: if you also want to trigger the skill from other project folders after cloning, run `npx skills add gl00mt1t4n/gl00m-studio`.)*

---

## Pipeline

The agent never runs blind end-to-end. You steer at each checkpoint:

```mermaid
flowchart LR
  S0["0 · Setup & Identity\npnpm doctor + IDENTITY.md"] --> S1["1 · Brief & Format\nLook, ratio, audio mode"]
  S1 --> S2["2 · Audio / Speech\nBeats, Whisper, or skip"]
  S2 --> S3["3 · Palette\n3 options (A / B / C)"]
  S3 --> S4["4 · Direct & Cast\n4-Still Styleboard"]
  S4 --> S5["5 · Pixel QA & Render\nCode-blind critic -> 1080p60"]
```

- **Private visual identity (`IDENTITY.md`):** Seeded from [IDENTITY.example.md](IDENTITY.example.md) and gitignored by default. Your aesthetic and promoted house primitives stay yours—no shared template look.
- **Flexible audio:** Percussive beat-mapping (`crate.py` / `beats.py`), Whisper word-level speech sync (`lyrics.py`) for voiceovers or vocals, or skip Stage 2 entirely for silent demos and standalone visual components.
- **Pixel-measured QA (`scripts/time-overview.ts`):** Every preview is decoded into contact sheets, a 2-scale motion curve, and settle frames, then reviewed by a fresh code-blind critic that sees only the rendered pixels before you polish and render 1080p60.

---

## Arsenal

The public repo ships the style-neutral cinematography core plus the open rendering/component ecosystem. Your own style primitives live locally as you promote them.

| Layer | Location | Role |
|---|---|---|
| **Beats & Curves** | `src/lib/beats.ts` | Frame-exact `beatToFrame`, `barToFrame`, `dropToFrame`, `onsetDecay`, `beatIntegral` |
| **Camera** | `src/primitives/Camera.tsx` | Keyframed 2D/2.5D pan, zoom, rotate, tilt, hit-stops, shake, motion blur |
| **ImpactFlash** | `src/primitives/ImpactFlash.tsx` | Full-frame invert, slash/slice cleave, shutter slam, chromatic split |
| **Wiper** | `src/primitives/Wiper.tsx` | Directional and diagonal clip-path transitions |
| **MorphShape** | `src/primitives/MorphShape.tsx` | Deterministic `flubber` SVG path morphs (`1→1`, `1→4`, `4→1`) |
| **30 GPU Shaders + GLSL** | `@paper-design/shaders-react` | `LiquidMetal`, `FlutedGlass`, `MeshGradient`, `GrainGradient`, `GodRays`, `Dithering`, `ShaderMount` |
| **3D WebGL** | `@remotion/three` + `three` | Deterministic `<ThreeCanvas>` scenes, extruded geometry, 3D camera rigs |
| **940 `remocn.dev` Components** | `docs/remocn-index.tsv` | Local searchable index (`pnpm catalog search` / `pnpm catalog add`) |
| **Live Footage** | `<OffthreadVideo>` | Real screen recordings of terminals, apps, and benchmarks |
| **Reference Production** | `src/videos/StudioDropOneLight.tsx` | Complete 1080p60 WebGL + canvas composition |

Full prop tables in [PRIMITIVES.md](PRIMITIVES.md) and full ecosystem index in [docs/ARSENAL.md](docs/ARSENAL.md).

---

## Render Speeds

Everything renders locally—no discrete GPU, cloud render farm, or per-generation video API required.

| Step | Measured Baseline |
|---|---|
| **4-Still Styleboard** | `~10s` |
| **Pixel Motion QA (`time-overview.ts`)** | `~5s` |
| **1080p60 Master** *(17.5s · 1,050 frames · custom WebGL)* | `2m 25s` |

<sub>Measured on a laptop with integrated graphics (Intel Core Ultra 9 285H, <code>--gl=angle --concurrency=4</code>). Times scale with CPU cores and scene complexity; pure 2D React scenes render faster than heavy WebGL/3D.</sub>

---

<details>
<summary><b>CLI Reference</b></summary>

```bash
# Verify local environment (node, pnpm, ffmpeg, uv, yt-dlp)
pnpm doctor

# Render a proof composition with rolling-window steady-state ETA
pnpm render src/index.ts CameraProof out/preview.mp4 --scale=0.67 --concurrency=4

# Decode rendered pixels into contact sheets, motion curve, and settle frames
npx tsx scripts/time-overview.ts --video out/preview.mp4 --out out/overview --title "Preview v1"

# Slice music with percussive beat-mapping and clean fade-out
uv run scripts/beats.py path/to/track.mp3 --start 14 --end 30 --fade-out 1.0 --tail-pad 1.5 --out public/audio/my_video.wav

# Word-level speech or vocal timestamps (Whisper)
uv run --with faster-whisper --with numpy scripts/lyrics.py public/audio/my_video.wav --fps 60

# Search or install from the 940-component remocn.dev index
pnpm catalog search chart
pnpm catalog add code-morph

# Open Remotion Studio interactively
pnpm dev
```

</details>

---

## Credits & License

- `scripts/time-overview.ts` and the code-blind critic protocol are adapted from [Zane-0x5a/remotion-director](https://github.com/Zane-0x5a/remotion-director).
- [MIT License](LICENSE).
