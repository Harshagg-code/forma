import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Html, RoundedBox, Text } from '@react-three/drei'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY, SCORES } from '../content/copy.js'
import { lathe, mats } from '../products/materials.js'
import PermanenceCartridge from '../products/PermanenceCartridge.jsx'
import PreviewMask, { MASK_SCALE, WornMask } from '../products/PreviewMask.jsx'
import { sfx } from '../state/audio.js'
import { ScanRing } from '../products/ScanningCradle.jsx'
import ScanFX from '../face/ScanFX.jsx'
import Avatar, { RECLINE } from '../avatars/Avatar.jsx'
import { FACE_PRESETS } from '../avatars/facePresets.js'
import { FaceStudio, PortraitRow } from '../avatars/FaceStudio.jsx'
import { faceMapBaseTexture, faceMapZoneTexture, FACE_MAP, glowTexture } from './canvasTextures.js'
import { AMPOULE, ATELIER_MIRROR, CASE, CHAMBER, TRYON, CHAIR_POS, PROCEDURE, CORRIDOR_W, DESIGN_SCREEN, ENTRANCE_Z, HEAD_POS, ROOMS, ROOM_R, WALL_H } from './layout.js'
import { boardShadow, glowMaterial, hdr, Sconce, washMaterial } from './finish.jsx'
import { surface } from './surfaces.js'
import { Plinth, Prop, Shadow } from './dressing.jsx'
import { quick } from '../state/tempo.js'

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

const T = ({ children, size = 0.1, board = false, color = GOLD, anchorX = 'center', anchorY = 'middle', ...props }) => (
  <Text {...(board ? boardShadow : {})} font={fontUrl} fontSize={size} anchorX={anchorX} anchorY={anchorY} letterSpacing={0.08} lineHeight={1.2} textAlign="center" {...props}>
    {children}
    <meshBasicMaterial color={board ? '#f6f2ea' : color} toneMapped={false} />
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
const SCONCE_AT = [40, 135, 225, 320].map((d) => (d * Math.PI) / 180)
const FLOOR = surface('marble', { color: '#d6cebf', roughness: 0.42 })
const CEILING = new THREE.MeshStandardMaterial({ color: '#b3a896', roughness: 1, emissive: '#e6d6bc', emissiveIntensity: 0.34 })

function Room({ x, gaps, sconces = SCONCE_AT }) {
  const arcs = useMemo(() => solidArcs(gaps), [gaps])
  const wall = surface('plaster', { color: '#e9e1d3', roughness: 0.92, side: THREE.BackSide })
  const silver = useMemo(() => { const m = mats.silver.clone(); m.side = THREE.BackSide; return m }, [])
  const glow = useMemo(() => glowMaterial('#ffd09a', 1.9, { side: THREE.BackSide }), [])
  const wash = useMemo(() => washMaterial('edge', '#ffb568', 0.3, THREE.BackSide), [])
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
      {seg(R - 0.015, H - 1.15, 1.5, wash, 'wash')}
      {sconces.map((a) => <Sconce key={a} h={0.55} position={[(R - 0.03) * Math.sin(a), 2.45, (R - 0.03) * Math.cos(a)]} rotation={[0, a + Math.PI, 0]} />)}
      <mesh position={[0, 0.002, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[R + 0.05, 72]} /><primitive object={FLOOR} attach="material" /></mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.champagne}><ringGeometry args={[R * 0.52, R * 0.52 + 0.04, 96]} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><circleGeometry args={[R + 0.1, 72]} /><primitive object={CEILING} attach="material" /></mesh>
      {/* recessed cove around the ceiling edge */}
      <mesh position={[0, H - 0.015, 0]} rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[R - 0.42, R - 0.3, 96]} /><meshBasicMaterial color={hdr('#ffca8a', 2.2)} toneMapped={false} /></mesh>
      <mesh position={[0, H - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><ringGeometry args={[2.0, 2.06, 96]} /><meshBasicMaterial color={hdr('#ffd09a', 1.9)} toneMapped={false} /></mesh>
    </group>
  )
}

// corridor between two points on an axis ('x': along x at z=0, 'z': along z at x=0)
function Corridor({ axis, from, to, w = CORRIDOR_W }) {
  const len = Math.abs(to - from)
  const mid = (from + to) / 2
  const wallMat = surface('plaster', { color: '#e9e1d3', roughness: 0.92 })
  const wash = useMemo(() => washMaterial('edge', '#ffb568', 0.3), [])
  const rot = axis === 'x' ? 0 : Math.PI / 2
  return (
    <group position={axis === 'x' ? [mid, 0, 0] : [0, 0, mid]} rotation={[0, rot, 0]}>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[0, H / 2, s * w / 2]} material={wallMat}><bevelBoxGeometry args={[len, H, 0.08]} /></mesh>
          <mesh position={[0, H - 0.75, s * (w / 2 - 0.045)]} rotation={[0, s > 0 ? Math.PI : 0, 0]} material={wash}><planeGeometry args={[len, 1.5]} /></mesh>
          <mesh position={[0, 0.5, s * (w / 2 - 0.05)]} material={mats.champagne}><bevelBoxGeometry args={[len, 0.04, 0.02]} /></mesh>
          <mesh position={[0, 1.0, s * (w / 2 - 0.05)]} material={mats.silver}><bevelBoxGeometry args={[len, 0.12, 0.02]} /></mesh>
        </group>
      ))}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[len, w]} /><primitive object={FLOOR} attach="material" /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[len, w]} /><primitive object={CEILING} attach="material" /></mesh>
      <mesh position={[0, H - 0.02, 0]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[len, 0.12]} /><meshBasicMaterial color={hdr('#ffd09a', 1.9)} toneMapped={false} /></mesh>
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
        <mesh key={s} position={[s * (ENT_W / 2), 1.9, 0]} material={mats.chrome}><bevelBoxGeometry args={[0.12, 3.8, 0.16]} /></mesh>
      ))}
      <mesh position={[0, 3.8, 0]} material={mats.chrome}><bevelBoxGeometry args={[ENT_W + 0.12, 0.14, 0.16]} /></mesh>
      <mesh position={[0, 1.9, 0]}><planeGeometry args={[ENT_W, 3.8]} /><meshStandardMaterial color="#e8eef0" transparent opacity={0.12} depthWrite={false} side={THREE.DoubleSide} /></mesh>
      <mesh position={[0, 4.3, 0]} material={mats.porcelain}><bevelBoxGeometry args={[ENT_W + 0.4, 0.85, 0.2]} /></mesh>
      <T position={[0, 4.3, 0.12]} size={0.5} letterSpacing={0.45}>FORMA</T>
      <T position={[0, 4.3, -0.12]} rotation={[0, Math.PI, 0]} size={0.5} letterSpacing={0.45}>FORMA</T>
    </group>
  )
}

