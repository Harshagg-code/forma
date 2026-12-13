import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY } from '../content/copy.js'
import { lathe, mats } from '../products/materials.js'
import GuidedApplicator from '../products/GuidedApplicator.jsx'
import Avatar from '../avatars/Avatar.jsx'
import { MASK_SCALE, WornMask } from '../products/PreviewMask.jsx'
import { sfx } from '../state/audio.js'
import { FaceStudio, SEASON_FACES } from '../avatars/FaceStudio.jsx'
import { Skyline } from './City.jsx'
import { canvasTexture, glowTexture, rng } from './canvasTextures.js'
import { APT, APT_MIRROR, DOCK, HEADS_ROW, MIRROR_SPOT } from './layout.js'

// The apartment (scenes 06-07): a premium open-plan room at night. The north wall is glass onto the night skyline
// (the same city, lifted 55 m and moved to the south edge of the layout), the west wall carries the smart mirror, and the
// Maintenance Dock stands on a console beside it. The room is closed on every side; furniture is listed as walker
// obstacles in layout.js.

const GOLD = '#f6e4b8'
const W2 = APT.w / 2, D2 = APT.d / 2, H = APT.h
const BRASS = new THREE.MeshStandardMaterial({ color: '#c9a96e', metalness: 1, roughness: 0.32 })
const FABRIC = new THREE.MeshStandardMaterial({ color: '#e6dfd2', roughness: 0.95 })
const WALNUT = new THREE.MeshStandardMaterial({ color: '#3d322a', roughness: 0.55 })
const DARK = new THREE.MeshStandardMaterial({ color: '#2b2a2a', roughness: 0.5, metalness: 0.3 })
const STONE = new THREE.MeshStandardMaterial({ color: '#dcd7cf', roughness: 0.28, metalness: 0.05 })
const LEAF = new THREE.MeshStandardMaterial({ color: '#47513f', roughness: 0.8 })

const T = ({ children, size = 0.1, color = GOLD, anchorX = 'center', anchorY = 'middle', ...props }) => (
  <Text font={fontUrl} fontSize={size} anchorX={anchorX} anchorY={anchorY} letterSpacing={0.08} lineHeight={1.2} textAlign="center" {...props}>
    {children}
    <meshBasicMaterial color={color} toneMapped={false} />
  </Text>
)
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// ---------- shell ----------

function plankTexture() {
  return canvasTexture(1024, 1024, (g, W, H) => {
    const r = rng(7)
    const n = 14
    for (let i = 0; i < n; i++) {
      const v = 150 + r() * 22
      g.fillStyle = `rgb(${v + 14},${v - 2},${v - 24})`
      g.fillRect(0, (i * H) / n, W, H / n)
      for (let k = 0; k < 90; k++) { g.fillStyle = `rgba(80,60,40,${0.03 + r() * 0.05})`; g.fillRect(r() * W, (i * H) / n + r() * (H / n), 20 + r() * 160, 1) }
      g.fillStyle = 'rgba(40,30,20,0.55)'; g.fillRect(0, (i * H) / n, W, 2)
      const cut = r() * W; g.fillRect(cut, (i * H) / n, 2, H / n)
    }
  })
}

