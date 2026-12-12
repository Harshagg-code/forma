import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY, SCORES } from '../content/copy.js'
import { lathe, mats } from '../products/materials.js'
import PermanenceCartridge from '../products/PermanenceCartridge.jsx'
import GuidedApplicator from '../products/GuidedApplicator.jsx'
import PreviewMask from '../products/PreviewMask.jsx'
import { ScanRing } from '../products/ScanningCradle.jsx'
import ScanFX from '../face/ScanFX.jsx'
import Avatar from '../avatars/Avatar.jsx'
import { FACE_PRESETS } from '../avatars/facePresets.js'
import { FaceStudio, PortraitRow } from '../avatars/FaceStudio.jsx'
import { CASE, CHAMBER, CHAIR_POS, CORRIDOR_W, DESIGN_SCREEN, ENTRANCE_Z, HEAD_POS, ROOMS, ROOM_R, WALL_H } from './layout.js'

// The FORMA clinic (scenes 03-05): three circular pearl-white rooms joined by corridors, soft amber light.
//   Scan Suite (x=0): the customer in a scanning chair, sensor ring, hologram panel
//   Atelier (x=15): design screen, fabrication chamber, display case
//   Permanence Suite (x=30): treatment chair and the permanence kit
// Entrance corridor runs south from the Scan Suite to the FORMA logo door.

const R = ROOM_R
const H = WALL_H
const ENT_W = 4 // entrance corridor width
const GOLD = '#f6e4b8'
const clamp01 = (v) => Math.min(1, Math.max(0, v))

const T = ({ children, size = 0.1, color = GOLD, anchorX = 'center', anchorY = 'middle', ...props }) => (
  <Text font={fontUrl} fontSize={size} anchorX={anchorX} anchorY={anchorY} letterSpacing={0.08} lineHeight={1.2} textAlign="center" {...props}>
    {children}
    <meshBasicMaterial color={color} toneMapped={false} />
  </Text>
)

// ---------- shell: walls with doorway gaps, floors, ceilings ----------

const TAU = Math.PI * 2
// solid arcs of a circle between doorway gaps; gaps = [{ a: centre angle, half }] with x = R sin a, z = R cos a
function solidArcs(gaps) {
  const g = gaps.slice().sort((p, q) => p.a - q.a)
  return g.map((cur, i) => {
    const next = g[(i + 1) % g.length]
    const start = cur.a + cur.half
    let end = next.a - next.half
    if (end <= start) end += TAU
    return [start, end - start]
  })
}
const half = (w) => Math.asin(w / 2 / R)
const EAST = Math.PI / 2, SOUTH = 0, WEST = (3 * Math.PI) / 2

function Room({ x, gaps }) {
  const arcs = useMemo(() => solidArcs(gaps), [gaps])
  const wall = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f4eee4', roughness: 0.85, side: THREE.BackSide }), [])
  const silver = useMemo(() => { const m = mats.silver.clone(); m.side = THREE.BackSide; return m }, [])
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: '#ffd9a2', toneMapped: false, side: THREE.BackSide }), [])
  const seg = (radius, y, h, material, key) => arcs.map(([s, l], i) => (
    <mesh key={`${key}${i}`} position={[0, y, 0]} material={material}>
      <cylinderGeometry args={[radius, radius, h, 72, 1, true, s, l]} />
    </mesh>
  ))
  return (
    <group position={[x, 0, 0]}>
      {seg(R, H / 2, H, wall, 'w')}
      {seg(R - 0.02, 1.0, 0.14, silver, 's')}
      {seg(R - 0.03, 0.5, 0.05, glow, 'lo')}
      {seg(R - 0.03, H - 0.4, 0.07, glow, 'hi')}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[R + 0.05, 72]} /><meshStandardMaterial color="#d9d3c7" roughness={0.26} metalness={0.15} /></mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.champagne}><ringGeometry args={[R * 0.52, R * 0.52 + 0.04, 96]} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[R + 0.1, 72]} /><meshBasicMaterial color="#fff3de" toneMapped={false} /></mesh>
      <mesh position={[0, H - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[2.0, 2.06, 96]} /><meshBasicMaterial color="#ffd9a2" toneMapped={false} /></mesh>
    </group>
  )
}

