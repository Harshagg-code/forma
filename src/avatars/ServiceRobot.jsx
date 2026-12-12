import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { mats } from '../products/materials.js'

// Automated service robot: slender pearl body, chrome neck ring, champagne light band. Drifts slowly.
export default function ServiceRobot({ position = [0, 0, 0], range = 2, speed = 0.15, phase = 0 }) {
  const ref = useRef()
  useFrame(({ clock }) => {
    const t = clock.elapsedTime * speed + phase
    ref.current.position.x = position[0] + Math.sin(t) * range
    ref.current.rotation.y = Math.cos(t) > 0 ? Math.PI / 2 : -Math.PI / 2
  })
  return (
    <group ref={ref} position={position}>
      <mesh position={[0, 0.9, 0]} material={mats.porcelain}>
        <capsuleGeometry args={[0.26, 1.0, 8, 20]} />
      </mesh>
      <mesh position={[0, 1.55, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.chrome}>
        <torusGeometry args={[0.2, 0.025, 10, 32]} />
      </mesh>
      <mesh position={[0, 1.75, 0]} material={mats.porcelain}>
        <sphereGeometry args={[0.17, 20, 14]} />
      </mesh>
      <mesh position={[0, 1.76, 0.12]} material={mats.champagne} scale={[1, 0.25, 0.4]}>
        <sphereGeometry args={[0.1, 14, 8]} />
      </mesh>
      <mesh position={[0, 0.9, 0]} rotation={[Math.PI / 2, 0, 0]} material={mats.champagne}>
        <torusGeometry args={[0.265, 0.01, 8, 40]} />
      </mesh>
    </group>
  )
}
