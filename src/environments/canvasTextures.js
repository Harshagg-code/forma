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

// ---- scene 05: projected facial map ----
// A flat map in face coordinates (u right, v up, metres, origin at the middle of the face). One texture per zone so
// the zones can light one after another; plus a faint wireframe base. Order matches COPY.apartment.zones:
// BROW, CHEEKS, JAWLINE, CHIN, TEMPLES, NECK.
export const FACE_MAP = { w: 0.36, h: 0.5, cy: -0.06, vTop: 0.19 }
const ZONE_SHAPES = [
  (p) => p.rect(-0.07, 0.046, 0.07, 0.088, 0.012), // brow
  (p) => { p.ell(-0.053, -0.02, 0.032, 0.027); p.ell(0.053, -0.02, 0.032, 0.027) }, // cheeks
  (p) => { p.arc(-1); p.arc(1) }, // jawline
  (p) => p.ell(0, -0.122, 0.028, 0.018), // chin
  (p) => { p.ell(-0.088, 0.045, 0.018, 0.03); p.ell(0.088, 0.045, 0.018, 0.03) }, // temples
  (p) => p.rect(-0.045, -0.225, 0.045, -0.15, 0.01), // neck
]
function painter(g, W, H) {
  const sx = W / FACE_MAP.w, sy = H / FACE_MAP.h
  const X = (u) => W / 2 + u * sx
  const Y = (v) => (FACE_MAP.vTop - v) * sy
  return {
    X, Y,
    ell: (u, v, ru, rv) => { g.moveTo(X(u) + ru * sx, Y(v)); g.ellipse(X(u), Y(v), ru * sx, rv * sy, 0, 0, Math.PI * 2) },
    rect: (u0, v0, u1, v1, r) => { g.roundRect(X(u0), Y(v1), (u1 - u0) * sx, (v1 - v0) * sy, r * sx) },
    arc: (s) => { // jaw: from below the ear to the chin, as a thick curved band
      g.moveTo(X(s * 0.075), Y(-0.045))
      g.quadraticCurveTo(X(s * 0.068), Y(-0.105), X(s * 0.012), Y(-0.13))
      g.lineTo(X(s * 0.012), Y(-0.108))
      g.quadraticCurveTo(X(s * 0.05), Y(-0.088), X(s * 0.058), Y(-0.045))
      g.closePath()
    },
  }
}
export function faceMapZoneTexture(i) {
  return canvasTexture(256, 356, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    const p = painter(g, W, H)
    g.beginPath(); ZONE_SHAPES[i](p)
    g.fillStyle = 'rgba(238,140,40,0.34)'; g.fill()
    g.save(); g.clip() // fine cross-hatch inside the zone
    g.strokeStyle = 'rgba(214,112,20,0.55)'; g.lineWidth = 1
    for (let k = -H; k < W + H; k += 9) { g.beginPath(); g.moveTo(k, 0); g.lineTo(k + H, H); g.stroke() }
    g.restore()
    g.beginPath(); ZONE_SHAPES[i](p)
    g.strokeStyle = 'rgba(255,150,30,1)'; g.lineWidth = 3; g.stroke()
  })
}
export function faceMapBaseTexture() {
  return canvasTexture(256, 356, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    const p = painter(g, W, H)
    g.strokeStyle = 'rgba(214,120,30,0.7)'; g.lineWidth = 1.5
    g.beginPath(); g.ellipse(p.X(0), p.Y(-0.02), 0.082 * (W / FACE_MAP.w), 0.112 * (H / FACE_MAP.h), 0, 0, Math.PI * 2); g.stroke()
    g.setLineDash([4, 5]); g.strokeStyle = 'rgba(214,120,30,0.55)'
    ;[[0, -0.14, 0, 0.1], [-0.08, -0.01, 0.08, -0.01], [-0.075, 0.04, 0.075, 0.04], [-0.06, -0.075, 0.06, -0.075]].forEach(([u0, v0, u1, v1]) => {
      g.beginPath(); g.moveTo(p.X(u0), p.Y(v0)); g.lineTo(p.X(u1), p.Y(v1)); g.stroke()
    })
    g.setLineDash([])
    ;[[-0.04, 0.014], [0.04, 0.014]].forEach(([u, v]) => { g.beginPath(); g.arc(p.X(u), p.Y(v), 5, 0, Math.PI * 2); g.stroke() })
    g.beginPath(); g.moveTo(p.X(-0.02), p.Y(-0.065)); g.quadraticCurveTo(p.X(0), p.Y(-0.075), p.X(0.02), p.Y(-0.065)); g.stroke()
  })
}

// soft round glow (amber by default) for sprites
export function glowTexture(rgb = '255,160,50') {
  return canvasTexture(128, 128, (g, W, H) => {
    const r = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2)
    r.addColorStop(0, `rgba(${rgb},0.9)`); r.addColorStop(0.35, `rgba(${rgb},0.35)`); r.addColorStop(1, `rgba(${rgb},0)`)
    g.fillStyle = r; g.fillRect(0, 0, W, H)
  })
}

