# FORMA — Progress

Last updated: 2026-12-10. Stage 3 is **paused** (WIP). `npm run build` passes.

## Done
- **Stage 0 — Setup:** Vite + React + R3F/Drei scaffold, `base: './'`, CLAUDE.md rules.
- **Stage 1 — State + landing:** context/reducer, fade transitions, landing screen with sculpture.
- **Stage 2 — Showroom:** curved room, ad panels, pedestals, Scanning Cradle, teaser products, shared materials.

## Stage 3 (scenes 1–2) — what's built
- **Camera system:** `src/scenes/cameraShots.js` (named shots: entrance, settle, scan, hero) and `src/scenes/CameraRig.jsx` (eased moves, smoothed mouse parallax at every shot). Reusable for later scenes: add shots to the table.
- **Scene 1:** ~7s glide from the entrance to the cradle; floating "Begin your Face Fit analysis" prompt (drei `Html`) appears after the glide; clicking the prompt, the cradle or the face starts the scan. ~4s scan: cradle rings brighten (`boost` ref), light band sweeps the head, measurement lines/dots fade in, camera pushes in. Then the glass result panel (score counts to 68, four metric bars), then "Personalised improvements are available." and a "Design your ideal" button (no fade; the camera glides to scene 2).
- **Scene 2:** hero shot (closer, lower); Refined 82 / Elevated 91 / Signature 98 option row with champagne underline/glow on the selected one; selecting updates `selectedFace` and the placeholder bust (material, sheen, seam glow, proportions lerp). "Confirm design" appears once a face is chosen and advances to scene 3 with a fade.
- **State:** added `scanPhase` (`idle | scanning | done`) with `startScan` / `finishScan`.
- **Copy:** all scene 1–2 UI text is in `src/content/copy.js`.
- **Files added:** `src/face/FaceBust.jsx`, `src/face/ScanFX.jsx`, `src/ui/{ScanPrompt,ResultPanel,Scene1UI,Scene2UI,useTimers}.jsx/js`, `src/environments/layout.js`.

## Verified so far (headless Chrome, real-time, via CDP)
- Landing → Enter → glide → prompt → scan (band + lines visible) → result panel (68, four bars) → "Design your ideal" button. Screenshots looked right.

## Not yet verified / left to do
1. **Scene 2 click-through was never completed.** The run that would check it (hero shot, option row, bust changes for Elevated/Signature, Confirm → scene 3 placeholder with fade) was interrupted. Check all of this visually.
2. Re-check the scan shot after the last tweak (`scan` camera moved from z 4.5 to 4.0 so the face is larger): make sure the result panel still fits on screen beside the face.
3. Confirm scene 2 layout: option row and Confirm button shouldn't overlap the face; heading at the top is legible.
4. Confirm the Scene 3 placeholder (and Continue → … → end → Restart) still works after the state changes; `restart` should reset `scanPhase`.
5. Then commit as "Stage 3: scenes 1-2" and push.

## Known issues / notes
- Result panel sits over the dark ad panel; the glass blur makes a slightly patchy grey area behind the "68". Cosmetic; could move the panel or add more backing opacity.
- The "Personalised improvements…" line sits over the cradle base/floor reflection; legibility is OK but not ideal.
- Preview is slow in headless software rendering (about a minute for the first frame), so timings in test runs differ from a real GPU. Not tested on a real GPU.
- The prompt appears on a fixed 7.3s timer, not tied to the glide actually finishing.
- Floor reads taupe rather than neutral warm grey (see `Floor` in `Showroom.jsx`).
- `docs/brief.md` and `docs/build-prompt.md` are still placeholders. Scene titles for scenes 3–6 in `src/content/scenes.js` are placeholders.
- Lint: 8 warnings (fast-refresh and R3F object mutation); no errors.

## Exact next step
Run the scene 2 → scene 3 click-through (dev server on port 5199, drive with the CDP script: click Enter, wait for the scene to compile, click `.prompt`, wait for the result, click `.cta .glass-btn`, click `.option:nth-child(2)` and `:nth-child(3)`, click `.confirm .glass-btn`), look at the screenshots, fix anything off, then commit "Stage 3: scenes 1-2" and push.
