import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Line } from '@react-three/drei'
import * as THREE from 'three'
import { COLORS } from '../products/materials.js'
import { quick } from '../state/tempo.js'

const SCAN_SECONDS = quick(4)
const RX = 0.42, RY = 0.55, RZ = 0.38
const clamp01 = (v) => Math.min(1, Math.max(0, v))

// point on the head's front surface for face-local (x, y)
const surf = (x, y) => {
  const q = 1 - (x / RX) ** 2 - (y / RY) ** 2
  return q > 0 ? new THREE.Vector3(x, y, RZ * Math.sqrt(q) + 0.012) : null
}
const curve = (pts) => pts.map(([x, y]) => surf(x, y)).filter(Boolean)
const span = (y, x0, x1, n = 14) => curve(Array.from({ length: n + 1 }, (_, i) => [x0 + ((x1 - x0) * i) / n, y]))

// th = scan progress at which each measurement fades in
const LINES = [
  { th: 0.08, pts: curve(Array.from({ length: 21 }, (_, i) => [0, -0.5 + i * 0.05])) },
  { th: 0.14, pts: span(0.12, -0.36, 0.36) },
  { th: 0.22, pts: span(0.25, -0.3, 0.3) },
  { th: 0.3, pts: span(-0.1, -0.2, 0.2, 8) },
  { th: 0.38, pts: span(-0.26, -0.18, 0.18, 8) },
  { th: 0.44, pts: span(-0.42, -0.14, 0.14, 8) },
  { th: 0.5, pts: curve([[-0.36, 0.02], [-0.31, -0.2], [-0.19, -0.38], [0, -0.49], [0.19, -0.38], [0.31, -0.2], [0.36, 0.02]]) },
  { th: 0.58, pts: curve([[-0.15, 0.12], [0, -0.3], [0.15, 0.12]]) },
]
const DOTS = [[-0.15, 0.12], [0.15, 0.12], [0, -0.06], [0, -0.26], [0, -0.46], [-0.36, 0.02], [0.36, 0.02]]
  .map(([x, y], i) => ({ pos: surf(x, y), th: 0.12 + i * 0.07 }))

function FxLine({ pts, th, fx }) {
  const ref = useRef()
  useFrame(() => {
    const m = ref.current?.material
    if (m) m.opacity = clamp01((fx.current.p - th) / 0.08) * 0.65 * fx.current.master
  })
  return <Line ref={ref} points={pts} color={COLORS.champagne} lineWidth={1.2} transparent opacity={0} depthWrite={false} depthTest={false} renderOrder={10} toneMapped={false} />
}

function FxDot({ pos, th, fx }) {
  const ref = useRef()
  useFrame(() => {
    if (ref.current) ref.current.material.opacity = clamp01((fx.current.p - th) / 0.08) * fx.current.master
  })
  return (
    <mesh ref={ref} position={pos} renderOrder={10}>
      <sphereGeometry args={[0.011, 12, 8]} />
      <meshBasicMaterial color={COLORS.champagne} transparent opacity={0} depthTest={false} toneMapped={false} />
    </mesh>
  )
}

// Scan visuals around the head: a light band sweeping over it, then faint measurement lines.
// Drives `boost` (cradle glow), writes 0..1 scan progress into the optional `progress` ref, and calls
// onComplete once after SCAN_SECONDS.
export default function ScanFX({ phase, stage, boost, progress, onComplete, ...props }) {
  const fx = useRef({ p: 0, master: 0 })
  const t0 = useRef(null)
  const called = useRef(false)
  const band = useRef()
  const core = useRef()
  const halo = useRef()
  const coreMat = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fff0cf', transparent: true, opacity: 0, toneMapped: false }), [])
  const haloMat = useMemo(
    () => new THREE.MeshBasicMaterial({ color: COLORS.champagne, transparent: true, opacity: 0, toneMapped: false, blending: THREE.AdditiveBlending, depthWrite: false }),
    [],
  )

  useFrame(({ clock }, dt) => {
    const f = fx.current
    if (phase === 'scanning') {
      if (t0.current === null) t0.current = clock.elapsedTime
      f.p = clamp01((clock.elapsedTime - t0.current) / SCAN_SECONDS)
      f.master = 1
      boost.current = Math.min(1, f.p * 5)
      if (f.p >= 1 && !called.current) {
        called.current = true
        onComplete()
      }
    } else if (phase === 'done') {
      f.p = 1
      boost.current = Math.max(0, boost.current - dt * 0.45)
      // measurements linger through the result, then fade once we move to scene 2
      f.master = stage === 1 ? 1 : Math.max(0, f.master - dt * 1.2)
    }

    if (progress) progress.current = f.p

    // band: up then back down, easing at each end
    const p = f.p
    const sweeping = phase === 'scanning' && p < 0.96
    const s = p < 0.5 ? p / 0.5 : 1 - (p - 0.5) / 0.5
    const yy = (-0.54 + 1.08 * (0.5 - 0.5 * Math.cos(Math.PI * s)))
    const r = Math.sqrt(Math.max(0.0001, 1 - (yy / RY) ** 2))
    const env = sweeping ? Math.min(1, p / 0.04, (0.96 - p) / 0.04) : 0
    band.current.visible = env > 0.001
    band.current.position.y = yy
    band.current.scale.set(RX * r + 0.035, RZ * r + 0.035, 1)
    coreMat.opacity = env * 0.95
    haloMat.opacity = env * 0.22
  })

  return (
    <group {...props}>
      <group ref={band} rotation={[Math.PI / 2, 0, 0]}>
        <mesh ref={core} material={coreMat}>
          <torusGeometry args={[1, 0.006, 8, 96]} />
        </mesh>
        <mesh ref={halo} material={haloMat}>
          <torusGeometry args={[1, 0.035, 8, 96]} />
        </mesh>
      </group>
      {LINES.map((l, i) => <FxLine key={i} pts={l.pts} th={l.th} fx={fx} />)}
      {DOTS.map((d, i) => <FxDot key={i} pos={d.pos} th={d.th} fx={fx} />)}
    </group>
  )
}
