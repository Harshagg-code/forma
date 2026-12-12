import { useLayoutEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COPY } from '../content/copy.js'
import { lathe, mats } from '../products/materials.js'
import Crowd from '../avatars/Crowd.jsx'
import ServiceRobot from '../avatars/ServiceRobot.jsx'
import { canvasTexture, facesTexture, mirrorTexture, rng, stoneTexture, verticalGradient, windowTexture } from './canvasTextures.js'

// The optimised city at dusk. variant: 'platform' (scene 01) | 'mirror' (scene 02) | 'drift' (scene 08).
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

function Towers({ cool }) {
  const refs = useRef([])
  const { data, mats: towerMats, geos } = useMemo(() => {
    const r = rng(11)
    const data = TOWER_CLASSES.map(() => [])
    HEROES.forEach((h) => data[h.c].push({ x: h.x, z: h.z, w: HERO_W, d: HERO_W }))
    let tries = 0
    let count = 0
    while (count < 100 && tries++ < 3000) {
      const edge = r() < 0.7
      const x = edge ? (r() < 0.5 ? -1 : 1) * (40 + r() * 75) : (r() - 0.5) * 160
      const z = edge ? 36 - r() * 185 : -72 - r() * 90
      if (Math.abs(x) < 40 && z > -68) continue // keep the plaza clear
      if (z > -5 && Math.abs(x) < 80) continue // and the sides of the viewing platform open
      const w = 9 + r() * 9
      const d = 9 + r() * 9
      if (HEROES.some((h) => Math.abs(x - h.x) < HERO_W / 2 + w / 2 + 3 && Math.abs(z - h.z) < HERO_W / 2 + d / 2 + 3)) continue
      const c = r() < 0.35 ? 1 : r() < 0.5 ? 0 : r() < 0.6 ? 2 : 3
      data[c].push({ x, z, w, d })
      count++
    }
    const mats = TOWER_CLASSES.map((cl, i) => {
      const tex = windowTexture(40 + i, { cool })
      tex.repeat.set(1.5, cl.rows / 24)
      return new THREE.MeshStandardMaterial({
        color: cool ? '#8e969e' : '#6f7c89', metalness: 0.7, roughness: 0.34,
        emissive: '#ffffff', emissiveMap: tex, emissiveIntensity: cool ? 0.35 : 0.95,
      })
    })
    const geos = TOWER_CLASSES.map((cl) => new THREE.BoxGeometry(1, cl.h, 1))
    return { data, mats, geos }
  }, [cool])

  useLayoutEffect(() => {
    const o = new THREE.Object3D()
    data.forEach((list, ci) => {
      const m = refs.current[ci]
      list.forEach((t, i) => {
        o.position.set(t.x, TOWER_CLASSES[ci].h / 2, t.z)
        o.scale.set(t.w, 1, t.d)
        o.updateMatrix()
        m.setMatrixAt(i, o.matrix)
      })
      m.instanceMatrix.needsUpdate = true
    })
  }, [data])

  return (
    <group>
      {data.map((list, ci) => (
        <instancedMesh key={ci} ref={(el) => { refs.current[ci] = el }} args={[geos[ci], towerMats[ci], list.length]} frustumCulled={false} />
      ))}
    </group>
  )
}