// corridor between two points on an axis ('x': along x at z=0, 'z': along z at x=0)
function Corridor({ axis, from, to, w = CORRIDOR_W }) {
  const len = Math.abs(to - from)
  const mid = (from + to) / 2
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f4eee4', roughness: 0.85 }), [])
  const rot = axis === 'x' ? 0 : Math.PI / 2
  return (
    <group position={axis === 'x' ? [mid, 0, 0] : [0, 0, mid]} rotation={[0, rot, 0]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, H / 2, s * w / 2]} material={wallMat}><boxGeometry args={[len, H, 0.08]} /></mesh>
          <mesh position={[0, 0.5, s * (w / 2 - 0.05)]} material={mats.champagne}><boxGeometry args={[len, 0.04, 0.02]} /></mesh>
          <mesh position={[0, 1.0, s * (w / 2 - 0.05)]} material={mats.silver}><boxGeometry args={[len, 0.12, 0.02]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[len, w]} /><meshStandardMaterial color="#d9d3c7" roughness={0.26} metalness={0.15} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[len, w]} /><meshBasicMaterial color="#fff3de" toneMapped={false} /></mesh>
      <mesh position={[0, H - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[len, 0.12]} /><meshBasicMaterial color="#ffd9a2" toneMapped={false} /></mesh>
    </group>
  )
}

// curved glass partition: an arc of a cylinder with chrome rails
function GlassArc({ position, radius, start, length, h = 3.2 }) {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8eef0', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false }), [])
  return (
    <group position={position}>
      <mesh position={[0, h / 2, 0]} material={glass}><cylinderGeometry args={[radius, radius, h, 48, 1, true, start, length]} /></mesh>
      {[0.03, h].map((y) => (
        <mesh key={y} position={[0, y, 0]} rotation={[Math.PI / 2, 0, Math.PI / 2 - start - length]} material={mats.chrome}>
          <torusGeometry args={[radius, 0.02, 8, 48, length]} />
        </mesh>
      ))}
    </group>
  )
}

// the street door with the FORMA logo, readable from outside and from the corridor
function EntranceDoor() {
  return (
    <group position={[0, 0, ENTRANCE_Z]}>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (ENT_W / 2), 1.9, 0]} material={mats.chrome}><boxGeometry args={[0.12, 3.8, 0.16]} /></mesh>
      ))}
      <mesh position={[0, 3.8, 0]} material={mats.chrome}><boxGeometry args={[ENT_W + 0.12, 0.14, 0.16]} /></mesh>
      <mesh position={[0, 1.9, 0]}><planeGeometry args={[ENT_W, 3.8]} /><meshStandardMaterial color="#e8eef0" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 4.3, 0]} material={mats.porcelain}><boxGeometry args={[ENT_W + 0.4, 0.85, 0.2]} /></mesh>
      <T position={[0, 4.3, 0.12]} size={0.5} letterSpacing={0.45}>FORMA</T>
      <T position={[0, 4.3, -0.12]} rotation={[0, Math.PI, 0]} size={0.5} letterSpacing={0.45}>FORMA</T>
    </group>
  )
}

// ---------- furniture ----------

