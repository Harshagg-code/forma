# FORMA 2037 — Progress

Last updated: 2026-12-12. `npm run build` passes. Stage A committed; Stage B (city) built, not yet committed.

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

- **Stage B (city, scenes 01, 02, 08):**
  - `src/environments/City.jsx`: amber dusk sky + sun glow, pearl-stone plaza, ~100 instanced towers with lit windows (4 draw calls), four hero towers carrying billboards flush on their front faces (script lines: "SEASON 07 IS HERE...", "THE NEW STANDARD OF BEAUTY...", stylised ad faces), elevated viewing platform with glass railing, FORMA drum pavilion with sign, tram on an elevated line, autonomous pods on two roads, bridges, service robots, public Face Fit Score tier board, interactive-mirror/upgrade/trend screens (scenes 02 and 08), ground-level crowd.
  - `src/avatars/Crowd.jsx`: instanced people (coat, head with face, hair bun; 3 draw calls) that walk lanes or stand in groups facing screens; `similarity` makes faces converge (0.55 / 0.7 / 1.0 in scenes 01 / 02 / 08). `ServiceRobot.jsx` for the service robots.
  - `src/environments/canvasTextures.js`: all textures are generated (windows, stone, faces, mirror, sky gradient), nothing remote.
  - `src/scenes/CityScene.jsx`: lighting, fog, local Lightformer environment, walking; variant `platform` | `mirror` | `drift`. Drift uses cool lights plus a CSS `saturate(0.5)` on the canvas (`.app--cool`, scenes 08 and 09 only).
  - Walker now takes `bounds` (circle or rectangle) and uses `spawn.pos[1]` as eye height, so the raised platform works. Spawns and bounds for 01, 02, 08 are in `scenes.js`.
  - Scene 01: stand on the platform (eye 8.65) looking down at the plaza; scene 02: street level near the mirrors; scene 08: same street, cool grade, identical faces, "STAY UPDATED. STAY RELEVANT.", "YOUR PROFILE IS OUTDATED."
- **Stage C (scene 01, The Optimised City):**
  - Opening: 9 s cinematic glide (`CameraRig` with a curved `via` path, high over the city down onto the platform), ending exactly on the spawn pose, then `Walker` takes over. Bottom/top hint "Walk to the street entrance" fades in after the glide.
  - Platform now closed on all sides (glass + chrome rails, six pillars, champagne fascia and glowing underside). Only opening is the right end: steps down to the street and a chrome archway "COMMERCIAL STREET" with a pulsing champagne beam. Walking into it (`ExitZone`) fades to scene 02.
  - Skyline: instanced boxes plus instanced curved glass cylinders (emissive window textures), instanced green terraces (pearl slabs, sage planting, bushes) that skip the billboard bands, closed monorail loop (tube track, pylons, four cars moving along the curve), suspended walkways (box bridges + an arched sky-bridge), warm FORMA studio frontages at the foot of the hero towers, pavilion, billboards with the two script lines, public Face Fit Score board (Elite / Prime / Standard / Unoptimised).
  - Crowd of 26 (5 on the platform, rest on the plaza and at the FFS board/pavilion, 8 walking), similarity 0.85 so faces read as one refined look.
  - Scenes 02 and 08 keep their previous crowd and screens.
- **Stage D (scene 02, The Social Mirror) and night city:**
  - The whole city (01, 02, 08) is now night: charcoal sky with a pale moon and a warm horizon glow, brighter lit windows, dim cool ambient, three amber point lights, lamp posts along the plaza. Scene 08 stays cooler.
  - Street dressing in `City.jsx` (variant `mirror`): four transparent display boards (popular-profile line art, SEASON 07 RANKINGS from `SCORES.profiles`), three interactive mirrors (glass panel + glowing holographic frame): left NPC mirror shows natural face beside refined face with champagne difference lines and dashed links; middle mirror shows an NPC score (84); right mirror is the free one. NPCs stand at the first two (two each), others read boards or walk.
  - Flow: walk to the free mirror, "PRESS E TO SCAN" appears; E → camera takeover (eased, `CameraRig`), holographic scan sweep (4.2 s), then the lines appear one by one: YOUR FACE FIT SCORE: 58/100. / BELOW CURRENT COHORT AVERAGE. / PROFILE UPGRADE AVAILABLE — SEASON 07. After about 8 s the walker is released facing the pavilion and the hint "Walk to the FORMA clinic entrance" shows. Walking up to the glowing FORMA CLINIC door on the pavilion drum fades into scene 03.
  - State: `scanPhase` (idle/scanning/done) now also drives scene 02 (`startScan` allowed in 2 and 3; reset on entering 2 or 3). Scene 02 bounds extended to z=-14.5 so the clinic door is reachable. Scenes 01 and 02 no longer show the placeholder Continue panel; use `?scene=N` to jump.
- **Stage E (clinic: scenes 03 and 04):**
  - `Showroom.jsx` is now `src/environments/Clinic.jsx` (and `ShowroomScene.jsx` is `ClinicScene.jsx`): FORMA logo entrance door and entrance corridor, three pearl-white curved rooms with amber cove lights and point lights (Scan Suite, Atelier, Permanence Suite), curved glass partitions, corridors between them. Floor plan constants and walkable zones in `layout.js`; `Walker` now accepts `bounds.zones` (union of circles/rects, slides along edges), so all three rooms are walkable.
  - Scene 03: customer (`src/avatars/HeroAvatar.jsx`, seated female, eyes closed, hair) in a scanning chair. Walk to the chair, "PRESS E TO BEGIN BASELINE SCAN" → `CameraRig` takeover; the sensor ring (`ScanRing`, extracted from `ScanningCradle`) speeds up around the head, `ScanFX` sweeps and draws the measurement lines, skin switches from natural to porcelain, the hologram panel ticks STRUCTURE / VOLUME / SYMMETRY / TISSUE MAP, then BASELINE SCAN COMPLETE. / ORIGINAL PROFILE REGISTERED. / FACE FIT SCORE: 62/100. After about 9 s you walk again; walking into the Atelier corridor fades to scene 04. The old HTML result panel (legacy metrics) is gone.
  - Scene 04: spawn at the Atelier door. Walk to the design screen, E → takeover. The transparent screen shows the original scan plus Refined 76 / Elevated 84 / Signature 88 as face presets (`FaceBust` presets now also reshape chin and cheekbones). Pick one (DOM cards) → Confirm → side-by-side ORIGINAL PROFILE (62) vs TARGET PROFILE → Approve for preview → camera to the glass fabrication chamber: the Preview Mask is printed by a rising clip plane with a ring print head and "LAYER n / 812" readout (14 s), then it glides into the display case and the case lights up. The walker is released with "Walk to the Permanence Suite"; entering that room fades to scene 05.
  - New state `atelierPhase` ('walk' | 'design' | 'compare' | 'print' | 'done'); `scanPhase` is reused for scene 03.
  - Permanence Suite is furnished (chair, cartridge, applicator, mask on pedestals) for scene 05, which is still the placeholder.
