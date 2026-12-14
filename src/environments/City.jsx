import { Suspense, useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY } from '../content/copy.js'
import { lathe, mats } from '../products/materials.js'
import Crowd from '../avatars/Crowd.jsx'
import Avatar from '../avatars/Avatar.jsx'
import ServiceRobot from '../avatars/ServiceRobot.jsx'
import { canvasTexture, diffLinesTexture, rng, scanGridTexture, stoneTexture, verticalGradient, windowTexture } from './canvasTextures.js'
import { FaceStudio, LiveFace, PortraitRow, faceKey, useLiveFace } from '../avatars/FaceStudio.jsx'
import './finish.jsx'
import { quick } from '../state/tempo.js'

// The optimised city at night (warm lit windows, amber lamps, charcoal sky). variant: 'platform' (scene 01) | 'mirror' (scene 02) | 'drift' (scene 08).
// Layout: viewer's platform at z=+32 looking north (-z) over a plaza; FORMA pavilion at z=-24;
// hero towers either side carry the billboards; tram line behind the pavilion.

const CHAMPAGNE = '#e3c58a'
const TOWER_CLASSES = [
  { h: 36, rows: 10 }, { h: 60, rows: 17 }, { h: 90, rows: 25 }, { h: 125, rows: 35 },
]
// hand-placed towers that carry billboards (class index picks height)
const HEROES = [
  { x: -34, z: -30, c: 2 }, { x: 34, z: -30, c: 2 }, { x: -34, z: -58, c: 3 }, { x: 34, z: -58, c: 3 },
]
const HERO_W = 14

// ---------- skyline ----------

// Monorail loop (closed squircle, y=LOOP_Y). Towers are kept clear of it.
const LOOP_Y = 19
const loopF = (x, z) => Math.pow(Math.abs(x / 50), 4) + Math.pow(Math.abs((z + 35) / 45), 4)

// one fixed layout shared by towers, terraces and (via the same seed) every variant
const LAYOUT = (() => {
  const r = rng(11)
  const boxes = TOWER_CLASSES.map(() => [])
  const cyls = []
  HEROES.forEach((h) => boxes[h.c].push({ x: h.x, z: h.z, w: HERO_W, d: HERO_W, hero: true }))
  let tries = 0
  let count = 0
  while (count < 100 && tries++ < 4000) {
    const edge = r() < 0.7
    const x = edge ? (r() < 0.5 ? -1 : 1) * (40 + r() * 75) : (r() - 0.5) * 160
    const z = edge ? 36 - r() * 185 : -72 - r() * 90
    if (Math.abs(x) < 40 && z > -68) continue // keep the plaza clear
    if (z > -5 && Math.abs(x) < 80) continue // and the sides of the viewing platform open
    const w = 9 + r() * 9
    const d = 9 + r() * 9
    if (Math.abs(loopF(x, z) - 1) < 0.4) continue // monorail corridor
    if (HEROES.some((h) => Math.abs(x - h.x) < HERO_W / 2 + w / 2 + 3 && Math.abs(z - h.z) < HERO_W / 2 + d / 2 + 3)) continue
    const c = r() < 0.35 ? 1 : r() < 0.5 ? 0 : r() < 0.6 ? 2 : 3
    // roughly every third tower is a curved glass cylinder instead of a box
    if (r() < 0.34 && c >= 1) cyls.push({ x, z, rad: Math.min(w, d) * 0.55, c })
    else boxes[c].push({ x, z, w, d })
    count++
  }
  // terraces: slabs that step out of the +z face of boxes at set heights (hero billboard bands stay clear)
  const terraces = []
  boxes.forEach((list, ci) => list.forEach((t) => {
    const h = TOWER_CLASSES[ci].h
    const levels = t.hero ? (ci === 2 ? [12, 40, 72] : [14, 42, 90]) : [h * 0.3, h * 0.62]
    levels.forEach((y) => terraces.push({ x: t.x, z: t.z + t.d / 2 + 1.6, y, w: t.w * 0.8, d: 3.2 }))
  }))
  return { boxes, cyls, terraces }
})()

function Towers({ cool }) {
  const refs = useRef([])
  const cylRefs = useRef([])
  const { towerMats, geos, cylGeos } = useMemo(() => {
    const towerMats = TOWER_CLASSES.map((cl, i) => {
      const tex = windowTexture(40 + i, { cool })
      tex.repeat.set(1.5, cl.rows / 24)
      return new THREE.MeshStandardMaterial({
        color: cool ? '#8e969e' : '#7c7470', metalness: 0.7, roughness: 0.34,
        emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: cool ? 0.8 : 1.5,
      })
    })
    return {
      towerMats,
      geos: TOWER_CLASSES.map((cl) => new THREE.BoxGeometry(1, cl.h, 1)),
      cylGeos: TOWER_CLASSES.map((cl) => new THREE.CylinderGeometry(1, 1, cl.h, 28, 1)),
    }
  }, [cool])

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    LAYOUT.boxes.forEach((list, ci) => {
      const m = refs.current[ci]
      list.forEach((t, i) => {
        o.position.set(t.x, TOWER_CLASSES[ci].h / 2, t.z)
        o.scale.set(t.w, 1, t.d)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    })
    const per = TOWER_CLASSES.map(() => 0)
    LAYOUT.cyls.forEach((t) => {
      const m = cylRefs.current[t.c]
      o.position.set(t.x, TOWER_CLASSES[t.c].h / 2, t.z)
      o.scale.set(t.rad, 1, t.rad)
      o.updateMatrix()
      m.setMatrixAt(per[t.c]++, o.matrix)
      m.instanceMatrix.needsUpdate = true
    })
  }, [])

  const cylCount = TOWER_CLASSES.map((_, c) => LAYOUT.cyls.filter((t) => t.c === c).length)
  return (
    <group>
      {LAYOUT.boxes.map((list, ci) => (
        <instancedMesh key={ci} ref={(el) => { refs.current[ci] = el }} args={[geos[ci], towerMats[ci], list.length]} frustumCulled={false} />
      ))}
      {cylCount.map((n, ci) => n > 0 && (
        <instancedMesh key={`c${ci}`} ref={(el) => { cylRefs.current[ci] = el }} args={[cylGeos[ci], towerMats[ci], n]} frustumCulled={false} />
      ))}
    </group>
  )
}