function ScanChair(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.03, 0]} material={mats.chrome}><cylinderGeometry args={[0.45, 0.5, 0.06, 40]} /></mesh>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[0.47, 0.012, 8, 64]} /></mesh>
      <mesh position={[0, 0.25, 0]} material={mats.chrome}><cylinderGeometry args={[0.06, 0.08, 0.4, 16]} /></mesh>
      <RoundedBox args={[0.66, 0.12, 0.62]} radius={0.05} smoothness={4} position={[0, 0.34, 0.08]} material={mats.porcelain} />
      <RoundedBox args={[0.58, 0.64, 0.1]} radius={0.04} smoothness={4} position={[0, 0.72, -0.24]} rotation={[-0.12, 0, 0]} material={mats.porcelain} />
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[0.08, 0.05, 0.5]} radius={0.02} smoothness={3} position={[s * 0.33, 0.62, 0.08]} material={mats.porcelain} />
          <mesh position={[s * 0.33, 0.48, -0.1]} material={mats.chrome}><cylinderGeometry args={[0.014, 0.014, 0.25, 8]} /></mesh>
        </group>
      ))}
    </group>
  )
}

function Pedestal({ position, radius = 0.5, height = 1.05, children }) {
  const geo = useMemo(() => {
    const r = radius, h = height
    return lathe([[0, 0], [r * 0.96, 0], [r, 0.04], [r, h - 0.05], [r * 0.97, h - 0.02], [r * 0.92, h], [0, h]])
  }, [radius, height])
  return (
    <group position={position}>
      <mesh geometry={geo} material={mats.ivory} />
      <mesh position={[0, height + 0.015, 0]} material={mats.chrome}><cylinderGeometry args={[radius * 0.94, radius * 0.94, 0.03, 48]} /></mesh>
      <group position={[0, height + 0.03, 0]}>{children}</group>
    </group>
  )
}

function Showpiece({ y = 0, children, ...props }) {
  const ref = useRef()
  const [phase] = useState(() => Math.random() * 6)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase
    ref.current.rotation.y = Math.sin(t * 0.4) * 0.55
    ref.current.position.y = y + Math.sin(t * 0.9) * 0.025
  })
  return <group ref={ref} position-y={y} {...props}>{children}</group>
}

// dark smoked-glass hologram panel with a champagne edge
function HoloPane({ position, rotY = 0, w, h, children }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color="#1b1714" transparent opacity={0.68} depthWrite={false} /></mesh>
      {[[0, h / 2, w, 0.02], [0, -h / 2, w, 0.02], [-w / 2, 0, 0.02, h], [w / 2, 0, 0.02, h]].map(([x, y, ww, hh], i) => (
        <mesh key={i} position={[x, y, 0.005]}><planeGeometry args={[ww, hh]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>
      ))}
      {children}
    </group>
  )
}

// ---------- Scan Suite ----------

// Floating hologram beside the chair: Structure / Volume / Symmetry / Tissue map tick off as the scan
// progresses, then the three result lines appear.
function ScanPanel({ phase, progress }) {
  const rows = useRef([])
  const lines = useRef([])
  const t0 = useRef(null)
  const TH = [0.22, 0.45, 0.68, 0.92]
  useFrame(({ clock }) => {
    const p = progress.current
    rows.current.forEach((g, i) => { if (g) g.visible = phase !== 'idle' && p > TH[i] - 0.18 })
    rows.current.forEach((g, i) => { if (g) g.children[2].visible = p >= TH[i] })
    if (phase === 'done') {
      if (t0.current === null) t0.current = clock.elapsedTime
      const t = clock.elapsedTime - t0.current
      lines.current.forEach((g, i) => { if (g) g.visible = t > 0.3 + i * 1.5 })
    } else {
      t0.current = null
      lines.current.forEach((g) => { if (g) g.visible = false })
    }
  })
  return (
    <HoloPane position={[1.0, 1.55, -0.1]} rotY={-0.35} w={1.2} h={1.8}>
      <T position={[0, 0.76, 0.01]} size={0.075}>{COPY.scan.panel}</T>
      {COPY.scan.checks.map((c, i) => (
        <group key={c} ref={(el) => { rows.current[i] = el }} position={[0, 0.46 - i * 0.2, 0.01]} visible={false}>
          <T position={[-0.45, 0, 0]} size={0.065} anchorX="left">{c}</T>
          <mesh position={[0.46, 0, 0]}><ringGeometry args={[0.035, 0.045, 24]} /><meshBasicMaterial color="#f6e4b8" toneMapped={false} /></mesh>
          <mesh position={[0.46, 0, 0.002]} visible={false}><circleGeometry args={[0.03, 20]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.28, 0.01]}><planeGeometry args={[1.0, 0.006]} /><meshBasicMaterial color="#f6e4b8" transparent opacity={0.5} toneMapped={false} /></mesh>
      {[COPY.scan.complete, COPY.scan.registered].map((l, i) => (
        <group key={l} ref={(el) => { lines.current[i] = el }} visible={false}>
          <T position={[0, -0.42 - i * 0.2, 0.01]} size={0.06} maxWidth={1.05}>{l}</T>
        </group>
      ))}
      <group ref={(el) => { lines.current[2] = el }} visible={false}>
        <T position={[0, -0.76, 0.01]} size={0.075} color="#fff2d0" maxWidth={1.1}>{COPY.scan.score}</T>
      </group>
    </HoloPane>
  )
}

// follows a bone of an avatar (world space), so effects stay on the head wherever the pose puts it
function HeadAnchor({ target, offset = [0, 0.08, 0.02], children }) {
  const ref = useRef()
  const v = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const head = target.current?.getObjectByName('Bip01_Head')
    if (!head || !ref.current) return
    head.getWorldPosition(v)
    ref.current.position.set(v.x + offset[0], v.y + offset[1], v.z + offset[2])
  })
  return <group ref={ref}>{children}</group>
}