// ---------- furniture ----------

// Supports are in the seated pelvis frame. Leave space for the hair
// behind the neck and keep the cushion fixed when she turns her head.
function ChairBack({ reclined = false }) {
  return (
    <group position={[0, reclined ? 0.6 : 0.506, 0]} rotation={[reclined ? -RECLINE : 0, 0, 0]}>
      <RoundedBox args={[0.48, 0.92, 0.09]} radius={0.04} position={[0, 0.34, -0.345]} material={mats.porcelain} />
      <RoundedBox args={[0.45, 0.49, 0.15]} radius={0.055} position={[0, 0.14, -0.2362]} material={mats.ivory} />
      <RoundedBox args={[0.4, 0.21, 0.08]} radius={0.039} position={[0, 0.20, -0.175]} material={mats.ivory} />
      <RoundedBox args={[0.32, 0.26, 0.06]} radius={0.028} position={[0, 0.62, -0.28]} material={mats.ivory} />
    </group>
  )
}

function ScanChair(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.03, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.45, 0.5, 0.06, 40]} /></mesh>
      <mesh position={[0, 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[0.47, 0.012, 8, 64]} /></mesh>
      <mesh position={[0, 0.25, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.06, 0.08, 0.4, 16]} /></mesh>
      <RoundedBox args={[0.66, 0.12, 0.52]} radius={0.05} smoothness={4} position={[0, 0.34, 0.025]} material={mats.porcelain} />
      <ChairBack />
      {[-1, 1].map((s) => (
        <group key={s}>
          <RoundedBox args={[0.13, 0.05, 0.56]} radius={0.02} smoothness={3} position={[s * 0.30, 0.6765, 0.15]} rotation={[0.03, 0, 0]} material={mats.porcelain} />
          <mesh position={[s * 0.30, 0.515, -0.075]} material={mats.chrome}><bevelCylinderGeometry args={[0.014, 0.014, 0.284, 8]} /></mesh>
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
      <mesh position={[0, height + 0.015, 0]} material={mats.chrome}><bevelCylinderGeometry args={[radius * 0.94, radius * 0.94, 0.03, 48]} /></mesh>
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
function HoloPane({ position, scale = 1, rotY = 0, w, h, children }) {
  return (
    <group position={position} scale={scale} rotation={[0, rotY, 0]}>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color="#171411" transparent opacity={0.76} depthWrite={false} /></mesh>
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
      lines.current.forEach((g, i) => { if (g) g.visible = t > quick(0.3 + i * 1.5) })
    } else {
      t0.current = null
      lines.current.forEach((g) => { if (g) g.visible = false })
    }
  })
  return (
    <HoloPane position={[1.13, 1.39, -0.5]} scale={0.78} rotY={-0.18} w={1.2} h={1.8}>
      <T board position={[0, 0.76, 0.01]} size={0.075}>{COPY.scan.panel}</T>
      {COPY.scan.checks.map((c, i) => (
        <group key={c} ref={(el) => { rows.current[i] = el }} position={[0, 0.46 - i * 0.2, 0.01]} visible={false}>
          <T board position={[-0.45, 0, 0]} size={0.065} anchorX="left">{c}</T>
          <mesh position={[0.46, 0, 0]}><ringGeometry args={[0.035, 0.045, 24]} /><meshBasicMaterial color="#f6e4b8" toneMapped={false} /></mesh>
          <mesh position={[0.46, 0, 0.002]} visible={false}><circleGeometry args={[0.03, 20]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.28, 0.01]}><planeGeometry args={[1.0, 0.006]} /><meshBasicMaterial color="#f6e4b8" transparent opacity={0.5} toneMapped={false} /></mesh>
      {[COPY.scan.complete, COPY.scan.registered].map((l, i) => (
        <group key={l} ref={(el) => { lines.current[i] = el }} visible={false}>
          <T board position={[0, -0.42 - i * 0.2, 0.01]} size={0.06} maxWidth={1.05}>{l}</T>
        </group>
      ))}
      <group ref={(el) => { lines.current[2] = el }} visible={false}>
        <T board position={[0, -0.76, 0.01]} size={0.075} maxWidth={1.1}>{COPY.scan.score}</T>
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
    if (!ref.current) return
    ref.current.visible = !!head
    if (!head) return
    head.getWorldPosition(v)
    ref.current.position.set(v.x + offset[0], v.y + offset[1], v.z + offset[2])
  })
  return <group ref={ref} visible={false}>{children}</group>
}

function ScanSuite({ scanPhase, scanProgress, boost, onScanDone }) {
  const customer = useRef()
  return (
    <group>
      <ScanChair position={CHAIR_POS} />
      <Suspense fallback={null}>
        {/* the seated customer closes her eyes during the scan */}
        <Avatar ref={customer} model="hero_female" pose="seated" expression={scanPhase === 'scanning' ? 'closed' : 'neutral'} skin={scanPhase === 'idle' ? 'natural' : 'porcelain'} position={CHAIR_POS} />
        {/* a technician looking on */}
        <Avatar model="hero_male" clip="talk" position={[-2.3, 0, 1.2]} rotation={[0, 0.55, 0]} />
      </Suspense>
      <HeadAnchor target={customer}>
        {/* The seated mesh extends 18.3 cm forward of the head bone, including the body. */}
        <ScanRing position={[0, 0.02, 0.23]} radius={0.19} boost={boost} />
        <ScanFX position={[0, 0.02, 0.14]} scale={0.2} phase={scanPhase} boost={boost} progress={scanProgress} onComplete={onScanDone} />
      </HeadAnchor>
      <ScanPanel phase={scanPhase} progress={scanProgress} />

      {/* back wall logo: floats in front of the curve so it never clips */}
      <T position={[-1.15, 3.75, -R + 0.95]} rotation={[0, 0.2, 0]} size={0.58} letterSpacing={0.5}>FORMA</T>
      <T position={[-1.15, 3.23, -R + 0.95]} rotation={[0, 0.2, 0]} size={0.14} letterSpacing={0.35} color="#f0dcae">{COPY.city.pavilion[1]}</T>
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
          <T board position={[-2.35, 3.3, 0.02]} size={0.09}>{COPY.design.original}</T>
          <T board position={[-2.35, 3.08, 0.02]} size={0.12}>{String(SCORES.baseline)}</T>
          {opts.map((o, i) => (
            <group key={o.id} position={[-0.8 + i * 1.55, 0, 0.02]}>
              <T board position={[0, 3.3, 0]} size={0.075} outlineOpacity={selectedFace === o.id ? 0.7 : 0.48}>{labels[i]}</T>
              <T board position={[0, 3.08, 0]} size={0.12}>{String(o.score)}</T>
              {selectedFace === o.id && <mesh position={[0, 2.93, 0]}><planeGeometry args={[1.2, 0.02]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>}
            </group>
          ))}
        </>
      )}
      {compare && (
        <>
          <T board position={[-1.6, 3.3, 0.02]} size={0.11}>{COPY.design.original}</T>
          <T board position={[-1.6, 3.05, 0.02]} size={0.15}>{String(SCORES.baseline)}</T>
          <T board position={[1.6, 3.3, 0.02]} size={0.11}>{COPY.design.target}</T>
          <T board position={[1.6, 3.05, 0.02]} size={0.15}>{String(target?.score ?? '')}</T>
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
        <T board position={[0, 1.45, 0.01]} size={0.1} letterSpacing={0.3}>{COPY.design.interface}</T>
      </HoloPane>
      <mesh position={[0, 0.1, 0]} material={mats.porcelain}><bevelBoxGeometry args={[6.8, 0.2, 0.5]} /></mesh>
      <ScreenAvatars phase={phase} selectedFace={selectedFace} />
    </group>
  )
}

// decorative fabrication machine: porcelain housing with a chrome arm
function Machine({ position, rotY = 0 }) {
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.55, 0]} material={mats.porcelain}><bevelBoxGeometry args={[1.1, 1.1, 0.9]} /></mesh>
      <mesh position={[0, 1.12, 0]} material={mats.champagne}><bevelBoxGeometry args={[1.12, 0.03, 0.92]} /></mesh>
      <mesh position={[0, 1.55, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.05, 0.05, 0.9, 12]} /></mesh>
      <mesh position={[0.3, 2.0, 0.1]} rotation={[0, 0, -1.0]} material={mats.chrome}><bevelCylinderGeometry args={[0.04, 0.04, 0.8, 12]} /></mesh>
      <mesh position={[0.66, 1.78, 0.1]} material={mats.chrome}><sphereGeometry args={[0.09, 16, 12]} /></mesh>
    </group>
  )
}

// Glass fabrication chamber: a platform, a ring gantry that rises with the print, and the Preview Mask
// built layer by layer. The mask is clipped by a rising world-space plane; when done it glides to the display case.
const PRINT_DELAY = quick(2.6) // s of camera travel before printing begins
const PRINT_SECONDS = quick(14)
const LAYERS = 812
const MASK_S = 0.55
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
  const pickAt = useRef(null)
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
    const printing = phase === 'print' || phase === 'done' || phase === 'pickup'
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
      const g = clamp01((clock.elapsedTime - doneAt.current) / quick(2.6))
      const e = g < 0.5 ? 4 * g * g * g : 1 - Math.pow(-2 * g + 2, 3) / 2
      const from = chamberPos.clone().add(new THREE.Vector3(0, MASK_PLATFORM_Y, 0))
      const to = casePos.clone().add(new THREE.Vector3(0, MASK_CASE_Y, 0))
      const arc = Math.sin(Math.PI * e) * 0.5
      m.position.lerpVectors(from, to, e).y += arc
      m.rotation.y = CHAMBER.rotY + (CASE.rotY - CHAMBER.rotY) * e
    }
    // pickup: the mask lifts out of the case towards the viewer and is taken (it reappears on her face at the mirror)
    if (phase === 'pickup') {
      if (pickAt.current === null) pickAt.current = clock.elapsedTime
      const g = clamp01((clock.elapsedTime - pickAt.current) / quick(2.0))
      const e = 1 - Math.pow(1 - g, 3)
      m.position.copy(casePos).add(new THREE.Vector3(0, MASK_CASE_Y + 0.1 * e, 0)).addScaledVector(new THREE.Vector3(Math.sin(CASE.rotY), 0, Math.cos(CASE.rotY)), 1.3 * e)
      m.rotation.y = CASE.rotY
      m.scale.setScalar(1 - clamp01((g - 0.7) / 0.3))
    } else if (m.scale.x !== 1) m.scale.setScalar(1)
  })

  // the mask is a child of a world-origin group so it can travel between chamber and case freely
  return (
    <group>
      <group position={CHAMBER.pos} rotation={[0, CHAMBER.rotY, 0]}>
        <mesh position={[0, 0.46, 0]} material={mats.porcelain}><bevelBoxGeometry args={[2.2, 0.92, 2.2]} /></mesh>
        <mesh position={[0, 0.93, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.5, 0.5, 0.03, 40]} /></mesh>
        <mesh position={[0, 0.94, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.champagne}><ringGeometry args={[0.52, 0.56, 48]} /></mesh>
        {/* glass walls, frame posts, top plate */}
        <mesh position={[0, 1.95, 0]} material={glass}><bevelBoxGeometry args={[2.1, 2.0, 2.1]} /></mesh>
        {[[-1.05, -1.05], [1.05, -1.05], [-1.05, 1.05], [1.05, 1.05]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 1.95, z]} material={mats.chrome}><bevelBoxGeometry args={[0.05, 2.0, 0.05]} /></mesh>
        ))}
        <mesh position={[0, 2.97, 0]} material={mats.porcelain}><bevelBoxGeometry args={[2.3, 0.14, 2.3]} /></mesh>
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
      <mesh position={[0, 0.5, 0]} material={mats.ivory}><bevelBoxGeometry args={[1.0, 1.0, 1.0]} /></mesh>
      <mesh position={[0, 1.01, 0]} material={mats.chrome}><bevelBoxGeometry args={[1.04, 0.03, 1.04]} /></mesh>
      <mesh position={[0, 1.6, 0]} material={glass}><bevelBoxGeometry args={[0.96, 1.2, 0.96]} /></mesh>
      {[[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 1.6, z]} material={mats.chrome}><bevelBoxGeometry args={[0.03, 1.2, 0.03]} /></mesh>
      ))}
      <mesh position={[0, 2.21, 0]} material={mats.chrome}><bevelBoxGeometry args={[1.0, 0.03, 1.0]} /></mesh>
      <mesh position={[0, 2.18, 0]} rotation={[Math.PI / 2, 0, 0]} material={glow}>
        <ringGeometry args={[0.3, 0.34, 48]} />
      </mesh>
      <T position={[0, 0.55, 0.52]} size={0.07} letterSpacing={0.3}>{COPY.design.caseLabel}</T>
    </group>
  )
}

