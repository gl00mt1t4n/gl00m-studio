# Studio Primitives Reference

Canonical reference for all locked studio files, components, functions, and parameters (Pieces 0–6). Updated whenever a piece is locked or changed.

---

## Piece 0 · Studio Scaffold

- **Files:** `studio/package.json`, `studio/remotion.config.ts`, `studio/src/Root.tsx`, `studio/src/lib/theme.ts`
- **Canvas default:** `1920x1080` at `60fps`.
- **Fallback theme (`src/lib/theme.ts`):** `DEFAULT_THEME` (`gl00m.dev` `#000` / `#f5f5f5` palette + self-hosted `Geist` & `Geist Mono` variable WOFF2 in `public/fonts/`, auto-loaded in `Root.tsx`). Pure fallback — Juice-1 or individual videos override per video.
- **Commands (run from `studio/`):**
  - `pnpm typecheck` — runs `tsc --noEmit`.
  - `pnpm test` — runs pure math/contract invariant tests (`tests/invariants.test.ts`).
  - `pnpm smoke` — renders 1 verification frame per proof composition in Chrome/WebGL (`scripts/smoke.mjs`).
  - `pnpm check` — runs `typecheck`, `test`, and `smoke` end-to-end.
  - `pnpm dev` — opens Remotion Studio preview.
  - `pnpm exec remotion render <CompId> <out.mp4> --scale=0.67 --log=error` — renders a composition (use `--scale=1` for final 1080p).

---

## Piece 1 · Audio & Beat Sync

### `scripts/beats.py`
Slices an audio file (optional) and extracts `bpm`, `duration`, `beats`, `bars` (every 4th beat), `drops` (energy jumps), `onsets`, and an empty `markers` dict into `<audio>.beats.json`.

**Usage:**
```bash
uv run scripts/beats.py path/to/song.mp3 --start 42 --end 65 --out public/audio/cut.mp3 --verify
```

| Flag | Type | Default | Effect |
|---|---|---|---|
| `audio` | `Path` | required | Input audio file (`.mp3`, `.wav`, `.flac`, etc.). |
| `--start` | `float` | `None` | Slice start time in seconds. |
| `--end` | `float` | `None` | Slice end time in seconds. |
| `--fade-in` | `float` | `0.05` | Fade-in duration (s) when slicing. |
| `--fade-out` | `float` | `0.40` | Fade-out duration (s) when slicing. |
| `--out` | `Path` | `<stem>.clip<ext>` | Output path for the sliced audio. |
| `--bpm-hint` | `float` | `None` | Starting BPM prior for `librosa.beat.beat_track`. |
| `--max-drops` | `int` | `5` | Maximum number of energy drops to record. |
| `--verify` | flag | `false` | Writes `<audio>.verify.wav` with audible clicks on beats and low pings on drops. |

### `scripts/crate.py` (Audio-First Music Picker & Audition Crate)
Downloads candidate tracks via `yt-dlp` (skipping age-gated videos automatically), slices exact audition windows into gitignored `studio/crate/audition/` with clean fades, generates a zero-server `index.html` player + `manifest.json`, plays clips in terminal via `ffplay`, and promotes the winner into `public/audio/` with `beats.py --verify` (auto-wiping unchosen audition files—no persistent audio database).

```bash
uv run scripts/crate.py fetch "Daft Punk Technologic Provided to YouTube" --id technologic --artist "Daft Punk" --title "Technologic" --start 14 --end 30 --bpm 128 --vibe "robotic electro" --lyric "..." --tie "..."
uv run scripts/crate.py play all        # or: xdg-open crate/audition/index.html
uv run scripts/crate.py pick technologic --out studio_drop
uv run scripts/crate.py clean
```

### `src/lib/beats.ts`
Deterministic Remotion helpers that convert a `BeatMap` JSON object into frame numbers, beat pulses, or cumulative beat energy.

