// Clinic floor plan: three circular rooms in a row along +x, joined by short corridors, plus an entrance
// corridor running south from the Scan Suite. Pure data, shared by Clinic.jsx and the scene bounds.
import { quick } from '../state/tempo.js'

export const ROOM_R = 6.4
export const ROOMS = {
  scan: { x: 0, z: 0 }, // Scan Suite (scene 03)
  atelier: { x: 15, z: 0 }, // Design and Preview Atelier (scene 04)
  permanence: { x: 30, z: 0 }, // Permanence Suite (scene 05)
}
export const ENTRANCE_Z = 13.5 // street door, with the FORMA logo above it
export const CORRIDOR_W = 2.6
export const WALL_H = 4.6

// walkable zones for the Walker (rooms, corridors, entrance corridor)
export const CLINIC_ZONES = [
  { cx: ROOMS.scan.x, cz: ROOMS.scan.z, r: ROOM_R - 0.5 },
  { cx: ROOMS.atelier.x, cz: ROOMS.atelier.z, r: ROOM_R - 0.5 },
  { cx: ROOMS.permanence.x, cz: ROOMS.permanence.z, r: ROOM_R - 0.5 },
  { minX: 5, maxX: 10, minZ: -1.0, maxZ: 1.0 },
  { minX: 20, maxX: 25, minZ: -1.0, maxZ: 1.0 },
  { minX: -1.6, maxX: 1.6, minZ: 4.5, maxZ: ENTRANCE_Z - 0.6 },
]

// head of the seated customer in the Scan Suite
export const CHAIR_POS = [0, 0, -0.7]
export const HEAD_POS = [0, 1.28, -0.7]

// Atelier stations (world coordinates). Each faces into the room.
export const DESIGN_SCREEN = { pos: [17.6, 0, -3.9], rotY: -0.7 }
export const CHAMBER = { pos: [18.0, 0, 3.6], rotY: -2.3 }
export const CASE = { pos: [14.2, 0, 4.6], rotY: 2.97 }
// the try-on mirror on the Atelier's north wall, and where she stands in front of it (facing north, towards the glass)
export const ATELIER_MIRROR = { pos: [14.4, 1.45, -6.0], w: 1.5, h: 2.3 }
export const TRYON = { pos: [14.4, 0, -4.9], rotY: Math.PI }

// Permanence Suite (scene 05) stations: the procedure chair (legs towards the door, head to the east, robotic arm behind
// the head) and the glass case with the Permanence Ampoule. Both face into the room.
export const PROCEDURE = { pos: [ROOMS.permanence.x + 1.8, 0, -0.4], rotY: -1.9 }
export const AMPOULE = { pos: [ROOMS.permanence.x - 1.6, 0, 2.7], rotY: 2.31 }

// Apartment (scenes 06-07): one open-plan room at night, origin at the middle of the floor, north (-z) is the city window.
// Room x -5..5, z -4..4, ceiling 3.2. The smart mirror hangs on the west wall; the Maintenance Dock stands on a console beside it.
export const APT = { w: 10, d: 8, h: 3.2 }
export const MIRROR_SPOT = { pos: [-3.75, 0, -0.4], rotY: -Math.PI / 2 } // where she stands, facing the mirror
export const APT_MIRROR = { pos: [-4.96, 1.45, -0.4], w: 2.2, h: 2.7 }
export const DOCK = { pos: [-4.62, 0.82, 2.0] } // top of the console
export const HEADS_ROW = { z: -2.5, xs: [-0.85, 0, 0.85] } // scene 07: Original, Season 06, Season 07
export const APT_BOUNDS = { minX: -4.6, maxX: 4.6, minZ: -3.6, maxZ: 3.6 }
// furniture, as walker obstacles
export const APT_OBSTACLES = [
  { minX: 0.3, maxX: 2.9, minZ: -1.5, maxZ: -0.5 }, // sofa
  { cx: 1.6, cz: -2.4, r: 0.55 }, // coffee table
  { minX: -1.15, maxX: -0.25, minZ: -2.95, maxZ: -2.05 }, // armchair
  { minX: -4.98, maxX: -4.4, minZ: 1.3, maxZ: 2.7 }, // dock console
  { minX: -3.6, maxX: -0.6, minZ: 3.3, maxZ: 4 }, // sideboard
  { minX: 3.0, maxX: 4.3, minZ: 0.3, maxZ: 2.3 }, // kitchen island
  { cx: 2.55, cz: 0.75, r: 0.22 }, { cx: 2.55, cz: 1.3, r: 0.22 }, { cx: 2.55, cz: 1.85, r: 0.22 }, // stools
  { cx: 3.6, cz: -1.0, r: 0.25 }, // floor lamp
  { cx: 4.3, cz: -3.3, r: 0.4 }, { cx: -4.4, cz: -3.3, r: 0.4 }, // plants
  { cx: -3.75, cz: -0.4, r: 0.35 }, // the customer at the mirror
]