// green terraces: pearl slabs with sage planting and bushes, all instanced
function Terraces() {
  const slab = useRef()
  const green = useRef()
  const bush = useRef()
  const bushes = useMemo(() => {
    const r = rng(5)
    const out = []
    LAYOUT.terraces.forEach((t) => {
      for (let i = 0; i < 4; i++) out.push({ x: t.x + (r() - 0.5) * t.w * 0.85, y: t.y + 0.55, z: t.z + (r() - 0.5) * 1.8, s: 0.45 + r() * 0.55 })
    })
    return out
  }, [])
  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    LAYOUT.terraces.forEach((t, i) => {
      o.rotation.set(0, 0, 0)
      o.position.set(t.x, t.y, t.z); o.scale.set(t.w, 0.5, t.d); o.updateMatrix(); slab.current.setMatrixAt(i, o.matrix)
      o.position.set(t.x, t.y + 0.3, t.z); o.scale.set(t.w * 0.94, 0.18, t.d * 0.88); o.updateMatrix(); green.current.setMatrixAt(i, o.matrix)
    })
    bushes.forEach((b, i) => {
      o.position.set(b.x, b.y, b.z); o.scale.set(b.s, b.s * 0.8, b.s); o.updateMatrix(); bush.current.setMatrixAt(i, o.matrix)
    })
    ;[slab, green, bush].forEach((m) => { m.current.instanceMatrix.needsUpdate = true })
  }, [bushes])
  const n = LAYOUT.terraces.length
  return (
    <group>
      <instancedMesh ref={slab} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry /><meshStandardMaterial color="#e8e2d6" roughness={0.4} metalness={0.2} />
      </instancedMesh>
      <instancedMesh ref={green} args={[undefined, undefined, n]} frustumCulled={false}>
        <boxGeometry /><meshStandardMaterial color="#7f9a74" roughness={0.9} />
      </instancedMesh>
      <instancedMesh ref={bush} args={[undefined, undefined, bushes.length]} frustumCulled={false}>
        <icosahedronGeometry args={[1, 1]} /><meshStandardMaterial color="#5f7d5b" roughness={0.95} flatShading />
      </instancedMesh>
    </group>
  )
}

function Sky({ cool }) {
  const tex = useMemo(
    () => verticalGradient(cool
      ? [[0, '#06080b'], [0.38, '#12161b'], [0.47, '#2a3138'], [0.5, '#323a42'], [0.52, '#1a1e23'], [1, '#08090b']]
      : [[0, '#06080e'], [0.38, '#131722'], [0.47, '#3a2b29'], [0.5, '#4b362e'], [0.52, '#241d1d'], [1, '#0b0a0c']]),
    [cool],
  )
  const moon = useMemo(
    () => canvasTexture(256, 256, (g, W) => {
      const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2)
      gr.addColorStop(0, 'rgba(250,246,236,1)'); gr.addColorStop(0.08, 'rgba(246,240,226,0.95)'); gr.addColorStop(0.1, 'rgba(210,214,226,0.25)'); gr.addColorStop(1, 'rgba(190,200,225,0)')
      g.fillStyle = gr; g.fillRect(0, 0, W, W)
    }),
    [],
  )
  return (
    <group>
      <mesh renderOrder={-2}>
        <sphereGeometry args={[480, 32, 16]} />
        <meshBasicMaterial map={tex} side={THREE.BackSide} fog={false} depthWrite={false} toneMapped={false} />
      </mesh>
      <mesh position={[-300, 120, -230]} rotation={[0, Math.atan2(300, 230), 0]} renderOrder={-1}>
        <planeGeometry args={[120, 120]} />
        <meshBasicMaterial map={moon} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
      </mesh>
    </group>
  )
}

// ---------- ground, roads, platform, pavilion ----------

function Ground() {
  const stone = useMemo(stoneTexture, [])
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[170, 64]} />
        <meshStandardMaterial map={stone} roughness={0.55} />
      </mesh>
      {[-22, 22].map((x) => (
        <group key={x} position={[x, 0.02, -18]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[6.5, 92]} />
            <meshStandardMaterial color="#58504a" roughness={0.5} />
          </mesh>
          <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <planeGeometry args={[0.14, 92]} />
            <meshBasicMaterial color="#ffc27a" toneMapped={false} />
          </mesh>
        </group>
      ))}
    </group>
  )
}

const beamTexture = () => canvasTexture(64, 256, (g, W, H) => {
  const gr = g.createLinearGradient(0, H, 0, 0)
  gr.addColorStop(0, 'rgba(255,214,150,0.85)'); gr.addColorStop(1, 'rgba(255,214,150,0)')
  g.fillStyle = gr; g.fillRect(0, 0, W, H)
})

