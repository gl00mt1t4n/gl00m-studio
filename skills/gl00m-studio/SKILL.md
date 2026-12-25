---
name: gl00m-studio
version: 1.2.0
description: End-to-end directing & production skill for gl00m-studio — a deterministic, component-driven 60fps Remotion visual & video studio for coding agents. Supports any video or still (launch drops, technical explainers, product demos, vertical shorts, voiceover essays, posters, ads, OG cards, or standalone components) with single or multi-profile visual identities (personal/business/school), flexible audio/voiceover/silent workflows, 940+ components + shaders + Three.js, and pixel-measured code-blind QA.
---

# gl00m-studio — Component-Driven Video Directing Pipeline

**Visual Identity (READ FIRST):** `IDENTITY.md` or `identities/<profile>.md` + any refs in `docs/identity/` *(if missing, run Stage 0 first using `IDENTITY.example.md`)*  
**Primitives Reference:** `PRIMITIVES.md`  
**Full Arsenal Index:** `docs/ARSENAL.md`  
**Default master output:** `~/Videos/gl00m-studio-out/<slug>.mp4` *(working previews/stills/overviews live temporarily in `out/` and are wiped after master ships)*

Keep the human director actively in the loop at every creative checkpoint — never run a whole video or visual build end-to-end as a black box.

## Top-Level Role: `designer` Subagent (Mandatory Delegation)

Whenever this skill is invoked — whether for a video, still, website redesign, UI skin, deck, or standalone visual — **all creative direction AND visual/motion code implementation MUST be delegated to the `designer` subagent (`agent: "designer"`, defined in `~/.omp/agent/agents/designer.md`)**:
- **Orchestrator = middleman only:** The calling agent does **not** pitch directions, pick palettes, or write visual/design code itself. It spawns `agent: "designer"` to run the creative pipeline end-to-end, relays the `designer`'s Gate 1/2/5 pitches and previews to the human, and passes the human's decisions straight back to the `designer`.
- **Swap models in one place:** Update the `model:` field in `~/.omp/agent/agents/designer.md` whenever a stronger taste model arrives; never hardcode model IDs inside this skill.
- **Hard stop on Gate 1 (even outside Remotion):** For websites, UI skins, or any non-video visual work, `designer` **must** stop after pitching 2–3 genuinely distinct directions + 3 palettes (`A / B / C`) and wait for human approval before writing a single line of code.

## Stage Map

| Stage | Playbook | Human Gate |
|---|---|---|
| **0 · Setup & Identity** | `pnpm doctor` + `IDENTITY.example.md` → `IDENTITY.md` or `identities/<name>.md` | Run `pnpm doctor` on fresh machines; if multiple `identities/*.md` exist, pick profile (e.g. `personal`, `business`, `school`, or one-off); if none exist, interview user & write local identity file |
| **1 · Brief & Format** | [references/01-beat-sheet.md](references/01-beat-sheet.md) | **Always first:** Discuss what the piece should *be and look like* (**full video**, **still / poster / ad**, or **standalone component**, resolution/ratio, duration, audio mode: **music / voiceover / silent**) + lock brief |
| **2 · Audio / Speech** *(optional)* | [references/02-music-crate.md](references/02-music-crate.md) | **Music:** `crate.py` + `beats.py`. **Voiceover/Vocals:** `lyrics.py`. **Stills, silent demos & visual sandboxes:** skip Stage 2 |
| **3 · Look & Palette** | [references/03-look-type.md](references/03-look-type.md) | Anchor to active identity (or one-off brief); pitch **3 palette options (A / B / C)** for the human to pick |
| **4 · Directing & Casting** | [references/04-directing-casting.md](references/04-directing-casting.md) | **Gate 1:** Direction + Palette pick → full creative freedom across arsenal → **Gate 2:** 4-Still Styleboard (video) or 1st draft PNG (still/poster) |
| **5 · Critic Triage & Render** | [references/05-critic-render.md](references/05-critic-render.md) | **Video:** 720p60 → `time-overview.ts` → code-blind critic → triage → 1080p60. **Still/Poster:** `remotion still` PNG → code-blind critic → triage → final high-res PNG. Auto-promote reusable winners (skip in one-off mode) |

## Global Rules
- **Discuss before fetching or coding:** Always align on what the video should be and look like in Stage 1 first. Never force music search when the user wants a voiceover, a silent demo, or a standalone visual component.
- **Identity first, palette free:** Every spawned agent reads `IDENTITY.md` (and views its visual references) first. Color palettes vary freely per video; surface, contrast, and tactile DNA stay intact.
- **Full Creative Freedom + Promote-on-Use:** Use any combination of `src/primitives/` and `docs/ARSENAL.md` freely, ensuring the final rendered state stays within `IDENTITY.md` + the active palette; promote proven winners into `src/primitives/` after shipping.
- **Show the real system, never corporate slides:** Every beat must carry real code, real diffs, real metrics, real screen recordings, or real visual proof.
- **No cheap SFX clutter over music:** Never stack `<Sfx>` clicks, whooshes, or foley WAVs on top of a produced music track.
- **Verify with your own eyes:** Always inspect 4-still styleboards, `time-overview.ts` contact sheets, and rendered pixels before handing a video to the user.
