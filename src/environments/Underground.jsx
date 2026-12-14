import { Suspense, useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY } from '../content/copy.js'
import { lathe } from '../products/materials.js'
import FaceCast from '../products/FaceCast.jsx'
import Avatar from '../avatars/Avatar.jsx'
import { FaceStudio, NATURAL_FACES, useFace } from '../avatars/FaceStudio.jsx'
import { scanSheetTexture, veilTexture } from './canvasTextures.js'
import { UG, UG_DOOR } from './layout.js'
import './finish.jsx'
import { surface } from './surfaces.js'
import { Books, Prop, Rug, Shadow } from './dressing.jsx'

// The resistance (scene 09): a raw concrete room under the city. Dim warm work lights, handmade and analogue things,
// people in anti-scan veils with natural faces, a shelf of face casts, old photos and archived scans.

const W2 = UG.w / 2, D2 = UG.d / 2, H = UG.h
const WOOD = new THREE.MeshStandardMaterial({ color: '#6b5238', roughness: 0.85 })
const WOOD_DARK = new THREE.MeshStandardMaterial({ color: '#40301f', roughness: 0.9 })
const METAL = new THREE.MeshStandardMaterial({ color: '#58595a', roughness: 0.55, metalness: 0.7 })
const RUST = new THREE.MeshStandardMaterial({ color: '#6a4a36', roughness: 0.8, metalness: 0.4 })
const CLOTH = new THREE.MeshStandardMaterial({ color: '#8a7f6c', roughness: 1, side: THREE.DoubleSide })
const AMBER = '#ffb766'

const Paint = ({ children, size = 0.5, ...props }) => (
  <Text font={fontUrl} fontSize={size} anchorX="center" anchorY="middle" letterSpacing={0.12} lineHeight={1.15} textAlign="center" maxWidth={size * 11} {...props}>
    {children}
    <meshBasicMaterial color="#e3d9c2" transparent opacity={0.9} toneMapped={false} />
  </Text>
)

// ---------- shell ----------

function Shell() {
  const wall = surface('concrete', { color: '#8b847a', roughness: 0.95, strength: 0.38 })
  const floor = surface('concrete', { color: '#6f685e', roughness: 0.8, tile: 2.4, strength: 0.3 })
  const ceil = surface('concrete', { color: '#605a52', roughness: 1, strength: 0.25 })
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor}><planeGeometry args={[UG.w, UG.d]} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={ceil}><planeGeometry args={[UG.w, UG.d]} /></mesh>
      <mesh position={[-W2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={wall}><planeGeometry args={[UG.d, H]} /></mesh>
      <mesh position={[W2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={wall}><planeGeometry args={[UG.d, H]} /></mesh>
      <mesh position={[0, H / 2, -D2]} material={wall}><planeGeometry args={[UG.w, H]} /></mesh>
      <mesh position={[0, H / 2, D2]} rotation={[0, Math.PI, 0]} material={wall}><planeGeometry args={[UG.w, H]} /></mesh>
      {/* concrete beams, pipes and conduit overhead */}
      {[-4.5, -1.5, 1.5, 4.5].map((x) => <mesh key={x} position={[x, H - 0.17, 0]} material={wall}><bevelBoxGeometry args={[0.4, 0.34, UG.d]} /></mesh>)}
      {[[-3.9, 0.12], [-3.55, 0.07]].map(([z, r]) => <mesh key={z} position={[0, H - 0.5, z]} rotation={[0, 0, Math.PI / 2]} material={METAL}><bevelCylinderGeometry args={[r, r, UG.w, 14]} /></mesh>)}
      <mesh position={[0, H - 0.4, 3.9]} rotation={[0, 0, Math.PI / 2]} material={RUST}><bevelCylinderGeometry args={[0.09, 0.09, UG.w, 14]} /></mesh>
    </group>
  )
}

// a bare bulb in a wire cage on a cable
function WorkLight({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.6, 0]}><bevelCylinderGeometry args={[0.008, 0.008, 1.2, 6]} /><meshStandardMaterial color="#1b1a19" /></mesh>
      <mesh><sphereGeometry args={[0.07, 14, 10]} /><meshBasicMaterial color={AMBER} toneMapped={false} /></mesh>
      <mesh><sphereGeometry args={[0.12, 10, 8]} /><meshBasicMaterial color="#3a3835" wireframe /></mesh>
    </group>
  )
}

// ---------- wall words, stairs, door ----------

