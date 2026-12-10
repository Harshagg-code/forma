# FORMA — Progress

Last updated: 2026-12-10. Stages 0–3 complete. `npm run build` passes.

## Done
- **Stage 0 — Setup:** Vite + React + R3F/Drei scaffold, `base: './'`, CLAUDE.md rules.
- **Stage 1 — State + landing:** context/reducer, fade transitions, landing screen with sculpture.
- **Stage 2 — Showroom:** curved room, ad panels, pedestals, Scanning Cradle, teaser products, shared materials.
- **Stage 3 — Scenes 1–2:**
  - Camera system: `src/scenes/cameraShots.js` (named shots: entrance, settle, scan, hero) + `CameraRig.jsx` (eased moves, mouse parallax at every shot). Add shots to the table for later scenes.
  - Scene 1: glide into the room, floating "Begin your Face Fit analysis" prompt, ~4s scan (rings brighten, light band, measurement lines, push-in), glass result panel (68 + four metric bars), then "Design your ideal" (camera move, no fade).
  - Scene 2: hero shot, Refined 82 / Elevated 91 / Signature 98 options, selection changes the placeholder bust (`FaceBust.jsx`), "Confirm design" → scene 3 with fade.
  - State: `scanPhase` (`idle | scanning | done`), `startScan` / `finishScan`.
  - All scene 1–2 copy lives in `src/content/copy.js`.

## Verified (headless Chrome, real-time, via CDP click-through)
Landing → Enter → glide → prompt → scan → result (68, bars) → Design your ideal → scene 2 → select Elevated / Signature (bust changes, underline + glow) → Confirm → scene 3 placeholder. Result panel fits beside the face and fades out in scene 2.

## Known issues / notes
- Not tested on a real GPU; headless software rendering is slow (about a minute to first frame).
- Prompt appears on a fixed 7.3s timer, not tied to the glide actually finishing.
- The result panel's glass blur looks slightly patchy where it overlaps the dark ad panel.
- "Personalised improvements…" line sits over the cradle base/floor reflection; legible but not ideal.
- Scene 2 option row overlaps the lower cradle column (glass, readable).
- Floor reads taupe rather than neutral warm grey (`Floor` in `Showroom.jsx`).
- Real faces (stage 4) will replace the placeholder bust looks.
- `docs/brief.md` and `docs/build-prompt.md` are still placeholders; scene titles for scenes 3–6 in `src/content/scenes.js` are placeholders.
- Lint: 8 warnings (fast-refresh, R3F object mutation); no errors.

## Next step
Stage 4 (real faces / scene 3). Paste the real brief and build prompt into `docs/` first so the spec is in the repo.
