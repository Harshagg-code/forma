import * as THREE from 'three'

// Procedural canvas textures for the city: windows, ads, mirrors. Everything is generated locally.

// small seeded random generator so layouts are stable between renders
export function rng(seed) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function canvasTexture(w, h, draw, { srgb = true } = {}) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  if (srgb) t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 4
  return t
}

export function verticalGradient(stops, w = 8, h = 256) {
  return canvasTexture(w, h, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H)
    stops.forEach(([p, c]) => gr.addColorStop(p, c))
    g.fillStyle = gr
    g.fillRect(0, 0, W, H)
  })
}

// lit-window mask for tower facades (black glass with warm windows), used as an emissive map
export function windowTexture(seed, { cool = false } = {}) {
  const r = rng(seed)
  const cols = 8
  const rows = 12
  const t = canvasTexture(256, 384, (g, W, H) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, W, H)
    const cw = W / cols
    const ch = H / rows
    for (let y = 0; y < rows; y++) {
      for (let x = 0; x < cols; x++) {
        if (r() < 0.42) {
          const k = 0.55 + r() * 0.45
          g.fillStyle = cool
            ? `rgb(${Math.round(210 * k)},${Math.round(220 * k)},${Math.round(230 * k)})`
            : `rgb(${Math.round(255 * k)},${Math.round(205 * k)},${Math.round(140 * k)})`
          g.fillRect(x * cw + cw * 0.18, y * ch + ch * 0.22, cw * 0.64, ch * 0.5)
        }
      }
    }
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  return t
}

export function stoneTexture() {
  const t = canvasTexture(256, 256, (g, W, H) => {
    g.fillStyle = '#aea89d'
    g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(120,108,92,0.35)'
    g.lineWidth = 2
    g.strokeRect(1, 1, W - 2, H - 2)
  })
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.repeat.set(70, 70)
  return t
}

// A stylised, elegant face (front view). h = face height. asym 0..1 adds natural asymmetry;
// scan draws thin champagne measurement lines over it.
// holographic scan grid for the free mirror (no face: it sits over the live view of the avatar)
export function scanGridTexture() {
  return canvasTexture(512, 640, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    g.strokeStyle = 'rgba(255,226,170,0.8)'; g.lineWidth = 2
    g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.24, H * 0.27, 0, 0, Math.PI * 2); g.stroke()
    g.lineWidth = 1.2; g.strokeStyle = 'rgba(255,226,170,0.55)'
    for (let i = -3; i <= 3; i++) { g.beginPath(); g.ellipse(W / 2, H * 0.4, W * 0.24 * (1 - Math.abs(i) * 0.1), H * 0.27, 0, 0, Math.PI * 2); g.stroke() }
    for (const y of [0.22, 0.32, 0.4, 0.5, 0.6]) { g.beginPath(); g.moveTo(W * 0.24, H * y); g.lineTo(W * 0.76, H * y); g.stroke() }
    g.beginPath(); g.moveTo(W / 2, H * 0.12); g.lineTo(W / 2, H * 0.68); g.stroke()
  })
}

// highlight lines over the NPC mirror's two portraits (natural | refined): jaw, brow and cheek contours plus dashed links
// Difference lines for the NPC compare mirror. The texture covers a 2.1 x 2.625 plane; the two portraits (natural, refined)
// sit in cells whose centres are at 25% / 75% of the width, spanning 18.4%-66.4% of the height, so features are placed in
// cell coordinates (u across, v down, 0-1) measured from the hero_male portrait (brows ~0.32, cheekbones ~0.40, chin ~0.58).
export function diffLinesTexture() {
  return canvasTexture(512, 640, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    g.lineCap = 'round'
    const cw = W * 0.48, ch = H * 0.48, top = H * 0.184
    const P = (cx, u, v) => [cx * W + (u - 0.5) * cw, top + v * ch]
    const stroke = (pts, curve) => {
      g.beginPath(); g.moveTo(...pts[0])
      if (curve) g.quadraticCurveTo(...pts[1], ...pts[2]); else pts.slice(1).forEach((p) => g.lineTo(...p))
      g.stroke()
    }
    const glow = 'rgba(255,226,170,0.95)'
    for (const cx of [0.25, 0.75]) {
      g.strokeStyle = glow; g.lineWidth = 2.5
      for (const s of [-1, 1]) {
        const x = (u) => 0.5 + s * u
        stroke([P(cx, x(0.17), 0.30), P(cx, x(0.09), 0.275), P(cx, x(0.02), 0.295)], true)   // brow
        stroke([P(cx, x(0.165), 0.38), P(cx, x(0.18), 0.42), P(cx, x(0.16), 0.46)], true)   // cheekbone
        stroke([P(cx, x(0.16), 0.48), P(cx, x(0.12), 0.575), P(cx, x(0.03), 0.59)], true)   // jaw
      }
    }
    g.setLineDash([6, 6]); g.strokeStyle = 'rgba(255,226,170,0.7)'; g.lineWidth = 1.5
    for (const v of [0.295, 0.41, 0.58]) { // brow, cheekbone, jaw: the same level on both faces
      const a = P(0.25, 0.5 + 0.19, v), b = P(0.75, 0.5 - 0.19, v)
      g.beginPath(); g.moveTo(...a); g.lineTo(...b); g.stroke()
    }
    g.setLineDash([])
  })
}
