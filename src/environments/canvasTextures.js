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
export function drawFace(g, cx, cy, h, { asym = 0, scan = false, tone = ['#f3e3d3', '#d8bda5'], hair = '#2a221d' } = {}) {
  const w = h * 0.74
  g.save()
  // hair behind + bun
  g.fillStyle = hair
  g.beginPath(); g.ellipse(cx, cy - h * 0.1, w * 0.58, h * 0.6, 0, 0, Math.PI * 2); g.fill()
  g.beginPath(); g.ellipse(cx, cy - h * 0.66, w * 0.2, h * 0.12, 0, 0, Math.PI * 2); g.fill()
  // neck + shoulders
  g.fillStyle = tone[1]
  g.fillRect(cx - w * 0.16, cy + h * 0.35, w * 0.32, h * 0.4)
  g.fillStyle = '#d9cfc0'
  g.beginPath(); g.ellipse(cx, cy + h * 0.95, w * 0.95, h * 0.32, 0, Math.PI, 0); g.fill()
  // face
  const fg = g.createRadialGradient(cx - w * 0.1, cy - h * 0.1, h * 0.05, cx, cy, h * 0.55)
  fg.addColorStop(0, tone[0]); fg.addColorStop(1, tone[1])
  g.fillStyle = fg
  g.beginPath(); g.ellipse(cx, cy, w / 2, h / 2, 0, 0, Math.PI * 2); g.fill()
  // brows, eyes, nose, lips
  g.strokeStyle = 'rgba(60,45,38,0.75)'; g.lineWidth = h * 0.012; g.lineCap = 'round'
  const ey = cy - h * 0.06
  for (const s of [-1, 1]) {
    const off = s > 0 ? asym * h * 0.018 : 0
    g.beginPath(); g.moveTo(cx + s * w * 0.1, ey - h * 0.075 + off); g.quadraticCurveTo(cx + s * w * 0.24, ey - h * 0.1 + off, cx + s * w * 0.36, ey - h * 0.07 + off); g.stroke()
    g.beginPath(); g.moveTo(cx + s * w * 0.12, ey + off); g.quadraticCurveTo(cx + s * w * 0.24, ey - h * 0.03 + off, cx + s * w * 0.36, ey + off); g.stroke()
  }
  g.strokeStyle = 'rgba(120,90,75,0.5)'
  g.beginPath(); g.moveTo(cx + asym * w * 0.02, cy - h * 0.02); g.quadraticCurveTo(cx - w * 0.07, cy + h * 0.12, cx + asym * w * 0.03, cy + h * 0.14); g.stroke()
  g.strokeStyle = 'rgba(150,85,80,0.7)'; g.lineWidth = h * 0.02
  g.beginPath(); g.moveTo(cx - w * 0.14, cy + h * 0.25 + asym * h * 0.01); g.quadraticCurveTo(cx, cy + h * 0.28, cx + w * 0.14, cy + h * 0.25); g.stroke()
  if (scan) {
    g.strokeStyle = 'rgba(227,197,138,0.85)'; g.lineWidth = Math.max(1, h * 0.006)
    for (let i = -3; i <= 3; i++) {
      g.beginPath(); g.ellipse(cx, cy, (w / 2) * (1 - Math.abs(i) * 0.04), (h / 2) * 0.98, 0, 0, Math.PI * 2)
      if (i === 0) g.stroke()
    }
    for (const y of [-0.3, -0.06, 0.14, 0.28, 0.42]) {
      g.beginPath(); g.moveTo(cx - w * 0.46, cy + h * y); g.lineTo(cx + w * 0.46, cy + h * y); g.stroke()
    }
    g.beginPath(); g.moveTo(cx, cy - h * 0.5); g.lineTo(cx, cy + h * 0.5); g.stroke()
  }
  g.restore()
}

const TONES = [['#f3e3d3', '#d8bda5'], ['#ecd2bb', '#c9a688'], ['#e2c2a3', '#b98f6d'], ['#f6e9dc', '#ddc7b3']]

// a row of ad faces on a dark warm panel; identical = the drift (everyone converging on one profile)
export function facesTexture(n, { identical = false, w = 1024, h = 512, seed = 5 } = {}) {
  const r = rng(seed)
  return canvasTexture(w, h, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, W, H)
    bg.addColorStop(0, '#3a312c'); bg.addColorStop(1, '#1d1916')
    g.fillStyle = bg; g.fillRect(0, 0, W, H)
    const slot = W / n
    for (let i = 0; i < n; i++) {
      drawFace(g, slot * (i + 0.5), H * 0.5, H * 0.58, {
        asym: identical ? 0 : r() * 0.6,
        tone: identical ? TONES[0] : TONES[i % TONES.length],
        hair: identical ? '#241d19' : ['#241d19', '#3b2d24', '#5a4636', '#1c1816'][i % 4],
      })
    }
  })
}

// interactive mirror: natural face beside the refined/symmetric version, with scan lines
export function mirrorTexture() {
  return canvasTexture(512, 512, (g, W, H) => {
    const bg = g.createLinearGradient(0, 0, 0, H)
    bg.addColorStop(0, '#2b2622'); bg.addColorStop(1, '#171412')
    g.fillStyle = bg; g.fillRect(0, 0, W, H)
    drawFace(g, W * 0.27, H * 0.5, H * 0.52, { asym: 0.9 })
    drawFace(g, W * 0.73, H * 0.5, H * 0.52, { asym: 0, scan: true, tone: ['#f6e9dc', '#ddc7b3'] })
    g.strokeStyle = 'rgba(227,197,138,0.6)'; g.lineWidth = 1.5
    g.beginPath(); g.moveTo(W / 2, H * 0.1); g.lineTo(W / 2, H * 0.9); g.stroke()
  })
}