// Viewer platform (scene 01). Local origin z=32; deck top y=7. Closed on every side with glass + chrome
// rails; the only opening is on the right end (world z 28-31) leading to stairs and the street archway.
function Platform() {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#dfe6ea', metalness: 0.5, roughness: 0.05, transparent: true, opacity: 0.28 }), [])
  const beam = useRef()
  const beamTex = useMemo(beamTexture, [])
  useFrame(({ clock }) => {
    if (beam.current) beam.current.opacity = 0.55 + Math.sin(clock.elapsedTime * 2.2) * 0.25 // slow pulse
  })
  const rail = (key, x, y, z, w, h, d) => (
    <mesh key={key} position={[x, 7.55, z]} material={glass}><bevelBoxGeometry args={[w, h, d]} /></mesh>
  )
  return (
    <group position={[0, 0, 32]}>
      <mesh position={[0, 6.7, 0]} material={mats.porcelain}>
        <bevelBoxGeometry args={[24, 0.6, 12]} />
      </mesh>
      <mesh position={[0, 7.01, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.charcoalSoft}>
        <planeGeometry args={[23.6, 11.6]} />
      </mesh>
      {/* champagne fascia and a soft glowing underside */}
      <mesh position={[0, 6.35, 0]} material={mats.champagne}>
        <bevelBoxGeometry args={[24.2, 0.06, 12.2]} />
      </mesh>
      <mesh position={[0, 6.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <planeGeometry args={[23.4, 11.4]} />
        <meshBasicMaterial color="#ffc98a" transparent opacity={0.55} toneMapped={false} />
      </mesh>
      {[[-11, -5], [11, -5], [-11, 5], [11, 5], [0, -5], [0, 5]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 3.2, z]} material={mats.porcelain}>
          <bevelCylinderGeometry args={[0.55, 0.7, 6.4, 20]} />
        </mesh>
      ))}
      {/* front, back and left rails */}
      {rail('f', 0, 0, -5.95, 24, 1.1, 0.05)}
      {rail('b', 0, 0, 5.95, 24, 1.1, 0.05)}
      {rail('l', -12, 0, 0, 0.05, 1.1, 12)}
      {/* right end: two rail segments with the opening between (local z -4.1 .. -0.9) */}
      {rail('r1', 12, 0, -5.05, 0.05, 1.1, 1.9)}
      {rail('r2', 12, 0, 2.55, 0.05, 1.1, 6.9)}
      {[[0, -5.95, 24, 'x'], [0, 5.95, 24, 'x'], [-12, 0, 12, 'z'], [12, -5.05, 1.9, 'z'], [12, 2.55, 6.9, 'z']].map(([x, z, len, ax], i) => (
        <mesh key={i} position={[x, 8.12, z]} rotation={ax === 'x' ? [0, 0, Math.PI / 2] : [Math.PI / 2, 0, 0]} material={mats.chrome}>
          <bevelCylinderGeometry args={[0.04, 0.04, len, 12]} />
        </mesh>
      ))}
      {/* steps down to the street */}
      {Array.from({ length: 14 }, (_, i) => (
        <mesh key={i} position={[12.8 + i * 0.5, 6.6 - i * 0.5, -2.5]} material={mats.porcelain}>
          <bevelBoxGeometry args={[0.55, 0.5, 2.8]} />
        </mesh>
      ))}
      {/* street entrance: chrome archway with a pulsing champagne beam */}
      <group position={[12.2, 7, -2.5]}>
        {[-1.6, 1.6].map((z) => (
          <mesh key={z} position={[0, 1.7, z]} material={mats.chrome}><bevelBoxGeometry args={[0.28, 3.4, 0.28]} /></mesh>
        ))}
        <mesh position={[0, 3.45, 0]} material={mats.chrome}><bevelBoxGeometry args={[0.32, 0.28, 3.5]} /></mesh>
        <mesh position={[0.5, 1.7, 0]} rotation={[0, Math.PI / 2, 0]}>
          <planeGeometry args={[2.9, 3.2]} />
          <meshBasicMaterial ref={beam} map={beamTex} transparent depthWrite={false} side={THREE.DoubleSide} toneMapped={false} blending={THREE.AdditiveBlending} />
        </mesh>
        <Text position={[0.2, 4.05, 0]} rotation={[0, Math.PI / 2, 0]} font={fontUrl} fontSize={0.34} letterSpacing={0.3} anchorX="center" anchorY="middle">
          {COPY.city.street}
          <meshBasicMaterial color="#f6e4b8" toneMapped={false} />
        </Text>
      </group>
    </group>
  )
}

