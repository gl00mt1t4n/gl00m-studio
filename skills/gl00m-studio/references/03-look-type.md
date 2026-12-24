# Stage 3 · Visual Identity & Per-Video Palette Options

## 1. Visual Identity Is Invariant (`IDENTITY.md`)
Before choosing colors, **read `IDENTITY.md` and view any reference images it cites in `docs/identity/`**. *(If `IDENTITY.md` doesn't exist yet, run Stage 0 first using `IDENTITY.example.md`.)*
- Visual identity = **surface materiality, lighting/contrast, texture grammar, and typographic discipline** — treat reference images as materiality/contrast references, not mandatory literal subjects.
- Color palette = **free per-project variable** tailored to the video's mood.

## 2. Human Gate · Pitch 3 Palette Options (A / B / C)
Never silently pick a color scheme for the human director. Propose **3 distinct palette options** tailored to the project's mood (e.g., Option A: stark monochrome ink + paper; Option B: dark obsidian + warm accent; Option C: deep slate + cool electric accent), and wait for the human's pick (or hybrid) before coding.

Encode the chosen palette as typed tokens in `src/lib/themes/<name>.ts` (reusing `src/lib/theme.ts` or any existing local theme when applicable).

## 3. Legibility & Palette Guardrails
- **Strict active-palette discipline:** Once a palette is chosen for a video, keep every shader, 3D material, and reskinned component inside those tokens (never leak accidental hues from CSS `invert()`).
- **Quiet the background, never box the text:** If text over an active shader or footage needs more contrast, adjust background luminance/contrast instead of slapping opaque boxes behind typography.