function Sky({ cool }) {
  const tex = useMemo(
    () => verticalGradient(cool
      ? [[0, '#9aa1a8'], [0.4, '#c3c8cc'], [0.5, '#d9dcdd'], [0.52, '#b9bdc0'], [1, '#7c8186']]
      : [[0, '#a7a3ae'], [0.36, '#d6bfa9'], [0.47, '#f5cf9f'], [0.5, '#f8d6a8'], [0.52, '#e3c29a'], [1, '#8a7a6b']]),
    [cool],
  )
  const sun = useMemo(
    () => canvasTexture(256, 256, (g, W) => {
      const gr = g.createRadialGradient(W / 2, W / 2, 0, W / 2, W / 2, W / 2)
      gr.addColorStop(0, 'rgba(255,226,170,0.95)'); gr.addColorStop(0.25, 'rgba(255,190,120,0.35)'); gr.addColorStop(1, 'rgba(255,170,90,0)')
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
      {!cool && (
        <mesh position={[-300, 55, -230]} rotation={[0, Math.atan2(300, 230), 0]} renderOrder={-1}>
          <planeGeometry args={[260, 260]} />
          <meshBasicMaterial map={sun} transparent blending={THREE.AdditiveBlending} depthWrite={false} fog={false} toneMapped={false} />
        </mesh>
      )}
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
        <meshStandardMaterial map={stone} roughness={0.32} metalness={0.1} />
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

function Platform() {
  const glass = useMemo(() => new THREE.MeshStandardMaterial({ color: '#dfe6ea', metalness: 0.5, roughness: 0.05, transparent: true, opacity: 0.28 }), [])
  return (
    <group position={[0, 0, 32]}>
      <mesh position={[0, 6.7, 0]} material={mats.porcelain}>
        <boxGeometry args={[24, 0.6, 12]} />
      </mesh>
      <mesh position={[0, 7.01, -1.5]} rotation={[-Math.PI / 2, 0, 0]} material={mats.charcoalSoft}>
        <planeGeometry args={[23.6, 8.8]} />
      </mesh>
      <mesh position={[0, 6.35, 0]} material={mats.champagne}>
        <boxGeometry args={[24.2, 0.06, 12.2]} />
      </mesh>
      {[[-11, -5], [11, -5], [-11, 5], [11, 5]].map(([x, z]) => (
        <mesh key={`${x}${z}`} position={[x, 3.2, z]} material={mats.porcelain}>
          <cylinderGeometry args={[0.55, 0.7, 6.4, 20]} />
        </mesh>
      ))}
      {/* glass railing on the front and sides, chrome rail on top */}
      <mesh position={[0, 7.55, -5.95]} material={glass}><boxGeometry args={[24, 1.1, 0.05]} /></mesh>
      <mesh position={[0, 8.12, -5.95]} rotation={[0, 0, Math.PI / 2]} material={mats.chrome}><cylinderGeometry args={[0.04, 0.04, 24, 12]} /></mesh>
      {[-12, 12].map((x) => (
        <group key={x}>
          <mesh position={[x, 7.55, 0]} material={glass}><boxGeometry args={[0.05, 1.1, 12]} /></mesh>
          <mesh position={[x, 8.12, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}><cylinderGeometry args={[0.04, 0.04, 12, 12]} /></mesh>
        </group>
      ))}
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

function Billboard({ position, rotation, w = 14, h = 8, text, identical, seed }) {
  const faces = useMemo(() => facesTexture(5, { identical, seed }), [identical, seed])
  return (
    <Screen position={position} rotation={rotation} w={w} h={h}>
      <mesh position={[0, -h * 0.17, 0.01]}><planeGeometry args={[w, h * 0.66]} /><meshBasicMaterial map={faces} toneMapped={false} /></mesh>
      {text && <Line y={h * 0.33} size={h * 0.095} maxWidth={w * 0.9}>{text}</Line>}
    </Screen>
  )
}

function Displays({ variant }) {
  const drift = variant === 'drift'
  const mirror = useMemo(mirrorTexture, [])
  const trends = useMemo(() => facesTexture(3, { w: 768, h: 512, seed: 9, identical: drift }), [drift])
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
      <Billboard position={[-10, 3.2, -12]} rotation={[0, 0.2, 0]} w={3.6} h={4.4} identical={drift} seed={21} />
      <Billboard position={[10, 3.2, -12]} rotation={[0, -0.2, 0]} w={3.6} h={4.4} identical={drift} seed={22} />

      {variant !== 'platform' && (
        <group>
          {/* interactive mirror: natural face vs refined version */}
          <Screen position={[-4, 1.95, 8]} rotation={[0, 0.28, 0]} w={2.6} h={3.7} map={mirror}>
            {drift ? (
              <Line y={-1.35} size={0.17} maxWidth={2.3}>{COPY.drift.outdated}</Line>
            ) : (
              <>
                <Line y={-1.12} size={0.15} maxWidth={2.4}>{COPY.mirror.score}</Line>
                <Line y={-1.5} size={0.12} maxWidth={2.4} color="#d8cdb9">{COPY.mirror.verdict}</Line>
              </>
            )}
          </Screen>
          <Screen position={[2.3, 1.95, 8]} rotation={[0, 0.1, 0]} w={2.4} h={1.6}>
            <Line size={0.17} maxWidth={2.1}>{drift ? COPY.drift.ad : COPY.mirror.upgrade}</Line>
          </Screen>
          <Screen position={[6.8, 2.0, 7]} rotation={[0, -0.25, 0]} w={3.2} h={2.4} map={trends}>
            <Line y={1.02} size={0.13} maxWidth={3}>{COPY.mirror.trends}</Line>
          </Screen>
        </group>
      )}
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
      <mesh position={[0, 13, -44]} material={mats.porcelain}><boxGeometry args={[240, 0.8, 3.4]} /></mesh>
      {[-70, 0, 70].map((x) => (
        <mesh key={x} position={[x, 6.5, -44]} material={mats.porcelain}><cylinderGeometry args={[0.7, 0.9, 12.6, 16]} /></mesh>
      ))}
      <group ref={ref} position={[0, 14.7, -44]}>
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[i * 7.4, 0, 0]}>
            <mesh material={mats.porcelain}><boxGeometry args={[7, 2.2, 2.6]} /></mesh>
            <mesh position={[0, 0.2, 0]} material={mats.champagne}><boxGeometry args={[6.6, 0.55, 2.66]} /></mesh>
          </group>
        ))}
      </group>
    </group>
  )
}

function Bridges() {
  return (
    <group>
      {[-34, 34].map((x) => (
        <group key={x}>
          <mesh position={[x, 32, -44]} material={mats.porcelain}><boxGeometry args={[4.5, 2.4, 16]} /></mesh>
          <mesh position={[x, 30.7, -44]} material={mats.champagne}><boxGeometry args={[4.2, 0.12, 15.6]} /></mesh>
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

const GROUPS = [
  { at: [-4, 12.5], face: [-4, 8], n: 5, r: 1.3 }, // queue at the mirror
  { at: [-11, 8.5], face: [-12, 4], n: 5, r: 1.3 }, // reading the score board
  { at: [6.2, 11], face: [6.8, 7], n: 5, r: 1.3 }, // profile trends
  { at: [2.3, 11.5], face: [2.3, 8], n: 4, r: 1.2 }, // upgrade screen
  { at: [0, -8], face: [0, -15], n: 8, r: 1.6 }, // pavilion entrance
]

export default function City({ variant }) {
  const drift = variant === 'drift'
  return (
    <group>
      <Sky cool={drift} />
      <Ground />
      <Towers cool={drift} />
      <Bridges />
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

      <Crowd groups={GROUPS} walkers={70} area={{ x: [-20, 20], z: [-8, 22] }} similarity={drift ? 1 : variant === 'mirror' ? 0.7 : 0.55} seed={drift ? 5 : 3} />
      <ServiceRobot position={[3, 0, 15]} range={3} phase={0} />
      <ServiceRobot position={[-9, 0, -2]} range={2.5} phase={2} />
      <ServiceRobot position={[14, 0, -5]} range={3} phase={4} />
    </group>
  )
}