function Shell() {
  const floorTex = useMemo(() => { const t = plankTexture(); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(2.5, 2); return t }, [])
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: '#d8d0c3', roughness: 0.92 }), [])
  const accent = useMemo(() => new THREE.MeshStandardMaterial({ color: '#4a4039', roughness: 0.8 }), [])
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfd8de', metalness: 0.4, roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false }), [])
  const cove = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffcf93', toneMapped: false }), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[APT.w, APT.d]} /><meshStandardMaterial map={floorTex} roughness={0.34} metalness={0.06} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={wall}><planeGeometry args={[APT.w, APT.d]} /></mesh>
      {/* west: charcoal panel around the mirror; east and south: warm plaster */}
      <mesh position={[-W2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={accent}><planeGeometry args={[APT.d, H]} /></mesh>
      <mesh position={[W2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={wall}><planeGeometry args={[APT.d, H]} /></mesh>
      <mesh position={[0, H / 2, D2]} rotation={[0, Math.PI, 0]} material={wall}><planeGeometry args={[APT.w, H]} /></mesh>
      {/* north: floor-to-ceiling glass in slim charcoal frames */}
      <mesh position={[0, H / 2, -D2]} material={glass}><planeGeometry args={[APT.w, H]} /></mesh>
      {[-W2, -W2 / 2, 0, W2 / 2, W2].map((x) => (
        <mesh key={x} position={[x, H / 2, -D2]} material={DARK}><boxGeometry args={[0.07, H, 0.1]} /></mesh>
      ))}
      {[0.03, 1.1, H - 0.03].map((y) => (
        <mesh key={y} position={[0, y, -D2]} material={DARK}><boxGeometry args={[APT.w, 0.06, 0.1]} /></mesh>
      ))}
      {/* skirting and cove light */}
      {[[0, -D2 + 0.03, APT.w, 0.06], [0, D2 - 0.03, APT.w, 0.06]].map(([x, z, w, d]) => (
        <mesh key={z} position={[x, 0.06, z]} material={DARK}><boxGeometry args={[w, 0.12, d]} /></mesh>
      ))}
      {[-W2 + 0.03, W2 - 0.03].map((x) => (
        <mesh key={x} position={[x, 0.06, 0]} material={DARK}><boxGeometry args={[0.06, 0.12, APT.d]} /></mesh>
      ))}
      {[[0, -D2 + 0.18, APT.w - 0.4, 0.04], [0, D2 - 0.18, APT.w - 0.4, 0.04]].map(([x, z, w, d]) => (
        <mesh key={z} position={[x, H - 0.05, z]} material={cove}><boxGeometry args={[w, 0.03, d]} /></mesh>
      ))}
      {[-W2 + 0.18, W2 - 0.18].map((x) => (
        <mesh key={x} position={[x, H - 0.05, 0]} material={cove}><boxGeometry args={[0.04, 0.03, APT.d - 0.4]} /></mesh>
      ))}
      {/* downlights */}
      {[[-2.5, -1.5], [2.5, -1.5], [-2.5, 1.5], [2.5, 1.5], [0, 0]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, H - 0.01, z]} rotation={[Math.PI / 2, 0, 0]} material={cove}><circleGeometry args={[0.09, 24]} /></mesh>
      ))}
      {/* the door, south wall */}
      <group position={[1.2, 0, D2 - 0.02]}>
        <mesh position={[0, 1.15, 0]} material={DARK}><boxGeometry args={[1.1, 2.3, 0.05]} /></mesh>
        <mesh position={[0.4, 1.1, -0.04]} material={BRASS}><boxGeometry args={[0.025, 0.5, 0.03]} /></mesh>
        <mesh position={[0, 1.15, 0.03]} material={BRASS}><boxGeometry args={[1.2, 2.4, 0.01]} /></mesh>
      </group>
    </group>
  )
}

// ---------- furniture ----------