function Words() {
  return (
    <group>
      <Paint position={[-W2 + 0.03, 1.75, -0.4]} rotation={[0, Math.PI / 2, 0]} size={0.46}>{COPY.resistance.walls[0]}</Paint>
      <Paint position={[-1.3, 1.85, -D2 + 0.03]} size={0.4}>{COPY.resistance.walls[1]}</Paint>
      {/* a hand-painted tally and an arrow to the door */}
      <Paint position={[2.2, 1.0, -D2 + 0.03]} size={0.14}>NATURAL REGISTRY</Paint>
    </group>
  )
}

function Stair() {
  const steps = Array.from({ length: 12 }, (_, i) => i)
  return (
    <group>
      {steps.map((i) => (
        <mesh key={i} position={[-6.1, 0.125 * (i + 1), 2.05 + i * 0.25]}>
          <bevelBoxGeometry args={[1.5, 0.25 * (i + 1), 0.25]} />
          <meshStandardMaterial color="#5d5b57" roughness={0.95} />
        </mesh>
      ))}
      <mesh position={[-6.1, H - 0.02, 4.4]} rotation={[Math.PI / 2, 0, 0]}><planeGeometry args={[1.4, 1.2]} /><meshBasicMaterial color="#aebdca" toneMapped={false} /></mesh>
    </group>
  )
}

function Door() {
  const glow = useRef()
  useFrame(({ clock }) => { if (glow.current) glow.current.opacity = 0.5 + Math.sin(clock.elapsedTime * 1.3) * 0.1 })
  return (
    <group position={[UG_DOOR.x, 0, UG_DOOR.z + 0.05]}>
      <mesh position={[0, 1.1, 0]} material={WOOD_DARK}><bevelBoxGeometry args={[1.3, 2.2, 0.1]} /></mesh>
      {[-0.46, 0, 0.46].map((x) => <mesh key={x} position={[x, 1.1, 0.06]} material={WOOD}><bevelBoxGeometry args={[0.4, 2.1, 0.03]} /></mesh>)}
      <mesh position={[0.5, 1.05, 0.1]} material={METAL}><bevelBoxGeometry args={[0.05, 0.2, 0.05]} /></mesh>
      <mesh position={[0, 0.02, 0.08]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.3, 0.35]} /><meshBasicMaterial ref={glow} color={AMBER} transparent opacity={0.5} depthWrite={false} toneMapped={false} /></mesh>
    </group>
  )
}

// ---------- shelf of casts, photos and scans ----------

function OldPhoto({ k, position, rotation = [0, 0, 0] }) {
  const t = useFace(k)
  return (
    <group position={position} rotation={rotation}>
      <mesh material={WOOD_DARK}><bevelBoxGeometry args={[0.2, 0.25, 0.015]} /></mesh>
      <mesh position={[0, 0, 0.009]}><planeGeometry args={[0.17, 0.215]} /><meshBasicMaterial key={t ? 'tex' : 'none'} map={t} color={t ? '#a79576' : '#2a231e'} toneMapped={false} /></mesh>
    </group>
  )
}

function Shelving() {
  const sheets = useMemo(() => [1, 2, 3, 4].map(scanSheetTexture), [])
  const levels = [0.28, 0.78, 1.28, 1.78]
  return (
    <group position={[W2 - 0.45, 0, 0]} rotation={[0, -Math.PI / 2, 0]}>
      <mesh position={[0, 1.0, -0.22]} material={WOOD_DARK}><bevelBoxGeometry args={[4.6, 2.1, 0.03]} /></mesh>
      {/* a warm work lamp over the shelf and a lit strip under each board, so the casts read from across the room */}
      <pointLight position={[0, 1.5, 1.0]} intensity={11} distance={6} decay={1.4} color="#ffc98f" />
      {[0.28, 0.78, 1.28].map((y) => <mesh key={y} position={[0, y + 0.47, 0.18]}><bevelBoxGeometry args={[4.4, 0.012, 0.03]} /><meshBasicMaterial color="#ffd9a0" toneMapped={false} /></mesh>)}
      {[-2.28, 2.28].map((x) => <mesh key={x} position={[x, 1.0, 0]} material={METAL}><bevelBoxGeometry args={[0.05, 2.1, 0.45]} /></mesh>)}
      {levels.map((y) => <mesh key={y} position={[0, y - 0.015, 0]} material={WOOD}><bevelBoxGeometry args={[4.6, 0.04, 0.45]} /></mesh>)}
      {/* face casts on the two lower shelves */}
      {Array.from({ length: 10 }, (_, i) => (
        <FaceCast key={i} position={[-2.0 + (i % 5) * 0.95 + (i > 4 ? 0.2 : 0), levels[i > 4 ? 1 : 0] + 0.16, -0.02]} rotation={[0, ((i * 37) % 11 - 5) * 0.03, 0]} tone={['#e6dfd0', '#ddd3be', '#ece6d8', '#d8cfba'][i % 4]} scale={1.05} />
      ))}
      {/* old photographs and archived scans above */}
      {['f:original:natural', 'm:original:natural', 'f:original:natural', 'm:original:natural', 'f:original:natural'].map((k, i) => (
        <OldPhoto key={i} k={k} position={[-1.8 + i * 0.85, levels[2] + 0.14, -0.1]} rotation={[-0.12, ((i * 17) % 7 - 3) * 0.03, 0]} />
      ))}
      {sheets.map((tex, i) => (
        <mesh key={i} position={[-1.5 + i * 1.0, levels[3] + 0.26, -0.2]} rotation={[0, 0, ((i * 13) % 5 - 2) * 0.02]}>
          <planeGeometry args={[0.36, 0.45]} /><meshBasicMaterial map={tex} color="#b9b0a0" toneMapped={false} />
        </mesh>
      ))}
      <Paint position={[0, 2.28, -0.1]} size={0.13}>{COPY.resistance.group.toUpperCase()}</Paint>
    </group>
  )
}

