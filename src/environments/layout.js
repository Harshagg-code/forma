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
