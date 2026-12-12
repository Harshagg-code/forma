// Clinic floor plan: three circular rooms in a row along +x, joined by short corridors, plus an entrance
// corridor running south from the Scan Suite. Pure data, shared by Clinic.jsx and the scene bounds.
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
export const SEASON_TIMES = { sync: 5, heads: 7.5 }