// ---------- Preview Mask try-on ----------
// A wall mirror on the Atelier's north wall (a real planar mirror, only rendered while the try-on is on) with a dark glass
// backing the rest of the time, and her avatar standing before it wearing the translucent mask. Her face is untouched
// (original preset, natural skin): only the mask carries the proposed contours.
function AtelierMirror({ active }) {
  const m = ATELIER_MIRROR
  const mirror = useMemo(() => new Reflector(new THREE.PlaneGeometry(m.w, m.h), { textureWidth: 768, textureHeight: 1152, color: 0xb4b4b4, clipBias: 0.003 }), [m.w, m.h])
  useEffect(() => () => mirror.dispose?.(), [mirror])
  useEffect(() => { mirror.visible = active }, [mirror, active])
  const [x, y, z] = m.pos
  return (
    <group>
      <mesh position={[x, y, z - 0.03]} material={mats.charcoal}><planeGeometry args={[m.w + 0.14, m.h + 0.14]} /></mesh>
      <primitive object={mirror} position={m.pos} />
      {[[0, m.h / 2 + 0.04, m.w + 0.14, 0.05], [0, -m.h / 2 - 0.04, m.w + 0.14, 0.05], [-m.w / 2 - 0.04, 0, 0.05, m.h + 0.14], [m.w / 2 + 0.04, 0, 0.05, m.h + 0.14]].map(([dx, dy, w, h], i) => (
        <mesh key={i} position={[x + dx, y + dy, z + 0.01]} material={mats.champagne}><bevelBoxGeometry args={[w, h, 0.04]} /></mesh>
      ))}
    </group>
  )
}

