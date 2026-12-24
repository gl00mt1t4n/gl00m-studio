<div align="center">

<img src="docs/banner.jpg" alt="gl00m studio" width="100%" />

<br />

# gl00m studio

*A video studio in code, directed by agents.*

<p>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-111111?style=flat-square" alt="MIT License" /></a>
  <a href="https://remotion.dev"><img src="https://img.shields.io/badge/remotion-60fps-111111?style=flat-square" alt="Remotion 60fps" /></a>
  <a href="skills/gl00m-studio/SKILL.md"><img src="https://img.shields.io/badge/skill-Claude%20%7C%20Codex%20%7C%20Cursor%20%7C%20OMP-111111?style=flat-square" alt="Agent Skill" /></a>
</p>

<p>
  <a href="#quickstart">Quickstart</a> &nbsp;·&nbsp;
  <a href="#pipeline">Pipeline</a> &nbsp;·&nbsp;
  <a href="#arsenal">Arsenal</a> &nbsp;·&nbsp;
  <a href="PRIMITIVES.md">Primitives</a> &nbsp;·&nbsp;
  <a href="docs/ARSENAL.md">Index</a>
</p>

</div>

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

## Premise

Most video tools force a choice: hand-keyframe a timeline in After Effects, or roll dice on a generative model that melts typography and ignores your layout.

`gl00m-studio` is a deterministic 60fps [Remotion](https://remotion.dev) studio paired with an [Agent Skill](skills/gl00m-studio/SKILL.md). You direct; your coding agent assembles real components, shaders, 3D scenes, and live footage, then verifies motion from the rendered pixels.

- **Your visual identity stays yours.** On first run, the agent interviews you and writes a local, gitignored `IDENTITY.md` from your own references ([IDENTITY.example.md](IDENTITY.example.md)). As you make videos, you promote your own tuned wrappers into your personal kit. Nothing forces a shared house look.
- **Any format, any audio mode.** Launch drops, technical explainers, product demos, vertical shorts, voiceover essays, silent README loops, or a standalone visual component. Music beat-mapping (`crate.py` / `beats.py`), Whisper word-level speech sync (`lyrics.py`), or no audio at all.
- **Closed-loop pixel QA.** Every preview passes through `scripts/time-overview.ts` (contact sheets, 2-scale motion curve, flash-rate and settle checks) and a fresh, code-blind critic that inspects only the rendered frames before you polish and render 1080p60.

---

## Quickstart

```bash
git clone https://github.com/gl00mt1t4n/gl00m-studio.git
cd gl00m-studio
pnpm install
pnpm doctor  # checks node, pnpm, ffmpeg, uv, yt-dlp and prints install hints
pnpm check   # typecheck + unit tests + smoke renders
```

Open Claude Code, Codex, Cursor, OpenCode, or OMP inside `gl00m-studio/` and tell it what you want to make. It reads `AGENTS.md`, `CLAUDE.md`, and `skills/gl00m-studio/SKILL.md` automatically, handles any missing tools via `pnpm doctor`, and walks you through Stage 0 to set up your own `IDENTITY.md`.

To install the skill globally across projects:
```bash
npx skills add gl00mt1t4n/gl00m-studio
```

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

---

## Arsenal

The public repo ships only the style-neutral cinematography core and the open rendering/component ecosystem. Your own style primitives live locally as you promote them.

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