// ---------- handmade and analogue things ----------

function Workbench() {
  return (
    <group position={[-1.4, 0, -3.25]}>
      <RoundedBox args={[3.0, 0.07, 1.1]} radius={0.015} smoothness={2} position={[0, 0.9, 0]} material={WOOD} />
      {[[-1.4, -0.45], [1.4, -0.45], [-1.4, 0.45], [1.4, 0.45]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 0.45, z]} material={WOOD_DARK}><bevelBoxGeometry args={[0.07, 0.9, 0.07]} /></mesh>)}
      {/* an old CRT monitor with an amber screen, a keyboard, a radio, a reel-to-reel deck, a typewriter, a lamp */}
      <group position={[-0.9, 0.935, -0.1]}>
        <mesh position={[0, 0.24, 0]}><bevelBoxGeometry args={[0.5, 0.42, 0.45]} /><meshStandardMaterial color="#b8ae98" roughness={0.7} /></mesh>
        <mesh position={[0, 0.25, 0.231]}><planeGeometry args={[0.36, 0.28]} /><meshBasicMaterial color="#ffb766" toneMapped={false} /></mesh>
        <mesh position={[0, 0.25, 0.232]}><planeGeometry args={[0.3, 0.2]} /><meshBasicMaterial color="#2a1a0c" toneMapped={false} /></mesh>
        {[0.3, 0.25, 0.2, 0.15].map((y, i) => <mesh key={y} position={[-0.06 + i * 0.02, y, 0.233]}><planeGeometry args={[0.1 + (i % 2) * 0.1, 0.012]} /><meshBasicMaterial color="#ffb766" toneMapped={false} /></mesh>)}
        <mesh position={[0, 0.02, 0.4]}><bevelBoxGeometry args={[0.44, 0.03, 0.16]} /><meshStandardMaterial color="#a89f8c" roughness={0.7} /></mesh>
      </group>
      <group position={[0.1, 0.935, -0.1]}>
        <mesh position={[0, 0.12, 0]}><bevelBoxGeometry args={[0.36, 0.24, 0.16]} /><meshStandardMaterial color="#7b5a3a" roughness={0.6} /></mesh>
        <mesh position={[-0.08, 0.12, 0.082]}><circleGeometry args={[0.07, 20]} /><meshStandardMaterial color="#cfc5ae" roughness={0.9} /></mesh>
        <mesh position={[0.1, 0.12, 0.082]}><circleGeometry args={[0.03, 16]} /><meshStandardMaterial color="#2b2a2a" /></mesh>
      </group>
      <group position={[0.85, 0.935, 0.0]}>
        <mesh position={[0, 0.07, 0]}><bevelBoxGeometry args={[0.55, 0.14, 0.38]} /><meshStandardMaterial color="#8d8a82" roughness={0.5} metalness={0.4} /></mesh>
        {[-0.14, 0.14].map((x) => <mesh key={x} position={[x, 0.155, 0.05]} rotation={[Math.PI / 2, 0, 0]} material={METAL}><bevelCylinderGeometry args={[0.1, 0.1, 0.02, 24]} /></mesh>)}
      </group>
      <mesh position={[0.4, 0.97, 0.3]} material={RUST}><bevelBoxGeometry args={[0.32, 0.06, 0.26]} /></mesh>
      <mesh position={[-0.2, 0.96, 0.32]} material={METAL}><bevelCylinderGeometry args={[0.012, 0.03, 0.12, 8]} /></mesh>
      {/* cables across the floor */}
      <mesh position={[1.7, 0.01, 0.6]} rotation={[-Math.PI / 2, 0, 0.3]}><planeGeometry args={[0.05, 2.2]} /><meshBasicMaterial color="#141312" /></mesh>
    </group>
  )
}

