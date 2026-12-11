# FORMA 2037 — Progress

Last updated: 2026-12-11. `npm run build` passes. Stage A done (script change); not yet committed.

## Spec
Script is `docs/context1.md`; spec is `docs/build-prompt.md`; brief in `docs/brief.md`; look refs `docs/ref-board-1.jpeg`, `docs/ref-board-2.jpeg` (renamed from the two WhatsApp images; board 1 = narrative environments, board 2 = product/UI flow).

## Built so far
- **Setup, landing, fade transitions** (stages 0–1 of the old plan).
- **Showroom** (curved room, ad panels, pedestals, Scanning Cradle, products, face bust, scan FX, camera shots, basic WASD). This is now the **`clinic` environment** and serves scenes 03–05:
  - 03: walk (WASD) → scan the cradle → result panel (62) → "Design your ideal"
  - 04: pick Refined 76 / Elevated 84 / Signature 88 → Confirm
  - 05: showroom hero shot with the placeholder overlay (commitment not built)
- **Stage A (this step):**
  - Docs: new `build-prompt.md`, `brief.md`; `CLAUDE.md` palette (pearl white, amber dusk, cooler grade only for 08/09) and `src/avatars` added.
  - `src/content/scenes.js`: 10 entries (id, title, environment, spawn, narration). Narration generated from `context1.md` and checked to match it exactly.
  - `src/content/copy.js`: all on-screen lines by scene, plus `SCORES` (mirror 58, baseline 62, Refined 76 / Elevated 84 / Signature 88).
  - State: `stage` 1..10 then `'end'`; `faceFitScore` (58 in scenes 01–02, 62 from scene 03), `targetScore` (set when a face is selected), `season` ('S06'|'S07'), `maintenanceProgress`; price tiers removed. Actions added: `setSeason`, `setMaintenance`, `startScan`/`finishScan` now tied to scene 03.
  - `App.jsx` renders by environment (city | clinic | apartment | underground | archive); only `clinic` is built, the rest show the placeholder (scene number, environment, title, Continue). Debug: `?scene=N`.
  - `Scene1UI`/`Scene2UI` renamed `ScanUI`/`DesignUI`.

## Verified (headless Chrome)
`?scene=1` placeholder; `?scene=3` → scan → 62 → options 76/84/88 → confirm → scene 05 → Continue through 06–10 → end → Restart returns to landing. Fixed on the way: drei `<Html>` overlays broke when the showroom was in the very first mount (`?scene=N`); they now mount after the first commit.

## Known issues / notes
- Script conflict: scene 06 says "SEASON 07 — ACTIVE" but scene 07 updates from Season 06 to 07. Copy kept verbatim; resolve before building 06/07.
- Score board mismatch: ref-board-1 shows Refined 78, ref-board-2 shows 76. Using 76.
- Result panel metrics (symmetry 71, proportions 64, contour 62, trend 58) are legacy from the previous script. The boards suggest structure / volume / muscle / symmetry checks. Replace when the clinic is rebuilt.
- Clinic is still the old showroom look (ivory, daylight). The boards call for amber dusk, pearl white, ring scanner, glass pods.
- Spawn points for city, apartment, underground and archive are provisional.
- Board 2 shows extras not in the script (mask "social test" +82% approval, twin bust baseline/S07/lapsed). Not built; treat as optional.
- Not tested on a real GPU; headless first frame takes about a minute. Pointer lock can't be tested headless.
- Basic WASD only: no object collisions, proximity prompts, crosshair, guidance marker or per-room spawns yet.
- Lint: warnings only (fast-refresh, R3F object mutation).

## Next step
Stage B: build the `city` environment (scenes 01, 02, 08) from the boards: elevated platform, billboards with the script lines, FFS display, crowd of similar faces (`src/avatars`), amber dusk grade.
