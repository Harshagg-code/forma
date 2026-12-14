// A very slight idle sway for the camera; off when the viewer asks for reduced motion.
const still = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
export const sway = (t) => (still ? 0 : Math.sin(t))