function ScanSuite({ scanPhase, scanProgress, boost, onScanDone }) {
  const customer = useRef()
  return (
    <group>
      <ScanChair position={CHAIR_POS} />
      <Suspense fallback={null}>
        {/* the customer: seated, eyes closed; natural skin turns to porcelain during the scan */}
        <Avatar ref={customer} model="hero_female" pose="seated" expression="closed" skin={scanPhase === 'idle' ? 'natural' : 'porcelain'} position={CHAIR_POS} />
        {/* a technician looking on */}
        <Avatar model="hero_male" clip="talk" position={[-2.3, 0, 1.2]} rotation={[0, 0.55, 0]} />
      </Suspense>
      <HeadAnchor target={customer}>
        <ScanRing radius={0.26} speed={0.45} boost={boost} />
        <ScanFX position={[0, 0, 0.02]} scale={0.2} phase={scanPhase} stage={1} boost={boost} progress={scanProgress} onComplete={onScanDone} />
      </HeadAnchor>
      <ScanPanel phase={scanPhase} progress={scanProgress} />

      {/* back wall logo: floats in front of the curve so it never clips */}
      <T position={[0, 3.4, -R + 0.5]} size={0.8} letterSpacing={0.5}>FORMA</T>
      <T position={[0, 2.75, -R + 0.5]} size={0.16} letterSpacing={0.35} color="#f0dcae">{COPY.city.pavilion[1]}</T>
      <GlassArc position={[0, 0, 0]} radius={3.9} start={Math.PI * 0.62} length={0.9} />
      <GlassArc position={[0, 0, 0]} radius={3.9} start={Math.PI * 1.48} length={0.9} />
    </group>
  )
}

// ---------- Atelier ----------

const worldPos = (o) => new THREE.Vector3(...o.pos)

