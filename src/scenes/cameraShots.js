// Named camera shots: where the camera sits, what it looks at, and how long it takes to arrive.
// Add shots for later scenes here; CameraRig handles the moves.
export const SHOTS = {
  entrance: { pos: [-1.8, 1.55, 10.2], target: [-4.2, 2.5, -8], duration: 0 },
  settle: { pos: [0, 1.95, 5.8], target: [0, 1.85, -1.3], duration: 7.2 }, // scene 1 glide in
  scan: { pos: [0.4, 1.95, 4.0], target: [0.55, 1.88, -1.3], duration: 3.8 }, // push-in, face left of centre
  hero: { pos: [0, 1.5, 3.0], target: [0, 1.92, -1.3], duration: 2.4 }, // scene 2 closer, lower
}

export const easeInOutCubic = (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
