# gl00m studio — Master Creative Arsenal & Index

Before writing scene code, inspect this index so you compose with real VFX, shaders, 3D, paths, icons, and `remocn.dev` components instead of hand-coding generic CSS boxes.

---

## 1. Studio Cinematography Primitives (`src/primitives/` — full API in `PRIMITIVES.md`)
- `Camera` (`src/primitives/Camera.tsx`) — keyframed 2D/2.5D pan, zoom, rotate, tilt, hit-stops, micro-shake, zoom punch, velocity motion blur.
- `ImpactFlash` (`src/primitives/ImpactFlash.tsx`) — full-frame invert, slash/slice cleave, camera shutter slam, chromatic split.
- `DitherBg` (`src/primitives/DitherBg.tsx`) — deterministic WebGL Bayer/halftone warp shader driven by beat integrals.
- `DitherImage` (`src/primitives/DitherImage.tsx`) — 1-bit Bayer 4×4 and manga halftone image plates.
- `Wiper` (`src/primitives/Wiper.tsx`) — hard-edge directional / diagonal wipes between scenes or plates.
- `MorphShape` (`src/primitives/MorphShape.tsx`) — deterministic `flubber` SVG path morphs (`1→1`, `1→4` split, `4→1` combine).
- `src/lib/beats.ts` — `beatToFrame`, `barToFrame`, `dropToFrame`, `markerToFrame`, `beatDecay`, `onsetDecay`, `beatIntegral`, `onsetIntegral`.

---

## 2. 940 Indexed `remocn.dev` Components (`docs/remocn-index.tsv`)
Search locally in milliseconds and install any component on demand (always re-skin to the active theme):
```bash
pnpm catalog search <keyword>    # e.g. lens, terminal, glitch, kinetic, extrude, chart, morph
pnpm catalog add <name>          # installs via shadcn from https://remocn.dev/r/<name>.json
pnpm catalog sync                # refreshes docs/remocn-index.tsv from remocn.dev
```
Notable examples in the 940-item index: `lens-zoom`, `rush-type`, `extrude-pop`, `kinetic-warp`, `stretch-in`, `terminal-cursor-zoom`, `terminal-simulator`, `claude-code`, `inline-pill-takeover`, `caret-swap`, `slot-machine-roll`, `matrix-decode`, `rgb-glitch-text`.

---

## 3. 30 GPU Shaders + Custom GLSL (`@paper-design/shaders-react`)
Always drive time/frame deterministically from `useCurrentFrame()` (never wall-clock time):
- **Glass, Metal & Optical:** `LiquidMetal`, `FlutedGlass`, `LensDistortion`, `GodRays`, `Water`, `Waves`, `PulsingBorder`
- **Dither, Print & Halftone:** `Dithering`, `ImageDithering`, `HalftoneCmyk`, `HalftoneDots`, `PaperTexture`, `DotGrid`, `DotOrbit`
- **Gradients & Fields:** `MeshGradient`, `GrainGradient`, `StaticMeshGradient`, `StaticRadialGradient`, `ColorPanels`, `Heatmap`
- **Organic / Procedural:** `Metaballs`, `NeuroNoise`, `Voronoi`, `Warp`, `SmokeRing`, `GemSmoke`, `Spiral`, `Swirl`, `PerlinNoise`, `SimplexNoise`
- **Custom GLSL:** `ShaderMount` — mount any custom fragment shader (SDFs, CRT scanlines, domain warping, raymarching) driven by frame uniforms.

---

## 4. Real 3D WebGL (`@remotion/three` + `three` + `@react-three/fiber` + `@react-three/drei`)
- `<ThreeCanvas width={width} height={height}>` from `@remotion/three` for deterministic 60fps 3D renders.
- `@react-three/drei` highlights: `MeshTransmissionMaterial` (refractive glass), `MeshDistortMaterial`, `Text3D` (extruded 3D typography), `Environment`, `RoundedBox`, `Line`, `Sparkles`, `Float`.
- Drive all rotations, camera positions, and uniforms strictly from `useCurrentFrame()` (never `useFrame` clock deltas).

---

## 5. Official Remotion VFX & Vector Icons
- **`@remotion/paths`:** `evolvePath` (crisp SVG stroke-draw reveals), `interpolatePath`, `getPointAtLength` (cameras/particles riding splines), `getLength`.
- **`@remotion/noise`:** `noise2D`, `noise3D`, `noise4D` — deterministic Simplex noise for organic camera drift, turbulence, and procedural motion.
- **`@remotion/transitions`:** `TransitionSeries`, `linearTiming`, `springTiming`, `wipe`, `slide`, `flip`, `clockWipe`, `fade`.
- **`lucide-react`:** 1,500+ crisp vector icons (never hand-draw UI icons from scratch).
- **Live Running Footage (`<OffthreadVideo>`):** Treat real screen recordings of software/terminals/benchmarks as physical props (dithered, sliced, zoomed on beat).

---

## 6. Themes & Finishing
- **Built-in Themes:** `src/lib/theme.ts` (`DEFAULT_THEME`: `#000` + self-hosted `Geist` / `Geist Mono`), `src/lib/themes/studio_noir.ts` (editorial ink/paper/vermilion).
- **Audio & Diagnostics:** `scripts/crate.py`, `scripts/beats.py` (percussive beats + `qsin` `--fade-out` + `--tail-pad`), `scripts/render.mjs` (`pnpm render` rolling-window ETA), `scripts/time-overview.ts` (pixel motion curve + settle frames).
- **Optional Film Finishing (`ffmpeg`):** Apply a `.cube` 3D LUT (`-vf lut3d=...`) or subtle grain pass post-render if a filmic grade is desired.