// the three callouts sit over the reflected face (so they read the right way round, and are not mirrored); they are
// drei Html labels at the mirror image of her face, revealed one at a time
const FACE_IMAGE = [TRYON.pos[0], 1.6, 2 * ATELIER_MIRROR.pos[2] - (TRYON.pos[2] - 0.06)]
const CALL_POS = [[0.3, -0.12, 1], [-0.3, -0.24, -1], [0.3, 0.2, 1]] // dx, dy from the face image, side (1: label on the right)
function Callouts() {
  useEffect(() => {
    const ts = [2.8, 4.8, 6.8].map((s) => setTimeout(() => sfx('tick'), quick(s) * 1000))
    return () => ts.forEach(clearTimeout)
  }, [])
  return (
    <>
      {COPY.mask.callouts.map((label, i) => (
        <Html key={label} position={[FACE_IMAGE[0] + CALL_POS[i][0], FACE_IMAGE[1] + CALL_POS[i][1], FACE_IMAGE[2]]} zIndexRange={[5, 0]} style={{ pointerEvents: 'none' }}>
          <div className={`callout callout--${CALL_POS[i][2] > 0 ? 'r' : 'l'}`} style={{ animationDelay: `${2.8 + i * 2}s` }}>{label}</div>
        </Html>
      ))}
    </>
  )
}

function TryOn({ phase, selectedFace }) {
  const customer = useRef()
  if (!(phase === 'pickup' || phase === 'tryon' || phase === 'timecard')) return null
  return (
    <Suspense fallback={null}>
      {/* avatar and mask mount together, so her face is never seen bare */}
      <Avatar ref={customer} model="hero_female" clip="idle" facePreset="original" skin="natural" position={TRYON.pos} rotation={[0, TRYON.rotY, 0]} />
      <WornMask target={customer} fit={MASK_SCALE[selectedFace] ?? MASK_SCALE.refined} contours={phase === 'tryon' ? 1 : 0.5} />
      {phase === 'tryon' && <Callouts />}
    </Suspense>
  )
}