| Function | Signature | What it returns / how parameters change it |
|---|---|---|
| `secToFrame` | `(sec, fps) => number` | Rounds seconds to a frame index. |
| `beatToFrame` | `(data, index, fps) => number` | Frame of `data.beats[index]` (clamped to valid range). |
| `barToFrame` | `(data, index, fps) => number` | Frame of `data.bars[index]` (clamped). |
| `dropToFrame` | `(data, index, fps) => number` | Frame of `data.drops[index]` (clamped). |
| `markerToFrame` | `(data, name, fps, fallbackSec = 0) => number` | Frame of hand-tuned `data.markers[name]` or `fallbackSec`. |
| `pulseDecay` | `(times, frame, fps, halfLifeFrames = 5) => number` | `0..1` value that spikes to `1` on each timestamp and decays exponentially. Larger `halfLifeFrames` = slower tail. |
| `beatDecay` | `(data, frame, fps, halfLifeFrames = 5) => number` | `pulseDecay` over `data.beats`. |
| `onsetDecay` | `(data, frame, fps, halfLifeFrames = 3) => number` | `pulseDecay` over `data.onsets` (snappier default tail). |
| `pulseIntegral` | `(times, frame, fps, halfLifeFrames = 6) => number` | Monotonically increasing integral of exponential pulses from `t=0` to `frame`. Never moves backward; used for forward-only shader surges. Larger `halfLifeFrames` = longer surge per beat. |
| `beatIntegral` | `(data, frame, fps, halfLifeFrames = 6) => number` | `pulseIntegral` over `data.beats`. |
| `onsetIntegral` | `(data, frame, fps, halfLifeFrames = 4) => number` | `pulseIntegral` over `data.onsets`. |

---

## Piece 2 · Camera (`src/primitives/Camera.tsx`)

Deterministic 2D/2.5D virtual camera wrapper over any Remotion scene. Supports keyframed pan/zoom/rotate/tilt, anime hit-stops, micro-shake, zoom punch, ambient drift, and velocity motion blur.

- **Proof composition:** `CameraProof` (`pnpm render src/index.ts CameraProof out/camera_proof.mp4`)

![Camera proof frames](docs/previews/piece2_camera.png)

### `Camera` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `keyframes` | `CameraKeyframe[]` | required | Ordered camera poses `{ frame, x?, y?, zoom?, rotate?, tiltX?, tiltY?, ease? }`. Omitted fields inherit from the previous keyframe. |
| `hitStops` | `CameraHitStop[]` | `[]` | `{ atFrame, durationInFrames }[]`. Freezes the camera pose during the stop, then smoothly catches up to the next keyframe with zero teleport or beat drift. |
| `shake` | `number` (`0..1`) | `0` | Seeded per-frame micro-shake intensity (suppressed during `hitStops`). |
| `shakePx` | `number` | `10` | Max X/Y shake translation in px when `shake=1`. |
| `shakeDeg` | `number` | `0.6` | Max rotational shake in degrees when `shake=1`. |
| `punch` | `number` (`0..1`) | `0` | Instant zoom-punch multiplier (typically driven by `beatDecay`). |
| `punchZoom` | `number` | `0.06` | Extra scale added when `punch=1` (`0.06` = +6% zoom). |
| `drift` | `number` (`0..1`) | `0` | Slow sinusoidal handheld breathing on X, Y, and rotation. |
| `motionBlur` | `number` (`0..1`) | `0` | Velocity-proportional CSS blur during fast moves (deadzone below 8 px/frame keeps slow glides sharp). |
| `maxBlurPx` | `number` | `8` | Max blur radius in px at high speed when `motionBlur=1`. |
| `perspective` | `number` | `1200` | CSS perspective distance in px when `tiltX` or `tiltY` is non-zero. |
| `backgroundColor` | `string` | `"transparent"` | Backdrop color behind the transformed canvas. |

### `CameraEase` Values (set on destination keyframe)
- `"smooth"` — cubic ease-in-out glide (default).
- `"whip"` — `bezier(0.85, 0, 0.15, 1)` speed-ramp (slow start, fast middle, soft settle).
- `"snap"` — spring settle (`damping: 14, stiffness: 220, mass: 0.8`).
- `"heavy"` — exponential ease-out slam.
- `"linear"` — constant velocity.

---

## Piece 3 · ImpactFlash (`src/primitives/ImpactFlash.tsx`)

Short frame-accurate impact hits: color/exposure overlays, scene-splitting distortions, cinema shutter closes, multi-plate sakuga morphs, and optional synced micro-SFX.

