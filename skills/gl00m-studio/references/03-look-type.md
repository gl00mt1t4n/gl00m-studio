# Stage 3 · Look, Type & Reusable Theme Presets

Every visual look lives as a typed preset in `src/lib/themes/<name>.ts` (`src/lib/theme.ts` with `#000` + self-hosted `Geist` is the built-in default; `src/lib/themes/studio_noir.ts` is an editorial ink/paper/vermilion preset).

## Paths to a Theme
1. **Reuse a saved preset (default, $0):** Start from `src/lib/themes/studio_noir.ts` or `src/lib/theme.ts`.
2. **Extract tokens from a reference site (`designlang`, $0):** Pull real typography, contrast-checked color palettes, and spacing tokens from an editorial reference and encode them in `src/lib/themes/<name>.ts`.
3. **Generate a fresh direction (optional):** Generate a single static HTML/PNG art-direction plate, verify legibility at 1920×1080, and distill its exact tokens into `src/lib/themes/<name>.ts` so one preset powers many videos.

## Legibility & Palette Guardrails
- **Strict palette discipline:** Never leak unapproved hues (e.g. cyan/purple from CSS `invert()` on an accent color) outside the active theme tokens.
- **Quiet the background, never box the text:** If text over an active `DitherBg` shader needs more contrast, darken `colorFront` instead of slapping opaque boxes behind typography.