// ---- scenes 09-10 ----
// raw poured concrete: mottled grey with form-tie holes, stains and fine pits
export function concreteTexture(seed = 3, tone = 118) {
  return canvasTexture(512, 512, (g, W, H) => {
    const r = rng(seed)
    g.fillStyle = `rgb(${tone},${tone - 2},${tone - 6})`; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 260; i++) {
      const v = tone + (r() - 0.5) * 46
      g.fillStyle = `rgba(${v},${v - 1},${v - 5},${0.08 + r() * 0.12})`
      g.beginPath(); g.ellipse(r() * W, r() * H, 8 + r() * 60, 6 + r() * 40, r() * 3, 0, Math.PI * 2); g.fill()
    }
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(30,28,26,${r() * 0.35})`; g.fillRect(r() * W, r() * H, 1 + r() * 2, 1 + r() * 2) }
    for (let i = 0; i < 14; i++) { // damp streaks
      const x = r() * W; const gr = g.createLinearGradient(0, 0, 0, H)
      gr.addColorStop(0, 'rgba(40,36,30,0)'); gr.addColorStop(0.3, `rgba(40,36,30,${0.1 + r() * 0.12})`); gr.addColorStop(1, 'rgba(40,36,30,0)')
      g.fillStyle = gr; g.fillRect(x, 0, 2 + r() * 8, H)
    }
    g.fillStyle = 'rgba(20,18,16,0.5)'
    for (const [x, y] of [[0.2, 0.25], [0.8, 0.25], [0.2, 0.75], [0.8, 0.75]]) { g.beginPath(); g.arc(x * W, y * H, 5, 0, Math.PI * 2); g.fill() }
  })
}

// anti-scan cloth: pale linen weave printed with a bold broken pattern meant to confuse face detectors
export function veilTexture() {
  return canvasTexture(256, 256, (g, W, H) => {
    const r = rng(21)
    g.fillStyle = '#d9d3c5'; g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(120,110,95,0.25)'; g.lineWidth = 1
    for (let i = 0; i < W; i += 4) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, H); g.stroke(); g.beginPath(); g.moveTo(0, i); g.lineTo(W, i); g.stroke() }
    g.fillStyle = 'rgba(30,28,26,0.82)'
    for (let i = 0; i < 26; i++) {
      const x = r() * W, y = r() * H, s = 14 + r() * 40
      g.beginPath(); g.moveTo(x, y); g.lineTo(x + s, y + (r() - 0.5) * s); g.lineTo(x + (r() - 0.3) * s, y + s); g.closePath(); g.fill()
    }
  })
}

// an archived scan sheet: a dim grid with a contour bundle and a few data bars, drawn over a dark card
export function scanSheetTexture(seed = 1) {
  return canvasTexture(256, 320, (g, W, H) => {
    const r = rng(seed)
    g.fillStyle = '#1d1a17'; g.fillRect(0, 0, W, H)
    g.strokeStyle = 'rgba(220,190,130,0.22)'; g.lineWidth = 1
    for (let x = 0; x < W; x += 16) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, H); g.stroke() }
    for (let y = 0; y < H; y += 16) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke() }
    g.strokeStyle = 'rgba(235,205,150,0.75)'; g.lineWidth = 1.4
    for (let k = 0; k < 11; k++) {
      g.beginPath(); g.ellipse(W / 2, H * 0.42, 40 + k * 4, 58 + k * 5 + r() * 3, 0, 0, Math.PI * 2); g.stroke()
    }
    g.fillStyle = 'rgba(235,205,150,0.7)'
    for (let i = 0; i < 6; i++) g.fillRect(24, H * 0.8 + i * 6, 30 + r() * 150, 3)
  })
}

// amber contour lines for the worn Preview Mask: wavy isolines across the shell and a few meridians, on transparent
export function maskContourTexture() {
  return canvasTexture(512, 512, (g, W, H) => {
    g.clearRect(0, 0, W, H)
    g.strokeStyle = 'rgba(255,160,40,1)'; g.lineWidth = 5; g.lineCap = 'round'
    for (let i = 1; i < 11; i++) { // across the face
      const y = (i / 11) * H
      g.beginPath()
      for (let x = 0; x <= W; x += 8) { const yy = y + Math.sin(x / W * Math.PI * 2 + i) * 7 * Math.sin((i / 11) * Math.PI); x === 0 ? g.moveTo(x, yy) : g.lineTo(x, yy) }
      g.stroke()
    }
    g.lineWidth = 3; g.strokeStyle = 'rgba(255,180,80,0.85)'
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo((i / 8) * W, 0); g.lineTo((i / 8) * W, H); g.stroke() }
  }, { srgb: true })
}