function Stool({ position }) {
  return (
    <group position={position}>
      <mesh position={[0, 0.5, 0]} material={WOOD}><bevelCylinderGeometry args={[0.2, 0.2, 0.05, 20]} /></mesh>
      {[0, 2.1, 4.2].map((a) => <mesh key={a} position={[Math.cos(a) * 0.12, 0.25, Math.sin(a) * 0.12]} material={WOOD_DARK}><bevelCylinderGeometry args={[0.02, 0.02, 0.5, 6]} /></mesh>)}
    </group>
  )
}
function Crates() {
  return (
    <group>
      {[[5.3, 0.25, 4.1, 0.5, 0.5, 0.7], [5.9, 0.25, 4.2, 0.6, 0.5, 0.6], [5.5, 0.75, 4.1, 0.5, 0.5, 0.6]].map(([x, y, z, w, h, d], i) => (
        <mesh key={i} position={[x, y, z]} rotation={[0, i * 0.3, 0]} material={WOOD}><bevelBoxGeometry args={[w, h, d]} /></mesh>
      ))}
    </group>
  )
}
function Drum() {
  return <mesh position={[-6.1, 0.45, -4.0]} material={RUST}><bevelCylinderGeometry args={[0.38, 0.38, 0.9, 20]} /></mesh>
}
function Cot() {
  return (
    <group position={[-5.6, 0, -2.2]}>
      <mesh position={[0, 0.3, 0]} material={METAL}><bevelBoxGeometry args={[1.8, 0.04, 0.8]} /></mesh>
      <mesh position={[0, 0.38, 0]} material={CLOTH}><bevelBoxGeometry args={[1.75, 0.12, 0.75]} /></mesh>
      <mesh position={[-0.65, 0.48, 0]} material={CLOTH}><bevelBoxGeometry args={[0.35, 0.1, 0.5]} /></mesh>
    </group>
  )
}
function Spool() {
  return (
    <group position={[1.4, 0, -3.7]}>
      <mesh position={[0, 0.4, 0]} material={WOOD_DARK}><bevelCylinderGeometry args={[0.38, 0.38, 0.05, 20]} /></mesh>
      <mesh position={[0, 0.2, 0]} material={WOOD}><bevelCylinderGeometry args={[0.15, 0.15, 0.4, 14]} /></mesh>
      <mesh position={[0, 0.02, 0]} material={WOOD_DARK}><bevelCylinderGeometry args={[0.38, 0.38, 0.05, 20]} /></mesh>
    </group>
  )
}
// a line of cloth veils drying across the room
function Clothesline() {
  const tex = useMemo(veilTexture, [])
  return (
    <group position={[0, 2.35, 3.2]}>
      <mesh rotation={[0, 0, Math.PI / 2]} material={METAL}><bevelCylinderGeometry args={[0.012, 0.012, 6.5, 6]} /></mesh>
      {[-2.4, -1.2, 0, 1.2, 2.3].map((x, i) => (
        <mesh key={x} position={[x, -0.3, 0]} rotation={[0, 0, (i % 2 ? 1 : -1) * 0.03]}>
          <planeGeometry args={[0.7, 0.6]} /><meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={1} />
        </mesh>
      ))}
    </group>
  )
}

// ---------- people ----------

// the anti-scan veil: a hood of translucent printed cloth and a loose front flap, following the head bone
function Veil({ target }) {
  const g = useRef()
  const tex = useMemo(veilTexture, [])
  const hood = useMemo(() => lathe([[0.001, 0.25], [0.06, 0.245], [0.105, 0.2], [0.125, 0.1], [0.13, -0.02], [0.16, -0.14], [0.18, -0.22]], 24), [])
  const v = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  useFrame(() => {
    const head = target.current?.getObjectByName('Bip01_Head')
    if (!head || !g.current) return
    head.getWorldPosition(v)
    target.current.getWorldQuaternion(q)
    g.current.position.copy(v).y += 0.0
    g.current.quaternion.copy(q)
    g.current.visible = true
  })
  return (
    <group ref={g} visible={false}>
      <mesh geometry={hood} position={[0, 0.0, 0.0]}><meshStandardMaterial map={tex} transparent opacity={0.62} side={THREE.DoubleSide} roughness={1} depthWrite={false} /></mesh>
      <mesh position={[0, -0.02, 0.15]} rotation={[0.1, 0, 0]}><planeGeometry args={[0.24, 0.36]} /><meshStandardMaterial map={tex} transparent opacity={0.5} side={THREE.DoubleSide} roughness={1} depthWrite={false} /></mesh>
    </group>
  )
}

