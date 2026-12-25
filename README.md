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

`gl00m-studio` is a deterministic 60fps [Remotion](https://remotion.dev) visual & video studio built for coding agents. Instead of keyframing by hand in After Effects or rolling dice on generative models, you direct and your agent builds any video **or one-time graphic**—launch drops, explainers, product demos, voiceover essays, posters, ads, OG cards, or standalone visual components—from real React components, shaders, 3D scenes, and screen recordings, locked to your own private visual identity (or multiple identities for personal, business, and school).

> **If you're a coding agent, read [AGENTS.md](AGENTS.md) first.**

---

<table>
  <tr>
    <td align="center" width="33%">
      <img src="docs/showcase/01_sky.jpg" alt="WebGL and GLSL scene" height="120" /><br />
      <sub><code>01</code> · WebGL + GLSL scene</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/02_critic.jpg" alt="Pixel-measured QA" height="120" /><br />
      <sub><code>02</code> · Pixel-measured QA</sub>
    </td>
    <td align="center" width="33%">
      <img src="docs/showcase/03_deterministic.jpg" alt="Deterministic renders" height="120" /><br />
      <sub><code>03</code> · Deterministic renders</sub>
    </td>
  </tr>
</table>

https://github.com/user-attachments/assets/a66a2401-dc86-4d89-b005-b1f1aca1d2ee

<p align="center"><sub><a href="src/videos/StudioDropOneLight.tsx"><code>StudioDropOneLight</code></a> — directed by this studio for its own release.</sub></p>

---

## Quickstart

Clone the studio, install dependencies, and open your coding agent inside the folder:

```bash
git clone https://github.com/gl00mt1t4n/gl00m-studio.git
cd gl00m-studio
pnpm install
pnpm doctor  # checks node, pnpm, ffmpeg, uv, yt-dlp and prints install hints
pnpm check   # typecheck + unit tests + smoke renders

# Optional: install the skill globally if you want to run it from other folders
npx skills add gl00mt1t4n/gl00m-studio
```

Open Claude Code, Codex, Cursor, OpenCode, or OMP inside `gl00m-studio/` and tell it what you want to make. It reads `AGENTS.md` and `skills/gl00m-studio/SKILL.md` automatically, helps install anything missing from `pnpm doctor`, and runs a quick first-time **Stage 0** setup to create your own private, gitignored `IDENTITY.md`.

---

## Pipeline

The agent never runs blind end-to-end. Every video moves through six stages with explicit human checkpoints:

```mermaid
flowchart LR
  S0["0 · Setup & Identity\npnpm doctor + IDENTITY.md"] --> S1["1 · Brief & Format\nLook, ratio, audio mode"]
  S1 --> S2["2 · Audio / Speech\nBeats, Whisper, or skip"]
  S2 --> S3["3 · Palette\n3 options (A / B / C)"]
  S3 --> S4["4 · Direct & Cast\n4-Still Styleboard"]
  S4 --> S5["5 · Pixel QA & Render\nCode-blind critic -> 1080p60"]
```

| Stage | What Happens | Human Checkpoint |
|---|---|---|
| **0 · Setup & Identity** | Runs `pnpm doctor` (helps install any missing tools). Interviews you using [IDENTITY.example.md](IDENTITY.example.md) to create `IDENTITY.md`—or separate profiles in `identities/<name>.md` (e.g. `personal`, `business`, `school`, all gitignored)—or runs in one-off mode. | First run (or pick profile if you keep multiple) |
| **1 · Brief & Format** | Reads the target repo/materials and discusses what the piece should be and look like: **full video** (launch, explainer, demo, short), **still / poster / ad** (`remotion still`), or **standalone component**, resolution/ratio, duration, and audio mode (**music**, **voiceover**, or **silent**). | Lock brief, format, and scene/beat sheet |
| **2 · Audio & Speech** *(optional)* | **Music:** fetches & slices audition clips (`crate.py`) and maps percussive beats/bars/drops (`beats.py`). **Voiceover / vocals:** extracts word-level frame timestamps via Whisper (`lyrics.py`). **Stills, silent demos & sandboxes:** skipped completely. | Pick winning track by ear (or skip) |
| **3 · Palette** | Anchors to `IDENTITY.md` and proposes 3 distinct color palettes (`A / B / C`) tailored to the project, encoded as typed tokens in `src/lib/themes/`. | Pick palette `A`, `B`, `C`, or a hybrid |
| **4 · Direct & Cast** | Pitches 2–3 creative directions, builds the Remotion scene using any combination of primitives, 940 `remocn` components, 30 shaders, Three.js, and live footage, then renders **4 hero stills** (~10s). | **Gate 1:** Pick direction · **Gate 2:** Approve 4-Still Styleboard before full render |
| **5 · Pixel QA & Render** | Renders a fast 720p60 preview, runs `scripts/time-overview.ts` (contact sheets, 2-scale motion curve, flash-rate & hold checks), and spawns a **fresh code-blind critic** that sees only rendered pixels (never `.tsx`). | **Gate 3:** Triage critic notes before polishing · **Gate 4:** Watch 720p60 → render 1080p60 master |

### Promote-on-Use (Compounding Personal Kit)

The public repo intentionally avoids pre-baking one person's aesthetic into 940 components. Instead, `gl00m-studio` uses **auto-promote with easy veto**:

1. During Stage 4, your agent pulls freely from the full arsenal (`remocn.dev`, Paper Shaders, Three.js, custom GLSL) and tunes the final look to your `IDENTITY.md`.
2. Once you approve a finished video at **Gate 4**, the agent **automatically promotes** any genuinely reusable winners (shaders, 3D rigs, adapted components) into your local `src/primitives/` house kit and notes what it added in the wrap-up.
3. Your personal studio compounds automatically with every video you ship—and if anything ever feels off later, just tell the agent to drop or rebuild it.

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

# Render a one-time still, poster, ad, or OG card directly to PNG
pnpm exec remotion still <CompositionId> out/poster.png --frame=0 --gl=angle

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