// scene 07 timings (seconds): the Season 07 key syncs, then the three heads are held before the fade to scene 08
// scene 08 (missed maintenance), seconds: the untouched dock, her mirror as it starts, the notifications, their fade
export const DECAY_TIMES = { dock: 3, mirror: 4, alerts: 11, fade: 2.2 }
export const SEASON_TIMES = { sync: quick(5), morph: quick(9.5), heads: quick(6.3) }

// Underground (scene 09): a concrete room under the city, origin at the middle of the floor. Entry stair in the south-west
// corner, exit door in the north wall.
export const UG = { w: 14, d: 10, h: 3.2 }
export const UG_BOUNDS = { minX: -6.5, maxX: 6.5, minZ: -4.5, maxZ: 4.5 }
export const UG_DOOR = { x: 4.5, z: -5 }
export const UG_OBSTACLES = [
  { minX: -3.0, maxX: 0.2, minZ: -3.9, maxZ: -2.6 }, // workbench
  { minX: 6.1, maxX: 7, minZ: -2.4, maxZ: 2.4 }, // shelving
  { minX: -7, maxX: -5.1, minZ: 1.7, maxZ: 5 }, // stair
  { cx: 2.2, cz: 0.9, r: 0.55 }, // the person holding the cast, on her stool
  { cx: -2.7, cz: 0.3, r: 0.4 }, { cx: -1.9, cz: 0.9, r: 0.4 }, { cx: -3.3, cz: 1.0, r: 0.4 }, // the group talking
  { cx: -1.4, cz: -1.9, r: 0.4 }, // at the old monitor
  { minX: 4.6, maxX: 6.4, minZ: 3.5, maxZ: 4.7 }, // crates
  { cx: -6.1, cz: -4.0, r: 0.45 }, // drum
  { minX: -6.6, maxX: -4.6, minZ: -3.3, maxZ: -1.0 }, // cot
  { cx: 1.4, cz: -3.7, r: 0.4 }, // cable spool
]

// Archive (scene 10): a small quiet gallery, origin at the middle of the floor, entrance in the south wall.
export const AR = { w: 8, d: 6.4, h: 3.4 }
export const AR_BOUNDS = { minX: -3.6, maxX: 3.6, minZ: -2.7, maxZ: 2.9 }
export const AR_CASE = { pos: [0, 0, -0.9] }
export const AR_OBSTACLES = [
  { minX: -0.55, maxX: 0.55, minZ: -1.45, maxZ: -0.35 }, // the case
  { minX: -2.9, maxX: -1.5, minZ: 0.55, maxZ: 1.05 }, { minX: 1.5, maxX: 2.9, minZ: 0.55, maxZ: 1.05 }, // benches
]