function Person({ model, position, rotY, clip = 'idle', offset = 0, veil = true, pose, scale = 1, children }) {
  const ref = useRef()
  return (
    <>
      <Avatar ref={ref} model={model} clip={pose ? undefined : clip} offset={offset} pose={pose} facePreset="original" skin="natural" blink position={position} rotation={[0, rotY, 0]} scale={scale} />
      {veil && <Veil target={ref} />}
      {children?.(ref)}
    </>
  )
}

// the cast she holds, kept between her hands
function HeldCast({ target }) {
  const g = useRef()
  const a = useMemo(() => new THREE.Vector3(), [])
  const b = useMemo(() => new THREE.Vector3(), [])
  const q = useMemo(() => new THREE.Quaternion(), [])
  const flip = useMemo(() => new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.25, Math.PI, 0)), [])
  const fwd = useMemo(() => new THREE.Vector3(), [])
  useFrame(() => {
    const l = target.current?.getObjectByName('Bip01_L_Hand')
    const r = target.current?.getObjectByName('Bip01_R_Hand')
    if (!l || !r || !g.current) return
    l.getWorldPosition(a); r.getWorldPosition(b)
    target.current.getWorldQuaternion(q)
    fwd.set(0, 0, 1).applyQuaternion(q)
    g.current.position.copy(a).add(b).multiplyScalar(0.5).addScaledVector(fwd, 0.05)
    g.current.position.y += 0.1
    g.current.quaternion.copy(q).multiply(flip)
    g.current.visible = true
  })
  return <group ref={g} visible={false}><FaceCast scale={1.5} tone="#efe8d8" /></group>
}

export default function Underground() {
  return (
    <group>
      <Shell />
      <Rug position={[-2.6, 0.005, 0.7]} size={1.5} round color="#5d5045" />
      <Shadow size={[3.2, 1.3]} position={[-1.4, 0, -3.25]} />
      <Shadow size={[0.8, 4.8]} position={[6.55, 0, 0]} />
      <Shadow size={[1.8, 1.2]} position={[5.5, 0, 4.1]} />
      <Shadow size={[2.0, 2.3]} position={[-5.6, 0, -2.15]} />
      <Shadow size={[0.7, 0.7]} position={[-6.1, 0, -4.0]} round />
      <Shadow size={[0.7, 0.7]} position={[1.4, 0, -3.7]} round />
      <Shadow size={[0.6, 0.6]} position={[2.2, 0, 0.9]} round />
      <Books position={[-5.0, 0.008, 0.2]} rotY={0.7} seed={8} n={5} />
      <Books position={[4.2, 0.008, 4.2]} rotY={-0.4} seed={12} n={4} />
      <Prop name="potted_plant_04" position={[-5.4, 0.008, 0.55]} scale={1.3} />
      <Words />
      <Stair />
      <Door />
      <Shelving />
      <Workbench />
      <Stool position={[2.2, 0, 0.9]} />
      <Crates />
      <Drum />
      <Cot />
      <Spool />
      <Clothesline />
      {[[-5, 1.7], [0.2, 1.7], [-6, -3], [3, -3]].map(([x, z]) => <WorkLight key={`${x}${z}`} position={[x, H - 0.9 + 0.25, z]} />)}
      <Suspense fallback={null}>
        {/* a few people talking low, a man at the old monitor, a woman on a stool with a cast in her hands (face uncovered) */}
        <Person model="crowd_female_02" position={[-2.7, 0, 0.3]} rotY={0.8} clip="talk" offset={1} />
        <Person model="crowd_male_02" position={[-1.9, 0, 0.9]} rotY={-2.3} clip="idle" offset={3} />
        <Person model="crowd_business_f01" position={[-3.3, 0, 1.0]} rotY={0.2} clip="look" offset={5} />
        <Person model="crowd_male_03" position={[-1.4, 0, -1.9]} rotY={Math.PI} clip="idle" offset={2} />
        <Person model="crowd_female_03" position={[2.2, 0, 0.9]} rotY={-2.2} pose="seated" veil={false}>
          {(ref) => <HeldCast target={ref} />}
        </Person>
      </Suspense>
      <FaceStudio set={NATURAL_FACES} />
    </group>
  )
}
