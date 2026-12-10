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

## Basic WASD (showroom, scene 1)
- `src/scenes/Walker.jsx`: WASD/arrows + mouse look (Drei `PointerLockControls`, click to lock, Esc to release), eye height 1.65, Shift = slightly faster, smooth accel/damping, radius clamp at 7.2. No object collisions yet.
- Spawns at the entrance facing the cradle. Scene 1 is now free-walk until the scan starts; then `CameraRig` takes over from where the player stands (pointer lock released, FOV eases 70 -> 40). Scene 2 stays guided.
- Clicking the cradle/face/prompt still starts the scan; while locked, clicks are aimed from screen centre (Canvas `raycaster.computeOffsets`). E also starts the scan.
- "WASD to move · Click to look" hint at the bottom on entry, fades after ~7s (`COPY.hint`).
- Not done from the longer WASD brief: collision circles, proximity prompts/glow, crosshair, per-object "Press E" prompts, guidance marker + hint line, per-scene spawn for other rooms, return-to-player after guided moments. Pointer lock itself can't be tested headless; test by hand.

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
