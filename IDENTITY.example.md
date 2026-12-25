# Visual & Brand Identity (Template)

> **First-Run Setup:** Copy this file to `IDENTITY.md` (gitignored by default so your brand stays yours) — or let your coding agent interview you in Stage 0 and generate it automatically.
>
> **Multiple Identities (Personal / Business / School):** Need more than one look? Save separate profiles under `identities/<name>.md` (e.g. `identities/personal.md`, `identities/business.md`, `identities/school.md` — also gitignored) with matching refs in `docs/identity/<name>/`. Your agent will ask which profile to use at the start of each project, or run in **one-off mode** without locking to any saved identity.

**Visual Reference:** `docs/identity/<your_ref>.png` *(optional — drop 1–3 visual reference images in `docs/identity/` and treat them as a **materiality, contrast, and texture reference**, not a mandatory subject. The project being showcased is always the protagonist).*

---

## 1. Core Identity (Invariant Across Your Videos)

Define the surface, lighting, and typographic grammar that makes your videos unmistakably yours regardless of color palette:

- **World / Aesthetic:** *(e.g. editorial Swiss print, retro CRT terminal, clean architectural 3D, manga ink & Bayer dithering, documentary minimal, etc.)*
- **Surfaces & Materiality:**
  1. *(Primary background / texture treatment)*
  2. *(Linework, grain, glass, halftone, or flat-vector discipline)*
  3. *(Negative space & breathing room rules)*
- **Light & Contrast:** *(e.g. high-contrast chiaroscuro, soft studio daylight, dark phosphor glow)*
- **Typography & Rhythm:** *(e.g. tight grotesk display + tabular monospace metrics, crisp editorial cuts)*

---

## 2. Color Palette Freedom

Color is a **per-project variable**, never hardcoded to one scheme:
- Pitch 3 distinct palette options (A / B / C) per video and encode the chosen tokens in `src/lib/themes/<name>.ts`.
- Carry the chosen palette through every shader, 3D material, and component without leaking accidental hues.

---

## 3. Full Creative Freedom Within Your Identity (Promote-on-Use)

- Use any combination of `src/primitives/`, the 940 indexed `remocn.dev` components (`docs/remocn-index.tsv`), 30 Paper Shaders + custom GLSL `ShaderMount`, Three.js + `drei`, `@remotion/paths`, or `<OffthreadVideo>` live footage — ensuring the **final rendered state** stays within this identity.
- Once you approve a finished video, your agent automatically promotes any genuinely reusable winners into local `src/primitives/` and lists them in the wrap-up (easy veto: drop or rebuild anytime).

---

## 4. Human-in-the-Loop Directing Gates

Never run a full video end-to-end as a black box. Pause for the human director at 4 lightweight gates:
1. **Brief, Direction & Palette Pitch:** Discuss what the video should be and look like (format, aspect ratio, audio mode: music / voiceover / silent / standalone component), then pitch 2–3 directions + 3 palettes.
2. **4-Still Styleboard Check (~10s):** Render 4 hero stills before rendering all frames.
3. **Code-Blind Critic Triage:** Run `scripts/time-overview.ts` + a code-blind pixel critic, then triage defects with the human before polishing.
4. **Watch Gate & Auto-Promote:** Review the 720p60 preview → render 1080p60 master → agent auto-promotes reusable winners into local `src/primitives/` and reports what it added.