function Pavilion() {
  const drum = useMemo(
    () => lathe([[0, 0], [8.4, 0], [8.4, 0.5], [8, 0.8], [8, 4.6], [8.7, 5.2], [8.7, 5.6], [7, 6.3], [0, 6.3]], 96),
    [],
  )
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#2d2723', metalness: 0.5, roughness: 0.08, transparent: true, opacity: 0.62, side: THREE.DoubleSide }), [])
  return (
    <group position={[0, 0, -24]}>
      <mesh geometry={drum} material={mats.porcelain} />
      <mesh position={[0, 2.7, 0]} material={glass}><cylinderGeometry args={[8.06, 8.06, 2.9, 96, 1, true]} /></mesh>
      <mesh position={[0, 4.75, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[8.35, 0.09, 8, 128]} /></mesh>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}><torusGeometry args={[8.3, 0.05, 8, 128]} /></mesh>
      {/* glowing ring set into the plaza floor */}
      <mesh position={[0, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mats.champagne}><ringGeometry args={[10.6, 10.75, 96]} /></mesh>
      {/* the sign floats clear of the curved wall so it never clips */}
      <Text position={[0, 3.3, 8.95]} font={fontUrl} fontSize={1.5} letterSpacing={0.45} anchorX="center" anchorY="middle">
        {COPY.city.pavilion[0]}
        <meshBasicMaterial color="#f6e4b8" toneMapped={false} />
      </Text>
      <Text position={[0, 2.15, 8.95]} font={fontUrl} fontSize={0.3} letterSpacing={0.35} anchorX="center" anchorY="middle">
        {COPY.city.pavilion[1]}
        <meshBasicMaterial color="#f0dcae" toneMapped={false} />
      </Text>
    </group>
  )
}

// ---------- screens ----------

const dark = () => verticalGradient([[0, '#35302b'], [1, '#171412']])

function Screen({ position, rotation = [0, 0, 0], w, h, map, children }) {
  const fallback = useMemo(dark, [])
  return (
    <group position={position} rotation={rotation}>
      <mesh position={[0, 0, -0.04]} material={mats.silver}><planeGeometry args={[w + 0.18, h + 0.18]} /></mesh>
      <mesh><planeGeometry args={[w, h]} /><meshBasicMaterial map={map ?? fallback} toneMapped={false} /></mesh>
      {children}
    </group>
  )
}

const Line = ({ children, y = 0, size = 0.2, color = '#f6e4b8', maxWidth, x = 0, align = 'center' }) => (
  <Text position={[x, y, 0.02]} font={fontUrl} fontSize={size} maxWidth={maxWidth} lineHeight={1.2} textAlign={align} anchorX="center" anchorY="middle" letterSpacing={0.06}>
    {children}
    <meshBasicMaterial color={color} toneMapped={false} />
  </Text>
)

// real portraits (rendered from the Rocketbox heroes), elevated / signature profiles; identical = the same face everywhere
const BOARD_FACES = ['f:elevated:optimised', 'm:elevated:optimised', 'f:signature:optimised', 'm:signature:optimised', 'f:refined:optimised', 'm:refined:optimised']
const SAME_FACE = faceKey('f', 's07', 'porcelain')
function Billboard({ position, rotation, w = 14, h = 8, text, identical, seed = 0, n = 5 }) {
  const keys = Array.from({ length: n }, (_, i) => (identical ? SAME_FACE : BOARD_FACES[(i + seed) % BOARD_FACES.length]))
  return (
    <Screen position={position} rotation={rotation} w={w} h={h}>
      <PortraitRow keys={keys} w={w} h={h * 0.66} position={[0, -h * 0.17, 0.01]} />
      {text && <Line y={h * 0.33} size={h * 0.095} maxWidth={w * 0.9}>{text}</Line>}
    </Screen>
  )
}

function Displays({ variant }) {
  const drift = variant === 'drift'
  const tiers = COPY.city.ffsTiers
  return (
    <group>
      {/* public Face Fit Score board (the tier scale) */}
      <Screen position={[-12, 3.4, 4]} rotation={[0, 0.42, 0]} w={4.2} h={5.2}>
        <Line y={2.0} size={0.26}>{COPY.city.ffsLabel}</Line>
        {tiers.map((t, i) => (
          <group key={t.name}>
            <Line y={1.0 - i * 0.78} x={-0.9} size={0.2} color={i === 0 ? '#f6e4b8' : '#d8cdb9'}>{t.name}</Line>
            <Line y={1.0 - i * 0.78} x={1.1} size={0.2} color="#f0dcae">{t.range}</Line>
          </group>
        ))}
      </Screen>

      {/* faces on offer beside the pavilion */}
      <Billboard position={[-10, 3.2, -12]} rotation={[0, 0.2, 0]} w={3.6} h={4.4} identical={drift} seed={1} n={2} />
      <Billboard position={[10, 3.2, -12]} rotation={[0, -0.2, 0]} w={3.6} h={4.4} identical={drift} seed={3} n={2} />

      {variant === 'drift' && (
        <group>
          <Screen position={[-4, 1.95, 8]} rotation={[0, 0.28, 0]} w={2.6} h={3.7}>
            <PortraitRow keys={[faceKey('f', 'original', 'natural'), SAME_FACE]} w={2.5} h={2.4} position={[0, 0.35, 0.01]} />
            <Line y={-1.35} size={0.17} maxWidth={2.3}>{COPY.drift.outdated}</Line>
          </Screen>
          <Screen position={[2.3, 1.95, 8]} rotation={[0, 0.1, 0]} w={2.4} h={1.6}>
            <Line size={0.17} maxWidth={2.1}>{COPY.drift.ad}</Line>
          </Screen>
          <Screen position={[6.8, 2.0, 7]} rotation={[0, -0.25, 0]} w={3.2} h={2.4}>
            <PortraitRow keys={[SAME_FACE, SAME_FACE, SAME_FACE]} w={3.1} h={1.8} position={[0, -0.12, 0.01]} />
            <Line y={1.02} size={0.13} maxWidth={3}>{COPY.mirror.trends}</Line>
          </Screen>
        </group>
      )}
    </group>
  )
}

// ---------- scene 02: the commercial street ----------

const glowMat = { color: '#ffe9c0', toneMapped: false }

// transparent display board on two chrome posts: kind 'trends' (line-art profiles) or 'rankings'
function HoloBoard({ position, rotY = 0, kind }) {
  const w = 3.2, h = 4.2, cy = 2.7
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {[-1.5, 1.5].map((x) => (
        <mesh key={x} position={[x, 1.2, -0.05]} material={mats.chrome}><bevelCylinderGeometry args={[0.04, 0.05, 2.4, 10]} /></mesh>
      ))}
      <mesh position={[0, cy, 0]}>
        <planeGeometry args={[w, h]} />
        <meshBasicMaterial color="#ffd9a6" transparent opacity={0.13} depthWrite={false} toneMapped={false} side={THREE.DoubleSide} />
      </mesh>
      {[[0, h / 2, w, 0.04], [0, -h / 2, w, 0.04], [-w / 2, 0, 0.04, h], [w / 2, 0, 0.04, h]].map(([x, y, ww, hh], i) => (
        <mesh key={i} position={[x, cy + y, 0]}><planeGeometry args={[ww, hh]} /><meshBasicMaterial {...glowMat} /></mesh>
      ))}
      {kind === 'trends' ? (
        <>
          <Line y={cy + 1.7} size={0.17} maxWidth={w * 0.9}>{COPY.mirror.trends}</Line>
          <PortraitRow keys={['f:refined:optimised', 'm:elevated:optimised', 'f:signature:optimised']} w={2.9} h={1.5} position={[0, cy + 0.2, 0.01]} />
          {COPY.mirror.rankRows.slice().reverse().map(([, name, score], i) => (
            <Line key={name} x={-1.0 + i * 1.0} y={cy - 1.0} size={0.12}>{`${name} ${score}`}</Line>
          ))}
        </>
      ) : (
        <>
          <Line y={cy + 1.6} size={0.19} maxWidth={w * 0.9}>{COPY.mirror.rankings}</Line>
          {COPY.mirror.rankRows.map(([n, name, score], i) => (
            <group key={n}>
              <Line x={-1.15} y={cy + 0.55 - i * 0.8} size={0.17} color="#d8cdb9">{n}</Line>
              <Line x={-0.1} y={cy + 0.55 - i * 0.8} size={0.22}>{name}</Line>
              <Line x={1.15} y={cy + 0.55 - i * 0.8} size={0.26} color="#fff2d0">{String(score)}</Line>
            </group>
          ))}
          <Line y={cy - 1.7} size={0.1} color="#d8cdb9">{COPY.city.ffsLabel}</Line>
        </>
      )}
    </group>
  )
}