function Sofa() {
  return (
    <group position={[1.6, 0, -1.0]}>
      <RoundedBox args={[2.6, 0.34, 1.0]} radius={0.08} smoothness={4} position={[0, 0.28, 0]} material={FABRIC} />
      <RoundedBox args={[2.6, 0.55, 0.24]} radius={0.1} smoothness={4} position={[0, 0.68, 0.38]} material={FABRIC} />
      {[-1, 1].map((s) => <RoundedBox key={s} args={[0.22, 0.52, 1.0]} radius={0.09} smoothness={4} position={[s * 1.19, 0.5, 0]} material={FABRIC} />)}
      {[-0.7, 0, 0.7].map((x) => <RoundedBox key={x} args={[0.78, 0.16, 0.74]} radius={0.07} smoothness={4} position={[x, 0.52, -0.05]} material={FABRIC} />)}
      {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, 0.07, 0]} material={BRASS}><cylinderGeometry args={[0.025, 0.025, 0.14, 8]} /></mesh>)}
      <RoundedBox args={[0.4, 0.4, 0.12]} radius={0.05} smoothness={3} position={[-0.95, 0.78, 0.2]} rotation={[0.2, 0.3, 0]}><meshStandardMaterial color="#9d8f7c" roughness={1} /></RoundedBox>
    </group>
  )
}
function CoffeeTable() {
  return (
    <group position={[1.6, 0, -2.4]}>
      <mesh position={[0, 0.38, 0]} material={STONE}><cylinderGeometry args={[0.55, 0.55, 0.05, 48]} /></mesh>
      <mesh position={[0, 0.18, 0]} material={BRASS}><cylinderGeometry args={[0.18, 0.24, 0.36, 32]} /></mesh>
      <mesh position={[0.1, 0.43, 0.05]} material={mats.porcelain}><cylinderGeometry args={[0.06, 0.05, 0.1, 20]} /></mesh>
    </group>
  )
}
function Rug() {
  return <mesh position={[1.5, 0.006, -1.9]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[2.0, 64]} /><meshStandardMaterial color="#a69c8e" roughness={1} /></mesh>
}
function Armchair() {
  return (
    <group position={[-0.7, 0, -2.5]} rotation={[0, Math.PI / 2, 0]}>
      <RoundedBox args={[0.8, 0.3, 0.8]} radius={0.08} smoothness={4} position={[0, 0.35, 0]}><meshStandardMaterial color="#46403a" roughness={0.5} /></RoundedBox>
      <RoundedBox args={[0.8, 0.6, 0.18]} radius={0.08} smoothness={4} position={[0, 0.72, -0.32]} rotation={[-0.12, 0, 0]}><meshStandardMaterial color="#46403a" roughness={0.5} /></RoundedBox>
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.34, 0.07, 0.3]} material={BRASS}><cylinderGeometry args={[0.02, 0.016, 0.14, 8]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`b${s}`} position={[s * 0.34, 0.07, -0.3]} material={BRASS}><cylinderGeometry args={[0.02, 0.016, 0.14, 8]} /></mesh>)}
    </group>
  )
}
function FloorLamp() {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([[0, 0.2, 0], [0, 1.6, 0], [-0.25, 2.15, 0], [-0.9, 2.25, 0], [-1.0, 2.0, 0]].map((p) => new THREE.Vector3(...p))), [])
  return (
    <group position={[3.6, 0, -1.0]}>
      <mesh position={[0, 0.03, 0]} material={mats.chrome}><cylinderGeometry args={[0.25, 0.27, 0.06, 32]} /></mesh>
      <mesh material={BRASS}><tubeGeometry args={[curve, 40, 0.014, 8]} /></mesh>
      <mesh position={[-1.0, 1.95, 0]}><sphereGeometry args={[0.13, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshBasicMaterial color="#ffd9a2" toneMapped={false} /></mesh>
      <mesh position={[-1.0, 1.95, 0]} material={BRASS}><torusGeometry args={[0.13, 0.008, 8, 32]} /></mesh>
    </group>
  )
}
const Vase = ({ position, h = 0.34, color = '#efe8da' }) => {
  const geo = useMemo(() => lathe([[0, 0], [0.05, 0], [0.09, h * 0.35], [0.06, h * 0.8], [0.07, h], [0.05, h]]), [h])
  return <mesh position={position} geometry={geo}><meshStandardMaterial color={color} roughness={0.35} /></mesh>
}
function Art({ position, rotation, w, h, seed }) {
  const tex = useMemo(() => canvasTexture(256, Math.round(256 * h / w), (g, W, H) => {
    const r = rng(seed)
    g.fillStyle = '#e9e1d3'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${90 + r() * 110},${70 + r() * 60},${50 + r() * 40},${0.4 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * W, r() * H, 30 + r() * 80, 20 + r() * 70, r() * 3, 0, Math.PI * 2); g.fill() }
  }), [w, h, seed])
  return (
    <group position={position} rotation={rotation}>
      <mesh material={BRASS}><boxGeometry args={[w + 0.06, h + 0.06, 0.03]} /></mesh>
      <mesh position={[0, 0, 0.02]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
    </group>
  )
}
function Sideboard() {
  return (
    <group position={[-2.1, 0, 3.65]}>
      <RoundedBox args={[3.0, 0.62, 0.6]} radius={0.02} smoothness={3} position={[0, 0.4, 0]} material={WALNUT} />
      {[-1.1, -0.37, 0.37, 1.1].map((x) => <mesh key={x} position={[x, 0.46, -0.31]} material={BRASS}><boxGeometry args={[0.02, 0.3, 0.02]} /></mesh>)}
      {[-1.4, 1.4].map((x) => <mesh key={x} position={[x, 0.045, 0]} material={BRASS}><boxGeometry args={[0.05, 0.09, 0.5]} /></mesh>)}
      <Vase position={[-1.0, 0.71, 0]} />
      <Vase position={[-0.75, 0.71, 0.05]} h={0.22} color="#2b2a2a" />
      <mesh position={[0.5, 0.74, 0]} material={mats.ivory}><boxGeometry args={[0.4, 0.06, 0.28]} /></mesh>
      <mesh position={[0.5, 0.79, 0]} material={BRASS}><boxGeometry args={[0.34, 0.04, 0.24]} /></mesh>
      <Art position={[0, 1.75, 0.34]} rotation={[0, Math.PI, 0]} w={1.8} h={1.1} seed={5} />
    </group>
  )
}
function KitchenIsland() {
  return (
    <group position={[3.65, 0, 1.3]}>
      <RoundedBox args={[1.3, 0.9, 2.0]} radius={0.02} smoothness={3} position={[0, 0.45, 0]} material={DARK} />
      <mesh position={[0, 0.93, 0]} material={STONE}><boxGeometry args={[1.42, 0.05, 2.12]} /></mesh>
      {[0.75, 1.3, 1.85].map((z) => (
        <group key={z} position={[-1.1, 0, z - 1.3]}>
          <mesh position={[0, 0.66, 0]} material={FABRIC}><cylinderGeometry args={[0.2, 0.2, 0.06, 28]} /></mesh>
          <mesh position={[0, 0.33, 0]} material={mats.chrome}><cylinderGeometry args={[0.02, 0.02, 0.66, 8]} /></mesh>
          <mesh position={[0, 0.02, 0]} material={mats.chrome}><cylinderGeometry args={[0.17, 0.17, 0.03, 24]} /></mesh>
        </group>
      ))}
      <Vase position={[0, 0.955, -0.4]} h={0.28} color="#f3eee4" />
    </group>
  )
}
function Plant({ position, s = 1 }) {
  const leaves = useMemo(() => {
    const r = rng(Math.round(position[0] * 7 + position[2] * 3))
    return Array.from({ length: 16 }, () => ({ a: r() * Math.PI * 2, h: 0.5 + r() * 1.1, t: 0.35 + r() * 0.4, sc: 0.8 + r() * 0.6 }))
  }, [position])
  return (
    <group position={position} scale={s}>
      <mesh position={[0, 0.25, 0]}><cylinderGeometry args={[0.26, 0.2, 0.5, 28]} /><meshStandardMaterial color="#e9e3d6" roughness={0.45} /></mesh>
      {leaves.map((l, i) => (
        <mesh key={i} material={LEAF} position={[Math.cos(l.a) * 0.12 * l.t, 0.5 + l.h * 0.6, Math.sin(l.a) * 0.12 * l.t]} rotation={[Math.sin(l.a) * l.t, 0, -Math.cos(l.a) * l.t]} scale={[0.1 * l.sc, 0.5 * l.sc, 0.04 * l.sc]}>
          <sphereGeometry args={[1, 10, 8]} />
        </mesh>
      ))}
    </group>
  )
}

// ---------- smart mirror ----------

// a real planar mirror (three's Reflector) with brass frame and holographic widgets in front of the glass
function MirrorGlass() {
  const mirror = useMemo(() => new Reflector(new THREE.PlaneGeometry(APT_MIRROR.w, APT_MIRROR.h), { textureWidth: 640, textureHeight: 768, color: 0x9a9a9a, clipBias: 0.003 }), [])
  useEffect(() => () => mirror.dispose?.(), [mirror])
  return <primitive object={mirror} position={APT_MIRROR.pos} rotation={[0, Math.PI / 2, 0]} />
}

function HoloPanel({ position, w, h, children }) {
  return (
    <group position={position}>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color="#1b1714" transparent opacity={0.55} depthWrite={false} /></mesh>
      {[[0, h / 2, w, 0.008], [0, -h / 2, w, 0.008], [-w / 2, 0, 0.008, h], [w / 2, 0, 0.008, h]].map(([x, y, ww, hh], i) => (
        <mesh key={i} position={[x, y, 0.002]}><planeGeometry args={[ww, hh]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>
      ))}
      {children}
    </group>
  )
}

// scene 04's home beat: the mirror shows the time and her messages popping up beside her reflection (no season or maintenance widgets yet)
const MSG_AT = [3.0, 6.5, 10.0] // seconds after the beat begins
function MaskWidgets() {
  const refs = useRef([])
  const t0 = useRef(null)
  const heard = useRef([false, false, false])
  useFrame(({ clock }) => {
    if (t0.current === null) t0.current = clock.elapsedTime
    const t = clock.elapsedTime - t0.current
    refs.current.forEach((g, i) => {
      if (!g) return
      const k = Math.min(1, Math.max(0, (t - MSG_AT[i]) / 0.45))
      g.visible = k > 0
      g.scale.setScalar(0.88 + 0.12 * (1 - (1 - k) * (1 - k)))
      if (k > 0 && !heard.current[i]) { heard.current[i] = true; sfx('confirm') }
    })
  })
  return (
    <group position={[APT_MIRROR.pos[0] + 0.03, 0, APT_MIRROR.pos[2]]} rotation={[0, Math.PI / 2, 0]}>
      <HoloPanel position={[0.62, 2.3, 0]} w={0.9} h={0.55}>
        <T position={[0, 0.1, 0.01]} size={0.15} letterSpacing={0.18} color="#fff2d0">22:40</T>
        <T position={[0, -0.14, 0.01]} size={0.05} maxWidth={0.82}>EVENING ROUTINE</T>
      </HoloPanel>
      {COPY.mask.messages.map((m, i) => (
        <group key={m.name} ref={(g) => { refs.current[i] = g }} position={[-0.62, 2.25 - i * 0.46, 0]} visible={false}>
          <HoloPanel position={[0, 0, 0]} w={0.9} h={0.4}>
            <T position={[-0.42, 0.13, 0.01]} size={0.045} anchorX="left" color="#f0d9a8">{`${m.name.toUpperCase()}  ·  ${m.when}`}</T>
            <T position={[0, -0.05, 0.01]} size={0.058} maxWidth={0.82} color="#fff2d0">{m.text}</T>
          </HoloPanel>
        </group>
      ))}
    </group>
  )
}

function SmartMirror({ sync, season, maskMode }) {
  const rows = useRef([])
  const ticks = useRef([])
  const bar = useRef()
  useFrame(() => {
    const s = sync.current
    ticks.current.forEach((m, i) => { if (m) m.visible = s.ticks[i] })
    rows.current.forEach((g, i) => { if (g) g.scale.setScalar(s.active === i ? 1.06 : 1) })
    if (bar.current) bar.current.scale.x = Math.max(0.001, s.ticks.filter(Boolean).length / 6)
  })
  const [w, h] = [APT_MIRROR.w, APT_MIRROR.h]
  const zones = COPY.apartment.zones
  const lines = season === 'S07' ? COPY.season.synced : COPY.apartment.season
  return (
    <group>
      <MirrorGlass />
      {/* brass frame on a dark backing */}
      <mesh position={[APT_MIRROR.pos[0] - 0.02, APT_MIRROR.pos[1], APT_MIRROR.pos[2]]} rotation={[0, Math.PI / 2, 0]} material={DARK}><planeGeometry args={[w + 0.3, h + 0.3]} /></mesh>
      {[[0, h / 2 + 0.03, w + 0.1, 0.05], [0, -h / 2 - 0.03, w + 0.1, 0.05], [-w / 2 - 0.03, 0, 0.05, h + 0.1], [w / 2 + 0.03, 0, 0.05, h + 0.1]].map(([a, b, ww, hh], i) => (
        <mesh key={i} position={[APT_MIRROR.pos[0] + 0.015, APT_MIRROR.pos[1] + b, APT_MIRROR.pos[2] - a]} rotation={[0, Math.PI / 2, 0]} material={BRASS}><boxGeometry args={[ww, hh, 0.04]} /></mesh>
      ))}
      {/* widgets: local x = the viewer's right (world -z), local z = into the room */}
      {maskMode ? <MaskWidgets /> : (
      <group position={[APT_MIRROR.pos[0] + 0.03, 0, APT_MIRROR.pos[2]]} rotation={[0, Math.PI / 2, 0]}>
        <HoloPanel position={[-0.62, 2.32, 0]} w={0.9} h={0.62}>
          <T position={[0, 0.13, 0.01]} size={0.07} maxWidth={0.82} color="#fff2d0">{lines}</T>
          <T position={[0, -0.14, 0.01]} size={0.055} maxWidth={0.82}>{COPY.apartment.status}</T>
        </HoloPanel>
        <HoloPanel position={[-0.62, 1.5, 0]} w={0.9} h={0.8}>
          <T position={[0, 0.27, 0.01]} size={0.15} letterSpacing={0.18} color="#fff2d0">23:40</T>
          <T position={[0, 0.07, 0.01]} size={0.055}>NIGHT MODE</T>
          <T position={[0, -0.1, 0.01]} size={0.05} maxWidth={0.82}>{COPY.apartment.dock}</T>
          <T position={[0, -0.27, 0.01]} size={0.05} maxWidth={0.82}>{season === 'S07' ? COPY.apartment.keyStatus.replace('AUTHENTICATED', 'SYNCED') : COPY.apartment.keyStatus}</T>
        </HoloPanel>
        <HoloPanel position={[0.62, 1.7, 0]} w={0.9} h={1.7}>
          <T position={[0, 0.72, 0.01]} size={0.065}>{COPY.apartment.routine}</T>
          {zones.map((z, i) => (
            <group key={z} ref={(g) => { rows.current[i] = g }} position={[0, 0.48 - i * 0.19, 0.01]}>
              <T position={[-0.38, 0, 0]} size={0.065} anchorX="left">{z}</T>
              <mesh position={[0.34, 0, 0]}><ringGeometry args={[0.04, 0.05, 24]} /><meshBasicMaterial color="#f6e4b8" toneMapped={false} /></mesh>
              <mesh position={[0.34, 0, 0.002]} visible={false} ref={(m) => { ticks.current[i] = m }}><circleGeometry args={[0.034, 20]} /><meshBasicMaterial color="#ffe0a0" toneMapped={false} /></mesh>
            </group>
          ))}
          <mesh position={[0, -0.72, 0.01]}><planeGeometry args={[0.76, 0.006]} /><meshBasicMaterial color="#f6e4b8" transparent opacity={0.4} toneMapped={false} /></mesh>
          <group position={[-0.38, -0.72, 0.012]}>
            <mesh ref={bar} position={[0.38, 0, 0]} scale={[0.001, 1, 1]}><planeGeometry args={[0.76, 0.016]} /><meshBasicMaterial color="#ffe0a0" toneMapped={false} /></mesh>
          </group>
        </HoloPanel>
      </group>
      )}
    </group>
  )
}

// ---------- dock, night wand, season key ----------

const WAND_S = 0.28
const TIPLEN = 1.1 * WAND_S
export const APT_TIMES = { lift: 1.2, approach: 1.1, zone: 2.0, back: 1.8, key: 4.2, hold: 2.6 }
APT_TIMES.routine = APT_TIMES.lift + APT_TIMES.approach + 6 * APT_TIMES.zone + APT_TIMES.back
const ZONE_UV = [[0, 0.067], [0.053, -0.02], [0, -0.1], [0, -0.122], [0.088, 0.045], [0, -0.19]]
function zoneUV(i, p, out) { // where the wand tip sits on the face during zone i (p = 0..1 through the touch)
  const [u, v] = ZONE_UV[i]
  if (i === 0) return out.set(-0.05 + 0.1 * p, v)
  if (i === 1 || i === 4) return out.set(p < 0.5 ? -u : u, v)
  if (i === 2) return out.set(-0.05 + 0.1 * p, v)
  if (i === 5) return out.set(0, -0.15 - 0.07 * p)
  return out.set(u, v)
}
const DOCK_TOP = new THREE.Vector3(DOCK.pos[0], DOCK.pos[1] + 0.1, DOCK.pos[2])
const KEY_TRAY = new THREE.Vector3(DOCK.pos[0] + 0.02, DOCK.pos[1] + 0.012, DOCK.pos[2] - 0.55)
const KEY_SLOT = new THREE.Vector3(DOCK.pos[0] + 0.1, DOCK.pos[1] + 0.09, DOCK.pos[2])
const Q_ID = new THREE.Quaternion()
const Q_FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)) // key lying face up on the tray
const Q_UP = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)) // standing in the slot, face to the room