// the customer's avatar wearing each face preset, standing in front of the design screen (porcelain = digital profile).
// design: the original plus the three profiles; compare/print/done: original vs target
function ScreenAvatars({ phase, selectedFace }) {
  const labels = COPY.design.profileLabels
  const opts = COPY.design.options
  const compare = phase !== 'walk' && phase !== 'design'
  const target = opts.find((o) => o.id === selectedFace)
  const one = (preset, x, scale, key) => (
    <Avatar key={key} model="hero_female" clip="idle" offset={x * 0.7 + 4} facePreset={preset} skin="porcelain" expression="neutral" position={[x, 0, 1.1]} scale={scale} />
  )
  return (
    <group>
      <Suspense fallback={null}>
        {!compare && (
          <>
            {one('original', -2.35, 1.25, 'o')}
            {opts.map((o, i) => one(o.id, -0.8 + i * 1.55, selectedFace === o.id ? 1.4 : 1.25, o.id))}
          </>
        )}
        {compare && (
          <>
            {one('original', -1.6, 1.6, 'oc')}
            {one(selectedFace in FACE_PRESETS ? selectedFace : 'refined', 1.6, 1.6, 'tc')}
          </>
        )}
      </Suspense>
      {!compare && (
        <>
          <T position={[-2.35, 3.3, 0.02]} size={0.09}>{COPY.design.original}</T>
          <T position={[-2.35, 3.08, 0.02]} size={0.12} color="#fff2d0">{String(SCORES.baseline)}</T>
          {opts.map((o, i) => (
            <group key={o.id} position={[-0.8 + i * 1.55, 0, 0.02]}>
              <T position={[0, 3.3, 0]} size={0.075} color={selectedFace === o.id ? '#fff2d0' : GOLD}>{labels[i]}</T>
              <T position={[0, 3.08, 0]} size={0.12} color="#fff2d0">{String(o.score)}</T>
              {selectedFace === o.id && <mesh position={[0, 2.93, 0]}><planeGeometry args={[1.2, 0.02]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>}
            </group>
          ))}
        </>
      )}
      {compare && (
        <>
          <T position={[-1.6, 3.3, 0.02]} size={0.11}>{COPY.design.original}</T>
          <T position={[-1.6, 3.05, 0.02]} size={0.15} color="#fff2d0">{String(SCORES.baseline)}</T>
          <T position={[1.6, 3.3, 0.02]} size={0.11}>{COPY.design.target}</T>
          <T position={[1.6, 3.05, 0.02]} size={0.15} color="#fff2d0">{String(target?.score ?? '')}</T>
          <mesh position={[0, 1.9, 0.02]}><planeGeometry args={[0.012, 2.4]} /><meshBasicMaterial color="#f6e4b8" transparent opacity={0.6} toneMapped={false} /></mesh>
        </>
      )}
    </group>
  )
}

function DesignScreen({ phase, selectedFace }) {
  return (
    <group position={DESIGN_SCREEN.pos} rotation={[0, DESIGN_SCREEN.rotY, 0]}>
      <HoloPane position={[0, 1.9, 0]} w={6.6} h={3.4}>
        <T position={[0, 1.45, 0.01]} size={0.1} letterSpacing={0.3}>{COPY.design.interface}</T>
      </HoloPane>
      <mesh position={[0, 0.1, 0]} material={mats.porcelain}><boxGeometry args={[6.8, 0.2, 0.5]} /></mesh>
      <ScreenAvatars phase={phase} selectedFace={selectedFace} />
    </group>
  )
}

// decorative fabrication machine: porcelain housing with a chrome arm
function Machine({ position, rotY = 0 }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.55, 0]} material={mats.porcelain}><boxGeometry args={[1.1, 1.1, 0.9]} /></mesh>
      <mesh position={[0, 1.12, 0]} material={mats.champagne}><boxGeometry args={[1.12, 0.03, 0.92]} /></mesh>
      <mesh position={[0, 1.55, 0]} material={mats.chrome}><cylinderGeometry args={[0.05, 0.05, 0.9, 12]} /></mesh>
      <mesh position={[0.3, 2.0, 0.1]} rotation={[0, 0, -1.0]} material={mats.chrome}><cylinderGeometry args={[0.04, 0.04, 0.8, 12]} /></mesh>
      <mesh position={[0.66, 1.78, 0.1]} material={mats.chrome}><sphereGeometry args={[0.09, 16, 12]} /></mesh>
    </group>
  )
}

