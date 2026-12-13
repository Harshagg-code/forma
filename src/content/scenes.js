// One entry per scene. `narration` and `beats` come from docs/narration.md.
// `spawn` is where the player starts (pos[1] is eye height, look = point they face). `bounds` keeps
// the player in the walkable area: { cx, cz, r } circle or { minX, maxX, minZ, maxZ } rectangle.
// Clinic and city are real; the other environments' spawns are provisional until they are built.
// On-screen lines (billboards, scores, UI labels) live in copy.js, not here.
import narrationMd from '../../docs/narration.md?raw'
import { APT_BOUNDS, AR_BOUNDS, CLINIC_ZONES, UG_BOUNDS } from '../environments/layout.js'

// Narration lives in docs/narration.md (the same file `npm run vo` voices): `## scene-NN` and `## scene-NN-<beat>` sections.
const NAR = {}
narrationMd.split(/^## /m).slice(1).forEach((sec) => {
  const [head, ...rest] = sec.split('\n')
  NAR[head.split(/\s/)[0]] = rest.filter((l) => !l.startsWith('>')).join('\n').trim()
})
const nar = (id) => NAR[id] ?? ''

const CLINIC_BOUNDS = { zones: CLINIC_ZONES } // three connected rooms, walkable between them

export const SCENES = [
  {
    id: 1,
    title: "The Optimised City",
    environment: 'city',
    spawn: { pos: [0, 8.65, 28.6], look: [0, -1, -18] },
    bounds: { minX: -10.5, maxX: 11.8, minZ: 27.3, maxZ: 36 }, // right end leads to the street entrance (archway at x=12, z=29.5)
    narration: nar('scene-01'),
  },
  {
    id: 2,
    title: "The Social Mirror",
    environment: 'city',
    spawn: { pos: [0, 1.65, 22], look: [3, 2, 4] },
    bounds: { minX: -15, maxX: 15, minZ: -14.5, maxZ: 25 }, // far end reaches the FORMA clinic door on the pavilion
    narration: nar('scene-02'),
  },
  {
    id: 3,
    title: "The FORMA Clinic",
    environment: 'clinic',
    spawn: { pos: [0, 1.65, 12], look: [0, 1.5, -1] },
    bounds: CLINIC_BOUNDS,
    narration: nar('scene-03'),
  },
  {
    id: 4,
    title: "The Design and Preview Atelier",
    environment: 'clinic',
    spawn: { pos: [9.6, 1.65, 0], look: [20, 1.7, 0] },
    bounds: CLINIC_BOUNDS,
    narration: nar('scene-04'),
    // short extra narration for the beats inside this scene (see audio.playBeat)
    beats: {
      tryon: nar('scene-04-tryon'),
      home: nar('scene-04-home'),
    },
  },
  {
    id: 5,
    title: "The Commitment",
    environment: 'clinic',
    spawn: { pos: [24.6, 1.65, 0], look: [33, 1.6, 0] },
    bounds: CLINIC_BOUNDS,
    narration: nar('scene-05'),
  },
  {
    id: 6,
    title: "Life After Transformation",
    environment: 'apartment',
    spawn: { pos: [3.2, 1.65, 3.1], look: [-4, 1.5, 0.3] },
    bounds: APT_BOUNDS,
    narration: nar('scene-06'),
    beats: {
      phone: nar('scene-06-phone'),
      upgrade: nar('scene-06-upgrade'),
      later: nar('scene-06-later'),
    },
  },
  {
    id: 7,
    title: "Season 07: The Continuous Upgrade",
    environment: 'apartment',
    spawn: { pos: [3.2, 1.65, 3.1], look: [-4, 1.5, 0.3] },
    bounds: APT_BOUNDS,
    narration: nar('scene-07'),
    // the morph at her mirror (see audio.playBeat)
    beats: { morph: nar('scene-07-morph') },
  },
  {
    id: 8,
    title: "The Lapse",
    environment: 'apartment',
    spawn: { pos: [3.2, 1.65, 3.1], look: [-4, 1.5, 0.3] },
    bounds: APT_BOUNDS,
    narration: nar('scene-08'),
    // short narrations for the steps inside this scene (see audio.playBeat); step 1 follows the opening line
    beats: {
      step1: nar('scene-08-step1'),
      step2: nar('scene-08-step2'),
      step3: nar('scene-08-step3'),
      end: nar('scene-08-end'),
    },
  },
  {
    id: 9,
    title: "The Other Side: Resistance",
    environment: 'underground',
    spawn: { pos: [-4.4, 1.65, 1.4], look: [2, 1.5, -1] },
    bounds: UG_BOUNDS,
    narration: nar('scene-09'),
  },
  {
    id: 10,
    title: "The Original Face",
    environment: 'archive',
    spawn: { pos: [0, 1.65, 2.4], look: [0, 1.4, -1.5] },
    bounds: AR_BOUNDS,
    narration: nar('scene-10'),
  },
]

// The old scene 08 (The Drift), kept for reference and not in the flow.
export const DRIFT_SCENE = {
  id: 8,
    title: "The Drift",
    environment: 'city',
    spawn: { pos: [8, 1.65, 4.8], look: [13.5, 1.6, 18] }, // where the opening pan hands over to the walker
    bounds: { minX: -15, maxX: 15, minZ: -2, maxZ: 25 },
    narration: `"Over time, millions of people begin choosing from the same recommended facial profiles.

Different individuals start converging towards similar appearances.

The system was designed to help people express their ideal selves.

But when everyone follows the same definition of perfection, individuality begins to disappear.

This phenomenon becomes known as THE DRIFT."`,
  }

export const getScene = (id) => SCENES.find((s) => s.id === id)

// The environment on screen right now: scene 04's home beat (the apartment, wearing the mask) is part of the Atelier scene.
export function envFor(state) {
  const scene = typeof state.stage === 'number' ? getScene(state.stage) : null
  if (!scene) return undefined
  return state.stage === 4 && state.atelierPhase === 'home' ? 'apartment' : scene.environment
}
