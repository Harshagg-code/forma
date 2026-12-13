// One entry per scene. `narration` is verbatim from docs/context1.md.
// `spawn` is where the player starts (pos[1] is eye height, look = point they face). `bounds` keeps
// the player in the walkable area: { cx, cz, r } circle or { minX, maxX, minZ, maxZ } rectangle.
// Clinic and city are real; the other environments' spawns are provisional until they are built.
// On-screen lines (billboards, scores, UI labels) live in copy.js, not here.
import { APT_BOUNDS, AR_BOUNDS, CLINIC_ZONES, UG_BOUNDS } from '../environments/layout.js'

const CLINIC_BOUNDS = { zones: CLINIC_ZONES } // three connected rooms, walkable between them

export const SCENES = [
  {
    id: 1,
    title: "The Optimised City",
    environment: 'city',
    spawn: { pos: [0, 8.65, 28.6], look: [0, -1, -18] },
    bounds: { minX: -10.5, maxX: 11.8, minZ: 27.3, maxZ: 36 }, // right end leads to the street entrance (archway at x=12, z=29.5)
    narration: `"Welcome to 2037.

Technology has transformed almost every aspect of human life. But one of the biggest changes has been something far more personal.

The human face.

What was once natural and unique has become something that can be designed, modified, upgraded and maintained.

Beauty is no longer just a personal preference. It has become a measurable standard."`,
  },
  {
    id: 2,
    title: "The Social Mirror",
    environment: 'city',
    spawn: { pos: [0, 1.65, 22], look: [3, 2, 4] },
    bounds: { minX: -15, maxX: 15, minZ: -14.5, maxZ: 25 }, // far end reaches the FORMA clinic door on the pavilion
    narration: `"Facial optimisation has become part of everyday life.

Your appearance influences how you are perceived, how you present yourself and how society responds to you.

Algorithms continuously compare faces against changing standards.

A face that was considered desirable last year may already be considered outdated.

People are no longer simply asking, 'Do I like how I look?'

They are asking, 'Am I still relevant?'"`,
  },
  {
    id: 3,
    title: "The FORMA Clinic",
    environment: 'clinic',
    spawn: { pos: [0, 1.65, 12], look: [0, 1.5, -1] },
    bounds: CLINIC_BOUNDS,
    narration: `"FORMA was created to make facial transformation personal, precise and accessible.

Every transformation begins with a baseline.

The customer's face is scanned and converted into a detailed digital profile.

This profile becomes the reference point for every future modification."`,
  },
  {
    id: 4,
    title: "The Design and Preview Atelier",
    environment: 'clinic',
    spawn: { pos: [9.6, 1.65, 0], look: [20, 1.7, 0] },
    bounds: CLINIC_BOUNDS,
    narration: `"With the baseline registered, the customer can begin designing their next appearance.

FORMA's AI generates personalised facial profiles based on selected preferences and current design trends.

Before committing, the customer can experience their proposed appearance through a custom Preview Mask.

The future face is no longer just an image on a screen.

It becomes something they can physically experience."`,
    // short extra narration for the beats inside this scene (see audio.playBeat)
    beats: {
      tryon: `"She sees the face FORMA has designed for her, but only through the mask.

The contours are a proposal. Her own face is unchanged underneath, and nothing has been committed."`,
      home: `"Two months pass. The mask has become part of her evening routine, and other people have noticed.

The compliments arrive without her asking. She has grown used to this face, and the mask no longer feels like enough."`,
    },
  },
  {
    id: 5,
    title: "The Commitment",
    environment: 'clinic',
    spawn: { pos: [24.6, 1.65, 0], look: [33, 1.6, 0] },
    bounds: CLINIC_BOUNDS,
    narration: `"Once the customer approves the target profile, the transformation is authorised.

The Permanence Ampoule represents the point of commitment.

The customer is no longer simply trying a new appearance.

They are entering a long-term relationship with the FORMA system.

The transformation is permanent, but maintaining the selected profile comes with an ongoing subscription."`,
  },
  {
    id: 6,
    title: "Life After Transformation",
    environment: 'apartment',
    spawn: { pos: [3.2, 1.65, 3.1], look: [-4, 1.5, 0.3] },
    bounds: APT_BOUNDS,
    narration: `"Transformation is not the end of the process.

She lifts the Night Wand from its dock and passes it over her own face. The dock only charges and syncs.

Her Season Key authenticates the active profile and provides access to the latest licensed updates.

Maintaining your face has become as routine as charging your phone."`,
    beats: {
      phone: `"Her phone buzzes. FORMA does not wait to be asked. Upgrades, new profiles, reminders and renewals all arrive in the same place."`,
      upgrade: `"She chooses to upgrade. This time the change is to the face itself, not a filter or a mask."`,
      later: `"She chooses not now. The upgrade is applied at renewal."`,
    },
  },
  {
    id: 7,
    title: "Season 07: The Continuous Upgrade",
    environment: 'apartment',
    spawn: { pos: [3.2, 1.65, 3.1], look: [-4, 1.5, 0.3] },
    bounds: APT_BOUNDS,
    narration: `"Beauty standards continue to evolve.

Every season introduces new profiles, new preferences and new expectations.

FORMA releases updated facial profiles periodically.

Customers are encouraged to keep upgrading to remain aligned with the latest standard.

What begins as a choice slowly becomes an expectation."`,
  },
  {
    id: 8,
    title: "The Lapse",
    environment: 'apartment',
    spawn: { pos: [3.2, 1.65, 3.1], look: [-4, 1.5, 0.3] },
    bounds: APT_BOUNDS,
    narration: `"Life gets busy. One missed session becomes two."`,
    // short narrations for the steps inside this scene (see audio.playBeat); step 1 follows the opening line
    beats: {
      step1: `"At first, nobody notices. Not even her."`,
      step2: `"Nothing breaks. The contours just soften, a little more each week."`,
      step3: `"She no longer looks like Season 07. She no longer looks like herself either."`,
      end: `"The original was archived on the day she committed. There is no version of her to go back to."`,
    },
  },
  {
    id: 9,
    title: "The Other Side: Resistance",
    environment: 'underground',
    spawn: { pos: [-4.4, 1.65, 1.4], look: [2, 1.5, -1] },
    bounds: UG_BOUNDS,
    narration: `"Not everyone accepted the new standard.

Some began rejecting facial optimisation.

They questioned the idea that identity should be measured, upgraded or maintained through a subscription.

Underground communities emerged to preserve original appearances and challenge the system.

They called themselves the Natural Registry."`,
  },
  {
    id: 10,
    title: "The Original Face",
    environment: 'archive',
    spawn: { pos: [0, 1.65, 2.4], look: [0, 1.4, -1.5] },
    bounds: AR_BOUNDS,
    narration: `"FORMA promised people the freedom to become whoever they wanted.

But somewhere along the way, the freedom to change became the pressure to change.

And the face that once made every person unique became something they had to continuously maintain.

By 2037, your face is no longer something you are born with.

It is something you subscribe to."`,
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
