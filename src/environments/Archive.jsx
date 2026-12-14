import { Suspense, useMemo } from 'react'
import { RoundedBox, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY } from '../content/copy.js'
import { mats } from '../products/materials.js'
import FaceCast from '../products/FaceCast.jsx'
import { FaceStudio, PortraitRow, ARCHIVE_FACES } from '../avatars/FaceStudio.jsx'
import { AR, AR_CASE } from './layout.js'
import { glowMaterial, hdr, Sconce, Wash } from './finish.jsx'
import { surface } from './surfaces.js'
import { Art, Plinth, Prop, Rug, Shadow } from './dressing.jsx'

// The original face archive (scene 10): a small, quiet gallery. One cast in a glass case on a plinth, a wall screen
// comparing the original face with the current one, two benches, soft light.

const W2 = AR.w / 2, D2 = AR.d / 2, H = AR.h
const T = ({ children, size = 0.1, color = '#f1e7d2', ...props }) => (
  <Text font={fontUrl} fontSize={size} anchorX="center" anchorY="middle" letterSpacing={0.14} lineHeight={1.2} textAlign="center" {...props}>
    {children}
    <meshBasicMaterial color={color} toneMapped={false} />
  </Text>
)

const LAMP = glowMaterial('#ffdcae', 1.3)

function Shell() {
  const wall = surface('plaster', { color: '#dcd2c1', roughness: 0.93 })
  const floor = surface('marble', { color: '#ada28f', roughness: 0.45, strength: 1 })
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor}><planeGeometry args={[AR.w, AR.d]} /></mesh>
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]} material={wall}><planeGeometry args={[AR.w, AR.d]} /></mesh>
      <mesh position={[-W2, H / 2, 0]} rotation={[0, Math.PI / 2, 0]} material={wall}><planeGeometry args={[AR.d, H]} /></mesh>
      <mesh position={[W2, H / 2, 0]} rotation={[0, -Math.PI / 2, 0]} material={wall}><planeGeometry args={[AR.d, H]} /></mesh>
      <mesh position={[0, H / 2, -D2]} material={wall}><planeGeometry args={[AR.w, H]} /></mesh>
      <mesh position={[0, H / 2, D2]} rotation={[0, Math.PI, 0]} material={wall}><planeGeometry args={[AR.w, H]} /></mesh>
      {/* recessed cove along the ceiling, washing down the walls, and two sconces on each side wall */}
      {[[-W2, 0, Math.PI / 2, AR.d], [W2, 0, -Math.PI / 2, AR.d], [0, -D2, 0, AR.w], [0, D2, Math.PI, AR.w]].map(([x, z, ry, len]) => (
        <group key={ry} position={[x, H, z]} rotation={[0, ry, 0]}>
          <mesh position={[0, -0.03, 0.09]}><bevelBoxGeometry args={[len - 0.3, 0.03, 0.05]} /><meshBasicMaterial color={hdr('#ffc485', 2.2)} toneMapped={false} /></mesh>
          <Wash kind="edge" size={[len, 1.3]} position={[0, -0.65, 0.008]} opacity={0.3} />
        </group>
      ))}
      {[-1, 1].flatMap((s) => [-1.5, 1.2].map((z) => <Sconce key={`${s}${z}`} position={[s * (W2 - 0.005), 2.0, z]} rotation={[0, -s * Math.PI / 2, 0]} />))}
      {/* skirting, a champagne picture rail, a track light over the case */}
      {[[0, -D2 + 0.02, AR.w, 0.04], [0, D2 - 0.02, AR.w, 0.04]].map(([x, z, w, d]) => <mesh key={z} position={[x, 0.07, z]} material={mats.charcoal}><bevelBoxGeometry args={[w, 0.14, d]} /></mesh>)}
      {[-W2 + 0.02, W2 - 0.02].map((x) => <mesh key={x} position={[x, 0.07, 0]} material={mats.charcoal}><bevelBoxGeometry args={[0.04, 0.14, AR.d]} /></mesh>)}
      <mesh position={[0, 2.9, -D2 + 0.01]} material={mats.champagne}><bevelBoxGeometry args={[AR.w, 0.02, 0.01]} /></mesh>
      <mesh position={[0, H - 0.05, AR_CASE.pos[2]]} material={mats.charcoal}><bevelBoxGeometry args={[0.12, 0.1, 2.4]} /></mesh>
      <mesh position={[0, H - 0.12, AR_CASE.pos[2]]}><bevelCylinderGeometry args={[0.08, 0.1, 0.14, 16]} /><primitive object={LAMP} attach="material" /></mesh>
      {/* the door we came in by */}
      <mesh position={[0, 1.1, D2 - 0.03]} material={mats.charcoal}><bevelBoxGeometry args={[1.1, 2.2, 0.05]} /></mesh>
    </group>
  )
}

