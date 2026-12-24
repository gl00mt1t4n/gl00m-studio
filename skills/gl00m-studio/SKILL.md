---
name: gl00m-studio
version: 1.1.0
description: End-to-end directing & production skill for gl00m-studio — a deterministic, component-driven 60fps Remotion video studio for coding agents. Supports any video format (launch drops, technical explainers, product demos, vertical shorts, voiceover essays, or standalone visual components) with first-run visual identity setup, flexible audio/voiceover/silent workflows, 940+ components + shaders + Three.js, and pixel-measured code-blind QA.
---

# gl00m-studio — Component-Driven Video Directing Pipeline

**Visual Identity (READ FIRST):** `IDENTITY.md` + any refs in `docs/identity/` *(if missing, run Stage 0 first using `IDENTITY.example.md`)*  
**Primitives Reference:** `PRIMITIVES.md`  
**Full Arsenal Index:** `docs/ARSENAL.md`  
**Default output:** `out/<slug>.mp4`

Keep the human director actively in the loop at every creative checkpoint — never run a whole video end-to-end as a black box.

## Stage Map

| Stage | Playbook | Human Gate |
|---|---|---|
| **0 · Setup & Identity** | `pnpm doctor` + `IDENTITY.example.md` → `IDENTITY.md` | *First run only:* Run `pnpm doctor` (auto-install any missing tools so the user never worries about setup), then if `IDENTITY.md` doesn't exist, ask for 1–3 visual refs or aesthetic direction and write local `IDENTITY.md` |
| **1 · Brief & Format** | [references/01-beat-sheet.md](references/01-beat-sheet.md) | **Always first:** Discuss what the video should *be and look like* (full video vs. standalone visual/component, aspect ratio, duration, audio mode: **music / voiceover / silent**) + lock beat/scene sheet |
| **2 · Audio / Speech** *(optional)* | [references/02-music-crate.md](references/02-music-crate.md) | **Music:** audition sliced `.wav`s (`crate.py`) + percussive beats (`beats.py`). **Voiceover/Vocals:** word-level sync (`lyrics.py`). **Silent / visual sandbox:** skip Stage 2 |
| **3 · Look & Palette** | [references/03-look-type.md](references/03-look-type.md) | Anchor to `IDENTITY.md`; pitch **3 palette options (A / B / C)** for the human to pick |
| **4 · Directing & Casting** | [references/04-directing-casting.md](references/04-directing-casting.md) | **Gate 1:** Direction + Palette pick → full creative freedom across arsenal (final state locked to `IDENTITY.md`) → **Gate 2:** 4-Still Styleboard check (~10s) before full render |
| **5 · Critic Triage & Render** | [references/05-critic-render.md](references/05-critic-render.md) | 720p60 preview → `scripts/time-overview.ts` → identity-aware code-blind critic → **Gate 3:** human triages critic notes → polish → **Gate 4:** 720p watch → 1080p60 master & auto-promote reusable winners |

## Global Rules
- **Discuss before fetching or coding:** Always align on what the video should be and look like in Stage 1 first. Never force music search when the user wants a voiceover, a silent demo, or a standalone visual component.
- **Identity first, palette free:** Every spawned agent reads `IDENTITY.md` (and views its visual references) first. Color palettes vary freely per video; surface, contrast, and tactile DNA stay intact.
- **Full Creative Freedom + Promote-on-Use:** Use any combination of `src/primitives/` and `docs/ARSENAL.md` freely, ensuring the final rendered state stays within `IDENTITY.md` + the active palette; promote proven winners into `src/primitives/` after shipping.
- **Show the real system, never corporate slides:** Every beat must carry real code, real diffs, real metrics, real screen recordings, or real visual proof.
- **No cheap SFX clutter over music:** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track.
- **Verify with your own eyes:** Always inspect 4-still styleboards, `time-overview.ts` contact sheets, and rendered pixels before handing a video to the user.