- **Stage B (Rocketbox avatars, replaces all primitive people):**
  - `scripts/rocketbox-to-glb.py` (Blender 5.3 headless, dev tool only, no npm deps; run with `blender -b -P scripts/rocketbox-to-glb.py -- --rocketbox <clone> --out public/models/avatars`). Relinks textures to `../Textures/<basename>`, resizes to 1024, keeps only `AK_*` shape keys, exports GLB with WebP textures, vertex colours dropped, meshopt-compressed, hair/lash material as alpha BLEND, specular maps dropped (glTF cannot carry them). The Rocketbox repo was cloned with `--filter=blob:none` and a sparse checkout of just these avatars and clips (outside the project).
  - `public/models/avatars/` (8.4 MB total, with `LICENSE-Rocketbox.md`): hero_female 1.78 MB, hero_male 1.54 MB (both from `*_facial.fbx`, 52 AK_ shape keys), crowd_business_f01 0.64, crowd_business_m01 0.75, crowd_female_02 0.77, crowd_female_03 0.78, crowd_male_02 0.67, crowd_male_03 1.10, clips.glb 0.71 (idle, walk, talk, look; female set, 15 fps, shared Bip01 skeleton).
  - `src/avatars/Avatar.jsx`: `useGLTF` + `SkeletonUtils.clone`, optional clip via `useAnimations`, props `model, clip, facePreset, expression ('neutral'|'closed'|'smile'), skin ('natural'|'optimised'|'porcelain'), pose ('stand'|'seated'), offset, timeScale, blink`. Skin is a shader patch that grades only flesh-hued texels (clothes keep their textures) and blends smoothly. Face presets lerp the face bones. Random slow blink on AK_09/AK_10. Seated pose aims thighs, calves, feet and arms from their rest orientation and drops the hips so the feet stay on the floor.
  - `src/avatars/facePresets.js`: original, refined, elevated, signature, s06, s07, lapsed as scale/offset on Bip01 L/R Cheek, MJaw, L/R Masseter, the five eyebrow bones and MNose. Values are hand-tuned guesses; bone offset axes are not calibrated, so expect to tune them by eye on `?debug=avatars`.
  - `?debug=avatars` (`src/avatars/AvatarDebug.jsx`): hero head with preset / skin / expression buttons (auto-cycles presets; `&cycle=0&preset=signature&skin=porcelain&view=head|body|side|row&pose=seated`), plus the six crowd models and the male hero on different clips.
  - Scenes 03/04: the customer is `hero_female` seated, eyes closed (blend shapes), skin natural, porcelain once the scan starts. The ScanRing and ScanFX follow the head bone (`HeadAnchor`), ScanFX scaled to a real head, lines drawn without depth test so they show on the face. A male technician (talk clip) stands in the Scan Suite. The Atelier screen shows the hero in porcelain with each face preset (original + Refined 76 / Elevated 84 / Signature 88), then original vs target. The old primitive HeroAvatar, FaceBust and PlaceholderBust are deleted.
  - Scenes 01, 02, 08: `Crowd.jsx` now spawns skinned Rocketbox avatars (idle / look / talk / walk): about 26 in scene 01 (refined and elevated presets, optimised skin), about 23 in 02, about 29 in 08 (everyone on preset s07, porcelain). Counts are low because skinned avatars are not instanced. Night lights in the city were raised a little so people read.

## Verified (headless Chrome)
City scenes 01, 02, 08 render (checked at 700x425 in headless software rendering); city -> clinic transition works; clinic still scans to 62 after the Walker change. `?scene=1` placeholder; `?scene=3` → scan → 62 → options 76/84/88 → confirm → scene 05 → Continue through 06–10 → end → Restart returns to landing. Fixed on the way: drei `<Html>` overlays broke when the showroom was in the very first mount (`?scene=N`); they now mount after the first commit.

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

- City is untuned on a real GPU. In headless software rendering a frame at 1400x850 takes minutes, so city checks used a 700x425 viewport. Check frame rate on real hardware; if slow, lower crowd/tower counts or the plaza texture repeat.
- City look is a first pass: monotone warm grading, simple facades, people are plain cones with heads, no collision with people or screens, no narration or interactions yet (mirror, FFS board are static).
- Crowd faces are small and mostly seen from behind at street level; the ad faces are canvas-drawn stylisation, not photoreal.
- Pointer lock can't be tested headless (shows a harmless error when a scripted click tries to lock).

## Next step
(Stage C done.) Tune the city on a real machine (look and frame rate), then Stage C: the interactive moments (narration playback, mirror interaction in 02, drift notification in 08) or the next environment (apartment for 06 and 07), whichever you prefer.

## Fix pass — walkers and real faces

- **Walk lean fixed.** The `walk` clip loses its `Bip01` / `Bip01_Pelvis` position, rotation and scale tracks at load (`cleanClips` in `Avatar.jsx`), so avatars stay upright. The scene moves each walker at the speed measured from the clip (female 1.214 m/s, male 1.0115 m/s at timeScale 1) and scales playback with the same factor, so feet don't slide. Walkers face their direction of travel (yaw only, smoothed). Male models use a separate male clip set (`clips_male.glb`, built by the converter). Checked in scenes 01, 02 and 08.
- **Cartoon faces removed.** The canvas face-drawing functions are gone from `canvasTextures.js`. `src/avatars/FaceStudio.jsx` renders hero_female and hero_male once at load into render targets (head and shoulders, soft amber light). It covers original/natural, refined, elevated and signature with optimised skin, plus s07 with porcelain skin. Billboards, HoloBoards, ranking boards, the NPC mirrors and the Atelier use them through `Portrait` / `PortraitRow`.
- **Free mirror is live.** `LiveFace` renders the breathing, blinking hero avatar every other frame while the player is near. The skin follows the scan, with a scan-grid overlay on top.
- **Bug fixed along the way.** A material that gets its map after first render needs a recompile, so portraits were drawing white. The materials are now keyed on whether the texture exists.
- **Known issues.** Some porcelain/optimised renders look glossy. The `diffLinesTexture` line positions on the NPC compare mirror haven't been calibrated against the portraits.

## Small fix — skin finish and compare-mirror lines

- **Skin is matte satin.** The skin shader now forces metalness to 0 on skin texels and pulls roughness to 0.5 (optimised 80% of the way, porcelain fully), so there is a soft sheen and no chrome look. Natural skin keeps its own roughness. Clothes, hair and eyes are untouched.
- **Difference lines realigned.** `diffLinesTexture` is now laid out in portrait-cell coordinates, measured from the hero_male portrait: brow, cheekbone and jaw arcs on both faces, with dashed level lines between them. Checked in scene 02 against the NPC compare mirror.

## Stage F — Scene 05, The Commitment (Permanence Suite)

- **Light.** In scene 05 the clinic grade is quieter and more clinical: cool-white hemisphere and key light at lower intensity, a single white point light over the chair, amber pools in the other rooms turned down, environment intensity 0.55 and tone-mapping exposure 0.82 (restored on exit).
- **Patient.** hero_female lies in a new procedure chair (`ProcedureChair` in `Clinic.jsx`). `Avatar` gained `pose="reclined"`: the pelvis tips the torso back by `RECLINE` (1.0 rad), and the legs and arms are re-aimed like the seated pose, with legs nearly level and arms along the torso. It also gained a `rate` prop that slows the face and skin blends (0.35 here, so the change takes a few seconds).
- **Robotic arm.** A floor plate and column behind her head carry a jointed arm: shoulder, upper arm, elbow, forearm, wrist and a lens applicator. Each frame a two-link solve points the wrist at a target. It idles parked above her, then moves in over the brow and sweeps each zone while the lens glows and a faint amber beam falls on the face.
- **Projected facial map.** A map hovers just over her face, positioned from the head bone so it follows the pose. It has six zones in `COPY.apartment.zones` order: BROW, CHEEKS, JAWLINE, CHIN, TEMPLES, NECK. Each zone is its own canvas texture, built in `canvasTextures.js` (`faceMapZoneTexture`, `faceMapBaseTexture`). They light in sequence, 1.5 s each, with the active one pulsing and the zone name beside it; lit zones stay softly lit, then the map fades.
- **Ampoule.** `PermanenceCartridge` sits in a glass case on a pedestal (`AmpouleCase`). When activated it glows amber (a tinted shell, a soft sprite halo, a pulsing base ring).
- **Flow.**
  1. The viewer walks to the case and presses E (`PRESS E TO ACTIVATE THE AMPOULE`).
  2. A camera takeover opens on a wide shot of the chair.
  3. `TARGET PROFILE CONFIRMED.`, `SUBSCRIPTION AGREEMENT ACCEPTED.` and `PERMANENCE PROCESS AUTHORISED.` appear in order (`PermanenceUI.jsx`, top of the screen).
  4. The camera moves in to a close shot of her face and the arm works through the six zones. About halfway, her face preset lerps from original to the profile chosen in the Atelier and her skin goes to optimised. If the viewer skipped the Atelier, it falls back to refined.
  5. At the end her eyes open, the map fades, and after 3.2 s the scene fades to scene 06 (the apartment placeholder).