- **Proof composition:** `ImpactProof` (`pnpm render src/index.ts ImpactProof out/impact_proof.mp4`)

![All 9 ImpactFlash modes (left-to-right, top-to-bottom: invert, blackout, whiteout, impactCut, stutter, slice, echoSplit, shutter, morph)](docs/previews/piece3_impact_modes.png)

### Modes (`mode`) & Default Durations

| `mode` | Default frames | Visual behavior |
|---|---|---|
| `"invert"` | `4` | Full-frame negative flash (`mixBlendMode: "difference"`). |
| `"blackout"` | `5` | Solid black frame hold. |
| `"whiteout"` | `6` | Hard white spike on frame 0 with exponential burn-down. |
| `"impactCut"` | `6` | 3f blackout → 2f invert → 1f subtle white release. |
| `"stutter"` | `6` | 2f invert → 2f clear → 2f invert double-tap. |
| `"slice"` | `5` | Cleaves `children` into 3 horizontal bands that slide apart and snap back, with razor seam lines on frames 0–1. Requires `children`. |
| `"echoSplit"` | `5` | Duplicates `children` into left/right ghost echoes that collapse back in. Requires `children`. |
| `"shutter"` | `6` | Top/bottom (or left/right) black cinema bars slam shut and reopen. |
| `"morph"` | auto | Optional 1f `leadIn` flash followed by ordered image plates (`src` or `frames`) held on-2s (`holdFramesPerPlate`) with a slight scale kick. |

### `ImpactFlash` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `atFrame` | `number` | required | Exact frame when the impact begins. |
| `durationInFrames` | `number` | per-mode | Overrides total hit length in frames. |
| `mode` | `ImpactMode` | `"invert"` | Selects the impact effect from the table above. |
| `intensity` | `number` (`0..1`) | `1` | Scales opacity and displacement strength. |
| `children` | `ReactNode` | `undefined` | Scene to wrap (required for `slice` and `echoSplit`). |
| `slicePx` | `number` | `44` | Max horizontal band shift in px for `slice`. |
| `sliceSeams` | `[number, number]` | `[44, 56]` | Vertical cut positions (%) for `slice`. |
| `echoPx` | `number` | `28` | Max left/right ghost offset in px for `echoSplit`. |
| `chromatic` | `boolean` | `false` | `false` = monochrome ink ghosts; `true` = red/cyan chromatic split. |
| `shutterAxis` | `"vertical" \| "horizontal"` | `"vertical"` | Direction the `shutter` bars close from. |
| `src` | `string` | `undefined` | Single plate path (relative to `public/` or URL) for `morph`. |
| `frames` | `string[]` | `undefined` | Ordered list of plate paths for multi-frame `morph`. |
| `holdFramesPerPlate` | `number` | `2` | Timeline frames each `morph` plate holds. |
| `leadIn` | `"invert" \| "blackout" \| "none"` | `"invert"` | 1-frame anticipation flash right before `morph` plates. |
| `blendMode` | `"normal" \| "screen" \| "difference" \| "lighten"` | `"normal"` | CSS blend mode for `morph` plates. |
| `scaleKickEnd` | `number` | `1.02` | Ending scale across the `morph` sequence (`1.0` = no zoom). |
| `sfx` | `string` | `undefined` | Optional audio file path relative to `public/` triggered at `atFrame`. |
| `sfxVolume` | `number` (`0..1`) | `0.7` | Volume of `sfx`. |

---

## Piece 4 · Dither & Wiper

### 4A · `DitherBg` (`src/primitives/DitherBg.tsx`)
Deterministic WebGL monochrome shader background powered by `@paper-design/shaders-react`. Driven purely by `useCurrentFrame()` (`speed={0}`), with seeded variation and beat-reactive sliders.

- **Proof compositions:**
  - `DitherProof` (12 presets) — `pnpm render src/index.ts DitherProof out/dither_proof.mp4`
  - `DitherPulseProof` (beat-reactive modes) — `pnpm render src/index.ts DitherPulseProof out/dither_pulse_proof.mp4`

