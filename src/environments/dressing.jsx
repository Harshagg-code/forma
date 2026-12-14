// Set dressing and grounding: contact shadows under furniture and people, the CC0 props, and a few soft furnishings.
// Everything here is decoration: none of it is in the walk obstacles, so it stands on furniture, on walls, or in the
// margin between the walk bounds and the walls.
import { Suspense, useMemo } from 'react'
import { useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { canvasTexture, rng } from './canvasTextures.js'
import { surface } from './surfaces.js'
import './finish.jsx'

// ---------- contact shadows: a soft dark footprint just above the floor ----------

const shadowMats = new Map()
function shadowMaterial(round, opacity) {
  const key = `${round}${opacity}`
  if (!shadowMats.has(key)) {
    const alphaMap = canvasTexture(128, 128, (g, W, H) => {
      g.fillStyle = '#000'; g.fillRect(0, 0, W, H)
      if (round) {
        const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2)
        gr.addColorStop(0, '#fff'); gr.addColorStop(0.45, '#b0b0b0'); gr.addColorStop(1, '#000')
        g.fillStyle = gr; g.fillRect(0, 0, W, H)
      } else {
        g.filter = 'blur(12px)'; g.fillStyle = '#fff'; g.fillRect(22, 22, W - 44, H - 44)
      }
    }, { srgb: false })
    shadowMats.set(key, new THREE.MeshBasicMaterial({ color: '#160f0a', alphaMap, transparent: true, opacity, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 }))
  }
  return shadowMats.get(key)
}
const QUAD = new THREE.PlaneGeometry(1, 1)
// `size` is the footprint of the thing casting it ([w, d]); the soft edge is added around it
export function Shadow({ size, position = [0, 0, 0], rotY = 0, opacity = 0.5, round = false }) {
  const spread = round ? 1.7 : 1.4
  return (
    <group position={[position[0], position[1] + 0.008, position[2]]} rotation={[0, rotY, 0]}>
      <mesh geometry={QUAD} material={shadowMaterial(round, opacity)} rotation={[-Math.PI / 2, 0, 0]} scale={[size[0] * spread, size[1] * spread, 1]} renderOrder={1} />
    </group>
  )
}

// ---------- props (public/models/props) ----------

const url = (name) => `${import.meta.env.BASE_URL}models/props/${name}.glb`
function Model({ name, ...props }) {
  const { scene } = useGLTF(url(name))
  const copy = useMemo(() => scene.clone(true), [scene])
  return <primitive object={copy} {...props} />
}
export const Prop = (props) => <Suspense fallback={null}><Model {...props} /></Suspense>

// a slim stone plinth with something on it, for empty stretches of wall
export function Plinth({ position, h = 0.8, r = 0.17, children }) {
  return (
    <group position={position}>
      <Shadow size={[r * 2.4, r * 2.4]} round opacity={0.45} />
      <mesh position={[0, h / 2, 0]} material={surface('marble', { color: '#d9d1c2', roughness: 0.5 })}><bevelCylinderGeometry args={[r, r, h, 32]} /></mesh>
      <group position={[0, h, 0]}>{children}</group>
    </group>
  )
}

export function Books({ position, rotY = 0, seed = 1, n = 3 }) {
  const books = useMemo(() => {
    const r = rng(seed)
    const tones = ['#d8cdb8', '#8f8172', '#3f3934', '#b79b6e', '#e7e0d2', '#6f5a48']
    let y = 0
    return Array.from({ length: n }, () => {
      const h = 0.028 + r() * 0.02
      const b = { h, y: y + h / 2, w: 0.24 + r() * 0.08, d: 0.17 + r() * 0.05, a: (r() - 0.5) * 0.35, c: tones[Math.floor(r() * tones.length)] }
      y += h
      return b
    })
  }, [seed, n])
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      {books.map((b, i) => (
        <mesh key={i} position={[0, b.y, 0]} rotation={[0, b.a, 0]}><bevelBoxGeometry args={[b.w, b.h, b.d]} /><meshStandardMaterial color={b.c} roughness={0.85} /></mesh>
      ))}
    </group>
  )
}

// sheer linen curtain hanging from the top of the group: soft vertical folds, light passes through
export function Curtain({ position, rotY = 0, w = 1, h = 3, color = '#efe6d4', seed = 2 }) {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, h, 80, 8)
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), hang = 0.6 + 0.4 * (0.5 - p.getY(i) / h) // folds open a little towards the floor
      p.setZ(i, (Math.sin(x * 34 + seed) * 0.035 + Math.sin(x * 13 + seed * 2) * 0.018) * hang)
    }
    g.computeVertexNormals()
    return g
  }, [w, h, seed])
  return (
    <group position={position} rotation={[0, rotY, 0]}>
      <mesh geometry={geo} position={[0, -h / 2, 0]}>
        <meshStandardMaterial color={color} roughness={1} transparent opacity={0.5} side={THREE.DoubleSide} depthWrite={false} emissive={color} emissiveIntensity={0.05} />
      </mesh>
      <mesh rotation={[0, 0, Math.PI / 2]}><cylinderGeometry args={[0.014, 0.014, w + 0.12, 10]} /><meshStandardMaterial color="#c9a96e" metalness={1} roughness={0.3} /></mesh>
    </group>
  )
}

export function Rug({ position, size, round = false, color = '#a69c8e' }) {
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, 0]} material={surface('linen', { color, roughness: 1, tile: 0.7 })}>
      {round ? <circleGeometry args={[size, 64]} /> : <planeGeometry args={size} />}
    </mesh>
  )
}

// a framed abstract in the palette, facing +z
export function Art({ position, rotation, w, h, seed }) {
  const tex = useMemo(() => canvasTexture(256, Math.round((256 * h) / w), (g, W, H) => {
    const r = rng(seed)
    g.fillStyle = '#e9e1d3'; g.fillRect(0, 0, W, H)
    for (let i = 0; i < 4; i++) { g.fillStyle = `rgba(${90 + r() * 110},${70 + r() * 60},${50 + r() * 40},${0.4 + r() * 0.4})`; g.beginPath(); g.ellipse(r() * W, r() * H, 30 + r() * 80, 20 + r() * 70, r() * 3, 0, Math.PI * 2); g.fill() }
  }), [w, h, seed])
  return (
    <group position={position} rotation={rotation}>
      <mesh material={surface('brushed', { color: '#c9a96e', metalness: 1, roughness: 0.3 })}><bevelBoxGeometry args={[w + 0.06, h + 0.06, 0.03]} /></mesh>
      <mesh position={[0, 0, 0.02]}><planeGeometry args={[w, h]} /><meshStandardMaterial map={tex} roughness={0.9} /></mesh>
    </group>
  )
}
