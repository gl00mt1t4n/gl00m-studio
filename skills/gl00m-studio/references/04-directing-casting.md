# Stage 4 · Directing & Casting

Stage 4 turns the beat-sheet (Stage 1), beat-mapped audio (Stage 2), and theme preset (Stage 3) into a deterministic Remotion composition in `src/videos/<Name>.tsx` registered in `src/Root.tsx`.

## 1. Concept Divergence (mandatory on open briefs)
Never default blindly to pure kinetic typography on every video. When the visual mechanism is open:
- Pitch **2–3 genuinely different 1–2 sentence directions** ranked by potential (e.g. *3D exploded hardware / camera fly-through* vs. *live terminal footage sliced through shader lenses* vs. *kinetic typography chain reaction*).
- Each direction states ONLY the **core conveying mechanism + key action relation** (no color/font/beat-by-beat filler).
- Pick #1 (or let the user pick) before writing code.

## 2. Audio-First Grounding & Musical Escalation
- Drive cuts and kinetic impulses from `public/audio/<slug>.beats.json` (`beatToFrame`, `barToFrame`, `dropToFrame`, `onsetDecay`, `beatIntegral`).
- **Musical Energy Arc:** Explicitly call out the track's structural escalation points (snare pickups, bass drops, beat switches) so the edit visibly shifts into a higher kinetic gear when the music does rather than flattening out mid-track.
- **Rock-Still Outro (`>= 1.2s`):** Assemble the final end card as the track fades out (`--fade-out 1.0 --tail-pad 1.5`), then hold the completed lockup **100% motionless** for at least `1.2s` before a clean fade to black.

## 3. Full Creative Arsenal & Mandatory Catalog Dig
**Before writing scene code, read `docs/ARSENAL.md` and dig through the studio's indexed component & shader catalogs** so you compose with the strongest available building blocks (`@react-three/drei`, `@remotion/paths`, `@remotion/noise`, `@remotion/transitions`, `lucide-react`, 30 Paper Shaders, and 940 `remocn.dev` components) instead of reinventing weak CSS effects:
- **6 Studio Primitives (`src/primitives/`):** `Camera`, `ImpactFlash`, `DitherBg`, `DitherImage`, `Wiper`, `MorphShape`. See `PRIMITIVES.md`.
- **940 Indexed `remocn.dev` Components (`docs/remocn-index.tsv`):** Search with `pnpm catalog search <keyword>` (or grep `docs/remocn-index.tsv`) for specialized kinetic text, transitions, UI/terminal/chart props, and shader effects (e.g. `lens-zoom`, `rush-type`, `extrude-pop`, `kinetic-warp`, `stretch-in`, `inline-pill-takeover`). Pull any needed component on demand with `pnpm catalog add <name>` and re-skin it to the active theme preset.
- **30 GPU Shaders + Custom GLSL (`@paper-design/shaders-react`):** `LiquidMetal`, `FlutedGlass`, `MeshGradient`, `GrainGradient`, `GodRays`, `HalftoneCmyk`, `HalftoneDots`, `ImageDithering`, `LensDistortion`, `Metaballs`, `NeuroNoise`, `PaperTexture`, `Heatmap`, `DotOrbit`, `DotGrid`, `SmokeRing`, `GemSmoke`, `Voronoi`, `Warp`, `Water`, `Waves`, `Spiral`, `Swirl`, `ColorPanels`, `PulsingBorder`, `PerlinNoise`, `SimplexNoise`, `Dithering`, `StaticMeshGradient`, `StaticRadialGradient`, plus raw `ShaderMount` for custom GLSL fragment shaders. Always drive shader time deterministically from `useCurrentFrame()` (never wall-clock time).
- **Real 3D WebGL (`@remotion/three` + `three` + `@react-three/fiber`):** Use `<ThreeCanvas>` for true 3D camera orbits, extruded/shattering geometry, refractive/metallic meshes, and 3D product planes driven deterministically by `frame`.
- **Live Running Footage (`<OffthreadVideo>`):** Prefer real screen recordings of running software/terminals/benchmarks treated as physical props (halftoned, dithered, sliced, zoomed on beat) over static screenshots or fake mockups.
- **HARD RULE — Pure Music Only (Zero SFX Overlays):** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track (`volume={1.0}`). Let the song carry the audio cleanly. Only use `<Sfx>` if the user explicitly requests a music-free UI demo.

## 4. Verification Before Stage 5
Run `pnpm typecheck && pnpm test` before rendering.