function Case() {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#e8eef0', metalness: 0.2, roughness: 0.04, transparent: true, opacity: 0.16, depthWrite: false, side: THREE.DoubleSide }), [])
  return (
    <group position={AR_CASE.pos}>
      <RoundedBox args={[1.0, 0.9, 1.0]} radius={0.01} smoothness={2} position={[0, 0.45, 0]} material={mats.ivory} />
      <mesh position={[0, 0.91, 0]} material={mats.chrome}><bevelBoxGeometry args={[1.04, 0.025, 1.04]} /></mesh>
      <mesh position={[0, 1.33, 0]} material={glass}><bevelBoxGeometry args={[0.96, 0.82, 0.96]} /></mesh>
      {[[-0.48, -0.48], [0.48, -0.48], [-0.48, 0.48], [0.48, 0.48]].map(([x, z]) => <mesh key={`${x}${z}`} position={[x, 1.33, z]} material={mats.chrome}><bevelBoxGeometry args={[0.02, 0.82, 0.02]} /></mesh>)}
      <mesh position={[0, 1.745, 0]} material={mats.chrome}><bevelBoxGeometry args={[1.0, 0.025, 1.0]} /></mesh>
      {/* the cast, on a small stand */}
      <mesh position={[0, 0.98, 0]} material={mats.charcoal}><bevelCylinderGeometry args={[0.12, 0.14, 0.12, 24]} /></mesh>
      <FaceCast position={[0, 1.27, 0.0]} scale={1.9} tone="#efe9db" />
      <mesh position={[0, 1.27, -0.06]} material={mats.charcoal}><bevelBoxGeometry args={[0.03, 0.5, 0.03]} /></mesh>
      {/* plaque */}
      <mesh position={[0, 0.45, 0.502]}><planeGeometry args={[0.8, 0.12]} /><meshBasicMaterial color="#1b1714" /></mesh>
      <T position={[0, 0.45, 0.505]} size={0.03} maxWidth={0.76}>{COPY.archive.label}</T>
    </group>
  )
}

// wall screen: the original face against the current one (rendered hero portraits)
function CompareScreen() {
  return (
    <group position={[0, 1.8, -D2 + 0.03]}>
      <mesh position={[0, 0, -0.01]} material={mats.charcoal}><planeGeometry args={[3.5, 2.0]} /></mesh>
      <mesh><planeGeometry args={[3.38, 1.88]} /><meshBasicMaterial color="#1d1a17" toneMapped={false} /></mesh>
      <PortraitRow keys={['f:original:natural', 'f:s07:optimised']} w={2.6} h={1.5} position={[0, 0.08, 0.01]} />
      <T position={[-0.7, -0.82, 0.01]} size={0.06}>ORIGINAL</T>
      <T position={[0.7, -0.82, 0.01]} size={0.06}>CURRENT — SEASON 07</T>
      <mesh position={[0, 0.08, 0.012]}><planeGeometry args={[0.006, 1.4]} /><meshBasicMaterial color="#f6e4b8" transparent opacity={0.55} toneMapped={false} /></mesh>
    </group>
  )
}

function Bench({ position }) {
  return (
    <group position={position}>
      <RoundedBox args={[1.4, 0.08, 0.5]} radius={0.02} smoothness={2} position={[0, 0.42, 0]} material={mats.charcoalSoft} />
      {[-0.6, 0.6].map((x) => <mesh key={x} position={[x, 0.2, 0]} material={mats.charcoal}><bevelBoxGeometry args={[0.06, 0.4, 0.4]} /></mesh>)}
    </group>
  )
}

export default function Archive() {
  return (
    <group>
      <Shell />
      <Case />
      <Rug position={[0, 0.004, -0.9]} size={[3.2, 2.4]} color="#a2988a" />
      <Shadow size={[1.05, 1.05]} position={[AR_CASE.pos[0], 0, AR_CASE.pos[2]]} />
      {[-2.2, 2.2].map((x) => <Shadow key={x} size={[1.4, 0.5]} position={[x, 0, 0.8]} />)}
      {[-1, 1].map((s) => (
        <group key={s}>
          <Plinth position={[s * 3.7, 0, -2.9]} h={0.55}><Prop name="potted_plant_02" scale={0.7} rotation={[0, s * 1.2, 0]} /></Plinth>
          <Plinth position={[s * 3.72, 0, 2.95]}><Prop name={s < 0 ? 'ceramic_vase_01' : 'ceramic_vase_04'} /></Plinth>
          <Art position={[s * (W2 - 0.03), 1.75, -0.15]} rotation={[0, -s * Math.PI / 2, 0]} w={0.7} h={0.95} seed={s < 0 ? 11 : 14} />
        </group>
      ))}
      <CompareScreen />
      <Bench position={[-2.2, 0, 0.8]} />
      <Bench position={[2.2, 0, 0.8]} />
      <Suspense fallback={null}><FaceStudio set={ARCHIVE_FACES} /></Suspense>
    </group>
  )
}
