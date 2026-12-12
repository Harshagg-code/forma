import { useMemo } from 'react'
import * as THREE from 'three'

// A plaster face cast: the front of a head with brow, nose, cheeks, lips and chin pressed in, eye hollows and a rough edge.
// Natural size ~0.2 wide x 0.27 tall, facing +z, origin at the middle of the face. `tone` tints the plaster.
export default function FaceCast({ tone = '#e6dfd0', ...props }) {
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: tone, roughness: 0.92, metalness: 0 }), [tone])
  const dark = useMemo(() => new THREE.MeshStandardMaterial({ color: '#8f8574', roughness: 1 }), [])
  return (
    <group {...props}>
      <mesh scale={[0.1, 0.135, 0.085]} material={mat}><sphereGeometry args={[1, 40, 32, Math.PI / 2 - 1.15, 2.3, 0.25, 2.3]} /></mesh>
      {/* brow ridge, nose, cheeks, lips, chin */}
      <mesh position={[0, 0.036, 0.062]} scale={[0.085, 0.014, 0.022]} material={mat}><sphereGeometry args={[1, 20, 12]} /></mesh>
      <mesh position={[0, -0.005, 0.078]} scale={[0.016, 0.04, 0.026]} rotation={[0.18, 0, 0]} material={mat}><sphereGeometry args={[1, 20, 14]} /></mesh>
      <mesh position={[0, -0.04, 0.082]} scale={[0.026, 0.014, 0.018]} material={mat}><sphereGeometry args={[1, 16, 12]} /></mesh>
      {[-1, 1].map((s) => (
        <group key={s}>
          <mesh position={[s * 0.056, -0.02, 0.05]} scale={[0.032, 0.03, 0.024]} material={mat}><sphereGeometry args={[1, 16, 12]} /></mesh>
          <mesh position={[s * 0.04, 0.02, 0.07]} scale={[0.026, 0.013, 0.012]} material={dark}><sphereGeometry args={[1, 14, 10]} /></mesh>
        </group>
      ))}
      <mesh position={[0, -0.066, 0.074]} scale={[0.026, 0.008, 0.012]} material={mat}><sphereGeometry args={[1, 14, 10]} /></mesh>
      <mesh position={[0, -0.074, 0.073]} scale={[0.022, 0.008, 0.012]} material={dark}><sphereGeometry args={[1, 14, 10]} /></mesh>
      <mesh position={[0, -0.098, 0.062]} scale={[0.03, 0.02, 0.022]} material={mat}><sphereGeometry args={[1, 16, 12]} /></mesh>
    </group>
  )
}