// Glass fabrication chamber: a platform, a ring gantry that rises with the print, and the Preview Mask
// built layer by layer. The mask is clipped by a rising world-space plane; when done it glides to the display case.
const PRINT_DELAY = 2.6 // s of camera travel before printing begins
const PRINT_SECONDS = 14
const LAYERS = 812
const MASK_S = 0.55
const MASK_SCALE = { refined: [0.98, 1.0, 0.97], elevated: [0.95, 1.05, 0.94], signature: [0.92, 1.09, 0.92] } // narrower, longer mask per profile
const MASK_PLATFORM_Y = 0.92 + 0.34
const MASK_CASE_Y = 1.0 + 0.1 + 0.36

function FabricationChamber({ phase, selectedFace, onPrinted }) {
  const gl = useThree((s) => s.gl)
  const carriage = useRef()
  const mask = useRef()
  const layerText = useRef()
  const lastN = useRef(-1)
  const t0 = useRef(null)
  const doneAt = useRef(null)
  const reported = useRef(false)
  const plane = useMemo(() => new THREE.Plane(new THREE.Vector3(0, -1, 0), 0), [])
  const preset = { scale: MASK_SCALE[selectedFace] ?? MASK_SCALE.refined }
  const chamberPos = useMemo(() => worldPos(CHAMBER), [])
  const casePos = useMemo(() => worldPos(CASE), [])
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8eef0', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), [])

  useEffect(() => { gl.localClippingEnabled = true }, [gl])
  // give the mask its own clipped copies of the shared materials
  useLayoutEffect(() => {
    mask.current.traverse((o) => {
      if (o.isMesh) {
        o.material = o.material.clone()
        o.material.clippingPlanes = [plane]
        o.material.userData.clipped = true
      }
    })
  }, [plane])

  useFrame(({ clock }) => {
    const m = mask.current
    const printing = phase === 'print' || phase === 'done'
    m.visible = printing
    if (!printing) { t0.current = null; return }
    if (t0.current === null) t0.current = clock.elapsedTime
    const t = clock.elapsedTime - t0.current - PRINT_DELAY
    const k = clamp01(t / PRINT_SECONDS)
    // mask silhouette spans y-0.56*s .. y+0.56*s around its platform centre
    const baseY = MASK_PLATFORM_Y - 0.58 * MASK_S
    const layerY = baseY + k * 1.16 * MASK_S
    plane.constant = k >= 1 ? 99 : layerY
    if (carriage.current) {
      carriage.current.position.y = k >= 1 ? 2.3 : layerY
      carriage.current.rotation.y = clock.elapsedTime * 3
    }
    const n = Math.floor(k * LAYERS)
    if (layerText.current && n !== lastN.current) {
      lastN.current = n
      layerText.current.text = COPY.design.layer(n)
      layerText.current.sync?.()
    }
    if (k >= 1 && !reported.current) { reported.current = true; onPrinted?.() }
    // done: glide the finished mask from the platform to the display case
    if (phase === 'done') {
      if (doneAt.current === null) doneAt.current = clock.elapsedTime
      const g = clamp01((clock.elapsedTime - doneAt.current) / 2.6)
      const e = g < 0.5 ? 4 * g * g * g : 1 - Math.pow(-2 * g + 2, 3) / 2
      const from = chamberPos.clone().add(new THREE.Vector3(0, MASK_PLATFORM_Y, 0))
      const to = casePos.clone().add(new THREE.Vector3(0, MASK_CASE_Y, 0))
      const arc = Math.sin(Math.PI * e) * 0.5
      m.position.lerpVectors(from, to, e).y += arc
      m.rotation.y = CHAMBER.rotY + (CASE.rotY - CHAMBER.rotY) * e
    }
  })

  // the mask is a child of a world-origin group so it can travel between chamber and case freely
  return (
    <group>
      <group position={CHAMBER.pos} rotation={[0, CHAMBER.rotY, 0]}>
        <mesh position={[0, 0.46, 0]} material={mats.porcelain}><boxGeometry args={[2.2, 0.92, 2.2]} /></mesh>
        <mesh position={[0, 0.93, 0]} material={mats.chrome}><cylinderGeometry args={[0.5, 0.5, 0.03, 40]} /></mesh>
        <mesh position={[0, 0.94, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.champagne}><ringGeometry args={[0.52, 0.56, 48]} /></mesh>
        {/* glass walls, frame posts, top plate */}
        <mesh position={[0, 1.95, 0]} material={glass}><boxGeometry args={[2.1, 2.0, 2.1]} /></mesh>
        {[[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 1.95, z]} material={mats.chrome}><boxGeometry args={[0.05, 2.0, 0.05]} /></mesh>
        ))}
        <mesh position={[0, 2.97, 0]} material={mats.porcelain}><boxGeometry args={[2.3, 0.14, 2.3]} /></mesh>
        {/* print head: a champagne ring with a glowing point, rising with the layer */}
        <group ref={carriage} position={[0, MASK_PLATFORM_Y - 0.4, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[0.36, 0.012, 8, 64]} /></mesh>
          <mesh position={[0.36, 0, 0]}><sphereGeometry args={[0.035, 12, 8]} /><meshBasicMaterial color="#fff2d0" toneMapped={false} /></mesh>
        </group>
        {/* status readout on the chamber's front plinth */}
        <group position={[0, 0.55, 1.12]}>
          <mesh><planeGeometry args={[1.8, 0.5]} /><meshBasicMaterial color="#1b1714" transparent opacity={0.8} /></mesh>
          <T position={[0, 0.11, 0.01]} size={0.075}>{COPY.design.printing}</T>
          <Text ref={layerText} position={[0, -0.1, 0.01]} font={fontUrl} fontSize={0.13} anchorX="center" anchorY="middle" letterSpacing={0.08}>
            {COPY.design.layer(0)}
            <meshBasicMaterial color="#fff2d0" toneMapped={false} />
          </Text>
        </group>
      </group>
      <group ref={mask} visible={false} position={[chamberPos.x, MASK_PLATFORM_Y, chamberPos.z]} rotation={[0, CHAMBER.rotY, 0]}>
        <group scale={[preset.scale[0] * MASK_S, preset.scale[1] * MASK_S, preset.scale[2] * MASK_S]}>
          <PreviewMask />
        </group>
      </group>
    </group>
  )
}