![All 12 DitherBg presets (row 1: bayerWarp, bayerSimplex, bayerSwirl, bayerRipple; row 2: bayerSphere, bayerWave, bayerDots, neuroInk; row 3: grainNoir, godRays, smokeRing, dotGrid)](docs/previews/piece4a_dither_bg.png)

#### Presets (`preset`)
- **Ordered 1-bit Bayer (7):** `"bayerWarp"` (default), `"bayerSimplex"`, `"bayerSwirl"`, `"bayerRipple"`, `"bayerSphere"`, `"bayerWave"`, `"bayerDots"`
- **Atmospheric / Geometric (5):** `"neuroInk"`, `"grainNoir"`, `"godRays"`, `"smokeRing"`, `"dotGrid"`

#### `DitherBg` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `preset` | `DitherPreset` | `"bayerWarp"` | Selects one of the 12 shader surfaces. |
| `seed` | `number \| string` | `0` | Deterministic hash that shifts starting time, rotation, and UV offset so surfaces look distinct across videos. `0` / `""` disables offset. |
| `motionSpeed` | `number` | `0.6` | Base animation speed multiplier (`0` = static surface). |
| `timeOffsetMs` | `number` | `0` | Explicit shader time offset in ms (adds on top of `seed`). |
| `pulse` | `number` (`0..1`) | `0` | Instantaneous beat pulse (from `beatDecay` / `onsetDecay`) for `particles`, `glow`, and `zoom`. |
| `pulseIntegral` | `number` | `0` | Monotonic beat energy (from `beatIntegral`) for forward-only `surge` kicks. |
| `pulseMode` | `"surge" \| "particles" \| "glow" \| "zoom" \| "surge+particles" \| "surge+glow"` | `"surge"` | Which shader properties react to beats. |
| `surgeMs` | `number` | `2400` | Forward shader time (ms) added per unit of `pulseIntegral` in `surge` modes. |
| `particlePunch` | `number` | `3.0` | Extra pixel/dot size added at `pulse=1` in `particles` modes. |
| `glowPunch` | `number` | `0.45` | Extra foreground brightness/bloom added at `pulse=1` in `glow` modes. |
| `zoomPunch` | `number` | `0.06` | Extra scale added at `pulse=1` in `zoom` mode. |
| `colorBack` | `string` | `"#060606"` | Dark background hex color. |
| `colorFront` | `string` | per-preset | Overrides foreground ink/dither hex color. |
| `size` | `number` | per-preset | Overrides Bayer pixel size or `dotGrid` dot size in px. |
| `scale` | `number` | `1.0` | Pattern zoom multiplier. |
| `shape` | `DitheringShape` | per-preset | Overrides underlying shape for Bayer presets. |
| `ditherType` | `"2x2" \| "4x4" \| "8x8" \| "random"` | per-preset | Overrides Bayer matrix size. |
| `opacity` | `number` (`0..1`) | `1` | Overall layer opacity. |
| `vignette` | `number` (`0..1`) | `0.45` | Radial dark edge vignette strength (`0` = none). |

---

### 4B · `DitherImage` (`src/primitives/DitherImage.tsx`)
Applies real WebGL 1-bit Bayer dithering or manga halftone screentone to any image (`public/` path or URL). Preloads the image via `delayRender()` so frame 0 is guaranteed ready. Locked static by default (`resolve = 0`).

- **Proof composition:** `DitherWiperProof` (`pnpm render src/index.ts DitherWiperProof out/dither_wiper_proof.mp4`)

![DitherImage + Wiper proof (stepped resolve, horizontal Bayer wipe, diagonal halftone wipe)](docs/previews/piece4bc_dither_wiper.png)

