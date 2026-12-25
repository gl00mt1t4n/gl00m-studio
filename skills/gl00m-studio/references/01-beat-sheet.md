# Stage 1 · Creative Brief, Format & Beat-Sheet

**Always start here before touching audio, themes, or code.** Talk through what the user actually wants to make so the pipeline adapts to the video — not the other way around.

## 1. Discuss Scope, Look & Format First
Before proposing songs or writing scripts, clarify:
1. **What are we making?**
   - **Full video** (launch drop, technical explainer, product walkthrough, changelog, vertical short, video essay),
   - **One-time still / graphic** (poster, ad, social graphic, OG card, slide, banner — rendered as a crisp PNG via `remotion still`), **or**
   - **Standalone visual / component experiment**?
2. **What should it look and feel like?**
   - Active identity (`IDENTITY.md`, a named `identities/<profile>.md` like `personal` / `business` / `school`, or a fresh **one-off** with no saved identity), dimensions/aspect ratio (`1920×1080`, `1080×1920`, `1080×1080`, `1200×630` OG card, `2400×3600` print poster, `1500×500` banner, etc.), and duration (`1` frame for stills, or `5–90s` for videos).
3. **Audio mode (flexible — never force music):**
   - **Music-driven** → proceed to Stage 2 (`crate.py` / `beats.py` + optional `lyrics.py`).
   - **Voiceover / AI TTS** (recorded or generated narration, with or without a quiet music bed) → align scenes & captions to spoken words via `scripts/lyrics.py` in Stage 2.
   - **Silent / Still / Visual-only** (posters, ads, OG cards, README embeds, mute loops, component prototypes) → **skip Stage 2**.

## 2. Ground Every Beat in Real Artifacts
- **Dig through the source first:** For project/product videos, inspect the real repository, source files, `git log`, benchmarks, tests, and live screenshots or screen recordings. Every claim, number, code snippet, and visual prop must come from real verified artifacts — never invent details from a one-line prompt.
- **1-sentence thesis:** State the single undeniable technical hook or visual claim.
- **Proof per beat (zero filler):** Every scene/beat should carry real code, real terminal/UI footage, real metrics, or a clear visual mechanism. Never write empty keynote filler.

## 3. Lock the Scene / Beat-Sheet
- **Short drops (`12–20s`):** 4–6 tight beats — Hook (`0–3s`) → Mechanism & Escalation → Crisp rock-still Closer (`>= 1.2s`).
- **Explainers / Demos (`30–90s`):** Clear chapter structure with breathing room for code/UI legibility and spoken pacing.
- **Standalone visual / component test:** Single focused scene spec (what motion, shader, or interaction we're proving).
