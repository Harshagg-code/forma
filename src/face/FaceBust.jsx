import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import { COLORS, mats } from '../products/materials.js'

const PI = Math.PI

// Placeholder look per design option; the real faces come in stage 4.
const VARIANTS = {
  original: { color: '#e9e3d6', rough: 0.62, clearcoat: 0, sheen: 0, seam: 0, scale: [1, 1, 1] },
  refined: { color: '#f2eee6', rough: 0.32, clearcoat: 0.5, sheen: 0, seam: 0.35, scale: [0.98, 1.0, 0.97] },
  elevated: { color: '#f6f2ea', rough: 0.18, clearcoat: 1, sheen: 0.5, seam: 0.7, scale: [0.95, 1.05, 0.94] },
  signature: { color: '#fbf8f1', rough: 0.08, clearcoat: 1, sheen: 1, seam: 1, scale: [0.92, 1.09, 0.92] },
}
const INITIAL_SCALE = VARIANTS.original.scale

// Porcelain head resting in the cradle. Origin at the head centre; face looks toward +z.
// Base radii: x 0.42, y 0.55, z 0.38.
export default function FaceBust({ variant = 'original', ...props }) {
  const body = useRef()
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({
      color: VARIANTS.original.color, roughness: VARIANTS.original.rough, clearcoat: 0, clearcoatRoughness: 0.12,
      sheen: 0, sheenColor: new THREE.Color(COLORS.champagne), sheenRoughness: 0.35,
    }),
    [],
  )
  const seam = useMemo(() => {
    const m = mats.champagne.clone()
    m.transparent = true
    m.opacity = 0
    return m
  }, [])
  const tint = useMemo(() => new THREE.Color(), [])

  useFrame((_, dt) => {
    const v = VARIANTS[variant]
    const k = 1 - Math.exp(-dt * 4)
    mat.roughness += (v.rough - mat.roughness) * k
    mat.clearcoat += (v.clearcoat - mat.clearcoat) * k
    mat.sheen += (v.sheen - mat.sheen) * k
    mat.color.lerp(tint.set(v.color), k)
    seam.opacity += (v.seam - seam.opacity) * k
    seam.emissiveIntensity = 0.8 + 2.4 * v.seam
    const s = body.current.scale
    s.x += (v.scale[0] - s.x) * k
    s.y += (v.scale[1] - s.y) * k
    s.z += (v.scale[2] - s.z) * k
  })

  return (
    <group {...props}>
      <group ref={body} scale={INITIAL_SCALE}>
        <mesh scale={[0.42, 0.55, 0.38]} material={mat} castShadow>
          <sphereGeometry args={[1, 64, 48]} />
        </mesh>
        {/* nose */}
        <mesh position={[0, -0.04, 0.36]} rotation={[0.15, 0, 0]} material={mat}>
          <capsuleGeometry args={[0.04, 0.2, 8, 16]} />
        </mesh>
        {/* eye hollows */}
        {[-0.15, 0.15].map((x) => (
          <mesh key={x} position={[x, 0.12, 0.337]} rotation={[0, 0, x * 0.5]} scale={[0.07, 0.026, 0.02]}>
            <sphereGeometry args={[1, 24, 16]} />
            <meshStandardMaterial color="#cdc4b5" roughness={0.8} />
          </mesh>
        ))}
        {/* lips */}
        <mesh position={[0, -0.26, 0.332]} rotation={[0, 0, PI / 2]}>
          <capsuleGeometry args={[0.02, 0.12, 6, 12]} />
          <meshStandardMaterial color="#d6c3b5" roughness={0.6} />
        </mesh>
        {/* champagne seam down the centre line */}
        <mesh rotation={[0, PI / 2, 0]} scale={[0.38 * 1.015, 0.55 * 1.015, 1]} material={seam}>
          <torusGeometry args={[1, 0.008, 8, 96]} />
        </mesh>
      </group>
    </group>
  )
}