function DockUnit({ lit, season }) {
  const ring = useMemo(() => mats.champagne.clone(), [])
  const strip = useMemo(() => mats.champagne.clone(), [])
  const halo = useRef()
  const glow = useMemo(() => glowTexture(), [])
  useFrame(({ clock }) => {
    const l = lit.current
    const pulse = 0.88 + 0.12 * Math.sin(clock.elapsedTime * 2.6)
    ring.emissiveIntensity = 0.25 + l * 3.2 * pulse
    strip.emissiveIntensity = 0.15 + l * 2.6
    if (halo.current) halo.current.opacity = l * 0.55 * pulse
  })
  return (
    <group position={DOCK.pos}>
      <RoundedBox args={[0.32, 0.1, 0.4]} radius={0.03} smoothness={3} position={[0, 0.05, 0]} material={mats.porcelain} />
      <mesh position={[0, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ring}><ringGeometry args={[0.1, 0.118, 40]} /></mesh>
      <mesh position={[-0.13, 0.35, 0]} material={mats.chrome}><boxGeometry args={[0.025, 0.5, 0.2]} /></mesh>
      <mesh position={[-0.112, 0.35, 0]} material={strip}><boxGeometry args={[0.004, 0.42, 0.012]} /></mesh>
      {/* the key slot */}
      <mesh position={[0.1, 0.102, 0]}><boxGeometry args={[0.012, 0.004, 0.07]} /><meshBasicMaterial color="#120f0d" /></mesh>
      <T position={[0.162, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} size={0.018} letterSpacing={0.25}>{COPY.apartment.dock}</T>
      <sprite position={[0.03, 0.25, 0]} scale={[1.1, 1.1, 1]} renderOrder={3}>
        <spriteMaterial ref={halo} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </sprite>
    </group>
  )
}

// Drives the Night Wand, the Season Key and the dock light from the phase clock.
//   phase: 'walk' | 'routine' | 'key' | 'done' (scene 06); scene 07 passes 'done' (key seated, dock lit)
function MaintenanceRig({ phase, customer, sync, season, syncing }) {
  const wand = useRef()
  const tip = useRef()
  const tipMat = useRef()
  const key = useRef()
  const lit = sync.current.lit
  const clk = useRef({ phase: null, t0: 0 })
  const glow = useMemo(() => glowTexture(), [])
  const tmp = useMemo(() => ({
    h: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion(),
    fc: new THREE.Vector3(), tipDir: new THREE.Vector3(), want: new THREE.Vector3(), wq: new THREE.Quaternion(), uv: new THREE.Vector2(),
    a: new THREE.Vector3(), b: new THREE.Vector3(),
  }), [])
  const pos = useMemo(() => new THREE.Vector3().copy(DOCK_TOP), [])
  const quat = useMemo(() => new THREE.Quaternion(), [])
  const kpos = useMemo(() => new THREE.Vector3().copy(KEY_TRAY), [])
  const kquat = useMemo(() => new THREE.Quaternion().copy(Q_FLAT), [])
  const keyLabel = season === 'S07' ? 'S07' : 'S06'

  useFrame(({ clock }, dt) => {
    const e = clock.elapsedTime
    if (clk.current.phase !== phase) clk.current = { phase, t0: e }
    const t = e - clk.current.t0
    const s = sync.current
    const k = 1 - Math.exp(-dt * 6)
    const T = tmp

    // her face, from the head bone and the avatar's heading
    const head = customer.current?.getObjectByName('Bip01_Head')
    if (head) {
      head.getWorldPosition(T.h)
      customer.current.getWorldQuaternion(T.q)
      T.fwd.set(0, 0, 1).applyQuaternion(T.q)
      T.right.set(1, 0, 0).applyQuaternion(T.q)
      T.fc.copy(T.h).addScaledVector(T.up, 0.09).addScaledVector(T.fwd, 0.07)
    } else {
      T.fwd.set(-1, 0, 0); T.right.set(0, 0, 1); T.fc.set(MIRROR_SPOT.pos[0] - 0.07, 1.62, MIRROR_SPOT.pos[2])
    }
    T.tipDir.copy(T.fwd).negate().addScaledVector(T.up, 0.35).normalize()
    T.wq.setFromUnitVectors(T.up, T.tipDir)

    // ---- wand: desired pose from the phase clock, then a damped follow ----
    let active = -1
    let touching = 0
    const wantPos = T.want
    let wantQ = Q_ID
    wantPos.copy(DOCK_TOP)
    if (phase === 'routine') {
      const { lift, approach, zone, back } = APT_TIMES
      const z0 = lift + approach
      if (t < lift) {
        wantPos.copy(DOCK_TOP).y += 0.35 * smooth(t / lift)
        wantQ = T.wq
      } else if (t < z0) {
        wantPos.copy(T.fc).addScaledVector(T.fwd, 0.24)
        wantQ = T.wq
      } else if (t < z0 + zone * 6) {
        const i = Math.min(5, Math.floor((t - z0) / zone))
        const p = (t - z0 - i * zone) / zone
        active = i
        const touch = smooth(Math.min(p / 0.2, 1)) * (1 - smooth((p - 0.85) / 0.15))
        zoneUV(i, smooth((p - 0.2) / 0.65), T.uv)
        T.a.copy(T.fc).addScaledVector(T.right, T.uv.x).addScaledVector(T.up, T.uv.y).addScaledVector(T.fwd, 0.1 - 0.06 * touch)
        wantPos.copy(T.a).addScaledVector(T.tipDir, -TIPLEN)
        wantQ = T.wq
        touching = touch
        for (let n = 0; n < i; n++) s.ticks[n] = true
        if (p > 0.9) s.ticks[i] = true
      } else {
        const q = (t - z0 - zone * 6) / back
        wantPos.copy(DOCK_TOP).y += 0.35 * (1 - smooth((q - 0.35) / 0.65))
        if (q < 0.35) wantPos.lerp(T.a.copy(DOCK_TOP).setY(DOCK_TOP.y + 0.35), smooth(q / 0.35))
        wantQ = q < 0.5 ? T.wq : Q_ID
        for (let n = 0; n < 6; n++) s.ticks[n] = true
      }
    } else if (phase === 'key' || phase === 'done') {
      for (let n = 0; n < 6; n++) s.ticks[n] = true
    }
    s.active = active
    pos.lerp(wantPos, k)
    quat.slerp(wantQ, k)
    if (wand.current) { wand.current.position.copy(pos); wand.current.quaternion.copy(quat) }
    if (tip.current) tip.current.position.copy(T.a.set(0, TIPLEN, 0).applyQuaternion(quat).add(pos))
    if (tipMat.current) tipMat.current.opacity = (phase === 'routine' ? 0.12 : 0) + touching * (0.75 + 0.25 * Math.sin(e * 14))

    // ---- season key ----
    let kp = KEY_TRAY, kq = Q_FLAT, seat = 0
    if (phase === 'key' || phase === 'done' || syncing === 'on') {
      const tt = phase === 'key' ? t : 99
      const a = smooth(tt / 0.6), b = smooth((tt - 0.6) / 1.0), c = smooth((tt - 1.6) / 0.9)
      T.a.copy(KEY_TRAY).y += 0.14 * a
      T.b.copy(KEY_SLOT).y += 0.12
      T.a.lerp(T.b, b)
      T.a.lerp(KEY_SLOT, c)
      kp = T.a; seat = c
      T.wq.slerpQuaternions(Q_FLAT, Q_UP, smooth(tt / 1.6))
      kq = T.wq
    }
    kpos.lerp(kp, 1 - Math.exp(-dt * 12)); kquat.slerp(kq, 1 - Math.exp(-dt * 12))
    if (key.current) { key.current.position.copy(kpos); key.current.quaternion.copy(kquat) }

    // ---- dock light ----
    const litWant = phase === 'done' || syncing === 'on' || (phase === 'key' && t > 2.5) ? 1 : phase === 'routine' ? 0.35 : 0.12
    lit.current += (litWant - lit.current) * (1 - Math.exp(-dt * 2))
    void seat
  })

  return (
    <group>
      <group ref={wand} scale={WAND_S}><GuidedApplicator /></group>
      <sprite ref={tip} scale={[0.22, 0.22, 1]} renderOrder={4}>
        <spriteMaterial ref={tipMat} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </sprite>
      <group ref={key} scale={1.9}>
        <RoundedBox args={[0.06, 0.1, 0.006]} radius={0.002} smoothness={2} material={BRASS} />
        <mesh position={[0, -0.032, 0.0035]}><planeGeometry args={[0.04, 0.003]} /><meshBasicMaterial color="#ffe0a0" toneMapped={false} /></mesh>
        <T position={[0, 0.012, 0.0035]} size={0.024} color="#2b2a2a">{keyLabel}</T>
      </group>
    </group>
  )
}

// ---------- the apartment ----------

// customer: her face preset and skin are props so scene 07 can move her from Season 06 to Season 07
export default function Apartment({ phase = 'walk', season = 'S06', preset = 'elevated', syncing = 'off', headsOn = false, maskMode = false, selectedFace = 'elevated' }) {
  const sync = useRef({ ticks: [false, false, false, false, false, false], active: -1, lit: { current: 0.12 } })
  const customer = useRef()
  useEffect(() => { // new run: clear the checklist
    if (phase === 'walk') sync.current.ticks.fill(false)
    if (phase === 'done' || (phase === 'key')) sync.current.ticks.fill(true)
  }, [phase])
  const heads = [
    { label: 'ORIGINAL', preset: 'original', skin: 'natural' },
    { label: COPY.season.stages[1], preset: 's06', skin: 'optimised' },
    { label: COPY.season.stages[2], preset: 's07', skin: 'optimised' },
  ]
  return (
    <group>
      {/* the night city outside, lifted so the apartment sits 55 m up at the south edge of the layout */}
      <group position={[0, -55, -56]}><Skyline /></group>
      <Shell />
      <Rug />
      <Sofa />
      <CoffeeTable />
      <Armchair />
      <FloorLamp />
      <Sideboard />
      <KitchenIsland />
      <Plant position={[4.3, 0, -3.3]} />
      <Plant position={[-4.4, 0, -3.3]} s={0.9} />
      <Art position={[4.97, 1.7, -1.4]} rotation={[0, -Math.PI / 2, 0]} w={1.4} h={1.9} seed={9} />
      <SmartMirror sync={sync} season={season} maskMode={maskMode} />
      {/* dock console beside the mirror */}
      <group>
        <RoundedBox args={[0.55, 0.78, 1.4]} radius={0.02} smoothness={3} position={[-4.7, 0.39, 2.0]} material={WALNUT} />
        <mesh position={[-4.7, 0.805, 2.0]} material={STONE}><boxGeometry args={[0.58, 0.03, 1.44]} /></mesh>
      </group>
      {!maskMode && <DockUnit lit={sync.current.lit} season={season} />}
      <Suspense fallback={null}>
        {/* maskMode (scene 04's home beat): her own face, always under the mask. Avatar and mask mount together. */}
        <Avatar ref={customer} model="hero_female" clip="idle" facePreset={maskMode ? 'original' : preset} skin={maskMode ? 'natural' : 'optimised'} position={MIRROR_SPOT.pos} rotation={[0, MIRROR_SPOT.rotY, 0]} rate={0.4} />
        {maskMode && <WornMask target={customer} fit={MASK_SCALE[selectedFace] ?? MASK_SCALE.refined} contours={0.7} instant />}
        {!maskMode && <MaintenanceRig phase={phase} customer={customer} sync={sync} season={season} syncing={syncing} />}
        {headsOn && heads.map((h, i) => (
          <group key={h.label}>
            <Avatar model="hero_female" clip="idle" facePreset={h.preset} skin={h.skin} position={[HEADS_ROW.xs[i], 0, HEADS_ROW.z]} rotation={[0, 0, 0]} offset={0} snap />
            <T position={[HEADS_ROW.xs[i], 2.08, HEADS_ROW.z]} size={0.065} letterSpacing={0.25}>{h.label}</T>
          </group>
        ))}
      </Suspense>
      {!maskMode && <FaceStudio set={SEASON_FACES} />}
    </group>
  )
}