// interactive mirror: glass panel in a holographic frame.
// kind: 'compare' (NPC natural vs refined) | 'score' (NPC reading a score) | 'free' (the viewer's, press E)
function Mirror({ position, rotY = 0, kind, scanPhase, onScan }) {
  const camera = useThree((s) => s.camera)
  const diff = useMemo(diffLinesTexture, [])
  const grid = useMemo(scanGridTexture, [])
  const live = useLiveFace()
  const dim = useMemo(() => canvasTexture(8, 8, (g, W, H) => { g.fillStyle = 'rgba(18,16,15,0.7)'; g.fillRect(0, 0, W, H) }), [])
  const refs = { prompt: useRef(), idle: useRef(), scan: useRef(), bar: useRef(), done: useRef(), l1: useRef(), l2: useRef(), l3: useRef() }
  const near = useRef(false)
  const t0 = useRef(null)
  const W = 2.2, H = 3.2, CY = 1.85
  const free = kind === 'free'

  useFrame(({ clock }) => {
    if (!free) return
    const idle = scanPhase === 'idle'
    near.current = idle && Math.abs(camera.position.x - position[0]) < 2.2 && camera.position.z > position[2] + 0.8 && camera.position.z < position[2] + 5
    refs.prompt.current.visible = near.current
    refs.idle.current.visible = scanPhase !== 'done'
    refs.scan.current.visible = scanPhase === 'scanning'
    refs.done.current.visible = scanPhase === 'done'
    if (scanPhase === 'scanning') refs.bar.current.position.y = Math.sin(clock.elapsedTime * 2.6) * (H * 0.42)
    if (scanPhase === 'done') {
      if (t0.current === null) t0.current = clock.elapsedTime
      const t = clock.elapsedTime - t0.current
      refs.l1.current.visible = t > quick(0.3)
      refs.l2.current.visible = t > quick(1.5)
      refs.l3.current.visible = t > quick(2.8)
    }
  })

  useEffect(() => {
    if (!free) return
    const onKey = (e) => { if (e.code === 'KeyE' && near.current) onScan?.() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [free, onScan])

  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh position={[0, 0.1, 0]} material={mats.porcelain}><bevelBoxGeometry args={[2.7, 0.2, 0.8]} /></mesh>
      <mesh position={[0, 0.21, 0.02]} material={mats.champagne}><bevelBoxGeometry args={[2.5, 0.03, 0.6]} /></mesh>
      {/* glass panel + holographic frame */}
      <mesh position={[0, CY, 0]}>
        <bevelBoxGeometry args={[W, H, 0.04]} />
        <meshStandardMaterial color="#9fb0b8" metalness={0.6} roughness={0.06} transparent opacity={0.35} />
      </mesh>
      {[[0, H / 2, W + 0.1, 0.05], [0, -H / 2, W + 0.1, 0.05], [-W / 2, 0, 0.05, H], [W / 2, 0, 0.05, H]].map(([x, y, ww, hh], i) => (
        <mesh key={i} position={[x, CY + y, 0.03]}><planeGeometry args={[ww, hh]} /><meshBasicMaterial {...glowMat} /></mesh>
      ))}
      <mesh position={[0, CY, -0.02]}>
        <planeGeometry args={[W + 0.5, H + 0.5]} />
        <meshBasicMaterial color="#ffd9a6" transparent opacity={0.08} depthWrite={false} toneMapped={false} />
      </mesh>

      {kind === 'compare' && (
        <group position={[0, CY, 0.03]}>
          <PortraitRow keys={[faceKey('m', 'original', 'natural'), faceKey('m', 'elevated', 'optimised')]} w={W - 0.1} h={1.5} position={[0, 0.2, 0.005]} />
          <mesh position={[0, 0, 0.01]}><planeGeometry args={[W - 0.1, (W - 0.1) * 640 / 512]} /><meshBasicMaterial map={diff} transparent depthWrite={false} toneMapped={false} /></mesh>
          <Line x={-0.52} y={-1.25} size={0.1}>{COPY.mirror.natural}</Line>
          <Line x={0.52} y={-1.25} size={0.1}>{COPY.mirror.refined}</Line>
        </group>
      )}
      {kind === 'outdated' && (
        <group position={[0, CY, 0.03]}>
          <mesh><planeGeometry args={[W - 0.1, H - 0.1]} /><meshBasicMaterial map={dim} transparent toneMapped={false} /></mesh>
          <PortraitRow keys={[faceKey('f', 'refined', 'optimised')]} w={1.5} h={1.7} position={[0, 0.55, 0.01]} />
          <Line y={-0.7} size={0.15} maxWidth={1.9} color="#fff2d0">{COPY.drift.outdated}</Line>
          <Line y={-1.2} size={0.1} maxWidth={1.9} color="#d8cdb9">{COPY.drift.update}</Line>
        </group>
      )}
      {kind === 'score' && (
        <group position={[0, CY, 0.03]}>
          <mesh><planeGeometry args={[W - 0.1, H - 0.1]} /><meshBasicMaterial map={dim} transparent toneMapped={false} /></mesh>
          <Line y={0.7} size={0.13}>{COPY.mirror.npc.label}</Line>
          <Line y={0} size={0.8} color="#fff2d0">{COPY.mirror.npc.score}</Line>
          <Line y={-0.8} size={0.1} color="#d8cdb9">{COPY.mirror.npc.verdict}</Line>
        </group>
      )}
      {free && (
        <group position={[0, CY, 0.03]}>
          <group ref={refs.idle}>
            <mesh><planeGeometry args={[W - 0.1, (W - 0.1) * 1.25]} /><meshBasicMaterial key={live ? 'tex' : 'none'} map={live} color={live ? '#ffffff' : '#2a231e'} toneMapped={false} /></mesh>
          </group>
          <group ref={refs.scan} visible={false}>
            <mesh position={[0, 0, 0.005]}><planeGeometry args={[W - 0.1, (W - 0.1) * 1.25]} /><meshBasicMaterial key={live ? 'tex' : 'none'} map={live} color={live ? '#ffffff' : '#2a231e'} toneMapped={false} /></mesh>
            <mesh position={[0, 0, 0.007]}><planeGeometry args={[W - 0.1, (W - 0.1) * 1.25]} /><meshBasicMaterial map={grid} transparent depthWrite={false} toneMapped={false} /></mesh>
            <mesh ref={refs.bar} position={[0, 0, 0.01]}>
              <planeGeometry args={[W - 0.1, 0.07]} />
              <meshBasicMaterial color="#ffe3a8" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
            </mesh>
            <Line y={-1.35} size={0.12}>{COPY.scan.analysing}</Line>
          </group>
          <group ref={refs.done} visible={false}>
            <mesh><planeGeometry args={[W - 0.1, H - 0.1]} /><meshBasicMaterial map={dim} transparent toneMapped={false} /></mesh>
            <group ref={refs.l1} visible={false}><Line y={0.75} size={0.17} maxWidth={1.8}>{COPY.mirror.score}</Line></group>
            <group ref={refs.l2} visible={false}><Line y={-0.05} size={0.13} maxWidth={1.8} color="#d8cdb9">{COPY.mirror.verdict}</Line></group>
            <group ref={refs.l3} visible={false}><Line y={-0.85} size={0.13} maxWidth={1.8} color="#fff2d0">{COPY.mirror.upgrade}</Line></group>
          </group>
          <group ref={refs.prompt} visible={false}>
            <Line y={-1.4} size={0.12} color="#fff2d0">{COPY.mirror.prompt}</Line>
          </group>
        </group>
      )}
    </group>
  )
}

// FORMA clinic door on the pavilion drum (scene 02 exit): chrome frame, warm glass, pulsing beam
const CLINIC_DOOR = { x: 5.43, z: -17.15, rotY: 0.67 }
function ClinicDoor() {
  const beam = useRef()
  const tex = useMemo(beamTexture, [])
  useFrame(({ clock }) => { if (beam.current) beam.current.opacity = 0.5 + Math.sin(clock.elapsedTime * 2.2) * 0.25 })
  return (
    <group position={[CLINIC_DOOR.x, 0, CLINIC_DOOR.z]} rotation={[0, CLINIC_DOOR.rotY, 0]}>
      <mesh position={[0, 1.6, 0]}><planeGeometry args={[2.2, 3.2]} /><meshBasicMaterial color="#ffd9a6" transparent opacity={0.45} toneMapped={false} /></mesh>
      {[[-1.15, 1.7, 0.14, 3.5], [1.15, 1.7, 0.14, 3.5], [0, 3.4, 2.44, 0.14]].map(([x, y, w, h], i) => (
        <mesh key={i} position={[x, y, 0.02]} material={mats.chrome}><bevelBoxGeometry args={[w, h, 0.14]} /></mesh>
      ))}
      <mesh position={[0, 1.6, 0.9]}>
        <planeGeometry args={[2.2, 3.2]} />
        <meshBasicMaterial ref={beam} map={tex} transparent depthWrite={false} toneMapped={false} blending={THREE.AdditiveBlending} />
      </mesh>
      <Text position={[0, 3.85, 0.1]} font={fontUrl} fontSize={0.3} letterSpacing={0.3} anchorX="center" anchorY="middle">
        {COPY.mirror.clinic}
        <meshBasicMaterial color="#f6e4b8" toneMapped={false} />
      </Text>
    </group>
  )
}

// slim street lamps along the plaza edges (emissive heads only; a few real lights are in CityScene)
// maintenance hatch (scene 08 exit): a concrete stairwell head with a steel door, hazard stripe and one dim work lamp
function Hatch() {
  const stripe = useMemo(() => canvasTexture(256, 32, (g, W, H) => {
    g.fillStyle = '#c9a23a'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#1b1a19'
    for (let x = -H; x < W + H; x += 44) { g.beginPath(); g.moveTo(x, H); g.lineTo(x + 22, H); g.lineTo(x + 22 + H, 0); g.lineTo(x + H, 0); g.fill() }
  }), [])
  return (
    <group position={[14.1, 0, 18]}>
      <mesh position={[0, 1.4, 0]}><bevelBoxGeometry args={[2.6, 2.8, 3.4]} /><meshStandardMaterial color="#55585a" roughness={0.95} /></mesh>
      <mesh position={[0, 2.85, 0]}><bevelBoxGeometry args={[2.9, 0.12, 3.7]} /><meshStandardMaterial color="#3d3f40" roughness={0.9} /></mesh>
      {/* door in the west face */}
      <mesh position={[-1.31, 1.05, 0]}><bevelBoxGeometry args={[0.06, 2.1, 1.2]} /><meshStandardMaterial color="#2f3436" roughness={0.5} metalness={0.7} /></mesh>
      <mesh position={[-1.35, 2.2, 0]}><bevelBoxGeometry args={[0.02, 0.22, 1.3]} /><meshBasicMaterial map={stripe} toneMapped={false} /></mesh>
      <mesh position={[-1.35, 0.05, 0]}><bevelBoxGeometry args={[0.02, 0.14, 1.3]} /><meshBasicMaterial map={stripe} toneMapped={false} /></mesh>
      <Text position={[-1.36, 2.55, 0]} rotation={[0, -Math.PI / 2, 0]} font={fontUrl} fontSize={0.2} letterSpacing={0.25} anchorX="center" anchorY="middle">
        MAINTENANCE ACCESS
        <meshBasicMaterial color="#d8cdb9" toneMapped={false} />
      </Text>
      {/* the doorway itself glows amber, so the hatch reads from across the plaza */}
      <mesh position={[-1.37, 1.05, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[1.2, 2.1]} /><meshBasicMaterial color="#ffa850" transparent opacity={0.85} toneMapped={false} /></mesh>
      {/* amber work lights: two caged lamps, a lit sign panel, a wide floor pool and a light that spills across the plaza */}
      {[-0.9, 0.9].map((z) => <mesh key={z} position={[-1.5, 2.75, z]}><sphereGeometry args={[0.2, 12, 8]} /><meshBasicMaterial color="#ffc27a" toneMapped={false} /></mesh>)}
      <mesh position={[-1.34, 2.55, 0]} rotation={[0, -Math.PI / 2, 0]}><planeGeometry args={[2.4, 0.5]} /><meshBasicMaterial color="#ff9f3f" transparent opacity={0.35} depthWrite={false} toneMapped={false} /></mesh>
      <mesh position={[-2.4, 0.04, 0]} rotation={[-Math.PI / 2, 0, 0]}><circleGeometry args={[3.2, 32]} /><meshBasicMaterial color="#ffb766" transparent opacity={0.3} depthWrite={false} toneMapped={false} /></mesh>
      <pointLight position={[-2.2, 2.6, 0]} intensity={55} distance={16} decay={1.5} color="#ffb766" />
    </group>
  )
}

function Lamps() {
  const spots = useMemo(() => [-16.5, 16.5].flatMap((x) => [18, 8, -2, -12].map((z) => [x, z])), [])
  return (
    <group>
      {spots.map(([x, z]) => (
        <group key={`${x}${z}`} position={[x, 0, z]}>
          <mesh position={[0, 2.6, 0]} material={mats.chrome}><bevelCylinderGeometry args={[0.05, 0.07, 5.2, 8]} /></mesh>
          <mesh position={[0, 5.3, 0]}><sphereGeometry args={[0.3, 12, 8]} /><meshBasicMaterial color="#ffd49a" toneMapped={false} /></mesh>
        </group>
      ))}
    </group>
  )
}

// ---------- traffic ----------

function Tram() {
  const ref = useRef()
  useFrame(({ clock }) => {
    ref.current.position.x = ((clock.elapsedTime * 7 + 100) % 220) - 110
  })
  return (
    <group>
      <mesh position={[0, 13, -44]} material={mats.porcelain}><bevelBoxGeometry args={[240, 0.8, 3.4]} /></mesh>
      {[-70, 0, 70].map((x) => (
        <mesh key={x} position={[x, 6.5, -44]} material={mats.porcelain}><bevelCylinderGeometry args={[0.7, 0.9, 12.6, 16]} /></mesh>
      ))}
      <group ref={ref} position={[0, 14.7, -44]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[i * 7.4, 0, 0]}>
            <mesh material={mats.porcelain}><bevelBoxGeometry args={[7, 2.2, 2.6]} /></mesh>
            <mesh position={[0, 0.2, 0]} material={mats.champagne}><bevelBoxGeometry args={[6.6, 0.55, 2.66]} /></mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

// closed monorail loop with pylons and four cars that follow it
const LOOP = new THREE.CatmullRomCurve3(
  Array.from({ length: 48 }, (_, i) => {
    const a = (i / 48) * Math.PI * 2
    const c = Math.cos(a), sn = Math.sin(a)
    const k = (v) => Math.sign(v) * Math.pow(Math.abs(v), 0.5) // squircle: |x|^4 + |z|^4 = 1
    return new THREE.Vector3(50 * k(c), LOOP_Y, -35 + 45 * k(sn))
  }),
  true,
)

function Monorail() {
  const cars = useRef([])
  const tube = useMemo(() => new THREE.TubeGeometry(LOOP, 240, 0.55, 10, true), [])
  const pylons = useMemo(() => Array.from({ length: 14 }, (_, i) => LOOP.getPointAt(i / 14)), [])
  const o = useMemo(() => ({ p: new THREE.Vector3(), t: new THREE.Vector3() }), [])
  const len = useMemo(() => LOOP.getLength(), [])
  useFrame(({ clock }) => {
    cars.current.forEach((g, i) => {
      if (!g) return
      const u = (((clock.elapsedTime * 10) / len + i * 0.0105) % 1 + 1) % 1
      LOOP.getPointAt(u, o.p)
      LOOP.getTangentAt(u, o.t)
      g.position.set(o.p.x, o.p.y + 1.25, o.p.z)
      g.rotation.y = Math.atan2(o.t.x, o.t.z)
    })
  })
  return (
    <group>
      <mesh geometry={tube} material={mats.porcelain} />
      {pylons.map((p, i) => (
        <mesh key={i} position={[p.x, p.y / 2 - 0.3, p.z]} material={mats.porcelain}>
          <bevelCylinderGeometry args={[0.28, 0.42, p.y - 0.6, 12]} />
        </mesh>
      ))}
      {[0, 1, 2, 3].map((i) => (
        <group key={i} ref={(el) => { cars.current[i] = el }}>
          <mesh material={mats.porcelain}><bevelBoxGeometry args={[2.5, 1.9, 6.4]} /></mesh>
          <mesh position={[0, 0.15, 0]} material={mats.champagne}><bevelBoxGeometry args={[2.56, 0.5, 6]} /></mesh>
        </group>
      ))}
    </group>
  )
}

// suspended walkways: the two box bridges between the hero towers, plus an arched sky-bridge
// across the plaza at y~46 (between the billboard bands)
function Bridges() {
  const arch = useMemo(() => {
    const c = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-27, 44, -30), new THREE.Vector3(-14, 47.5, -30), new THREE.Vector3(0, 49, -30),
      new THREE.Vector3(14, 47.5, -30), new THREE.Vector3(27, 44, -30),
    ])
    return new THREE.TubeGeometry(c, 60, 1.3, 14, false)
  }, [])
  return (
    <group>
      {[-34, 34].map((x) => (
        <group key={x}>
          <mesh position={[x, 32, -44]} material={mats.porcelain}><bevelBoxGeometry args={[4.5, 2.4, 16]} /></mesh>
          <mesh position={[x, 30.7, -44]} material={mats.champagne}><bevelBoxGeometry args={[4.2, 0.12, 15.6]} /></mesh>
        </group>
      ))}
      <mesh geometry={arch} material={mats.porcelain} />
    </group>
  )
}

// FORMA studio frontage: warm glass shopfront at the foot of each hero tower
function Frontages() {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#ffd9a6', emissive: '#ffb877', emissiveIntensity: 0.9, metalness: 0.2, roughness: 0.08, transparent: true, opacity: 0.8 }), [])
  return (
    <group>
      {[-34, 34].map((x) => (
        <group key={x} position={[x, 0, -22.7]}>
          <mesh position={[0, 3, 0.3]} material={mats.porcelain}><bevelBoxGeometry args={[13, 6.2, 0.5]} /></mesh>
          <mesh position={[0, 2.6, 0.62]} material={glass}><bevelBoxGeometry args={[11, 4.3, 0.1]} /></mesh>
          <mesh position={[0, 5.15, 0.62]} material={mats.champagne}><bevelBoxGeometry args={[11.4, 0.18, 0.12]} /></mesh>
          <Text position={[0, 5.7, 0.7]} font={fontUrl} fontSize={0.7} letterSpacing={0.4} anchorX="center" anchorY="middle">
            {COPY.city.pavilion[0]}
            <meshBasicMaterial color="#f6e4b8" toneMapped={false} />
          </Text>
        </group>
      ))}
    </group>
  )
}

function Pods() {
  const ref = useRef()
  const pods = useMemo(() => {
    const r = rng(77)
    return Array.from({ length: 14 }, (_, i) => ({
      x: [-23.6, -20.4, 20.4, 23.6][i % 4], dir: i % 4 < 2 ? 1 : -1, z: -60 + r() * 86, sp: 4 + r() * 3,
    }))
  }, [])
  useFrame((_, dt) => {
    const o = new THREE.Object3D()
    pods.forEach((p, i) => {
      p.z += p.dir * p.sp * Math.min(dt, 0.05)
      if (p.z > 27) p.z = -63
      if (p.z < -63) p.z = 27
      o.position.set(p.x, 0.5, p.z)
      o.rotation.set(0, p.dir > 0 ? 0 : Math.PI, 0)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    })
    ref.current.instanceMatrix.needsUpdate = true
  })
  const geo = useMemo(() => new THREE.SphereGeometry(1, 20, 12).scale(0.9, 0.5, 2.1), [])
  return (
    <instancedMesh ref={ref} args={[geo, undefined, pods.length]} frustumCulled={false}>
      <meshStandardMaterial color="#f1ece2" roughness={0.25} metalness={0.4} emissive="#ffb877" emissiveIntensity={0.25} />
    </instancedMesh>
  )
}

// ---------- the city ----------

const CROWD_AREA = { x: [-20, 20], z: [-8, 22] } // lanes for the walkers
const GROUPS = [
  { at: [-4, 12.5], face: [-4, 8], n: 5, r: 1.3 }, // queue at the mirror
  { at: [-11, 8.5], face: [-12, 4], n: 5, r: 1.3 }, // reading the score board
  { at: [6.2, 11], face: [6.8, 7], n: 5, r: 1.3 }, // profile trends
  { at: [2.3, 11.5], face: [2.3, 8], n: 4, r: 1.2 }, // upgrade screen
  { at: [0, -8], face: [0, -15], n: 8, r: 1.6 }, // pavilion entrance
]
// scene 02: two NPCs at each of the first two mirrors, the rest watching boards and queuing at the clinic
const MIRROR_GROUPS = [
  { at: [-6.6, 9.4], face: [-7, 7], n: 2, r: 0.8 }, // at the comparison mirror
  { at: [0.2, 9.4], face: [0, 7], n: 2, r: 0.8 }, // checking their score
  { at: [-11, 10], face: [-12, 12.5], n: 3, r: 1.1 }, // reading the trends board
  { at: [11.5, 10], face: [12, 12.5], n: 3, r: 1.1 }, // reading the rankings
  { at: [0, -8], face: [0, -15], n: 5, r: 1.5 },
]
// scene 01: a few people share the platform, the rest are on the plaza below (26 in all)
const PLATFORM_GROUPS = [
  { at: [-7, 30.5], face: [-7, 12], n: 3, r: 1.2, y: 7 },
  { at: [6.5, 33.5], face: [6.5, 12], n: 2, r: 1.0, y: 7 },
  { at: [-11, 8.5], face: [-12, 4], n: 5, r: 1.3 }, // reading the score board
  { at: [0, -8], face: [0, -15], n: 8, r: 1.6 }, // pavilion entrance
  { at: [-10, -8], face: [-10, -12], n: 3, r: 1.1 }, // faces on offer
]

// the night skyline on its own (sky, ground, towers, terraces, monorail, bridges): the view from the apartment windows
export function Skyline() {
  return (
    <group>
      <Sky />
      <Ground />
      <Towers />
      <Terraces />
      <Monorail />
      <Bridges />
    </group>
  )
}

export default function City({ variant, scanPhase = 'idle', onScan }) {
  const drift = variant === 'drift'
  const platform = variant === 'platform'
  return (
    <group>
      <Sky cool={drift} />
      <Ground />
      <Towers cool={drift} />
      <Terraces />
      <Monorail />
      <Bridges />
      <Frontages />
      <Tram />
      <Pods />
      <Platform />
      <Pavilion />

      {/* billboards flush on the front faces of the hero towers, so they face the platform square-on */}
      <Billboard position={[34, 26, -22.9]} w={13} h={7.4} identical={drift} seed={31}
        text={drift ? COPY.drift.ad : COPY.city.billboards[0]} />
      <Billboard position={[-34, 26, -22.9]} w={13} h={7.4} identical={drift} seed={32}
        text={drift ? COPY.drift.ad : COPY.city.billboards[1]} />
      <Billboard position={[34, 58, -22.9]} w={7.5} h={11} identical={drift} seed={33} />
      <Billboard position={[-34, 58, -22.9]} w={7.5} h={11} identical={drift} seed={34} />

      <Displays variant={variant} />
      {variant === 'mirror' && (
        <group>
          <Mirror position={[-7, 0, 7]} rotY={0.22} kind="compare" />
          <Mirror position={[0, 0, 7]} rotY={0} kind="score" />
          <Mirror position={[7, 0, 7]} rotY={0} kind="free" scanPhase={scanPhase} onScan={onScan} />
          <HoloBoard position={[-12.5, 0, 14]} rotY={0.55} kind="trends" />
          <HoloBoard position={[12.5, 0, 14]} rotY={-0.55} kind="rankings" />
          <HoloBoard position={[-14, 0, 1]} rotY={0.9} kind="rankings" />
          <HoloBoard position={[14, 0, 1]} rotY={-0.9} kind="trends" />
          <ClinicDoor />
        </group>
      )}
      <Lamps />
      {drift && <Hatch />}
      <FaceStudio />
      {drift && <Mirror position={[0, 0, 7]} rotY={0} kind="outdated" />}
      {drift && (
        <Suspense fallback={null}>
          {/* the one person who has not updated, at the mirror */}
          <Avatar model="crowd_female_02" clip="idle" offset={2} facePreset="lapsed" skin="natural" position={[0, 0, 9.3]} rotation={[0, Math.PI, 0]} />
        </Suspense>
      )}
      {variant === 'mirror' && <LiveFace at={[7, 7]} skin={scanPhase === 'idle' ? 'natural' : 'porcelain'} />}

      <Crowd
        groups={platform ? PLATFORM_GROUPS : variant === 'mirror' ? MIRROR_GROUPS : GROUPS}
        walkers={platform ? 5 : variant === 'mirror' ? 8 : 2}
        area={CROWD_AREA}
        similarity={drift ? 1 : platform ? 0.85 : variant === 'mirror' ? 0.7 : 0.55}
        seed={drift ? 5 : 3}
      />
      <ServiceRobot position={[3, 0, 15]} range={3} phase={0} />
      <ServiceRobot position={[-9, 0, -2]} range={2.5} phase={2} />
      <ServiceRobot position={[14, 0, -5]} range={3} phase={4} />
    </group>
  )
}
