import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { Reflector } from 'three/examples/jsm/objects/Reflector.js'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY } from '../content/copy.js'
import { mats } from '../products/materials.js'
import GuidedApplicator from '../products/GuidedApplicator.jsx'
import Avatar from '../avatars/Avatar.jsx'
import { MASK_SCALE, WornMask } from '../products/PreviewMask.jsx'
import { sfx } from '../state/audio.js'
import { FaceStudio, SEASON_FACES } from '../avatars/FaceStudio.jsx'
import { Skyline } from './City.jsx'
import { glowTexture } from './canvasTextures.js'
import { APT, APT_MIRROR, DOCK, HEADS_ROW, MIRROR_SPOT } from './layout.js'
import { boardShadow, glowMaterial, hdr, Sconce, TableLamp, Wash } from './finish.jsx'
import { surface } from './surfaces.js'
import { Art, Books, Curtain, Plinth, Prop, Rug, Shadow } from './dressing.jsx'
import { TEMPO, quick } from '../state/tempo.js'

// The apartment (scenes 06-07): a premium open-plan room at night. The north wall is glass onto the night skyline
// (the same city, lifted 55 m and moved to the south edge of the layout), the west wall carries the smart mirror, and the
// Maintenance Dock stands on a console beside it. The room is closed on every side; furniture is listed as walker
// obstacles in layout.js.

const GOLD = '#f6e4b8'
const W2 = APT.w / 2, D2 = APT.d / 2, H = APT.h
const BRASS = surface('brushed', { color: '#c9a96e', metalness: 1, roughness: 0.3 })
const FABRIC = surface('linen', { color: '#e6dfd2', roughness: 0.95 })
const CUSHION = surface('linen', { color: '#9d8f7c', roughness: 1 })
const CHAIR = surface('linen', { color: '#4c453e', roughness: 0.85 })
const WALNUT = surface('walnut', { color: '#453830', roughness: 0.55 })
const DARK = new THREE.MeshStandardMaterial({ color: '#322e2b', roughness: 0.62, metalness: 0.15 })
const STONE = surface('marble', { color: '#d2cabd', roughness: 0.4, tile: 1.4 })

const T = ({ children, size = 0.1, board = false, color = GOLD, anchorX = 'center', anchorY = 'middle', ...props }) => (
  <Text {...(board ? boardShadow : {})} font={fontUrl} fontSize={size} anchorX={anchorX} anchorY={anchorY} letterSpacing={0.08} lineHeight={1.2} textAlign="center" {...props}>
    {children}
    <meshBasicMaterial color={board ? '#f6f2ea' : color} toneMapped={false} />
  </Text>
)
const smooth = (x) => { const t = Math.min(1, Math.max(0, x)); return t * t * (3 - 2 * t) }

// ---------- shell ----------