// Clinic obstacles (scenes 03-05): station props, the procedure chair and arm, the glass dividers.
// arcObstacles walks a chain of small circles along a cylinder arc (same angle convention as GlassArc).
function arcObstacles(cx, cz, radius, start, length) {
  const n = Math.max(2, Math.ceil((radius * length) / 0.4))
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = start + (length * i) / n
    return { cx: cx + Math.sin(a) * radius, cz: cz + Math.cos(a) * radius, r: 0.2 }
  })
}
const _pa = [Math.sin(PROCEDURE.rotY), Math.cos(PROCEDURE.rotY)] // chair axis in the world: +this is towards the feet
const along = (t) => [PROCEDURE.pos[0] + _pa[0] * t, PROCEDURE.pos[2] + _pa[1] * t]
export const CLINIC_OBSTACLES = [
  { cx: CHAIR_POS[0], cz: CHAIR_POS[2], r: 0.7 }, // scan chair and customer
  { cx: -2.3, cz: 1.2, r: 0.4 }, // the technician
  { cx: DESIGN_SCREEN.pos[0], cz: DESIGN_SCREEN.pos[2], r: 0.9 },
  { cx: CHAMBER.pos[0], cz: CHAMBER.pos[2], r: 1.0 },
  { cx: CASE.pos[0], cz: CASE.pos[2], r: 0.75 },
  { cx: ROOMS.atelier.x - 3.6, cz: -4.2, r: 0.75 }, { cx: ROOMS.atelier.x - 4.9, cz: 3.2, r: 0.75 }, // machines
  // procedure chair, her, and the robotic arm behind her head
  ...[-1.5, -0.8, 0, 0.8, 1.4].map((t) => ({ cx: along(t)[0], cz: along(t)[1], r: 0.5 })),
  { cx: along(-1.6)[0], cz: along(-1.6)[1], r: 0.55 }, // arm base
  { cx: AMPOULE.pos[0], cz: AMPOULE.pos[2], r: 0.75 },
  { cx: ROOMS.permanence.x + 3.4, cz: 3.0, r: 0.55 }, // pedestal
  ...arcObstacles(0, 0, 3.9, Math.PI * 0.62, 0.9), ...arcObstacles(0, 0, 3.9, Math.PI * 1.48, 0.9),
  ...arcObstacles(ROOMS.atelier.x, 0, 4.9, Math.PI * 0.05, 0.7),
  ...arcObstacles(ROOMS.permanence.x, 0, 4.6, Math.PI * 0.55, 0.8),
]

// City obstacles by variant (scenes 01, 02, 08): the pavilion drum, the platform columns, mirrors, boards, the hatch.
const box = (cx, cz, w, d) => ({ minX: cx - w / 2, maxX: cx + w / 2, minZ: cz - d / 2, maxZ: cz + d / 2 })
export const CITY_OBSTACLES = {
  platform: [{ cx: -11, cz: 27, r: 0.7 }, { cx: 0, cz: 27, r: 0.7 }, { cx: 11, cz: 27, r: 0.7 }],
  mirror: [
    { cx: 0, cz: -24, r: 8.4 }, // the pavilion
    box(-7, 7, 2.8, 0.7), box(0, 7, 2.8, 0.7), box(7, 7, 2.8, 0.7), // the mirrors
    { cx: -12.5, cz: 14, r: 0.7 }, { cx: 12.5, cz: 14, r: 0.7 }, { cx: -14, cz: 1, r: 0.7 }, { cx: 14, cz: 1, r: 0.7 }, // holo boards
    box(-12, 4, 3.6, 1.0), // the score board
    box(-10, -12, 3.6, 0.6), box(10, -12, 3.6, 0.6), // billboards beside the pavilion
  ],
  drift: [
    box(0, 7, 2.8, 0.7), { cx: 0, cz: 9.3, r: 0.4 }, // the outdated mirror and the person at it
    box(-4, 8, 2.6, 0.5), box(2.3, 8, 2.4, 0.5), box(6.8, 7, 3.2, 0.5), // the ad screens
    box(-12, 4, 3.6, 1.0),
    box(14.1, 18, 2.6, 3.4), // the stairwell head
  ],
}