// premium display case for the finished mask
function DisplayCase({ phase }) {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8eef0', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide }), [])
  const glow = useMemo(() => mats.champagne.clone(), [])
  useFrame((_, dt) => {
    const target = phase === 'done' ? 3.2 : 0.5
    glow.emissiveIntensity += (target - glow.emissiveIntensity) * (1 - Math.exp(-dt * 1.5))
  })
  return (
    <group position={CASE.pos} rotation={[0, CASE.rotY, 0]}>
      <mesh position={[0, 0.5, 0]} material={mats.ivory}><boxGeometry args={[1.0, 1.0, 1.0]} /></mesh>
      <mesh position={[0, 1.01, 0]} material={mats.chrome}><boxGeometry args={[1.04, 0.03, 1.04]} /></mesh>
      <mesh position={[0, 1.6, 0]} material={glass}><boxGeometry args={[0.96, 1.2, 0.96]} /></mesh>
      {[[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 1.6, z]} material={mats.chrome}><boxGeometry args={[0.03, 1.2, 0.03]} /></mesh>
      ))}
      <mesh position={[0, 2.21, 0]} material={mats.chrome}><boxGeometry args={[1.0, 0.03, 1.0]} /></mesh>
      <mesh position={[0, 2.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={glow}>
        <ringGeometry args={[0.3, 0.34, 48]} />
      </mesh>
      <T position={[0, 0.55, 0.52]} size={0.07} letterSpacing={0.3}>{COPY.design.caseLabel}</T>
    </group>
  )
}