function Shell() {
  const wall = surface('plaster', { color: '#d8d0c3', roughness: 0.92 })
  const accent = surface('plaster', { color: '#4a4039', roughness: 0.8 })
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#cfd8de', metalness: 0.4, roughness: 0.05, transparent: true, opacity: 0.07, depthWrite: false }), [])
  const cove = useMemo(() => glowMaterial('#ffc485', 2.2), [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[APT.w, APT.d]} /><primitive object={surface('oak', { color: '#bda387', roughness: 0.55 })} attach="material" /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={wall}><planeGeometry args={[APT.w, APT.d]} /></mesh>
      {/* west: charcoal panel around the mirror; east and south: warm plaster */}
      <mesh position={[-W2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={accent}><planeGeometry args={[APT.d, H]} /></mesh>
      <mesh position={[W2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={wall}><planeGeometry args={[APT.d, H]} /></mesh>
      <mesh position={[0, H / 2, D2]} rotation={[0, Math.PI, 0]} material={wall}><planeGeometry args={[APT.w, H]} /></mesh>
      {/* north: floor-to-ceiling glass in slim charcoal frames */}
      <mesh position={[0, H / 2, -D2]} material={glass}><planeGeometry args={[APT.w, H]} /></mesh>
      {[-W2, -W2 / 2, 0, W2 / 2, W2].map((x) => (
        <mesh key={x} position={[x, H / 2, -D2]} material={DARK}><bevelBoxGeometry args={[0.07, H, 0.1]} /></mesh>
      ))}
      {[0.03, 1.1, H - 0.03].map((y) => (
        <mesh key={y} position={[0, y, -D2]} material={DARK}><bevelBoxGeometry args={[APT.w, 0.06, 0.1]} /></mesh>
      ))}
      {/* skirting and cove light */}
      {[[0, -D2 + 0.03, APT.w, 0.06], [0, D2 - 0.03, APT.w, 0.06]].map(([x, z, w, d]) => (
        <mesh key={z} position={[x, 0.06, z]} material={DARK}><bevelBoxGeometry args={[w, 0.12, d]} /></mesh>
      ))}
      {[-W2 + 0.03, W2 - 0.03].map((x) => (
        <mesh key={x} position={[x, 0.06, 0]} material={DARK}><bevelBoxGeometry args={[0.06, 0.12, APT.d]} /></mesh>
      ))}
      {[[0, -D2 + 0.18, APT.w - 0.4, 0.04], [0, D2 - 0.18, APT.w - 0.4, 0.04]].map(([x, z, w, d]) => (
        <mesh key={z} position={[x, H - 0.05, z]} material={cove}><bevelBoxGeometry args={[w, 0.03, d]} /></mesh>
      ))}
      {[-W2 + 0.18, W2 - 0.18].map((x) => (
        <mesh key={x} position={[x, H - 0.05, 0]} material={cove}><bevelBoxGeometry args={[0.04, 0.03, APT.d - 0.4]} /></mesh>
      ))}
      {[[-W2, 0, Math.PI / 2, APT.d], [W2, 0, -Math.PI / 2, APT.d], [0, D2, Math.PI, APT.w]].map(([x, z, ry, len]) => (
        <group key={ry} position={[x, H, z]} rotation={[0, ry, 0]}>
          <Wash kind="edge" size={[len, 1.0]} position={[0, -0.5, 0.006]} opacity={0.28} />
        </group>
      ))}
      {/* downlights */}
      {[[-2.5, -1.5], [2.5, -1.5], [-2.5, 1.5], [2.5, 1.5], [0, 0]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, H - 0.01, z]} rotation={[Math.PI / 2, 0, 0]} material={cove}><circleGeometry args={[0.09, 24]} /></mesh>
      ))}
      {/* the door, south wall */}
      <group position={[1.2, 0, D2 - 0.02]}>
        <mesh position={[0, 1.15, 0]} material={DARK}><bevelBoxGeometry args={[1.1, 2.3, 0.05]} /></mesh>
        <mesh position={[0.4, 1.1, -0.04]} material={BRASS}><bevelBoxGeometry args={[0.025, 0.5, 0.03]} /></mesh>
        <mesh position={[0, 1.15, 0.03]} material={BRASS}><bevelBoxGeometry args={[1.2, 2.4, 0.01]} /></mesh>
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
      {[-0.9, 0.9].map((x) => <mesh key={x} position={[x, 0.07, 0]} material={BRASS}><bevelCylinderGeometry args={[0.025, 0.025, 0.14, 8]} /></mesh>)}
      <RoundedBox args={[0.4, 0.4, 0.12]} radius={0.05} smoothness={3} position={[-0.95, 0.78, 0.2]} rotation={[0.2, 0.3, 0]} material={CUSHION} />
    </group>
  )
}
function CoffeeTable() {
  return (
    <group position={[1.6, 0, -2.4]}>
      <mesh position={[0, 0.38, 0]} material={STONE}><bevelCylinderGeometry args={[0.55, 0.55, 0.05, 48]} /></mesh>
      <mesh position={[0, 0.18, 0]} material={BRASS}><bevelCylinderGeometry args={[0.18, 0.24, 0.36, 32]} /></mesh>
      <Prop name="potted_plant_04" position={[0.18, 0.405, 0.1]} />
      <Books position={[-0.2, 0.405, -0.05]} rotY={0.5} seed={4} />
    </group>
  )
}
function Armchair() {
  return (
    <group position={[-0.7, 0, -2.5]} rotation={[0, Math.PI / 2, 0]}>
      <RoundedBox args={[0.8, 0.3, 0.8]} radius={0.08} smoothness={4} position={[0, 0.35, 0]} material={CHAIR} />
      <RoundedBox args={[0.8, 0.6, 0.18]} radius={0.08} smoothness={4} position={[0, 0.72, -0.32]} rotation={[-0.12, 0, 0]} material={CHAIR} />
      {[-1, 1].map((s) => <mesh key={s} position={[s * 0.34, 0.07, 0.3]} material={BRASS}><bevelCylinderGeometry args={[0.02, 0.016, 0.14, 8]} /></mesh>)}
      {[-1, 1].map((s) => <mesh key={`b${s}`} position={[s * 0.34, 0.07, -0.3]} material={BRASS}><bevelCylinderGeometry args={[0.02, 0.016, 0.14, 8]} /></mesh>)}
    </group>
  )
}
function FloorLamp() {
  const curve = useMemo(() => new THREE.CatmullRomCurve3([[0, 0.2, 0], [0, 1.6, 0], [-0.25, 2.15, 0], [-0.9, 2.25, 0], [-1.0, 2.0, 0]].map((p) => new THREE.Vector3(...p))), [])
  return (
    <group position={[3.6, 0, -1.0]}>
      <mesh position={[0, 0.03, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.25, 0.27, 0.06, 32]} /></mesh>
      <mesh material={BRASS}><tubeGeometry args={[curve, 40, 0.014, 8]} /></mesh>
      <mesh position={[-1.0, 1.95, 0]}><sphereGeometry args={[0.13, 24, 16, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} /><meshBasicMaterial color={hdr('#ffd09a', 2.2)} toneMapped={false} /></mesh>
      <Wash size={[1.3, 1.3]} position={[-1.0, 0.012, 0]} rotation={[-Math.PI / 2, 0, 0]} opacity={0.22} />
      <mesh position={[-1.0, 1.95, 0]} material={BRASS}><torusGeometry args={[0.13, 0.008, 8, 32]} /></mesh>
    </group>
  )
}
function Sideboard() {
  return (
    <group position={[-2.1, 0, 3.65]}>
      <RoundedBox args={[3.0, 0.62, 0.6]} radius={0.02} smoothness={3} position={[0, 0.4, 0]} material={WALNUT} />
      {[-1.1, -0.37, 0.37, 1.1].map((x) => <mesh key={x} position={[x, 0.46, -0.31]} material={BRASS}><bevelBoxGeometry args={[0.02, 0.3, 0.02]} /></mesh>)}
      {[-1.4, 1.4].map((x) => <mesh key={x} position={[x, 0.045, 0]} material={BRASS}><bevelBoxGeometry args={[0.05, 0.09, 0.5]} /></mesh>)}
      <Prop name="ceramic_vase_01" position={[-1.15, 0.71, 0]} />
      <Prop name="brass_vase_03" position={[-0.82, 0.71, 0.08]} scale={1.2} />
      <Prop name="standing_picture_frame_01" position={[-0.35, 0.71, 0.08]} rotation={[0, Math.PI / 2 + 0.25, 0]} scale={1.15} />
      <mesh position={[0.5, 0.74, 0]} material={mats.ivory}><bevelBoxGeometry args={[0.4, 0.06, 0.28]} /></mesh>
      <mesh position={[0.5, 0.79, 0]} material={BRASS}><bevelBoxGeometry args={[0.34, 0.04, 0.24]} /></mesh>
      <Art position={[0, 1.75, 0.34]} rotation={[0, Math.PI, 0]} w={1.8} h={1.1} seed={5} />
      {[-1.25, 1.25].map((x) => <Sconce key={x} h={0.42} position={[x, 1.8, 0.345]} rotation={[0, Math.PI, 0]} />)}
      <TableLamp position={[1.2, 0.71, 0]} />
    </group>
  )
}
function KitchenIsland() {
  return (
    <group position={[3.65, 0, 1.3]}>
      <RoundedBox args={[1.3, 0.9, 2.0]} radius={0.02} smoothness={3} position={[0, 0.45, 0]} material={DARK} />
      <mesh position={[0, 0.93, 0]} material={STONE}><bevelBoxGeometry args={[1.42, 0.05, 2.12]} /></mesh>
      {[0.75, 1.3, 1.85].map((z) => (
        <group key={z} position={[-1.1, 0, z - 1.3]}>
          <mesh position={[0, 0.66, 0]} material={FABRIC}><bevelCylinderGeometry args={[0.2, 0.2, 0.06, 28]} /></mesh>
          <mesh position={[0, 0.33, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.02, 0.02, 0.66, 8]} /></mesh>
          <mesh position={[0, 0.02, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.17, 0.17, 0.03, 24]} /></mesh>
        </group>
      ))}
      <Prop name="ceramic_vase_04" position={[0.2, 0.955, -0.55]} />
      <Prop name="wooden_bowl_02" position={[-0.1, 0.955, 0.35]} scale={2.1} />
    </group>
  )
}
// ---------- smart mirror ----------

// a real planar mirror (three's Reflector) with brass frame and holographic widgets in front of the glass
const DOCK_HAND_LAYER = 1
function MirrorGlass() {
  const camera = useThree(s => s.camera)
  const mirror = useMemo(() => new Reflector(new THREE.PlaneGeometry(APT_MIRROR.w, APT_MIRROR.h), { textureWidth: 640, textureHeight: 768, color: 0x9a9a9a, clipBias: 0.003 }), [])
  // The first-person wrist is a camera insert, not a second arm in the mirror.
  useLayoutEffect(() => { mirror.getReflectionCamera(camera).layers.disable(DOCK_HAND_LAYER) }, [mirror, camera])
  useEffect(() => () => mirror.dispose?.(), [mirror])
  return <primitive object={mirror} position={APT_MIRROR.pos} rotation={[0, Math.PI / 2, 0]} />
}

function HoloPanel({ position, w, h, children }) {
  return (
    <group position={position}>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial color="#171411" transparent opacity={0.66} depthWrite={false} /></mesh>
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
        <T board position={[0, 0.1, 0.01]} size={0.15} letterSpacing={0.18}>22:40</T>
        <T board position={[0, -0.14, 0.01]} size={0.05} maxWidth={0.82}>EVENING ROUTINE</T>
      </HoloPanel>
      {COPY.mask.messages.map((m, i) => (
        <group key={m.name} ref={(g) => { refs.current[i] = g }} position={[-0.62, 2.25 - i * 0.46, 0]} visible={false}>
          <HoloPanel position={[0, 0, 0]} w={0.9} h={0.4}>
            <T board position={[-0.42, 0.13, 0.01]} size={0.045} anchorX="left">{`${m.name.toUpperCase()}  ·  ${m.when}`}</T>
            <T board position={[0, -0.05, 0.01]} size={0.058} maxWidth={0.82}>{m.text}</T>
          </HoloPanel>
        </group>
      ))}
    </group>
  )
}

function SmartMirror({ sync, season, maskMode, hide }) {
  const rows = useRef([])
  const ticks = useRef([])
  const bar = useRef()
  useFrame(() => {
    const s = sync.current
    ticks.current.forEach((m, i) => { if (m) m.visible = s.ticks[i] })
    rows.current.forEach((g, i) => { if (g) g.scale.setScalar(s.active === i ? 1.06 : 1) })
    if (bar.current) bar.current.scale.x = Math.max(0.001, s.ticks.filter(Boolean).length / s.ticks.length)
  })
  const [w, h] = [APT_MIRROR.w, APT_MIRROR.h]
  const zones = COPY.apartment.wandZones
  const lines = season === 'S07' ? COPY.season.synced : COPY.apartment.season
  return (
    <group>
      <MirrorGlass />
      {/* brass frame on a dark backing */}
      <mesh position={[APT_MIRROR.pos[0] - 0.02, APT_MIRROR.pos[1], APT_MIRROR.pos[2]]} rotation={[0, Math.PI / 2, 0]} material={DARK}><planeGeometry args={[w + 0.3, h + 0.3]} /></mesh>
      {[[0, h / 2 + 0.03, w + 0.1, 0.05], [0, -h / 2 - 0.03, w + 0.1, 0.05], [-w / 2 - 0.03, 0, 0.05, h + 0.1], [w / 2 + 0.03, 0, 0.05, h + 0.1]].map(([a, b, ww, hh], i) => (
        <mesh key={i} position={[APT_MIRROR.pos[0] + 0.015, APT_MIRROR.pos[1] + b, APT_MIRROR.pos[2] - a]} rotation={[0, Math.PI / 2, 0]} material={BRASS}><bevelBoxGeometry args={[ww, hh, 0.04]} /></mesh>
      ))}
      {/* widgets: local x = the viewer's right (world -z), local z = into the room */}
      {maskMode ? <MaskWidgets /> : (
      <group visible={!hide} position={[APT_MIRROR.pos[0] + 0.03, 0, APT_MIRROR.pos[2]]} rotation={[0, Math.PI / 2, 0]}>
        <HoloPanel position={[-0.62, 2.32, 0]} w={0.9} h={0.62}>
          <T board position={[0, 0.13, 0.01]} size={0.07} maxWidth={0.82}>{lines}</T>
          <T board position={[0, -0.14, 0.01]} size={0.055} maxWidth={0.82}>{COPY.apartment.status}</T>
        </HoloPanel>
        <HoloPanel position={[-0.62, 1.5, 0]} w={0.9} h={0.8}>
          <T board position={[0, 0.27, 0.01]} size={0.15} letterSpacing={0.18}>23:40</T>
          <T board position={[0, 0.07, 0.01]} size={0.055}>NIGHT MODE</T>
          <T board position={[0, -0.1, 0.01]} size={0.05} maxWidth={0.82}>{COPY.apartment.dock}</T>
          <T board position={[0, -0.27, 0.01]} size={0.05} maxWidth={0.82}>{season === 'S07' ? COPY.apartment.keyStatus.replace('AUTHENTICATED', 'SYNCED') : COPY.apartment.keyStatus}</T>
        </HoloPanel>
        <HoloPanel position={[0.62, 1.7, 0]} w={0.9} h={1.7}>
          <T board position={[0, 0.72, 0.01]} size={0.065}>{COPY.apartment.routine}</T>
          {zones.map((z, i) => (
            <group key={z} ref={(g) => { rows.current[i] = g }} position={[0, 0.42 - i * 0.28, 0.01]}>
              <T board position={[-0.38, 0, 0]} size={0.065} anchorX="left">{z}</T>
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
// The Night Wand is a handheld device. The dock only stores it, charges it and syncs it; it never touches her face.
//   walk: the wand rests in the dock ("CHARGED · SYNCED")   pickup: she lifts it out ("IN USE")
//   wand: she drags it (mouse down + move) over the glowing zones on her reflected face; her arm follows
//   return: all zones done, press E   docking: it goes back, the dock syncs ("SYNCING…", "MAINTENANCE COMPLETE")

const WAND_S = 0.28
const TIPLEN = 1.1 * WAND_S
const GRIP = 0.305 * WAND_S // handle centre, up the axis from the base
export const APT_TIMES = { pickup: quick(1.5), dock: quick(1.9), sync: quick(2.2), key: quick(4.2), hold: quick(2.6) }
// hold spots on the face (u right, v up, metres from the face centre) per checklist row: forehead, cheeks, jawline, chin
const WAND_ZONES = [[[0, 0.067]], [[-0.055, -0.02], [0.055, -0.02]], [[-0.05, -0.085], [0.05, -0.085]], [[0, -0.125]]]
const ZN = WAND_ZONES.length
const HOLD = quick(1.1) // s on a spot to fill its ring
const SPOT_R = 0.034
const MIRROR_X = APT_MIRROR.pos[0]
const AMBER = new THREE.Color('#ffa626')
const CHAMP = new THREE.Color('#f4dca4')
const DOCK_TOP = new THREE.Vector3(DOCK.pos[0] + 0.02, DOCK.pos[1] + 0.1, DOCK.pos[2])
const KEY_TRAY = new THREE.Vector3(DOCK.pos[0] + 0.02, DOCK.pos[1] + 0.012, DOCK.pos[2] - 0.55)
const KEY_SLOT = new THREE.Vector3(DOCK.pos[0] + 0.1, DOCK.pos[1] + 0.09, DOCK.pos[2])
const Q_REST = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, 0.1)) // leaning back on the post
const Q_LIFT = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0, -0.55)) // tipped towards the player as it is taken
const Q_FLAT = new THREE.Quaternion().setFromEuler(new THREE.Euler(-Math.PI / 2, 0, 0)) // key lying face up on the tray
const Q_UP = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)) // standing in the slot, face to the room
const SLEEVE = new THREE.MeshStandardMaterial({ color: '#8f2f2c', roughness: 0.8 })

function DockUnit({ lit, status }) {
  const ring = useMemo(() => mats.champagne.clone(), [])
  const strip = useMemo(() => mats.champagne.clone(), [])
  const halo = useRef()
  const led = useRef()
  const glow = useMemo(() => glowTexture(), [])
  const busy = status === 'use' || status === 'syncing'
  const ledCol = status === 'overdue' ? '#6f6254' : busy ? '#ffa626' : '#f4dca4'
  useFrame(({ clock }) => {
    const l = lit.current
    const pulse = 0.88 + 0.12 * Math.sin(clock.elapsedTime * 2.6)
    ring.emissiveIntensity = 0.25 + l * 3.2 * pulse
    strip.emissiveIntensity = 0.15 + l * 2.6
    if (halo.current) halo.current.opacity = l * 0.55 * pulse
    if (led.current) led.current.opacity = busy ? 0.55 + 0.45 * Math.sin(clock.elapsedTime * 7) : 1
  })
  return (
    <group position={DOCK.pos}>
      <RoundedBox args={[0.32, 0.1, 0.4]} radius={0.03} smoothness={3} position={[0, 0.05, 0]} material={mats.porcelain} />
      <mesh position={[0.02, 0.101, 0]} rotation={[-Math.PI / 2, 0, 0]} material={ring}><ringGeometry args={[0.1, 0.118, 40]} /></mesh>
      <mesh position={[-0.13, 0.35, 0]} material={mats.chrome}><bevelBoxGeometry args={[0.025, 0.5, 0.2]} /></mesh>
      <mesh position={[-0.112, 0.35, 0]} material={strip}><bevelBoxGeometry args={[0.004, 0.42, 0.012]} /></mesh>
      {/* the key slot */}
      <mesh position={[0.1, 0.102, 0]}><bevelBoxGeometry args={[0.012, 0.004, 0.07]} /><meshBasicMaterial color="#120f0d" /></mesh>
      <T position={[0.162, 0.05, 0]} rotation={[0, Math.PI / 2, 0]} size={0.018} letterSpacing={0.25}>{COPY.apartment.dock}</T>
      {/* status plate above the wand: an LED and one line (charge and sync only; nothing here touches her face) */}
      <mesh position={[0.0, 0.56, 0]} rotation={[0, Math.PI / 2, 0]}><planeGeometry args={[0.5, 0.07]} /><meshBasicMaterial color="#14110f" transparent opacity={0.82} /></mesh>
      <mesh position={[0.002, 0.56, 0.21]} rotation={[0, Math.PI / 2, 0]}>
        <circleGeometry args={[0.013, 20]} />
        <meshBasicMaterial ref={led} color={ledCol} transparent toneMapped={false} />
      </mesh>
      <T position={[0.003, 0.56, -0.02]} rotation={[0, Math.PI / 2, 0]} size={0.023} letterSpacing={0.1} maxWidth={0.44}>{COPY.apartment.dockStatus[status] ?? ''}</T>
      <sprite position={[0.03, 0.25, 0]} scale={[1.1, 1.1, 1]} renderOrder={3}>
        <spriteMaterial ref={halo} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </sprite>
    </group>
  )
}

// Rocketbox hand coordinates: +X along the fingers, +Y into the palm,
// +Z toward the index finger. The hand skeleton uses centimetres.
const PALM = new THREE.Vector3(0.073, 0.0395, -0.01)
const shaft = new THREE.Vector3(0.18, 0.04, 1).normalize()
const across = new THREE.Vector3(-1, 0, 0).addScaledVector(shaft, shaft.x).normalize()
const SOCKET_Q = new THREE.Quaternion().setFromRotationMatrix(
  new THREE.Matrix4().makeBasis(across, shaft, new THREE.Vector3().crossVectors(across, shaft)),
)
const HAND_Q = SOCKET_Q.clone().invert()
// Roll the first-person wrist around the handle so its knuckles face the camera.
const DOCK_HAND_Q = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), -1.05).multiply(HAND_Q)
const CURL = [
  [new THREE.Euler(-1.57, -1.26, 1.02, 'ZYX'), 1.14, 0.75],
  [0.80, 1.17, 0.91], [0.84, 1.24, 1.04], [0.90, 1.19, 0.95], [0.84, 1.07, 0.90],
]

function palmGrip(hand) {
  const socket = new THREE.Object3D()
  socket.name = 'NightWandGrip'
  socket.position.copy(PALM).multiplyScalar(100)
  socket.quaternion.copy(SOCKET_Q)
  hand.add(socket)
  const joints = []
  CURL.forEach((angles, i) => angles.forEach((angle, j) => {
    const bone = hand.getObjectByName(`Bip01_R_Finger${i}${j || ''}`)
    if (!bone) return
    const closed = new THREE.Quaternion().setFromEuler(typeof angle === 'number' ? new THREE.Euler(0, 0, angle) : angle)
    joints.push({ bone, open: bone.quaternion.clone(), closed })
  }))
  return { socket, joints }
}

function curlGrip(grip, amount) {
  for (const { bone, open, closed } of grip.joints) bone.quaternion.slerpQuaternions(open, closed, amount)
}

// The dock is outside the reach of the mirror avatar. Use the same articulated
// right hand for the first-person insert, keeping only its skin and wrist.
function dockGrip(root, mount) {
  const copy = cloneSkinned(root)
  const hand = copy.getObjectByName('Bip01_R_Hand')
  copy.updateMatrixWorld(true)
  const frame = new THREE.Group()
  frame.matrixAutoUpdate = false
  frame.matrix.makeScale(0.01, 0.01, 0.01).multiply(hand.matrixWorld.clone().invert())
  frame.add(copy)
  mount.add(frame)
  copy.traverse((mesh) => {
    if (!mesh.isSkinnedMesh) { if (mesh.isMesh) mesh.visible = false; return }
    const { index, attributes } = mesh.geometry
    const keep = mesh.skeleton.bones.map(b => /^Bip01_R_(Hand|Finger)/.test(b.name))
    const indices = []
    for (let i = 0; i < index.count; i += 3) {
      const a = index.getX(i), b = index.getX(i + 1), c = index.getX(i + 2)
      if (keep[attributes.skinIndex.getX(a)] || keep[attributes.skinIndex.getX(b)] || keep[attributes.skinIndex.getX(c)]) indices.push(a, b, c)
    }
    mesh.visible = indices.length > 0
    if (mesh.visible) {
      mesh.geometry = mesh.geometry.clone()
      mesh.geometry.setIndex(indices)
      mesh.frustumCulled = false
    }
  })
  mount.traverse(o => o.layers.set(DOCK_HAND_LAYER))
  const grip = palmGrip(hand)
  // Open the thumb away from the shaft before closing around the far side.
  grip.joints[0].open.setFromEuler(new THREE.Euler(-1.57, -1.15, 1.9, 'ZYX'))
  grip.joints[1].open.identity()
  grip.joints[2].open.identity()
  grip.socket.quaternion.copy(DOCK_HAND_Q).invert()
  return { ...grip, frame }
}

// aim a bone at a world direction (towards its child), blended with its current (idle) pose by w
function aimBone(b, c, want, w, v) {
  v.q0.copy(b.quaternion)
  b.updateWorldMatrix(true, true)
  b.getWorldPosition(v.a); c.getWorldPosition(v.b); v.b.sub(v.a).normalize()
  v.qa.setFromUnitVectors(v.b, want)
  b.getWorldQuaternion(v.qb); v.qb.premultiply(v.qa)
  b.parent.getWorldQuaternion(v.qa)
  v.q1.copy(v.qa.invert().multiply(v.qb))
  b.quaternion.slerpQuaternions(v.q0, v.q1, w)
  b.updateWorldMatrix(false, true)
}

// Drives the wand, her arm, the zones, the Season Key and the dock light.
//   phase: 'walk' | 'pickup' | 'wand' | 'return' | 'docking' | 'key' | 'done' (scene 06); scene 07 passes 'done' (key seated, dock lit)
function MaintenanceRig({ phase, s6, customer, sync, season, syncing, onWand, onZone, onStatus }) {
  const { camera, gl } = useThree()
  const wand = useRef()
  const dockMount = useRef()
  const tip = useRef()
  const tipMat = useRef()
  const key = useRef()
  const handG = useRef()
  const sleeve = useRef()
  const spotsG = useRef()
  const spotEls = useRef([])
  const ledMat = useRef()
  const lit = sync.current.lit
  const clk = useRef({ phase: null, t0: 0 })
  const done = useRef(onWand)
  done.current = onWand
  const zoneCb = useRef(onZone)
  zoneCb.current = onZone
  const stat = useRef(onStatus)
  stat.current = onStatus
  const glow = useMemo(() => glowTexture(), [])
  const st = useRef({ prog: WAND_ZONES.map((z) => z.map(() => 0)), zone: 0, allT: -1, zoneT: -9, last: '', tickT: 0, press: 0, tu: 0.1, tv: 0.12, reported: false, arm: null, w: 0, led: 'idle', ledT: 0 })
  const ptr = useMemo(() => ({ ndc: new THREE.Vector2(0, 0), has: false, down: false }), [])
  const rc = useMemo(() => new THREE.Raycaster(), [])
  const tmp = useMemo(() => ({
    h: new THREE.Vector3(), fwd: new THREE.Vector3(), right: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion(),
    fc: new THREE.Vector3(), tipDir: new THREE.Vector3(), want: new THREE.Vector3(), wq: new THREE.Quaternion(),
    a: new THREE.Vector3(), b: new THREE.Vector3(), c: new THREE.Vector3(), s: new THREE.Vector3(), e: new THREE.Vector3(), g: new THREE.Vector3(),
    qa: new THREE.Quaternion(), qb: new THREE.Quaternion(), q0: new THREE.Quaternion(), q1: new THREE.Quaternion(), m: new THREE.Matrix4(), left: new THREE.Vector3(), dw: new THREE.Vector3(), ax: new THREE.Vector3(),
  }), [])
  const palmTarget = useMemo(() => new THREE.Vector3(), [])
  const wristQ = useMemo(() => new THREE.Quaternion(), [])
  const kpos = useMemo(() => new THREE.Vector3().copy(KEY_TRAY), [])
  const kquat = useMemo(() => new THREE.Quaternion().copy(Q_FLAT), [])
  const keyLabel = season === 'S07' ? 'S07' : 'S06'
  const arcGeo = useMemo(() => new THREE.RingGeometry(0.038, 0.045, 32, 1, 0, 0.001), [])

  useLayoutEffect(() => {
    if (!s6) return
    const state = st.current
    const wasEnabled = camera.layers.isEnabled(DOCK_HAND_LAYER)
    camera.layers.enable(DOCK_HAND_LAYER)
    const mount = dockMount.current, device = wand.current
    return () => {
      if (!wasEnabled) camera.layers.disable(DOCK_HAND_LAYER)
      // Restore React's original parent before the rig is unmounted.
      if (device.parent !== mount) mount.add(device)
      state.arm?.grip.socket.removeFromParent()
      state.insert?.frame.traverse(o => {
        if (o.isSkinnedMesh) {
          if (o.visible) o.geometry.dispose()
          o.skeleton.dispose()
        }
      })
      state.insert?.frame.removeFromParent()
      state.arm = state.insert = null
    }
  }, [camera, s6])

  // mouse: where the pointer is, and whether the wand is pressed to the skin
  useEffect(() => {
    const el = gl.domElement
    const move = (e) => {
      const r = el.getBoundingClientRect()
      ptr.ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1)
      ptr.has = true
    }
    const down = (e) => { if (e.target.closest?.('button')) return; move(e); ptr.down = true }
    const up = () => { ptr.down = false }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerdown', down)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    window.addEventListener('blur', up)
    return () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerdown', down)
      window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up); window.removeEventListener('blur', up)
    }
  }, [gl, ptr])

  useFrame(({ clock }, dt) => {
    dt = Math.min(dt, 0.1)
    const e = clock.elapsedTime
    if (clk.current.phase !== phase) clk.current = { phase, t0: e }
    const t = e - clk.current.t0
    const s = sync.current
    const S = st.current
    const T = tmp
    const k = 1 - Math.exp(-dt * 6)
    const after = phase === 'return' || phase === 'docking' || phase === 'key' || phase === 'done'
    if (after && S.allT < 0) { S.allT = e - 10; S.zone = ZN; S.prog.forEach((z) => z.fill(1)) } // jumped in past the routine (debug) or later scenes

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

    // ---- the wand routine: pointer -> reflected face -> a point on her face plane ----
    let working = false
    if (phase === 'wand') {
      let u = 0.1, v = 0.12
      if (ptr.has) {
        rc.setFromCamera(ptr.ndc, camera)
        const o = rc.ray.origin, d = rc.ray.direction
        const xv = 2 * MIRROR_X - T.fc.x // the face's image sits as far behind the glass as she stands in front of it
        if (Math.abs(d.x) > 1e-4) {
          const sdist = (xv - o.x) / d.x
          if (sdist > 0) {
            const px = 2 * MIRROR_X - (o.x + d.x * sdist), py = o.y + d.y * sdist, pz = o.z + d.z * sdist
            u = (pz - T.fc.z) * T.right.z + (px - T.fc.x) * T.right.x
            v = py - T.fc.y
          }
        }
      }
      u = Math.max(-0.16, Math.min(0.16, u)); v = Math.max(-0.24, Math.min(0.18, v))
      const kk = 1 - Math.exp(-dt * 16)
      S.tu += (u - S.tu) * kk; S.tv += (v - S.tv) * kk
      S.press += ((ptr.down && t > 1.6 ? 1 : 0) - S.press) * (1 - Math.exp(-dt * 14))
      if (S.zone < ZN) {
        let hit = -1
        WAND_ZONES[S.zone].forEach(([su, sv], i) => { if (S.prog[S.zone][i] < 1 && Math.hypot(S.tu - su, S.tv - sv) < SPOT_R * 1.2) hit = i })
        if (hit >= 0 && S.press > 0.8) {
          working = true
          S.prog[S.zone][hit] = Math.min(1, S.prog[S.zone][hit] + dt / HOLD)
          S.tickT -= dt
          if (S.tickT <= 0) { sfx('tick'); S.tickT = 0.42 }
        }
        if (S.prog[S.zone].every((p) => p >= 1)) {
          s.ticks[S.zone] = true
          zoneCb.current?.(S.zone + 1)
          S.zone += 1; S.zoneT = e; S.led = 'zone'; sfx('confirm')
          if (S.zone >= ZN) { S.allT = e; S.led = 'all' }
        }
      }
      if (working && S.led !== 'all') S.led = 'work'
      if (S.allT > 0 && e - S.allT > 1.5 && !S.reported) { S.reported = true; done.current?.() }
    }
    if (phase === 'walk') { if (S.zone) zoneCb.current?.(0); S.prog.forEach((z) => z.fill(0)); S.zone = 0; S.allT = -1; S.reported = false; S.led = 'idle'; S.w = 0 }
    s.active = phase === 'wand' && S.zone < ZN ? S.zone : -1
    if (import.meta.env.DEV) window.__forma = { ...window.__forma, camera, wand: { fc: T.fc, right: T.right, mirrorX: MIRROR_X, zone: S.zone, prog: S.prog, spots: WAND_ZONES } } // dev only: for timing runs

    // Solve the wrist from the desired contact point. The actual wand pose
    // always comes back from the socket, including at the arm's reach limit.
    const root = customer.current
    const lifting = phase === 'pickup', docking = phase === 'docking'
    const using = phase === 'wand' || phase === 'return'
    if (root && s6 && !S.arm && (using || lifting || docking)) {
      const u = root.getObjectByName('Bip01_R_UpperArm')
      const f = root.getObjectByName('Bip01_R_Forearm')
      const h = root.getObjectByName('Bip01_R_Hand')
      if (u && f && h) {
        u.getWorldPosition(T.a); f.getWorldPosition(T.b); h.getWorldPosition(T.c)
        S.insert = dockGrip(root, handG.current)
        S.arm = { u, f, h, L1: T.a.distanceTo(T.b), L2: T.b.distanceTo(T.c), grip: palmGrip(h) }
      }
    }
    if (lifting) S.fromDock = true
    const transfer = phase === 'wand' && S.fromDock ? smooth((t - 0.22) / 0.64)
      : docking ? 1 - smooth((t - 0.44) / (APT_TIMES.dock * 0.57 - 0.44)) : using ? 1 : 0
    const armW = smooth(transfer / 0.8)
    if (S.arm && armW > 0) {
      const { u, f, h, L1, L2, grip } = S.arm
      const returning = phase !== 'wand'
      T.tipDir.copy(T.fwd).multiplyScalar(-0.55).addScaledVector(T.right, -0.55).addScaledVector(T.up, 0.45).normalize()
      T.wq.setFromUnitVectors(T.up, T.tipDir)
      T.want.copy(T.fc).addScaledVector(T.right, returning ? 0.02 : S.tu)
        .addScaledVector(T.up, returning ? -0.3 : S.tv)
        .addScaledVector(T.fwd, returning ? 0.26 : 0.17 - 0.115 * S.press)
        .addScaledVector(T.tipDir, GRIP - TIPLEN)
      if (!S.targetSet) { palmTarget.copy(T.want); S.targetSet = true }
      palmTarget.lerp(T.want, 1 - Math.exp(-dt * (returning ? 5 : 28)))
      wristQ.copy(T.wq).multiply(HAND_Q)
      T.g.copy(PALM).applyQuaternion(wristQ).negate().add(palmTarget)
      u.getWorldPosition(T.s)
      T.c.copy(T.g).sub(T.s)
      const dist = THREE.MathUtils.clamp(T.c.length(), Math.abs(L1 - L2) + 0.02, L1 + L2 - 0.005)
      T.c.normalize()
      const a = (L1 * L1 - L2 * L2 + dist * dist) / (2 * dist)
      const hh = Math.sqrt(Math.max(L1 * L1 - a * a, 0))
      T.a.set(0, -1, 0).addScaledVector(T.right, -0.7).addScaledVector(T.fwd, -0.3)
      T.a.addScaledVector(T.c, -T.a.dot(T.c)).normalize()
      T.e.copy(T.s).addScaledVector(T.c, a).addScaledVector(T.a, hh)
      aimBone(u, f, T.dw.copy(T.e).sub(T.s).normalize(), armW, T)
      f.getWorldPosition(T.e)
      aimBone(f, h, T.dw.copy(T.s).addScaledVector(T.c, dist).sub(T.e).normalize(), armW, T)
      f.getWorldQuaternion(T.qa)
      h.quaternion.slerp(T.qa.invert().multiply(wristQ), armW)
      curlGrip(grip, armW)
    } else if (S.arm) curlGrip(S.arm.grip, 0)

    const dockHand = handG.current
    const p = lifting ? t / APT_TIMES.pickup : docking ? (1 - t / APT_TIMES.dock) / 0.43 : 1
    const insert = S.arm && transfer < 1 && (lifting || docking || using) && p > 0
    dockHand.visible = !!insert
    let grip = S.arm && transfer === 1 ? S.arm.grip : null
    if (insert) {
      const reach = smooth(p / 0.32)
      const close = smooth((p - 0.30) / 0.25)
      const lift = smooth((p - 0.55) / 0.45)
      curlGrip(S.insert, close)
      T.wq.slerpQuaternions(Q_REST, Q_LIFT, lift)
      T.g.copy(DOCK_TOP).addScaledVector(T.ax.copy(T.up).applyQuaternion(T.wq), GRIP)
      T.g.x += 0.19 * lift
      T.g.y += 0.20 * lift
      if (transfer > 0) {
        S.arm.grip.socket.getWorldPosition(T.a)
        S.arm.grip.socket.getWorldQuaternion(T.qa)
        T.g.lerp(T.a, transfer)
        // Lower the hand through the camera turn, clear of the mirror and console.
        const arc = 4 * transfer * (1 - transfer)
        T.g.x += 0.34 * arc
        T.g.y -= 0.48 * arc
        T.wq.slerp(T.qa, transfer)
      }
      // Match both wrist frames before handing over between cameras.
      T.q.copy(DOCK_HAND_Q).slerp(HAND_Q, transfer)
      S.insert.socket.quaternion.copy(T.q).invert()
      dockHand.quaternion.copy(T.wq).multiply(T.q)
      dockHand.position.copy(T.g).sub(T.a.copy(PALM).applyQuaternion(dockHand.quaternion))
      dockHand.position.addScaledVector(T.a.set(0.86, -0.08, -0.38), 1 - reach)
      // Extend the cuff out of frame toward the viewer throughout the camera glide.
      T.a.set(0.59, -0.68, -0.22).applyQuaternion(camera.quaternion).add(camera.position)
      dockHand.worldToLocal(T.a)
      sleeve.current.position.copy(T.a).multiplyScalar(0.5)
      sleeve.current.scale.y = T.a.length()
      sleeve.current.quaternion.setFromUnitVectors(T.up, T.a.normalize())
      if (reach === 1) grip = S.insert
    }
    const device = wand.current
    const parent = grip ? grip.socket : dockMount.current
    if (device.parent !== parent) {
      parent.add(device)
      device.traverse(o => o.layers.set(grip && grip === S.insert ? DOCK_HAND_LAYER : 0))
    }
    if (grip) {
      device.position.set(0, -GRIP * 100, 0)
      device.quaternion.identity()
      device.scale.setScalar(WAND_S * 100)
    } else {
      device.position.copy(DOCK_TOP)
      device.quaternion.copy(Q_REST)
      device.scale.setScalar(WAND_S)
    }
    device.localToWorld(tip.current.position.set(0, TIPLEN / WAND_S, 0))
    tipMat.current.opacity = working ? 0.7 + 0.3 * Math.sin(e * 14) : phase === 'wand' ? 0.1 : 0

    // ---- the zones on her face (reflected in the mirror) ----
    if (spotsG.current) {
      const on = phase === 'wand' || phase === 'return'
      spotsG.current.visible = on
      if (on) {
        T.m.makeBasis(T.right, T.up, T.fwd) // T.right is the model's +x (her left); u runs along it
        spotsG.current.quaternion.setFromRotationMatrix(T.m)
        spotsG.current.position.copy(T.fc)
        let ai = 0
        WAND_ZONES.forEach((zs, zi) => zs.forEach((_, si) => {
          const el = spotEls.current[ai++]
          if (!el) return
          const isActive = phase === 'wand' && zi === S.zone
          const finished = zi < S.zone
          const p = S.prog[zi][si]
          el.glow.material.opacity = isActive ? (p >= 1 ? 0.15 : 0.55 + 0.25 * Math.sin(e * 5 + si)) : 0
          el.base.material.opacity = isActive ? 1 : finished ? 0 : 0.22
          el.base.material.color.set(isActive ? '#ffc060' : '#fff0c8')
          el.dot.visible = finished || (isActive && p >= 1)
          el.arc.visible = isActive && p > 0 && p < 1
          if (el.arc.visible && Math.abs(p - el.shown) > 0.01) {
            el.shown = p
            el.arc.geometry.dispose()
            el.arc.geometry = new THREE.RingGeometry(0.038, 0.046, 32, 1, Math.PI / 2, -Math.PI * 2 * p)
          }
        }))
      }
    }

    // ---- wand LED ring: amber pulse while working, solid champagne when a zone completes, double flash when all are done ----
    if (ledMat.current) {
      const m = ledMat.current
      let col = CHAMP, inten = 0.35
      if (S.led === 'work') { col = AMBER; inten = 1.6 + 1.4 * Math.sin(e * 11) }
      else if (S.led === 'zone') { inten = 2.6 }
      else if (S.led === 'all' || S.allT > 0) {
        const q = e - S.allT
        const flash = (q > 0 && q < 0.16) || (q > 0.32 && q < 0.48)
        inten = flash ? 7 : 2.4
      }
      if (phase === 'walk' || phase === 'pickup') inten = 0.3
      if (phase === 'lapse') inten = 0.06
      m.emissive.copy(col); m.emissiveIntensity = Math.max(0.2, inten)
    }

    // ---- dock status ----
    let status = 'charged'
    if (phase === 'lapse') status = 'overdue' // scene 08: the wand untouched, the sync overdue
    if (s6) {
      if (phase === 'pickup' || phase === 'wand' || phase === 'return') status = 'use'
      else if (phase === 'docking') status = t < APT_TIMES.dock ? 'use' : t < APT_TIMES.dock + APT_TIMES.sync ? 'syncing' : 'complete'
      else if (phase === 'key' || phase === 'done') status = 'complete'
    }
    if (status !== S.last) { S.last = status; stat.current?.(status) }
    if (phase === 'docking' || phase === 'key' || phase === 'done') for (let n = 0; n < ZN; n++) s.ticks[n] = true

    // ---- season key ----
    let kp = KEY_TRAY, kq = Q_FLAT, seat = 0
    if (phase === 'key' || phase === 'done' || syncing === 'on') {
      const tt = phase === 'key' ? t * TEMPO : 99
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
    const litWant = phase === 'lapse' ? 0.03 : phase === 'done' || syncing === 'on' || phase === 'key' || (phase === 'docking' && t > APT_TIMES.dock) ? 1 : phase === 'walk' ? 0.4 : 0.15
    lit.current += (litWant - lit.current) * (1 - Math.exp(-dt * 2))
    void seat
  })

  return (
    <group>
      <group ref={dockMount}>
        <group ref={wand} scale={WAND_S}>
          <GuidedApplicator />
          {/* LED ring round the handle */}
          <mesh position={[0, 0.56, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.066, 0.011, 10, 36]} />
            <meshStandardMaterial ref={ledMat} color="#2a2420" emissive="#f4dca4" emissiveIntensity={0.3} toneMapped={false} />
          </mesh>
        </group>
      </group>
      <sprite ref={tip} scale={[0.22, 0.22, 1]} renderOrder={4}>
        <spriteMaterial ref={tipMat} map={glow} transparent opacity={0} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} />
      </sprite>
      {/* a hand and sleeve (first person) while the wand is lifted from / returned to the dock */}
      <group ref={handG} visible={false}>
        <mesh ref={sleeve} material={SLEEVE}><cylinderGeometry args={[0.058, 0.032, 1, 32]} /></mesh>
      </group>
      {/* the glowing zones (in front of her face, so the mirror shows them on her reflection) */}
      <group ref={spotsG} visible={false}>
        {WAND_ZONES.flatMap((zs, zi) => zs.map(([u, v], si) => {
          const idx = WAND_ZONES.slice(0, zi).reduce((n, z) => n + z.length, 0) + si
          return (
            <group key={`${zi}-${si}`} position={[u, v, 0.075]} ref={(g) => {
              if (!g) return
              spotEls.current[idx] = { group: g, glow: g.children[0], base: g.children[1], dot: g.children[2], arc: g.children[3], shown: -1 }
            }}>
              <sprite scale={[0.17, 0.17, 1]} renderOrder={5}>
                <spriteMaterial map={glow} transparent opacity={0} depthWrite={false} depthTest={false} blending={THREE.AdditiveBlending} toneMapped={false} fog={false} color="#ffc060" />
              </sprite>
              <mesh renderOrder={5}><ringGeometry args={[0.03, 0.034, 32]} /><meshBasicMaterial color="#fff0c8" transparent opacity={0.2} depthWrite={false} depthTest={false} toneMapped={false} /></mesh>
              <mesh visible={false} renderOrder={5}><circleGeometry args={[0.009, 16]} /><meshBasicMaterial color="#f4dca4" depthWrite={false} depthTest={false} toneMapped={false} /></mesh>
              <mesh visible={false} renderOrder={6} geometry={arcGeo}><meshBasicMaterial color="#ffa626" transparent opacity={0.95} depthWrite={false} depthTest={false} toneMapped={false} /></mesh>
            </group>
          )
        }))}
      </group>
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
export default function Apartment({ phase = 'walk', s6 = false, lapse, onWand, onZone, season = 'S06', preset = 'elevated', syncing = 'off', headsOn = false, maskMode = false, selectedFace = 'elevated', faceRate, morph = false }) {
  const sync = useRef({ ticks: WAND_ZONES.map(() => false), active: -1, lit: { current: 0.12 } })
  const [dockStatus, setDockStatus] = useState('charged')
  const customer = useRef()
  useEffect(() => { // new run: clear the checklist
    if (phase === 'walk') sync.current.ticks.fill(false)
    if (phase === 'done' || phase === 'key' || phase === 'docking' || phase === 'return') sync.current.ticks.fill(true)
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
      <Rug position={[1.5, 0.006, -1.9]} size={2.0} round />
      <Shadow size={[2.6, 1.0]} position={[1.6, 0.006, -1.0]} />
      <Shadow size={[1.1, 1.1]} position={[1.6, 0.006, -2.4]} round opacity={0.35} />
      <Shadow size={[0.85, 0.85]} position={[-0.7, 0.006, -2.5]} />
      <Shadow size={[3.0, 0.6]} position={[-2.1, 0, 3.65]} opacity={0.55} />
      <Shadow size={[1.3, 2.0]} position={[3.65, 0, 1.3]} opacity={0.55} />
      {[0.75, 1.3, 1.85].map((z) => <Shadow key={z} size={[0.36, 0.36]} position={[2.55, 0, z]} round opacity={0.4} />)}
      <Shadow size={[0.55, 0.55]} position={[3.6, 0, -1.0]} round />
      <Shadow size={[0.58, 1.4]} position={[-4.69, 0, DOCK.pos[2]]} />
      <Curtain position={[-4.45, H - 0.08, -3.88]} w={0.95} h={H - 0.12} seed={1} />
      <Curtain position={[4.45, H - 0.08, -3.88]} w={0.95} h={H - 0.12} seed={4} />
      <Art position={[3.2, 1.7, D2 - 0.03]} rotation={[0, Math.PI, 0]} w={0.9} h={1.2} seed={21} />
      <Sofa />
      <CoffeeTable />
      <Armchair />
      <FloorLamp />
      <Sideboard />
      <KitchenIsland />
      <Plinth position={[4.3, 0, -3.3]} h={0.42} r={0.26}><Prop name="potted_plant_02" scale={1.35} rotation={[0, 2.2, 0]} /></Plinth>
      <Plinth position={[-4.4, 0, -3.3]} h={0.42} r={0.26}><Prop name="potted_plant_02" scale={1.25} rotation={[0, 0.6, 0]} /></Plinth>
      <Art position={[4.97, 1.7, -1.4]} rotation={[0, -Math.PI / 2, 0]} w={1.4} h={1.9} seed={9} />
      <SmartMirror sync={sync} season={season} maskMode={maskMode} hide={phase === 'wand' || phase === 'return' || phase === 'lapse' || morph} />
      {/* dock console beside the mirror */}
      <group>
        <RoundedBox args={[0.55, 0.78, 1.4]} radius={0.02} smoothness={3} position={[-4.7, 0.39, 2.0]} material={WALNUT} />
        <mesh position={[-4.7, 0.805, 2.0]} material={STONE}><bevelBoxGeometry args={[0.58, 0.03, 1.44]} /></mesh>
      </group>
      {!maskMode && <DockUnit lit={sync.current.lit} status={dockStatus} />}
      <Suspense fallback={null}>
        {/* maskMode (scene 04's home beat): her own face, always under the mask. Avatar and mask mount together. */}
        <Avatar ref={customer} model="hero_female" clip="idle" facePreset={maskMode ? 'original' : lapse ? lapse.preset : preset} skin={maskMode ? 'natural' : 'optimised'} look={lapse?.look} position={MIRROR_SPOT.pos} rotation={[0, MIRROR_SPOT.rotY, 0]} decay={lapse?.decay} rate={lapse?.rate ?? faceRate ?? 0.4} />
        {maskMode && <WornMask target={customer} fit={MASK_SCALE[selectedFace] ?? MASK_SCALE.refined} contours={0.7} instant />}
        {!maskMode && <MaintenanceRig phase={phase} s6={s6} onWand={onWand} onZone={onZone} onStatus={setDockStatus} customer={customer} sync={sync} season={season} syncing={syncing} />}
        {headsOn && heads.map((h, i) => (
          <group key={h.label}>
            <Avatar model="hero_female" clip="idle" facePreset={h.preset} skin={h.skin} position={[HEADS_ROW.xs[i], 0, HEADS_ROW.z]} rotation={[0, 0, 0]} offset={0} snap />
            <T position={[HEADS_ROW.xs[i], 2.08, HEADS_ROW.z]} size={0.065} letterSpacing={0.25}>{h.label}</T>
          </group>
        ))}
      </Suspense>
      {!maskMode && !lapse && <FaceStudio set={SEASON_FACES} />}
    </group>
  )
}