function Atelier({ phase, selectedFace, onPrinted }) {
  return (
    <group>
      <DesignScreen phase={phase} selectedFace={selectedFace} />
      <FabricationChamber phase={phase} selectedFace={selectedFace} onPrinted={onPrinted} />
      <DisplayCase phase={phase} />
      <AtelierMirror active={phase === 'pickup' || phase === 'tryon' || phase === 'timecard'} />
      <TryOn phase={phase} selectedFace={selectedFace} />
      <Machine position={[ROOMS.atelier.x - 3.6, 0, -4.2]} rotY={0.6} />
      <Machine position={[ROOMS.atelier.x - 4.9, 0, 3.2]} rotY={2.4} />
      {/* ambient transparent screens with trend profiles */}
      <HoloPane position={[ROOMS.atelier.x + 5.4, 1.9, -1.5]} rotY={-1.35} w={2.4} h={1.8}>
        <T board position={[0, 0.7, 0.01]} size={0.07}>{COPY.mirror.trends}</T>
        <PortraitRow keys={['f:refined:optimised', 'm:elevated:optimised', 'f:signature:optimised']} w={2.2} h={1.1} position={[0, -0.05, 0.01]} />
      </HoloPane>
      <GlassArc position={[ROOMS.atelier.x, 0, 0]} radius={4.9} start={Math.PI * 0.05} length={0.7} />
      <T position={[ROOMS.atelier.x, 3.7, -R + 0.4]} size={0.2} letterSpacing={0.4}>{COPY.design.heading.toUpperCase()}</T>
    </group>
  )
}

// ---------- Permanence Suite ----------
// Scene 05. Quieter, clinical: the customer (hero_female) lies reclined in the procedure chair, a jointed robotic arm
// stands behind her head, and a projected facial map lights its six zones in sequence over her face. The Permanence
// Ampoule sits in a glass case across the room; activating it starts the sequence (phase from ClinicScene).
//   phase: 'walk' | 'authorising' | 'applying' | 'done'

export const PERM = { authorise: quick(7.6), zone: quick(1.5), settle: quick(3.2) } // seconds: lines, per zone, reveal after the last zone
const ZONE_V = [[0, 0.067], [0.053, -0.02], [0, -0.09], [0, -0.122], [0.088, 0.045], [0, -0.19]] // arm target per zone (u, v)
const NY = Math.sin(RECLINE), NZ = Math.cos(RECLINE) // face normal, chair-local
const UY = Math.cos(RECLINE), UZ = -Math.sin(RECLINE) // towards the top of the head
// The projected map is drawn at a face 0.19 tall; her face (brow to chin) is about 0.125 and a little wider than the map's
// proportions, so the map is scaled and shifted to sit on it (measured from the head bones: brow +0.022, chin about -0.10).
const MAP_SX = 0.8, MAP_SY = 0.66, MAP_DV = -0.022
const FACE_OFF = { up: 0.08, fwd: 0.07 } // face centre from the head bone
const SHOULDER = [0, 1.75, -1.6] // arm base (chair-local)
const L1 = 0.82, L2 = 0.82, TOOL = 0.28, GAP = 0.24
const PARK = new THREE.Vector3(0, 2.1, -1.0)
const clampN = (v, a, b) => Math.min(b, Math.max(a, v))