#### `DitherImage` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `src` | `string` | required | Image path relative to `public/` or `http(s):`/`data:` URL. |
| `mode` | `"bayer" \| "halftone"` | `"bayer"` | `"bayer"` = 1-bit ordered Bayer pixels; `"halftone"` = manga dot screentone. |
| `fit` | `"cover" \| "contain"` | `"cover"` | How the image fits the frame. |
| `colorBack` | `string` | `"#060606"` | Background color when `originalColors` is `false`. |
| `colorFront` | `string` | `"#F0F0EA"` | Foreground ink/dot color when `originalColors` is `false`. |
| `colorHighlight` | `string` | `colorFront` | Optional 3rd highlight color for `bayer` mode. |
| `originalColors` | `boolean` | `false` | `false` = monochrome ink palette; `true` = dithered original image colors. |
| `inverted` | `boolean` | `false` | Inverts source luminance. In `halftone` mode: `false` = light-paper manga print, `true` = dark-noir ink. |
| `scale` | `number` | `1` | Image zoom multiplier. |
| `ditherType` | `"2x2" \| "4x4" \| "8x8" \| "random"` | `"4x4"` | Bayer matrix type (`bayer` mode). |
| `size` | `number` | `2.5` | Target Bayer pixel size in px (`bayer` mode). |
| `colorSteps` | `number` (`1..7`) | `2` | Color quantization levels (`2` = crisp 1-bit) (`bayer` mode). |
| `resolve` | `number` (`-1..1`) | `0` | Dither resolve knob (`bayer` mode). `0` = locked static at `size`. Positive `0..1` resolves coarse (`size + resolve * 10`) → crisp (`size`). Negative `-1..0` resolves crisp → coarse. |
| `resolveSteps` | `number` | `0` | `0` = smooth cubic ease; `>= 2` = discrete stepped snaps (e.g. `4` snaps cleanly on beats with no continuous shimmer). |
| `resolveFrames` | `number` | `36` | Duration of the resolve in frames (`36` = 0.6s at 60fps). |
| `resolveDelay` | `number` | `0` | Frames to hold before the resolve begins. |
| `halftoneType` | `HalftoneType` | `"classic"` | Dot pattern style (`halftone` mode). |
| `halftoneGrid` | `"square" \| "hex"` | `"hex"` | Dot grid geometry (`halftone` mode). |
| `halftoneSize` | `number` (`0.01..1`) | `0.18` | Cell size relative to image box (`halftone` mode). Smaller = finer dots. |
| `radius` | `number` (`0..2`) | `1.15` | Max dot radius relative to cell (`halftone` mode). |
| `contrast` | `number` (`0..1`) | `0.55` | Source image contrast before dot sampling (`halftone` mode). |
| `grainOverlay` | `number` (`0..1`) | `0.15` | Print paper grain strength (`halftone` mode). |

---

### 4C · `Wiper` (`src/primitives/Wiper.tsx`)
Deterministic clip-path split-screen reveal between a `before` layer and an `after` layer, with an optional glowing hairline divider and corner labels.

- **Proof composition:** `DitherWiperProof` (see preview strip above)

#### `Wiper` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `before` | `ReactNode` | required | Base layer visible when `progress = 0`. |
| `after` | `ReactNode` | required | Revealed layer uncovered as `progress` goes `0 → 1`. |
| `progress` | `number` (`0..1`) | required | Sweep position (`0` = 100% `before`, `1` = 100% `after`). |
| `axis` | `"horizontal" \| "vertical" \| "diagonal"` | `"horizontal"` | Sweep direction: left→right, top→bottom, or slanted razor cut. |
| `diagonalSkewPct` | `number` | `14` | Horizontal slant offset (%) when `axis="diagonal"`. Larger = steeper angle. |
| `showDivider` | `boolean` | `true` | Draws a glowing 2.5px hairline along the wipe edge while `0 < progress < 1`. |
| `dividerColor` | `string` | `"#F4F4F0"` | Hairline divider stroke color. |
| `beforeLabel` | `string` | `undefined` | Optional bottom-right tag for the `before` side (hides when `progress >= 0.92`). |
| `afterLabel` | `string` | `undefined` | Optional bottom-left tag for the `after` side (shows when `progress > 0.08`). |

---

## Piece 5 · Shape Morphing (`flubber`)

### `src/primitives/MorphShape.tsx`
Deterministic SVG vector shape morphing powered by `flubber`. Automatically dispatches 1→1 morph (`interpolate`), 1→N split (`separate`), N→1 fuse (`combine`), or N→N morph (`interpolateAll`) based on whether `from`/`to` are strings or string arrays. Snaps resting endpoints (`progress <= 0.001` or `>= 0.999`) to exact original paths so split/combine never show 1px SVG sub-polygon seams.

