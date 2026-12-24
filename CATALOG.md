# Tweet-Craft Studio — Canonical Catalog & Director Workflow

Lean, deterministic, high-taste motion-graphics stack for Remotion. Every tool here has **one clear job** and is **100% deterministic under `useCurrentFrame()`** (no wall-clock `requestAnimationFrame` jitter).

## 1. The 6-Layer Studio Catalog

| Layer | Tool / Package | Job | Deterministic Rule |
|---|---|---|---|
| **Taste & Art Direction** | `juice` MCP (`https://api.tryjuice.ai/mcp`) + `juice` skill | Sets editorial typography, color/value hierarchy, proportions, negative space & keyframe art direction **before** coding. | Port Juice's HTML/CSS design system 1:1 into Remotion scenes; never revert to generic monospace boxes. |
| **Remotion Craft Rules** | `remotion-best-practices` skill (`~/.omp/agent/skills/remotion-best-practices`) | Remotion timing, springs, transitions, assets, audio, and rendering craft. | Always `useCurrentFrame()` + `interpolate()` / `spring()`. Never CSS transitions/animations. |
| **Shaders & Surfaces** | `@paper-design/shaders-react` + `remocn` MCP (`https://remocn.dev/mcp`) | Real WebGL 1-bit dithering (`<Dithering />`, `<ImageDithering />`), `<HalftoneDots />`, `<NeuroNoise />`, `<GrainGradient />`, shader dissolves. | Always set `speed={0}` and drive `frame={(frame / fps) * 1000}` from `useCurrentFrame()` (+ `delayRender()` when needed). |
| **Shape Morphing** | `flubber` (`flubber` + `@types/flubber`) | True deterministic SVG-to-SVG shape morphing (`interpolate(pathA, pathB)(t)`). | Drive `t` directly from `interpolate(frame, ...)`. |
| **Camera & Beat Sync** | `scripts/beats.py` → `src/lib/beats.ts` + `src/primitives/Camera.tsx` | Beat/bar/drop timing, whip-pans, velocity motion blur, 2.5D tilt, ambient drift, zoom punch, seamless `hitStops`, `<OffthreadVideo>` for real project captures. | Primitives are dumb building blocks—never hardcode choreography inside primitives. |
| **Micro-SFX & Foley** | `@remotion/sfx` (`src/primitives/Sfx.tsx`) + on-demand CC0 registries (`SoundCN`, `SoundKit`, `SFX Kit`) | Frame-locked CC0 `-3 dB` micro-SFX (`whip`, `whoosh`, `uiSwitch`, `mouseClick`, `shutterModern`, `shutterOld`, `pageTurn`, `ding`, `dramaticBoomer`) plus custom `public/sfx/` overrides. | Trigger via `<Sfx atFrame={...} />` or `ImpactFlash` `sfx` prop; pull extra sounds on demand instead of hoarding unused WAVs. |
| **On-Demand Heavyweight** | `matter-js` (pre-stepped 2D physics), `@remotion/three` (3D/GLSL), `Manim` (3B1B math `.mp4`), `rembg` (cutouts) | Install/invoke **only** when a specific video concept genuinely needs it. | Keep `studio/package.json` lean by default. |

## 2. Upgraded Video Workflow (No Blind One-Shotting)

1. **Brief & Storyboard First (Zero Code):**
   - Lock the **subject, visual metaphor, and beat-by-beat Shot List** against `beats.json`.
   - Every visual hit/transition MUST have **buildup → motivated action → consequence (`A → IMPACT → B`)**. Never fire an effect with nothing to act on.
2. **Art Direction via Juice-1 MCP:**
   - Send a tight brief to `juice` (`create_generation`) to lock the **hero keyframe look** (typefaces, scale contrast, spacing, palette, graphic motif).
3. **Deterministic Assembly (Remotion + `remocn` + Paper Shaders + `flubber`):**
   - Port Juice's design system into Remotion scenes.
   - Layer deterministic WebGL shaders (`speed={0}`, `frame={ms}`) for surface/texture/dissolves and `Camera` + `beats.ts` for rhythm.
   - Render with `--log=error` to avoid noisy fake-ETA spam during headless Chrome cold-start.
4. **Watch & Critique Loop:**
   - Inspect rendered stills/video, critique pacing/readability/taste, and dial concrete sliders before finalizing.