function Atelier({ phase, selectedFace, onPrinted }) {
  return (
    <group>
      <DesignScreen phase={phase} selectedFace={selectedFace} />
      <FabricationChamber phase={phase} selectedFace={selectedFace} onPrinted={onPrinted} />
      <DisplayCase phase={phase} />
      <Machine position={[ROOMS.atelier.x - 3.6, 0, -4.2]} rotY={0.6} />
      <Machine position={[ROOMS.atelier.x - 4.9, 0, 3.2]} rotY={2.4} />
      {/* ambient transparent screens with trend profiles */}
      <HoloPane position={[ROOMS.atelier.x + 5.4, 1.9, -1.5]} rotY={-1.35} w={2.4} h={1.8}>
        <T position={[0, 0.7, 0.01]} size={0.07}>{COPY.mirror.trends}</T>
        <PortraitRow keys={['f:refined:optimised', 'm:elevated:optimised', 'f:signature:optimised']} w={2.2} h={1.1} position={[0, -0.05, 0.01]} />
      </HoloPane>
      <GlassArc position={[ROOMS.atelier.x, 0, 0]} radius={4.9} start={Math.PI * 0.05} length={0.7} />
      <T position={[ROOMS.atelier.x, 3.7, -R + 0.4]} size={0.2} letterSpacing={0.4}>{COPY.design.heading.toUpperCase()}</T>
    </group>
  )
}

// ---------- Permanence Suite ----------

function PermanenceSuite() {
  const x = ROOMS.permanence.x
  return (
    <group>
      <ScanChair position={[x, 0, -0.2]} rotation={[0, Math.PI / 2, 0]} />
      <Pedestal position={[x + 2.8, 0, -3.1]} radius={0.55}>
        <Showpiece y={0.1} position-x={-0.25} scale={0.6}><PermanenceCartridge /></Showpiece>
        <Showpiece y={0.1} position-x={0.28} scale={0.6}><GuidedApplicator /></Showpiece>
      </Pedestal>
      <Pedestal position={[x + 3.2, 0, 2.6]}>
        <Showpiece y={0.2} scale={0.5}><PreviewMask position={[0, 0.5, 0]} /></Showpiece>
      </Pedestal>
      <GlassArc position={[x, 0, 0]} radius={4.6} start={Math.PI * 0.55} length={0.8} />
      <T position={[x, 3.6, -R + 0.4]} size={0.22} letterSpacing={0.4}>PERMANENCE SUITE</T>
    </group>
  )
}

// ---------- the clinic ----------

const gapsScan = [{ a: SOUTH, half: Math.asin(ENT_W / 2 / R) }, { a: EAST, half: half(CORRIDOR_W) }]
const gapsAtelier = [{ a: WEST, half: half(CORRIDOR_W) }, { a: EAST, half: half(CORRIDOR_W) }]
const gapsPerm = [{ a: WEST, half: half(CORRIDOR_W) }]
const edge = (w) => Math.sqrt(R * R - (w / 2) ** 2) - 0.05 // where a corridor leaves the circular wall

export default function Clinic({ scanPhase, scanProgress, boost, onScanDone, atelierPhase, selectedFace, onPrinted }) {
  const c1 = edge(CORRIDOR_W)
  return (
    <group>
      <Room x={ROOMS.scan.x} gaps={gapsScan} />
      <Room x={ROOMS.atelier.x} gaps={gapsAtelier} />
      <Room x={ROOMS.permanence.x} gaps={gapsPerm} />
      <Corridor axis="x" from={ROOMS.scan.x + c1} to={ROOMS.atelier.x - c1} />
      <Corridor axis="x" from={ROOMS.atelier.x + c1} to={ROOMS.permanence.x - c1} />
      <Corridor axis="z" from={edge(ENT_W)} to={ENTRANCE_Z} w={ENT_W} />
      <EntranceDoor />

      <ScanSuite scanPhase={scanPhase} scanProgress={scanProgress} boost={boost} onScanDone={onScanDone} />
      <Atelier phase={atelierPhase} selectedFace={selectedFace} onPrinted={onPrinted} />
      <PermanenceSuite />
      <FaceStudio />
    </group>
  )
}