- **Proof composition:** `MorphProof` (`pnpm render src/index.ts MorphProof out/morph_proof.mp4`)

![MorphShape proof (1->1 geometric chain, 1->4 monolith split, 4->1 shard combine)](docs/previews/piece5_morph.png)

#### `MorphShape` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `from` | `string \| string[]` | required | Starting SVG path string(s) (`d="..."`). |
| `to` | `string \| string[]` | required | Target SVG path string(s). Passing `string` → `string[]` runs `separate`; `string[]` → `string` runs `combine`. |
| `progress` | `number` (`0..1`) | required | Morph position (`0` = exact `from`, `1` = exact `to`). |
| `maxSegmentLength` | `number` | `4` | Flubber polygon resampling step. Smaller = smoother curves; larger = sharper geometric facets. |
| `viewBox` | `string` | `"0 0 1000 1000"` | SVG coordinate space matching the path coordinates. |
| `width` | `number \| string` | `"100%"` | Rendered `<svg>` width. |
| `height` | `number \| string` | `"100%"` | Rendered `<svg>` height. |
| `fill` | `string` | `"#F4F4F0"` | Shape fill color (use `"none"` for wireframe outlines). |
| `stroke` | `string` | `"none"` | Outline stroke color. |
| `strokeWidth` | `number` | `0` | Outline thickness in `viewBox` units. |
| `strokeLinejoin` | `"miter" \| "round" \| "bevel"` | `"round"` | Corner join style when `strokeWidth > 0`. |
| `opacity` | `number` (`0..1`) | `1` | Overall SVG opacity. |
| `style` | `CSSProperties` | `undefined` | Optional inline styles on the outer `<svg>`. |

### `src/lib/shapes.ts`
Pure SVG closed-path generators (`M ... Z`) so scenes can build common geometric shapes without writing raw SVG path math.

| Function | Signature | What it returns |
|---|---|---|
| `rectPath` | `(cx, cy, w, h, rx = 0) => string` | Centered rectangle, rounded rect, or pill (`rx = min(w, h) / 2`). |
| `circlePath` | `(cx, cy, r) => string` | Centered circle of radius `r`. |
| `polygonPath` | `(cx, cy, r, sides, rotationDeg = -90) => string` | Regular N-sided polygon (`3` triangle, `4` diamond, `6` hexagon, `8` octagon). |
| `starPath` | `(cx, cy, outerR, innerR, points = 4, rotationDeg = -90) => string` | Alternating outer/inner star or sparkle. |
| `plusPath` | `(cx, cy, size, thickness) => string` | Centered Swiss cross / plus. |

---

## Piece 6 · Micro-SFX (`src/primitives/Sfx.tsx`)

Deterministic frame-locked audio cue wrapper over Remotion's `<Sequence>` + `<Audio>`. Supports custom local foley via `src` (primary workflow — drop any `.wav`/`.mp3` into `public/sfx/`) or dry utility fallbacks via `name` (`whoosh`, `uiSwitch`, `mouseClick`, `shutterModern`, `shutterOld`, `pageTurn` cached locally in `public/sfx/`).

- **Proof composition:** `SfxProof` (`pnpm render src/index.ts SfxProof out/sfx_proof.mp4`)

### `Sfx` Props

| Prop | Type | Default | What changing it does |
|---|---|---|---|
| `atFrame` | `number` | required | Exact timeline frame when the sound fires. |
| `src` | `string` | `undefined` | Custom audio path relative to `public/` (e.g. `"sfx/sub_hit.wav"`) or URL. Takes precedence over `name`. |
| `name` | `"whoosh" \| "uiSwitch" \| "mouseClick" \| "shutterModern" \| "shutterOld" \| "pageTurn"` | `undefined` | Built-in cached dry utility fallback sound. |
| `volume` | `number` (`0..1`) | `0.65` | Playback volume (mix low, e.g. `0.15–0.30`, under a music bed). |
| `playbackRate` | `number` | `1` | Speed/pitch multiplier (e.g. `0.85–1.15` for organic variation across consecutive hits). |
| `startFrom` | `number` | `0` | Trim offset in frames from the start of the clip. |
| `durationInFrames` | `number` | `undefined` | Optional maximum playback duration in frames. |
