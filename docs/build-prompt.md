# FORMA 2037 — Build Spec

Source of truth: `docs/context1.md` (script and narration, verbatim). Look: `docs/ref-board-1.jpeg`, `docs/ref-board-2.jpeg`. Rules: `CLAUDE.md`.

## Experience
- 10 scenes, 5–7 minutes, then an end screen. Browser-based, first person.
- Player walks with WASD / arrows and mouse look (click to lock, Esc to release), eye height 1.65, gentle speed, Shift slightly faster, no jumping, simple boundary clamps.
- Cinematic camera takeovers (pointer lock released, movement off, eased move to a named shot) at key moments, then control returns to the player.
- Narration is shown/played per scene (text in `src/content/scenes.js`); all on-screen lines are in `src/content/copy.js`.

## Scenes
| # | Scene | Environment | What happens |
|---|---|---|---|
| 01 | The Optimised City | city | Elevated platform over a glass city. Billboards ("SEASON 07 IS HERE…", "THE NEW STANDARD OF BEAUTY…"), profile screens, public Face Fit Score display, crowds with similar faces. |
| 02 | The Social Mirror | city | Commercial street. Interactive mirrors compare a natural face with a refined AI version. Public score "58/100", "BELOW CURRENT COHORT AVERAGE.", "PROFILE UPGRADE AVAILABLE — SEASON 07." |
| 03 | The FORMA Clinic | clinic | Calm pearl-white clinic. Baseline Scanning Suite: scan ring, holographic geometry. "BASELINE SCAN COMPLETE." Score 62. |
| 04 | The Design and Preview Atelier | clinic | AI generates Refined 76 / Elevated 84 / Signature 88. Player selects one, original vs target comparison, Preview Mask is 3D-printed and displayed. |
| 05 | The Commitment | clinic | Permanence Suite. Ampoule, robotic applicator, projected face map. "TARGET PROFILE CONFIRMED / SUBSCRIPTION AGREEMENT ACCEPTED / PERMANENCE PROCESS AUTHORISED." |
| 06 | Life After Transformation | apartment | Smart mirror, Night Wand and Maintenance Dock, Season Key, six zones (brow, cheeks, jawline, chin, temples, neck). |
| 07 | Season 07: The Continuous Upgrade | apartment | "YOUR NEXT VERSION IS READY." Season 06 vs Season 07, update accepted, three-stage comparison (original, S06, S07). |
| 08 | The Drift | city | City years later, near-identical faces, "STAY UPDATED. STAY RELEVANT.", "YOUR PROFILE IS OUTDATED." Cooler, desaturated grade. |
| 09 | The Other Side: Resistance | underground | Concrete, handmade and analogue objects, anti-scan veils, "YOUR FACE IS NOT A SUBSCRIPTION.", "NATURAL FACES STILL EXIST.", Natural Registry face casts. Cooler, desaturated grade. |
| 10 | The Original Face | archive | Single original face cast in a glass case, "ORIGINAL PROFILE — BEFORE FORMA.", comparison with the updated face, "YOU WERE NEVER INCOMPLETE. / YOU WERE MADE TO FEEL THAT WAY.", FORMA logo. End. |

Suggested camera takeovers: 03 scan, 04 profile selection and mask print, 05 procedure, 06 maintenance routine, 07 three-stage comparison, 10 comparison and final statement.

## Data
- Scores: mirror 58, baseline 62, profiles Refined 76 / Elevated 84 / Signature 88. No price tiers.
- State: `stage` (`landing`, 1..10, `end`), `selectedFace`, `faceFitScore`, `targetScore`, `season` (`S06`|`S07`), `maintenanceProgress`, `scanPhase`, `muted`, `subtitlesOn`.
- Debug: `?scene=N` jumps to scene N.

## Look
- Palette: ivory, pearl white, brushed silver, chrome, champagne, charcoal, warm amber light at dusk. Cooler, desaturated grade only for scenes 08 and 09. No neon or cyberpunk.
- Reference boards show: amber-lit glass city with face billboards and a tiered Face Fit Score board (Elite 90–100, Prime 75–89, Standard 60–74, Unoptimised < 60); ring scanner over a reclined chair; atelier with a glass print chamber; Night Wand on a glowing dock; resistance scene with veils and concrete graffiti.
- The boards also show things the script does not (a Preview Mask "social test" approval score, a "twin bust" baseline / Season 07 / lapsed comparison). Treat these as optional until asked for.

## Files
`src/state`, `src/scenes`, `src/environments`, `src/products`, `src/face`, `src/avatars`, `src/ui`, `src/content`. Performance: dpr ≤ 1.5, few dynamic lights, no heavy post-processing. All assets local.

## Build status
See `docs/progress.md`. The `clinic` environment currently uses the stage 2/3 showroom for scenes 03–05; other environments are placeholders.
