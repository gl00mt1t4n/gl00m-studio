# Stage 4 · Directing & Casting

Stage 4 turns the brief/beat-sheet (Stage 1), optional audio/speech map (Stage 2), and theme tokens (Stage 3) into a deterministic Remotion composition in `src/videos/<Name>.tsx` registered in `src/Root.tsx`.

## 1. Human Gate 1 · Identity Read, Concept Divergence & Palette Pick
Before writing a single line of scene code:
1. **Read `IDENTITY.md` and view any visual references in `docs/identity/`.**
2. Pitch **2–3 genuinely different 1–2 sentence directions** ranked by potential (stating ONLY the core conveying mechanism + key action relation) alongside **3 Palette Options (A / B / C)** from Stage 3.
3. **Wait for the human director's pick** (direction, palette, or hybrid) before building.

## 2. Timing & Pacing
- **Music-driven:** Drive cuts and kinetic impulses from `public/audio/<slug>.beats.json` (`beatToFrame`, `barToFrame`, `dropToFrame`, `onsetDecay`, `beatIntegral`) and honor musical energy arcs (escalations, drops, switches).
- **Voiceover / speech-driven:** Snap scene cuts, callouts, and kinetic captions to exact word frames from `public/audio/<slug>.lyrics.json`.
- **Silent / component-only:** Drive pacing cleanly in frames/seconds with clear visual rhythm and breathing room.
- **Rock-Still Outro (`>= 1.2s`):** For full videos, hold the completed end card **100% motionless** for at least `1.2s` before ending.

## 3. Full Creative Freedom Across the Arsenal (Final State Within Identity)
You have **full creative freedom** to use whatever building blocks serve the vision — as long as the **final rendered state** lives cleanly within `IDENTITY.md` + the video's active palette:
- **Studio Primitives (`src/primitives/`, `PRIMITIVES.md`):** `Camera`, `ImpactFlash`, `DitherBg`, `DitherImage`, `Wiper`, `MorphShape`, plus any promoted house primitives.
- **940 `remocn.dev` Components (`docs/remocn-index.tsv`):** `pnpm catalog search <keyword>` → `pnpm catalog add <name>`, adapted so its final rendered look matches `IDENTITY.md` + the active palette.
- **30 GPU Shaders + Custom GLSL (`@paper-design/shaders-react` / `ShaderMount`):** Always drive shader time deterministically from `useCurrentFrame()` (never wall-clock time).
- **Real 3D WebGL (`@remotion/three` + `three` + `@react-three/fiber` + `@react-three/drei`):** Drive all transforms from `useCurrentFrame()`, styled/shaded so the final rendered look fits `IDENTITY.md` + the active palette.
- **Live Running Footage (`<OffthreadVideo>`):** Treat real screen recordings of running software/terminals/benchmarks as first-class props.
- **No Cheap SFX Clutter Over Music:** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track.

## 4. Human Gate 2 · 4-Still Styleboard Check (~10s) Before Full Render
1. Run `pnpm typecheck && pnpm test`.
2. Render **4 hero stills** (Opening, Mid-Beat, Climax, End Card — or key states for a standalone visual) with `pnpm exec remotion still` (pass `--gl=angle` if using WebGL/shaders) and show them to the human director.
3. Ask: *"Does the identity, surface texture, and color palette feel right before we render all frames?"* Apply any quick tweaks before moving to Stage 5.