function ProcedureChair() {
  return (
    <group>
      <mesh position={[0, 0.03, 0.05]} material={mats.chrome}><bevelCylinderGeometry args={[0.55, 0.6, 0.06, 48]} /></mesh>
      <mesh position={[0, 0.03, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[0.575, 0.012, 8, 64]} /></mesh>
      <mesh position={[0, 0.27, -0.05]} material={mats.chrome}><bevelCylinderGeometry args={[0.07, 0.1, 0.5, 20]} /></mesh>
      {/* seat, back (tipped to RECLINE), head rest and leg rest */}
      <RoundedBox args={[0.66, 0.1, 0.55]} radius={0.045} smoothness={4} position={[0, 0.4156, 0.08]} material={mats.porcelain} />
      <ChairBack reclined />
      <RoundedBox args={[0.5, 0.09, 0.84]} radius={0.04} smoothness={4} position={[0, 0.433, 0.62]} rotation={[0.14, 0, 0]} material={mats.porcelain} />
      {[-1, 1].map((sx) => (
        <group key={sx}>
          <RoundedBox args={[0.14, 0.05, 0.64]} radius={0.02} smoothness={3} position={[sx * 0.33, 0.6014, -0.08]} rotation={[0.035, 0, 0]} material={mats.ivory} />
          <mesh position={[sx * 0.30, 0.51, 0.03]} material={mats.chrome}><bevelCylinderGeometry args={[0.014, 0.014, 0.14, 8]} /></mesh>
        </group>
      ))}
    </group>
  )
}

// where the middle of her face is, chair-local, from the head bone (so the map and the arm follow the pose)
const FACE_FALLBACK = new THREE.Vector3(0, 1.0, -0.62)
const v3 = new THREE.Vector3()
function faceCentre(patient, chair, out) {
  const head = patient.current?.getObjectByName('Bip01_Head')
  if (!head || !chair.current) return out.copy(FACE_FALLBACK)
  head.getWorldPosition(out)
  chair.current.worldToLocal(out)
  out.y += UY * FACE_OFF.up + NY * FACE_OFF.fwd
  out.z += UZ * FACE_OFF.up + NZ * FACE_OFF.fwd
  return out
}

function ProcedureStation({ phase, face }) {
  const chair = useRef()
  const patient = useRef()
  const map = useRef()
  const arm = { yaw: useRef(), upper: useRef(), elbow: useRef(), wrist: useRef() }
  const beam = useRef()
  const lens = useRef()
  const zoneMats = useRef([])
  const labels = useRef([])
  const baseMat = useRef()
  const clk = useRef({ phase: null, t0: 0 })
  const wrist = useMemo(() => new THREE.Vector3().copy(PARK), [])
  const fc = useMemo(() => new THREE.Vector3(), [])
  const sh = useMemo(() => new THREE.Vector3(...SHOULDER), [])
  const [morph, setMorph] = useState(false)
  const zoneTex = useMemo(() => [0, 1, 2, 3, 4, 5].map(faceMapZoneTexture), [])
  const baseTex = useMemo(faceMapBaseTexture, [])
  const done = phase === 'done'
  const morphing = morph || done

  useFrame(({ clock }, dt) => {
    const e = clock.elapsedTime
    if (clk.current.phase !== phase) clk.current = { phase, t0: e }
    const t = e - clk.current.t0
    faceCentre(patient, chair, fc)

    // map + zone brightness
    let mapA = 0, active = -1
    const lit = new Array(6).fill(0)
    if (phase === 'authorising') mapA = clampN(t / 2.5, 0, 1)
    if (phase === 'applying') {
      mapA = 1
      active = Math.min(5, Math.floor(t / PERM.zone))
      for (let i = 0; i < 6; i++) {
        const ti = t - i * PERM.zone
        lit[i] = ti < 0 ? 0 : ti < 0.3 ? ti / 0.3 : ti < PERM.zone ? 1 : 0.4
      }
      if (!morph && t > PERM.zone * 3) setMorph(true)
    }
    if (phase === 'done') { mapA = clampN(1 - t / 1.6, 0, 1); lit.fill(0.4) }
    if (map.current) {
      map.current.visible = mapA > 0.01
      map.current.position.set(fc.x, fc.y + NY * 0 + 0.0, fc.z).addScaledVector(v3.set(0, NY, NZ), 0.05)
    }
    if (baseMat.current) baseMat.current.opacity = mapA * 0.9
    zoneMats.current.forEach((m, i) => { if (m) m.opacity = mapA * lit[i] * (i === active ? 0.8 + 0.2 * Math.sin(e * 9) : 0.55) })
    labels.current.forEach((g, i) => { if (g) g.visible = i === active && mapA > 0.5 })

    // arm: parked, then hovering over the brow, then following the lit zone; a two-link solve to the wrist target
    let u = 0, v = 0.067, k = 1.1
    if (phase === 'walk') k = 1
    if (phase === 'applying') {
      const ti = t - active * PERM.zone
      const p = clampN(ti / PERM.zone, 0, 1)
      const sw = Math.sin(p * Math.PI * 2) // a slow sweep within the zone
      ;[u, v] = ZONE_V[active]
      if (active === 1 || active === 4) u *= sw
      if (active === 2) { u = 0.05 * sw; v = -0.095 }
      k = 3
    }
    if (phase === 'done') k = 1.2
    const target = v3.set(0, 0, 0)
    if (phase === 'walk' || phase === 'done') {
      target.copy(PARK).add({ x: Math.sin(e * 0.4) * 0.04, y: Math.sin(e * 0.7) * 0.03, z: 0 })
    } else {
      target.set(fc.x + u * MAP_SX, fc.y + UY * (v * MAP_SY + MAP_DV), fc.z + UZ * (v * MAP_SY + MAP_DV)).addScaledVector({ x: 0, y: NY, z: NZ }, GAP + TOOL)
    }
    wrist.lerp(target, 1 - Math.exp(-dt * k))
    const d = target.copy(wrist).sub(sh)
    const yaw = Math.atan2(d.x, d.z)
    const r = Math.hypot(d.x, d.z)
    const dist = clampN(Math.hypot(r, d.y), Math.abs(L1 - L2) + 0.03, L1 + L2 - 0.01)
    const alpha = Math.atan2(d.y, r) + Math.acos(clampN((L1 * L1 + dist * dist - L2 * L2) / (2 * L1 * dist), -1, 1))
    const bend = Math.PI - Math.acos(clampN((L1 * L1 + L2 * L2 - dist * dist) / (2 * L1 * L2), -1, 1))
    const toolPitch = Math.atan2(-NY, -NZ)
    arm.yaw.current.rotation.y = yaw
    arm.upper.current.rotation.x = -alpha
    arm.elbow.current.rotation.x = bend
    arm.wrist.current.rotation.x = -toolPitch - (-alpha + bend)
    const on = phase === 'applying' ? 1 : phase === 'authorising' ? 0.15 : 0
    if (beam.current) beam.current.opacity += (on * 0.07 - beam.current.opacity) * (1 - Math.exp(-dt * 4))
    if (lens.current) lens.current.emissiveIntensity = 0.6 + on * 3
  })

  const zones = COPY.apartment.zones
  return (
    <group ref={chair} position={PROCEDURE.pos} rotation={[0, PROCEDURE.rotY, 0]}>
      <ProcedureChair />
      <Suspense fallback={null}>
        <Avatar
          ref={patient} model="hero_female" pose="reclined" rate={0.35}
          expression={done ? 'neutral' : 'closed'}
          facePreset={morphing ? face : 'original'} skin={morphing ? 'optimised' : 'natural'}
        />
      </Suspense>

      {/* projected facial map, hovering just above her face: six zones, lit in sequence */}
      <group ref={map} rotation={[-RECLINE, 0, 0]} visible={false}>
        <group scale={[MAP_SX, MAP_SY, 1]} position={[0, MAP_DV, 0]}>
        <mesh position={[0, FACE_MAP.cy, 0]} renderOrder={5}>
          <planeGeometry args={[FACE_MAP.w, FACE_MAP.h]} />
          <meshBasicMaterial ref={baseMat} map={baseTex} transparent opacity={0} depthWrite={false} toneMapped={false} fog={false} />
        </mesh>
        {zoneTex.map((tex, i) => (
          <mesh key={i} position={[0, FACE_MAP.cy, 0.002]} renderOrder={6}>
            <planeGeometry args={[FACE_MAP.w, FACE_MAP.h]} />
            <meshBasicMaterial ref={(m) => { zoneMats.current[i] = m }} map={tex} transparent opacity={0} depthWrite={false} toneMapped={false} fog={false} />
          </mesh>
        ))}
        </group>
        {zones.map((z, i) => (
          <group key={z} ref={(g) => { labels.current[i] = g }} position={[0.15, ZONE_V[i][1] * MAP_SY + MAP_DV, 0.004]} visible={false}>
            <mesh position={[-0.04, 0, 0]}><planeGeometry args={[0.08, 0.0015]} /><meshBasicMaterial color="#ffe9c0" toneMapped={false} /></mesh>
            <T {...boardShadow} size={0.027} anchorX="left" position={[0.0, 0, 0]}>{z}</T>
          </group>
        ))}
      </group>

      {/* robotic arm: floor plate and column behind her head, shoulder, upper arm, elbow, forearm, wrist, applicator */}
      <group>
        <mesh position={[0, 0.03, SHOULDER[2]]} material={mats.chrome}><bevelCylinderGeometry args={[0.34, 0.38, 0.06, 40]} /></mesh>
        <mesh position={[0, SHOULDER[1] / 2, SHOULDER[2]]} material={mats.porcelain}><cylinderGeometry args={[0.09, 0.12, SHOULDER[1], 24]} /></mesh>
        <mesh position={[0, 0.9, SHOULDER[2]]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[0.105, 0.008, 8, 40]} /></mesh>
        <group position={SHOULDER}>
          <mesh material={mats.chrome}><sphereGeometry args={[0.13, 24, 16]} /></mesh>
          <group ref={arm.yaw}>
            <group ref={arm.upper}>
              <mesh position={[0, 0, L1 / 2]} rotation={[Math.PI / 2, 0, 0]} material={mats.porcelain}><capsuleGeometry args={[0.055, L1 - 0.2, 8, 20]} /></mesh>
              <group position={[0, 0, L1]}>
                <mesh material={mats.chrome}><sphereGeometry args={[0.085, 20, 14]} /></mesh>
                <mesh rotation={[0, Math.PI / 2, 0]} material={mats.champagne}><torusGeometry args={[0.088, 0.008, 8, 36]} /></mesh>
                <group ref={arm.elbow}>
                  <mesh position={[0, 0, L2 / 2]} rotation={[Math.PI / 2, 0, 0]} material={mats.porcelain}><capsuleGeometry args={[0.045, L2 - 0.18, 8, 20]} /></mesh>
                  <group position={[0, 0, L2]}>
                    <mesh material={mats.chrome}><sphereGeometry args={[0.065, 18, 12]} /></mesh>
                    <group ref={arm.wrist}>
                      <mesh position={[0, 0, 0.13]} rotation={[Math.PI / 2, 0, 0]} material={mats.silver}><bevelCylinderGeometry args={[0.05, 0.035, 0.2, 24]} /></mesh>
                      <mesh position={[0, 0, TOOL - 0.03]} rotation={[Math.PI / 2, 0, 0]}><bevelCylinderGeometry args={[0.045, 0.045, 0.012, 28]} /><meshStandardMaterial ref={lens} color="#f6e4b8" emissive="#ffc27a" emissiveIntensity={0.6} /></mesh>
                      <mesh position={[0, 0, TOOL + GAP / 2]} rotation={[Math.PI / 2, 0, 0]} renderOrder={4}>
                        <cylinderGeometry args={[0.1, 0.02, GAP, 28, 1, true]} />
                        <meshBasicMaterial ref={beam} color="#ff9a2e" transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} fog={false} />
                      </mesh>
                    </group>
                  </group>
                </group>
              </group>
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}

// The Permanence Ampoule in a glass case: dormant until activated, then it glows amber
function AmpouleCase({ phase }) {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8eef0', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), [])
  const ring = useMemo(() => mats.champagne.clone(), [])
  const shell = useRef()
  const halo = useRef()
  const glow = useMemo(() => glowTexture(), [])
  const lit = useRef(0)
  useFrame(({ clock }, dt) => {
    lit.current += ((phase === 'walk' ? 0 : 1) - lit.current) * (1 - Math.exp(-dt * 1.4))
    const pulse = 0.85 + 0.15 * Math.sin(clock.elapsedTime * 2.4)
    ring.emissiveIntensity = 0.4 + lit.current * 3 * pulse
    if (shell.current) shell.current.opacity = lit.current * 0.55 * pulse
    if (halo.current) halo.current.opacity = lit.current * 0.45 * pulse
  })
  return (
    <group position={AMPOULE.pos} rotation={[0, AMPOULE.rotY, 0]}>
      <Pedestal position={[0, 0, 0]} radius={0.5} height={1.0}>
        <mesh position={[0, 0.5, 0]} material={glass}><bevelBoxGeometry args={[0.8, 1.0, 0.8]} /></mesh>
        {[[-0.4, -0.4], [0.4, -0.4], [-0.4, 0.4], [0.4, 0.4]].map(([x, z]) => (
          <mesh key={`${x}${z}`} position={[x, 0.5, z]} material={mats.chrome}><bevelBoxGeometry args={[0.025, 1.0, 0.025]} /></mesh>
        ))}
        <mesh position={[0, 1.01, 0]} material={mats.chrome}><bevelBoxGeometry args={[0.84, 0.025, 0.84]} /></mesh>
        <mesh position={[0, 0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={ring}><ringGeometry args={[0.28, 0.32, 48]} /></mesh>
        <Showpiece y={0.16} scale={0.6}>
          <PermanenceCartridge />
          <mesh position={[0, 0.665, 0]} renderOrder={3}>
            <capsuleGeometry args={[0.185, 0.57, 12, 36]} />
            <meshBasicMaterial ref={shell} color="#ff9a2e" transparent opacity={0} depthWrite={false} toneMapped={false} />
          </mesh>
          <sprite position={[0, 0.66, 0]} scale={[1.3, 1.3, 1]} renderOrder={3}>
            <spriteMaterial ref={halo} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
          </sprite>
        </Showpiece>
      </Pedestal>
      <T position={[0, 0.55, 0.52]} size={0.05} letterSpacing={0.3}>{COPY.commitment.ampoule}</T>
    </group>
  )
}

function PermanenceSuite({ phase, selectedFace }) {
  const x = ROOMS.permanence.x
  const face = selectedFace in FACE_PRESETS && selectedFace !== 'original' ? selectedFace : 'refined' // direct jumps to scene 05
  return (
    <group>
      <ProcedureStation phase={phase} face={face} />
      <AmpouleCase phase={phase} />
      <Pedestal position={[x + 3.4, 0, 3.0]}>
        <Showpiece y={0.2} scale={0.5}><PreviewMask position={[0, 0.5, 0]} /></Showpiece>
      </Pedestal>
      <GlassArc position={[x, 0, 0]} radius={4.6} start={Math.PI * 0.55} length={0.8} />
      <T position={[x, 3.6, -R + 0.4]} size={0.22} letterSpacing={0.4}>{COPY.commitment.suite}</T>
    </group>
  )
}

// ---------- the clinic ----------

const gapsScan = [{ a: SOUTH, half: Math.asin(ENT_W / 2 / R) }, { a: EAST, half: half(CORRIDOR_W) }]
const gapsAtelier = [{ a: WEST, half: half(CORRIDOR_W) }, { a: EAST, half: half(CORRIDOR_W) }]
const gapsPerm = [{ a: WEST, half: half(CORRIDOR_W) }]
const edge = (w) => Math.sqrt(R * R - (w / 2) ** 2) - 0.05 // where a corridor leaves the circular wall

// plants and vessels on plinths against the walls, clear of doors, stations, sconces and lettering
const DRESS = [
  [ROOMS.scan.x, 62, 'potted_plant_02', 0.75], [ROOMS.scan.x, 298, 'ceramic_vase_04', 1.1], [ROOMS.scan.x, 155, 'ceramic_vase_01', 1], [ROOMS.scan.x, 205, 'potted_plant_02', 0.75],
  [ROOMS.atelier.x, 62, 'potted_plant_02', 0.75], [ROOMS.atelier.x, 235, 'ceramic_vase_01', 1.1], [ROOMS.atelier.x, 305, 'potted_plant_02', 0.75],
  [ROOMS.permanence.x, 105, 'ceramic_vase_04', 1.1], [ROOMS.permanence.x, 340, 'potted_plant_02', 0.75], [ROOMS.permanence.x, 20, 'ceramic_vase_01', 1],
]
function Dressing() {
  return (
    <group>
      {DRESS.map(([x, deg, name, scale]) => {
        const a = (deg * Math.PI) / 180
        const plant = name.startsWith('potted')
        return (
          <Plinth key={`${x}-${deg}`} position={[x + 6.08 * Math.sin(a), 0, 6.08 * Math.cos(a)]} h={plant ? 0.55 : 0.8}>
            <Prop name={name} scale={scale} rotation={[0, a, 0]} />
          </Plinth>
        )
      })}
      {/* grounding under the stations */}
      <Shadow size={[1.0, 1.0]} position={[CHAIR_POS[0], 0, CHAIR_POS[2]]} round />
      <Shadow size={[1.6, 0.6]} position={DESIGN_SCREEN.pos} rotY={DESIGN_SCREEN.rotY} />
      <Shadow size={[1.5, 1.5]} position={CHAMBER.pos} round />
      <Shadow size={[1.0, 1.0]} position={CASE.pos} round />
      <Shadow size={[1.0, 1.0]} position={AMPOULE.pos} round />
      <Shadow size={[1.0, 2.2]} position={PROCEDURE.pos} rotY={PROCEDURE.rotY} opacity={0.45} />
    </group>
  )
}

export default function Clinic({ scanPhase, scanProgress, boost, onScanDone, atelierPhase, selectedFace, onPrinted, permanencePhase }) {
  const c1 = edge(CORRIDOR_W)
  return (
    <group>
      <Dressing />
      <Room x={ROOMS.scan.x} gaps={gapsScan} />
      <Room x={ROOMS.atelier.x} gaps={gapsAtelier} sconces={[SCONCE_AT[0], SCONCE_AT[2], SCONCE_AT[3]]} />
      <Room x={ROOMS.permanence.x} gaps={gapsPerm} />
      <Corridor axis="x" from={ROOMS.scan.x + c1} to={ROOMS.atelier.x - c1} />
      <Corridor axis="x" from={ROOMS.atelier.x + c1} to={ROOMS.permanence.x - c1} />
      <Corridor axis="z" from={edge(ENT_W)} to={ENTRANCE_Z} w={ENT_W} />
      <EntranceDoor />

      <ScanSuite scanPhase={scanPhase} scanProgress={scanProgress} boost={boost} onScanDone={onScanDone} />
      <Atelier phase={atelierPhase} selectedFace={selectedFace} onPrinted={onPrinted} />
      <PermanenceSuite phase={permanencePhase} selectedFace={selectedFace} />
      <FaceStudio />
    </group>
  )
}