- **State.** `permanencePhase` ('walk' | 'authorising' | 'applying' | 'done'), reset on entering scene 05. Timings are in `PERM` (`Clinic.jsx`): authorise 7.6 s, zone 1.5 s, settle 3.2 s.
- **Checked** in headless Chrome. Not checked: the real walk from the door to the case, since I jumped to scene 05 and triggered E with a synthetic key event.
- **Known issues.** The walker has no collision with the chair or arm, so the player can walk through them. The face map sits about a centimetre off her face and is only roughly aligned. The zone label text is small.

## Stage G — Apartment, scenes 06 and 07

- **Apartment** (`src/environments/Apartment.jsx`, scene `src/scenes/ApartmentScene.jsx`). A closed 10 × 8 m open-plan room at night. The north wall is glass onto the same night skyline as the city (`Skyline` is now exported from `City.jsx`: sky, ground, towers, terraces, monorail, bridges), lifted 55 m and moved to the south edge of the layout. The west wall is charcoal with the smart mirror, and the south and east walls are warm plaster. It also has a plank floor, a ceiling with cove light and downlights, and skirting. Furniture: sofa, rug, coffee table, armchair, arc floor lamp, walnut sideboard with art, kitchen island with stools, two plants, framed art and a door.
- **Collisions.** `Walker` takes an `obstacles` prop (circles and boxes, pushed out by the player radius). The furniture list is `APT_OBSTACLES` in `layout.js`, along with the room bounds, mirror, dock and heads-row positions.
- **Smart mirror.** A real planar mirror (three's `Reflector`) with a brass frame. Holographic widgets sit in front of the glass:
  - `SEASON 06 — ACTIVE.` and `MAINTENANCE STATUS — UP TO DATE.`
  - a clock and a key-status panel
  - the six-zone maintenance checklist, which ticks off during the routine, with a progress bar
- **Scene 06 flow** (`homePhase`: walk, routine, key, done).
  - hero_female stands at the mirror in her chosen profile (elevated if the Atelier was skipped) with optimised skin.
  - The viewer walks to the Maintenance Dock and presses E.
  - The camera takes over. The Night Wand (`GuidedApplicator`, scaled) lifts from the dock, flies to her face and touches Brow, Cheeks, Jawline, Chin, Temples, Neck in order. A glow marks each touch and the checklist ticks, and the wand returns to the dock.
  - The Season Key lifts off the tray and slides into the dock slot. The dock ring, strip and halo light up amber.
  - After a short hold, fade to scene 07.
  - The wand tip follows the head bone, so it stays on her face as she breathes.
- **Scene 07 flow** (`seasonPhase`: ready, syncing, heads). `SeasonUI.jsx` is the 2D FORMA app overlay: `YOUR NEXT VERSION IS READY.`, with Season 06 (current) beside Season 07 (update). Both are rendered hero portraits. `FaceStudio` now also exposes portraits as images (`useFaceImage`) and takes a `set` prop; the apartment renders only the `s06` and `s07` portraits. The Season 07 portrait has pulsing pins on brow, cheeks and jawline, and the changes read BROW +1.5 MM, CHEEKS +3%, JAWLINE +2%. Accept starts the Season 07 key sync: a 5 s progress bar, the dock pulsing, the key label going from S06 to S07 and her face moving from the `s06` to the `s07` preset. When it finishes the overlay fades and the camera glides to three avatar heads side by side, ORIGINAL (natural skin), SEASON 06 and SEASON 07 (optimised), labelled in 3D. After 7.5 s, fade to scene 08.
- **Also changed.** `StationPrompt` moved to `src/scenes/StationPrompt.jsx` and is shared by the clinic and the apartment. Copy gained apartment and season strings, with scene 06's line now `SEASON 06 — ACTIVE.` State gained `homePhase` and `seasonPhase`. The apartment no longer uses the placeholder screen.
- **Checked** in headless Chrome by jumping to scenes 06 and 07 and forcing phases with temporary hooks, now removed. I saw the room and skyline, the mirror reflection, the wand on her face with the checklist ticking, the 07 overlay with pins, and the heads row. Not checked: walking up to the dock to press E, collisions against furniture, the in-scene sync pulse during Accept, and the key visibly seated in the slot (only the lit dock).
- **Known issues.** The Season Key is small and only partly visible from the key shot. The mirror widgets use small text. The apartment adds one more full-scene render for the mirror reflection. The three heads are full avatars framed head-and-shoulders, not isolated busts.

## Stage H — Scenes 08, 09 and 10, and the end screen

- **Scene 08, The Drift** (extended in `City.jsx` and `CityScene.jsx`; the existing ads, boards and crowd are kept).
  - **Opening:** a `SEVERAL YEARS LATER` title card (`.titlecard`) fades over a slow 17 s camera pan along the identical faces. The pan ends exactly on the walker's spawn, so the hand-over is seamless.
  - **Look:** the grade is colder and flatter: a CSS filter, plus a higher hemisphere light and a lower directional light in `CityScene`.
  - **Crowd:** everyone is now one model (`crowd_business_f01`) with the `s07` preset and porcelain skin (`Crowd.jsx`, `ONE_MODEL`). The ads and boards use the same rendered face with `STAY UPDATED. STAY RELEVANT.`
  - **Outdated mirror:** a new `Mirror` kind `outdated` stands at (0, 7). One person who has not updated (lapsed preset, natural skin) stands at it, and the glass shows the old profile with `YOUR PROFILE IS OUTDATED.` and `UPDATE REQUIRED TO REMAIN RELEVANT.`
  - **Exit:** a concrete stairwell head with a steel door, hazard stripe and a dim work lamp (`Hatch`) sits at the east edge. Walking to it fades to scene 09. A guidance line appears after the pan.
- **Scene 09, Resistance** (`Underground.jsx`, `UndergroundScene.jsx`).
  - **Room and light:** a raw concrete room with generated concrete textures, beams and pipes, and caged work-light bulbs with four dim warm point lights over a cold ambient. Wall text `YOUR FACE IS NOT A SUBSCRIPTION.` and `NATURAL FACES STILL EXIST.`, with a hand-lettered `NATURAL REGISTRY` sign.
  - **Handmade and analogue objects:** a workbench with an amber-screen CRT, radio, tape deck and lamp, a cot, crates, a drum, a cable spool and a clothesline of veil cloths.
  - **The shelf:** ten plaster face casts (`products/FaceCast.jsx`), old photographs (rendered portraits tinted sepia) and archived scan sheets (`scanSheetTexture`).
  - **People:** five Rocketbox avatars with natural skin and the original preset. Four wear anti-scan veils (a translucent printed hood plus a front flap that follow the head bone) and talk or idle. One woman sits on a stool holding a cast between her hands, with her face uncovered.
  - **Walking and exit:** walkable with collisions (`UG_OBSTACLES`). Entry is by the stair, exit is the warm-lit door in the north wall, and the exit zone fades to scene 10.
- **Scene 10, Original Face Archive** (`Archive.jsx`, `ArchiveScene.jsx`, `ArchiveUI.jsx`). A small quiet gallery with one cast in a glass case labelled `ORIGINAL PROFILE — BEFORE FORMA.` and a wall screen comparing the original face with the current one (rendered hero portraits, original against s07). Press E at the case. The camera moves in and the room dims (silence, 4.2 s). Then comes `YOU WERE NEVER INCOMPLETE.`, `YOU WERE MADE TO FEEL THAT WAY.` and the FORMA mark over a dark veil. After 13 s it fades to the end screen. State `archivePhase` ('walk' | 'silence' | 'statement').
- **End screen** (`EndUI.jsx`): FORMA mark, `The face is no longer yours.`, Restart (back to the landing page) and Credits (Microsoft Rocketbox, MIT; Three.js, React Three Fiber and Drei; Cormorant Garamond, OFL).
- **Also changed.** The placeholder screen is deleted (every scene now has a real environment). `ExitZone` is shared from `scenes/StationPrompt.jsx`. Scene 09 has its own damper grade (`app--damp`). `FaceStudio` gained `NATURAL_FACES` and `ARCHIVE_FACES` sets. `layout.js` holds the underground and archive layouts, bounds and obstacles.
- **Checked** in headless Chrome by jumping to scenes 08, 09 and 10 and the end screen, with temporary hooks now removed: the opening pan and hatch, the converged crowd, the veils, shelf and holder, the gallery, the statement over the veil, and the credits panel. Not checked: the title card frame itself (it fades in 4.4 s), the E press at the archive case, walking into the hatch and the underground door, collisions underground and in the archive, and the full 01-to-end run.
- **Known issues.** The cast is a simple procedural mask. The underground is dim, so the shelf of casts is hard to read from a distance. The hatch is small and dark from across the plaza.

## Stage I — Audio, narration and subtitles

- **Engine** (`src/state/audio.js`). Nothing is created until the first pointer, key or click (autoplay rules). It holds the narration controller, the subtitle store, the ambient beds and the UI sounds. `src/ui/AudioUI.jsx` (`AudioLayer`, `Hud`, `Subtitles`) drives it from app state.
- **Narration.** Each scene's `narration` from `scenes.js` starts about 0.9 s after the scene begins. The engine probes `public/audio/scene-NN.(mp3|ogg|wav|m4a)` with a HEAD request. It checks the content type, because the dev server answers missing files with index.html. If a file exists it plays and sets the duration. If not, the duration is words ÷ 2.6 per second. Subtitles are sentence cues weighted by word count over that duration. Muted narration still runs silently, so pacing is the same. `public/audio/README.txt` lists the file names. No recordings are shipped.
- **Scene changes.** Every `onExit` in `App.jsx` now goes through `whenNarrationDone`, then the fade. The move happens when the narration has ended and the viewer's trigger has fired, whichever is later. If the narration is already done, it happens at once. Scene 10's statement and the end screen follow the same rule.
- **HUD.** Top left: scene number, ten progress dots and the scene title. Top right: subtitles (CC), mute and restart buttons. Keys: `C` toggles subtitles and `M` mutes. Restart fades back to the landing page and keeps the viewer's audio and subtitle choices. Subtitles sit at the bottom, and prompts and guides move up while they are on (`.app--subs`).
- **Ambient beds** (Web Audio, crossfaded when the environment changes): city (traffic rumble, thin wind, mains hum), clinic (steady beating tone, air), apartment (soft room tone), underground (low drone, irregular drips with an echo), archive (almost nothing). The archive's bed is pulled to silence when the viewer presses E at the case. The landing page uses the clinic bed.
- **UI sounds** (synthesised): soft click on every button, tick, confirm chime, scan sweep, activate thump, and a whoosh on scene change. They fire on phase changes (scan, atelier, permanence, home, season, archive) through `AudioLayer`.
- **Checked** in headless Chrome: after a click on the landing button, scene 01's subtitles appear in sentence order and the indicator and buttons show. Not checked by ear: the actual sound of the beds and sounds, the gating through a full scene, and real recorded files (none exist).
- **Known issues.** The synthesised beds are simple and untuned, and the volumes are by guess. Narration of 25 to 40 s per scene means a fast viewer waits at the exit trigger. The scene indicator is a pale pill, so it is a little heavy over the city. Pressing M or C while typing is not a concern, as there are no text fields.

## Stage J — Polish and full run-through

- **Collision.** The clinic now has obstacles (`CLINIC_OBSTACLES` in `layout.js`): scan chair and customer, technician, design screen, fabrication chamber, display case, machines, the procedure chair, her and the robotic arm base (a chain of circles along the chair axis), the ampoule case, the pedestal, and the glass dividers (chains of small circles along each arc). The city has `CITY_OBSTACLES` per variant: platform columns, pavilion drum, mirrors, boards, billboards, the outdated mirror and the person at it, and the stairwell head. The apartment, underground and archive already had obstacles. Walls are the walk bounds and zones.
- **Guidance.** A new `GuideMarker` (in `StationPrompt.jsx`) is a slow amber floor ring and a faint rising column that fades out as you arrive. It points to the next trigger in every scene: the street archway, the free mirror and then the clinic door, the scan chair and then the Atelier corridor, the design screen and then the Permanence corridor, the ampoule, the dock, the hatch, the underground door and the archive case. Existing `Press E` prompts are unchanged.
- **Performance.**
  - Towers were already instanced (one `InstancedMesh` per height class). The crowd now shows and animates only the nearest 15 people within 38 m. The rest are hidden and frozen: `Crowd` sets `userData.frozen` and `Avatar` zeroes its mixer and skips face and pose work.
  - Canvas textures are at most 1024 (the Apartment's 1024² is the largest); dpr is capped at 1.5. The scenes are code-split with `React.lazy` into one chunk each (Landing, City, Clinic, Apartment, Underground, Archive). The three.js core stays in the main chunk (about 1.3 MB).
  - The underground shelf and the hatch each add one point light.
  - I could not measure real frame rates. Headless Chrome renders in software at 3 to 18 fps (scene 1: 3.3, 2: 4.5, 3: 11, 4: 10, 5: 12.5, 6: 4.5, 7: 3, 8: 8, 9: 7.5, 10: 18), which only shows the relative cost: scenes 1, 2, 6 and 7 are the heaviest (city skyline, and the apartment's mirror re-render). It needs a check on a real GPU.
- **Loading screen** (`ui/Loader.jsx`): ivory FORMA screen with a champagne progress line and `loaded / total · %` from drei's `useProgress` (GLBs and textures). It shows at first load and fades once everything is in. It waits up to 8 s for loading to start. A lazy chunk's own download is not counted.
- **Known issues fixed.**
  - **Narration wait:** if the viewer reaches an exit before the narration ends, a soft pulsing `listening…` appears (above the subtitles if they are on) and the scene waits.
  - **Scene indicator:** smaller (12 px), no pill, white with a difference blend so it reads on light and dark.
  - **Hatch:** the doorway glows amber, with larger lamps, a lit sign panel, a wider floor pool, one amber point light and a bigger sign.
  - **Shelf:** the underground shelf has a warm lamp and a lit strip under each board.
  - **Facial map:** it is scaled (0.8 wide, 0.66 tall) and shifted to the measured brow and chin of her head bones. It hovers 5 cm above the face rather than 7.5. The arm targets use the same transform, and the zone labels are 1.7× bigger with a dark plate.
  - **Season Key:** it is 1.9× bigger and the key shot is closer on the tray, key and slot.
  - **Mirror widgets:** the text is about 1.4× bigger and the panels are enlarged to fit.
  - **Continue fallback:** there was none left in the code (it went when the last placeholder was deleted in Stage H).
- **Run-through.** I jumped to each of scenes 01 to 10 in headless Chrome after clicking Start, waited 10 s, took a screenshot each time and checked the console: all ten load with no errors, and the HUD and subtitles work. Scene 10 to the end screen was forced with `archivePhase = statement`.
- **Still not verified (report).**
  - **Collision and prompts:** I did not walk any scene with the keyboard, so collision, the new obstacle sizes, the guide markers' placement and the E presses are untested by hand. Obstacle radii are estimates and may snag.
  - **Narration gating:** the narration-gated advance and the `listening…` hint were not exercised end to end.
  - **Facial map:** after the fix it is closer but still sits slightly to one side from the close camera, because it hovers over the face. A final check on a real display is needed.
  - **Audio:** I did not listen to it.
  - **Rocketbox textures:** I did not check their size (they are inside the GLBs).
  - **The crowd:** the 15-person cap thins the scene 08 crowd a little.

## Change 1 — Mask first, surgery later (scene 04)

Scene count and `?scene=N` are unchanged. Scene 04 gained five `atelierPhase` values after `done` (mask in its case): `pickup`, `tryon`, `timecard`, `home`, `return`. `?scene=4&phase=<name>` jumps into any phase of scene 04 (debug).

- **Flow.** After the print the walker is released at the display case. `PRESS E TO TAKE THE PREVIEW MASK` runs `pickup`: the mask lifts out of the case toward the viewer. Then `tryon` is a camera takeover over her shoulder at a new Atelier wall mirror (`ATELIER_MIRROR`, a `Reflector` that renders only during the try-on, dark glass the rest of the time). Her avatar stands before it in a translucent porcelain mask with amber contour lines, and three callouts appear one at a time (CHEEK LIFT, JAW TAPER, BROW). The caption `PREVIEW ONLY — YOUR FACE IS UNCHANGED.` sits at the top. After about 9.5 s (and once the beat's narration has finished) the scene fades to a `TWO MONTHS LATER` card (4.5 s), then to `home`. `home` is the apartment at night with her at the mirror in the mask, a clock panel, and three messages popping up beside her reflection at 3, 6.5 and 10 s (Maya 1w, Theo 4d, Priya 2d, first names only). After 14.5 s (and the narration) it fades back to the clinic (`return`). She is released at the Atelier's west entrance and walks east to the Permanence Suite, where scene 05 plays as before. The case is empty.
- **Face.** Her face stays on the `original` preset with natural skin the whole time. Only the mask carries the contours. `WornMask` (in `products/PreviewMask.jsx`) follows the head bone and takes the avatar's facing. In `home` it is on from the first frame (`instant`), and the shot is over her shoulder from behind, so her face is only seen in the mirror, under the mask. The avatar and the mask mount in the same `Suspense`.
- **Environment swap.** `envFor(state)` (in `scenes.js`) says the home beat is the apartment while the scene stays 04. `App.jsx` and the audio layer use it, so the apartment hum plays and the apartment scene mounts with `maskBeat`. In that mode the dock, wand, Season Key, season and maintenance widgets and the face portraits are all hidden. The HUD shows `HOME` in place of the scene number, dots and title.
- **Narration.** Scene 04's main narration is unchanged. `scenes.js` gained `beats.tryon` and `beats.home`, played by a new `audio.playBeat(sceneId, key)` that reuses the same timing, subtitles and gating (optional files `scene-04-tryon.*`, `scene-04-home.*`). Phase changes between beats go through `fadeThrough`, so each waits for its narration (the soft `listening…` shows if you are early).
- **Sounds (existing only).** `activate` on pickup, `confirm` on the try-on and each message, `tick` per callout, `whoosh` on the time card.
- **Copy.** New `COPY.mask` block in `copy.js`.
- **Files touched.** `copy.js`, `scenes.js`, `layout.js` (`ATELIER_MIRROR`, `TRYON`), `ExperienceContext.jsx`, `audio.js`, `AudioUI.jsx`, `App.jsx`, `DesignUI.jsx`, `ui.css`, `ClinicScene.jsx`, `ApartmentScene.jsx`, `Clinic.jsx`, `Apartment.jsx`, `PreviewMask.jsx`, `canvasTextures.js`.
- **Checked** in headless Chrome by jumping into `tryon` and `home`, and by running `done` with a synthetic E press: pickup, try-on, home and the return to the Atelier chained automatically. Not checked: the time card itself (the loading screen covered it in the one frame I took), the mask lifting out of the case, and walking from the return spawn to the Permanence door.
- **Known issues.** The mask is a flat, pale shell in the mirror and its contour lines are faint at reflection distance (they read better from the side). The callouts are drei `Html` overlays pinned to the mirror image of her face, so they are only approximately aligned with the reflected face. The mask fit (`FIT`, `OFFSET`) was tuned by eye on one camera and may need a look on a real display. The mirror renders at 768×1152, one extra scene pass while it is on screen.


## Change 2 — App Notifications (scene 06, after the Night Wand routine)
- **Flow.** After the routine and the Season Key shot, scene 06 enters `homePhase: 'phone'` (new). `PhoneUI` (new, `src/ui/PhoneUI.jsx`): a graphite phone card (champagne accent, amber alerts, Cormorant) rises and buzzes; four alerts arrive in turn (Season 07, new profiles, maintenance, renewal), then three profile cards (Season 06 current, Season 07, Signature) with prev/next, the line "An upgrade changes your permanent face — not a filter, not a mask.", and Upgrade / Not now. Both fade into scene 07 once the closing narration finishes. About 35–45 s, player-paced at the end.
- **Scene 07 tweak.** `upgradeChoice` ('upgrade' | 'later') is stored in state. After 'later', 07 opens with "RENEWAL DATE REACHED. SEASON 07 APPLIED AUTOMATICALLY.", no Accept button, and starts the sync by itself after 4.5 s, then carries on as normal. After 'upgrade', 07 is unchanged.
- **Narration.** `scenes.js` scene 6 `beats`: `phone`, `upgrade`, `later`.
- **Sounds (existing only).** `activate` on the buzz, `tick` per alert, `confirm` on Upgrade, the automatic `click` on buttons.
- **Debug.** `?scene=6&phase=phone`, `?scene=7&choice=later`.
- **Files touched.** `copy.js` (`COPY.phone`, `COPY.season.renewed`), `scenes.js`, `ExperienceContext.jsx`, `ApartmentScene.jsx`, `App.jsx`, `AudioUI.jsx`, `FaceStudio.jsx` (Signature portrait added to `SEASON_FACES`), `SeasonUI.jsx`, `PhoneUI.jsx` (new), `ui.css`.
- **Checked** in headless Chrome: phone browse screen, and scene 07 after 'later'. Not checked: the alert sequence frame by frame, the Upgrade/Not now click through to 07, and the Signature card.
- **Known issues.** The phone is a 2D overlay, not an object in her hand. In headless the portraits in 07 were blank because they had not rendered yet (slow software GL), as in earlier stages.


## Change 3 — Handheld Night Wand (scene 06)
- **Flow.** `homePhase`: `walk` (wand rests in the dock, label "CHARGED · SYNCED") → E at the dock → `pickup` (a first-person hand lifts the wand, dock LED amber, "IN USE") → `wand` (over-the-shoulder at the mirror; hold the mouse and drag the wand over the glowing zones on her reflected face) → `return` ("PRESS E TO PUT THE WAND BACK") → `docking` (wand goes back; "SYNCING…" then "MAINTENANCE COMPLETE") → `key` → `done` → `phone` (unchanged from Change 2). The scene count and the phone beat are untouched.
- **Zones.** Forehead (1 spot), cheeks (2), jawline (2), chin (1), in that order; each spot fills a progress ring while the wand is held on it (about 1.1 s). The zones sit in front of her face, so the mirror shows them on her reflection. The pointer is mapped through the mirror (ray → plane of her reflected face → real face), so the wand follows what the player sees.
- **Her arm.** A two-link solve (shoulder → elbow → wrist) on `Bip01_R_UpperArm/Forearm/Hand`, run after the idle clip and blended in and out (`aimBone` in `Apartment.jsx`). The procedure-suite arm is a separate robotic rig, so only the idea was reused, not the code.
- **Wand LED.** A ring on the handle: amber pulse while working, solid champagne when a zone completes, double flash when all are done.
- **Checklist.** While the wand is in use the 3D mirror widgets are hidden (they were in the line of sight) and the same checklist (MAINTENANCE ROUTINE, four rows) is shown as a small on-screen card, ticking per zone (`state.wandDone`). The 3D checklist still ticks in the dock and key shots.
- **Dock.** Storage, charge and sync only: a status plate (LED plus label) above the wand. The old machine-driven wand animation is gone.
- **Narration.** Scene 06 rewritten: she lifts the wand from the dock herself and uses it on her own face; the dock only charges and syncs.
- **Sounds (existing only).** `activate` on pickup and docking, `tick` every 0.4 s while working, `confirm` on each zone and at the key.
- **Debug.** `?scene=6&phase=wand` (also `pickup`, `return`, `docking`, `key`, `done`, `phone`).
- **Files touched.** `Apartment.jsx` (rig, dock, zones), `ApartmentScene.jsx` (phases, shot, E key), `ApartmentUI.jsx`, `ExperienceContext.jsx` (`wandDone`, phase list, debug), `copy.js`, `scenes.js`, `AudioUI.jsx`, `ui.css`.
- **Checked** in headless Chrome: dock at rest, pickup (hand and "IN USE"), wand phase with real mouse drags through all six spots, ring fill, checklist ticks, "PRESS E" prompt, E, the wand back in the dock with "MAINTENANCE COMPLETE", then the phone beat. Not checked: the walk to the dock and the real E press there (the headless walker would not move), the "SYNCING…" frame, the double flash, sound by ear.
- **Known issues.** The pickup hand is a simple skin-and-sleeve shape, not her model; at the handoff to her own arm the wand jumps from that hand to her avatar's hand during the camera move. Her fingers stay open round the handle (no finger posing). The wand is held with the right hand only. The mouse has to be held down to work a zone (hovering just moves the wand).

## Change 4 — Crowd look (scenes 01, 02, 08)
- **Skin.** No porcelain on any crowd member (scene 08 included; porcelain stays on holograms, billboards, portraits and the live-face mirror). Each person gets a tone from a seven-step range (pale to deep), a per-person strength (0.3–0.7) and a soft roughness (0.55–0.75) with metalness 0. People kept on the `original` profile keep their raw skin texture.
- **Faces.** Profiles are now Refined 45%, Elevated 42%, Signature 13%, with about 4% left as the original face in scenes 01/02. Each face also gets a small per-bone jitter (scale about ±5%, offset about ±1 mm) so no two match. Scene 08 stays one profile (s07) with half the jitter.
- **Clothing, hair, scale, timing.** The clothes are recoloured in the shader to a palette (ivory, charcoal, champagne, sage-grey, taupe, slate, sand, muted rose), keeping the folds and shading. Hair colour varies (about a quarter natural, the rest brown, dark, blond, silver); the recolour only reaches the hair material, so the dark base of the hair in the head texture stays dark and the effect is subtle. Height/scale 0.94–1.06. Idle people get a clip offset and a 0.92–1.08 playback rate, so they no longer move in sync (walkers already did).
- **Accessories.** About 30% of people (not in scene 08) wear thin AR glasses, an earpiece, or both, in champagne, silver or charcoal. They are placed from the eye bones and ride on the head bone. Geometry and materials are shared between wearers.
- **Cost.** The 15-nearest limit and the 38 m cut-off are untouched. No new assets. The per-person look is a plain props object (`look`) on `Avatar`; the hero does not use it.
- **Debug.** `?debug=avatars&view=crowd` (a row of twelve looks) and `view=crowdface` (five close-ups with accessories; `&cloth=%23ff00ff&hair=%2300ff00` forces colours to prove the recolour).
- **Loader fix (needed along the way).** The loading screen could stay up forever on "77 / 76 · Infinity%" with the scene already rendered behind it (seen in headless Chrome on scene 02 after this change). It now lets go 2.5 s after everything that started has finished, and the percentage is clamped. This was a latent problem, not caused by the crowd code itself.
- **Checked** in headless Chrome: the debug rows and close-ups, scenes 01, 02 and 08 (crowds render, tones, clothes, glasses and earpieces visible, scene 08 uniform but realistic).
- **Known issues.** Skin and clothing are separated by hue, so a tan or skin-coloured top (one jumper in the male_03 model) is treated as skin and picks up the skin tint instead of the clothing colour. Hair recolour is partial (see above). Faces are small at crowd distance, so the glasses are only visible from within a few metres. A React "Maximum update depth exceeded" console error shows up intermittently on scenes 01/02; it also appears without this change and has not been tracked down.

## Change 5 — Subscription lapse and gradual degradation (scene 08 slot)
- **Flow.** Scene 08 is now "The Lapse" in her apartment at night (the existing cool, flat scene-08 grade). `lapsePhase`: `start` → `step1` → `step2` → `step3` → `end`, then a fade to the Archive. The flow skips scene 09 (08 → 10); `?scene=9`, the Drift (city variant, `COPY.drift`, `DRIFT_SCENE` in `scenes.js`) and the Resistance code are all kept. Scene count (10) and `?scene=N` links are unchanged.
- **Opening.** The shot is the dock: the wand untouched on it, LED dim, label "SYNC OVERDUE", key on its tray, mirror widgets off. Narration: "Life gets busy. One missed session becomes two."
- **Steps.** Each step fades through black to a time card (ONE MONTH / THREE MONTHS / SIX MONTHS LATER), then an over-the-shoulder shot at the mirror; her face blends over about 4 s (rate 0.15) to `lapse1` (cheeks lose definition), `lapse2` (jaw softens), `lapse3` (brow, slight asymmetry). `lapse3` is the floor: cheeks about 1.2, jaw 0.9, some brow lift, so she never reaches the original face. Expression stays neutral. Skin loses a little sheen (optimised mix 0.45 → 0.32, roughness 0.8 → 0.58). After each card her phone shows an overdue notice (maintenance missed, renewal overdue, profile support paused), stacking up.
- **End.** The phone shows "RESTORE ORIGINAL PROFILE — UNAVAILABLE. Original geometry archived. Renewal restores Season 07 only." and the closing narration; then the fade to scene 10.
- **Narration.** Scene 8 narration is the opening line; `beats.step2`, `step3`, `end` are the other three lines you gave. Sounds reuse `whoosh` per step and `tick` at the end.
- **Debug.** `?scene=8&phase=step1|step2|step3|end` (a debug jump starts at that step's face without the morph).
- **Files touched.** `scenes.js`, `copy.js` (`lapse`, `dockStatus.overdue`), `facePresets.js` (`lapse1-3`), `ExperienceContext.jsx` (`lapsePhase`, skip 09), `ApartmentScene.jsx`, `Apartment.jsx`, `App.jsx`, `AudioUI.jsx`, `ui.css`, new `LapseUI.jsx`.
- **Checked** in headless Chrome: the dock opening, the step-1 and step-3 mirror shots, the end card, and a full unattended run: start, three cards with their notices, the end card, then scene 10 (scene 09 skipped).
- **Known issues.** At the mirror the face is small, so the three steps are subtle (as asked) and easy to miss; the mirror frame is out of shot, so the reflection reads as a second person standing in the room, with only her back of head in the left foreground in the step-2/3 views. The phone is a 2D overlay. Narration for step 1 comes from the opening line (there is no separate step-1 line).

### Change 5 follow-up — lapse fixes
- **Mirror shot.** The camera now stands beside her, near the mirror's edge, so the mirror's brass edge and dark frame are in shot at the right and the reflection reads as a reflection (her real body is out of frame). Narrower lens, so her head fills about 28% of the frame height (a full third and the mirror edge together are not possible from behind her: the reflection sits behind the glass).
- **Season 07 against now.** At each step, once the notice is up, a small card shows the Season 07 portrait beside the current one (`lapse1/2/3`) for about 7 s, with a thin amber outline tracing the Season 07 cheek and jaw contour on both, so the softening shows against it. The portraits come from `LAPSE_FACES` (rendered once in this scene) and the card waits until both are ready.
- **Step 1 narration.** `beats.step1`: "At first, nobody notices. Not even her."
- **Checked** in headless Chrome: the new mirror shot (steps 2 and 3) and the compare card (step 3, with the Season 07 portrait and the outline; the "now" portrait had not rendered in that frame in the slow software renderer, so the card now waits for it). Not re-run: the full unattended pass with the new narration line.
- **Known issues.** The amber outline is an approximate trace, not fitted to each portrait. The lapse portraits use the standard optimised skin, so the sheen change is not in them.

## Change 6 — Visible Season 07 upgrade on her real face (scene 07)
- **Flow.** Ready → (Accept, or auto after "Not now") → key syncs → once the narration has finished, a cut to her at the apartment mirror (`seasonPhase: 'morph'`, same framing as the lapse shot, mirror edge in frame) → the three heads → scene 08. The overlay is gone during the morph.
- **Morph.** About 0.6 s after the cut her face blends from the s06 preset to s07 (Avatar rate 0.12, about 5 s to settle; she starts the shot already on s06). The s07 preset was not changed: the s06→s07 difference (cheeks 1.1→1.5, jaw 0.95→0.75, brow +0.18→+0.5) reads at this distance. A thin amber scan line sweeps the reflection top to bottom over 5 s (`.morph__scan`). Callouts "BROW +1.5 mm", "CHEEK +3%", "JAW +2%" appear one by one beside her. At 6 s: "SEASON 07 APPLIED. / PERMANENT PROFILE UPDATED." The morph holds 9.5 s (`SEASON_TIMES.morph`).
- **Narration.** `SCENES[7].beats.morph`: "No mask this time. No preview. The update is written into her face." Sound: `scan` at the start of the morph.
- **Portraits.** The scene 07 app panel stays invisible until both portraits (s06, s07) are rendered, and the auto-sync timer waits for them too.
- **Mirror widgets** (season and maintenance text on the glass) are hidden during the morph and the camera move to the heads.
- **Debug.** `?scene=7&phase=morph` (add `&choice=later` for the automatic path).
- **Checked** (headless Chrome): the morph shot with callouts and the applied line; the three heads (Original, Season 06, Season 07) visibly different. **Not seen:** the scan line itself (the software renderer is too slow and uneven to catch a frame in its 5 s sweep), and the full unattended flow from Accept.
- **Known issues.** The callouts and scan line are screen-space and tuned to this camera, not tied to the face. At this distance the S06→S07 change is visible but subtle in the reflection; the preset could be pushed further if you want it bolder.

## Change 7 — Narration pass, voice-over, ambient bed
- **Script (Part A).** All narration now lives in `docs/narration.md` (20 lines, in play order). `scenes.js` reads it (`?raw` import), so the subtitles, the scene timing and the voice-over share one source. Scene 02 has the new approval-culture line. Scene 10's on-screen statement gains "ORIGINAL PROFILE: ARCHIVED. NOT RESTORABLE." before "YOU WERE NEVER INCOMPLETE." (the logo and the exit were pushed back by 3 s to fit). Every other line is unchanged.
- **Scene 02 wording** (`copy.js`): "PREVIEW APPROVAL: 58%." / "NOT YET A TRENDING PROFILE." / "TRENDING PROFILE AVAILABLE — SEASON 07."; the NPC reads "PREVIEW APPROVAL 84% · TRENDING PROFILE". The public board and the scene 01 tier board follow: label "PREVIEW APPROVAL", tiers TRENDING / APPROVED / STANDARD / IN REVIEW (was Elite / Prime / Standard / Unoptimised). Scene 03's "FACE FIT SCORE: 62/100" was left alone.
- **Voice-over (Part B).** `npm run vo` (scripts/vo.mjs) turns docs/narration.md into `public/audio/vo/<id>.mp3` (64 kbps mono, loudness-levelled, about 2 MB in all) and `manifest.json` (text, length, per-sentence timing). Each sentence is spoken separately with a short pause (0.35 s; 0.8 s between paragraphs), so the subtitles follow the real audio. Only changed lines are redone; `npm run vo -- --force` redoes all; `VO_VOICE` and `VO_RATE` override the voice and the pace. The voice is **Samantha** at 165 wpm: the Premium voices (Ava, Zoe) are not installed. To use a recorded voice, replace a file in `vo/` and its manifest entry, or drop `<id>.mp3` into `public/audio/` (the old lookup still works). If a manifest entry's text no longer matches the script, the app warns in the console and falls back to timed subtitles.
- **Ducking.** The ambient bed drops 40% under the voice (fades 0.3 s in, 0.8 s out). There is no music track, so the ambient bed is all that ducks. UI sounds are not ducked.
- **Ambient (Part C).** The beds already crossfade between scenes. Now the end screen keeps the quiet archive bed (it used to go silent), and the city, clinic and apartment beds each have sparse events (a far vehicle or vent swell, now and then a soft chime) every 6–16 s so a long walk is never dead air. The archive's silence in scene 10 is deliberate and was kept.
- **Walk times** (walk 2 m/s): the longest idle stretches are scene 02's walk to the clinic door (about 10 s), scene 03's walk between the scan room and the atelier (about 6 s) and scene 01's walk to the archway (about 6 s). Nothing is over 15 s, so no trigger was moved; the narration and the new ambient events fill them.
- **Checked** (headless Chrome, dev server): scene 02 shows the new "PREVIEW APPROVAL" boards; scene 09 resolves `/audio/vo/scene-09.mp3` from the manifest, and its subtitle cues advance with the audio (sentence 3, then 4). `npm run vo` runs end to end (20 files, 2.1 MB; a second run skips everything unchanged); the production build copies public/audio/vo. **Not checked:** how it sounds (I can't listen), the ducking level by ear, the scene 10 archive statement with the third line on screen, and the new ambient events by ear.

## Polish 1, Pass A — visual quality (awaiting approval before Pass B)
Visual only: no story, scene order, trigger, layout or collision changes. New dependency (approved): `@react-three/postprocessing`.
- **Post** (`src/scenes/look.jsx`, one config with per-scene tweaks): ACES tone mapping, bloom on over-bright sources only (threshold 1.05), vignette, faint grain, SMAA. Not mounted on the landing screen.
- **Environment light:** one Poly Haven CC0 HDRI (1k, `public/hdri/`, about 8 MB in all) per environment replaces the Lightformer rigs. They are white-balanced toward warm ivory (the originals turned the city and archive blue and cold). Hemisphere, directional and point lights are lowered to match.
- **Practical lights** (`src/environments/finish.jsx`): cove glow and wall wash in the clinic, apartment and archive; sconces in all three; a table lamp on the apartment sideboard. They are glowing meshes plus additive washes, so no extra real lights.
- **Bevels:** boxes and capped cylinders in the environments and products have softened edges.
- **Materials:** porcelain, silver, chrome, charcoal, stone, floors and the city plaza are rougher; no flat pure white or black surfaces.
- **Quality toggle:** HQ button or Q (`?quality=low`). Today low only removes grain; Pass B's AO and depth of field will hang off the same switch.
- **Walk-to beacons** were brightened, because the new tone mapping made them faint.

### Screenshots
Before and after per view in `docs/polish1/before` and `docs/polish1/after`; side by side (left before, right after) in `docs/polish1/compare`.

### Frame rate
Headless Chrome, M3 Pro GPU, 1400x850 at dpr 1.5, frame cap off. These are throughput figures for comparison, not what a viewer sees.

| View | Before | After, high | After, low |
|---|---|---|---|
| city 01 | 379 | 206 | 215 |
| city 02 | 338 | 208 | 217 |
| clinic 03 | 515 | 228 | 240 |
| clinic 04 | 490 | 222 | 235 |
| clinic 05 | 496 | 222 | 241 |
| apartment 06 | 362 | 190 | 201 |
| apartment 07 | 395 | 208 | 220 |
| apartment 08 | 392 | 207 | 220 |
| underground 09 | 411 | 212 | 224 |
| archive 10 | 668 | 260 | 278 |

- **Checked:** build passes; all ten views render with no console errors; start from the landing screen and the Q toggle work.
- **Not checked:** a slower GPU; every beat of the story under the new look (only the ten views above); the procedure close-up and the end screen.
- **Known issues.** A soft hotspot remains on the clinic ceiling; the FORMA and PERMANENCE SUITE wall lettering is faint (it was before too).

## Polish 1, Pass B — visual quality
Visual only: no story, scene order, trigger, layout or collision changes. Pass A was approved first; the city was then warmed toward amber (retinted HDRI, sky fill and tower glass).
- **Grounding:** soft contact shadows under furniture and standing characters (baked decals, no shadow maps), plus N8AO at half resolution.
- **Textures** (`public/textures`, 1.3 MB): marble, plaster, oak, walnut, linen, concrete (Poly Haven) and brushed metal (ambientCG), all CC0. `src/environments/surfaces.js` tiles them in world metres and uses them as greyscale detail, so palette colours are unchanged. The city plaza keeps its drawn paving.
- **Set dressing** (`src/environments/dressing.jsx`, `public/models/props`, 3.5 MB): Poly Haven plants, vases, bowl and photo frame; books, sheer curtains, rugs and framed abstracts made in code. Placed on furniture, on walls or between the walk bounds and the walls. The city got no new props.
- **Depth of field:** only in the try-on mirror, procedure, wand, upgrade and lapse shots, plus the dock shot that opens the lapse. A mirror records the depth of its glass, so the reflection stays sharp and only things in front of it blur.
- **Camera:** shots that jumped now glide; the hand-back from a guided shot to walking eases over 1.2 s; a very slight idle sway (off with reduced motion).
- **Low quality** (HQ button, Q or `?quality=low`) now removes AO, depth of field, bloom and grain.
- **Debug:** `?scene=5&phase=applying` added.

### Screenshots
`docs/polish1/pass-b/before`, `after`, and side by side in `compare` (left before, right after).

### Frame rate
Same method as Pass A (M3 Pro, 1400x850 at dpr 1.5, frame cap off); runs vary by about 10%.

| View | Pass A high | Pass B high | Pass B low |
|---|---|---|---|
| city 01 | 209 | 125 | 241 |
| city 02 | 204 | 118 | 243 |
| clinic 03 | 213 | 131 | 258 |
| clinic 04 | 205 | 125 | 259 |
| clinic 05 | 225 | 124 | 256 |
| apartment 06 | 188 | 110 | 194 |
| apartment 07 | 208 | 98 | 232 |
| apartment 08 | 208 | 90 | 238 |
| underground 09 | 213 | 122 | 226 |
| archive 10 | 262 | 144 | 291 |
| try-on mirror | 172 | 86 | 182 |
| procedure | 221 | 99 | 239 |
| wand | 203 | 96 | 226 |

- **Checked:** build passes; the 13 views render; start, Q toggle, the scan hand-back and the dock-to-mirror lapse move, with no console errors.
- **Not checked:** a slower GPU; a full run through the story; the end screen; the sway by eye; the other hand-backs from guided shots.
- **Known issues.** The clinic ceiling hotspot remains; the clinic wall lettering is still faint; contact shadows are fixed decals, so seated and reclined figures rely on the furniture's shadow.

## Change 8 — new ending, tighter pacing
Flow is now 01–07, **08 Missed Maintenance**, 10 Archive. Scene 09 (Resistance) stays out of the run (`?scene=9`).

- **Phone removed:** scene 06 ends after the Season Key; the alerts, profile cards, Upgrade / Not now, the "later" path into scene 07 and their audio are gone.
- **The Lapse replaced** (time cards, phone notices, comparison card, restore-unavailable): one sequence. The untouched dock ("SYNC OVERDUE"), then close on her mirror while her face comes apart (dull skin, patches, under-eye shadows and folds, sagging, the mask seams cracking and peeling, glitch bursts), as notifications arrive faster, stack and fade. Then the Archive, unchanged. Skin shader in `Avatar.jsx`, overlay in `src/ui/DecayUI.jsx`; frames in `docs/change8/missed-maintenance.jpg`. `?scene=8&phase=alerts` jumps in.
- **Pacing:** `src/state/tempo.js` (1.4x) drives camera moves, timed animations and holds; walk 2 → 3 m/s; fades 0.6 → 0.4 s; spawn or release points moved closer to the next trigger in scenes 02, 03, 04 and 06 (no layout or collision changes). Scene 10 keeps its timing and audio.
- **Voice:** pauses between sentences 0.35 → 0.2 s and paragraphs 0.8 → 0.4 s, silence trimmed around each sentence, start delay 0.9 → 0.35 s. `npm run vo` re-cuts existing audio when only the pauses change. Narration in a run: 271 → 205 s. **Use `VO_ENGINE=elevenlabs npm run vo`**: a plain `npm run vo` would re-voice everything with the Mac voice.
- **Dev timer:** T.

### Narration removed (all part of the phone or the old Lapse)
- scene-06-phone: "Her phone buzzes. FORMA does not wait to be asked. Upgrades, new profiles, reminders and renewals all arrive in the same place."
- scene-06-upgrade: "She chooses to upgrade. This time the change is to the face itself, not a filter or a mask."
- scene-06-later: "She chooses not now. The upgrade is applied at renewal."
- scene-08: "Life gets busy. One missed session becomes two."
- scene-08-step1: "At first, nobody notices. Not even her."
- scene-08-step2: "Nothing breaks. The contours just soften, a little more each week."
- scene-08-step3: "She no longer looks like Season 07. She no longer looks like herself either."
- scene-08-end: "The original was archived on the day she committed. There is no version of her to go back to."

### Timings
Automated full run (real walking, collision, triggers and narration lengths; choices made instantly), M3 Pro.

| Scene | Time |
|---|---|
| 01 Optimised City | 0:24.9 |
| 02 Social Mirror | 0:18.9 |
| 03 Clinic | 0:18.9 |
| 04 Atelier (with home beat) | 0:55.4 |
| 05 Commitment | 0:22.6 |
| 06 Life After | 0:21.2 |
| 07 Season 07 | 0:32.6 |
| 08 Missed Maintenance | 0:20.8 |
| 10 Archive | 0:27.0 |
| **Total** | **4:02** |

- **Checked:** build passes; the full run from Enter to the end screen with no console errors; the T overlay.
- **Not checked:** the audio by ear (trimmed sentence edges, the new sounds); a run by a person; the new sequence on low quality.


## Working rules
- Added "Working efficiently" to CLAUDE.md (short reports, build-only checks, no screenshots or test runs unless asked).

## Clinic and transition fixes
- 04 opens facing the three profiles. The case and post-print position are unchanged. 03 separates the scan panel and lettering and depth-tests hair. 05 shares clinic lighting and HDRI, with lighter blur and a head-aligned cushion.
- Shared 400 ms crossfade holds the outgoing frame during loading. Eased the 02 mirror hand-back through the gap. Reviewed routing for 01→02→03→04 (including home and return)→05→06→07→08→10. Scene 09 remains debug-only.
- Visual checks pending for hair, cushion contact and transitions. Story and narration unchanged.

## Scene 03 scan
- Fixed the hoop in front of the face and limited the light sweep to chin through crown. Corrected near-black crown shading on the seated head and inset the panel with narrow-screen framing. Checked mesh bounds and atlas samples. Visual verification pending.

## Readability pass — scenes 01–10
- Unified subtitles, HUD, guides, titles, choices, notifications, callouts and credits in Cormorant Garamond 600 at 16/21/32 px. Main dark and light CSS surfaces calculate to 10.1:1 and 11.5:1 against worst-case solid backdrops.
- Shared 3D type and fitted backings for boards, prompts, walls, mirrors, device labels and archive displays. Broadened close-up focus for labels. No copy, narration or sequence changes. Rendered contrast and framing remain visually unverified.

## Character polish
- Matched the seated and reclined arm poses and clinic cushions to the hero mesh. Sampled static contact clearances were within 1 mm. Added warm skin shading, idle breathing and head turns, and 3–6 s blinks. Kept decay and closed-eye beats, and restricted grid lines to scanning.
- City boards and mirrors now bind textures directly. Portrait capture advances once per preset and skips cached faces. Browser verification of the update-depth error and animated contact is pending.

## In-world lettering follow-up
- Removed per-label plates and restored the original light font, sizes, tracking and wall colours. Glass boards use ivory lettering with soft shadows and slightly darker glass. Subtitles, walking hints and notifications share rounded backings. Character changes preserved.

## Scene 06 Night Wand grip
- Attached the handle to a right-palm socket. Matched the first-person dock hand to the same finger rig, with eased closure, lift, return and release.
- Checked pickup, mirror close-up while pressing, and put-down in Chrome. Sampled finger and palm clearance against the handle through the grip motion.
