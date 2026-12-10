import { useMemo } from 'react'
import { lathe, mats } from '../products/materials.js'

const PI = Math.PI

// Temporary sculptural porcelain bust. The real face arrives in stage 4.
// Natural height ~1.5; origin at the base of the neck.
export default function PlaceholderBust(props) {
  const neck = useMemo(() => lathe([[0, 0], [0.2, 0], [0.17, 0.3], [0.22, 0.46], [0, 0.46]], 48), [])
  return (
    <group {...props}>
      <mesh geometry={neck} material={mats.porcelain} />
      <mesh position={[0, 0.3, 0]} rotation={[PI / 2, 0, 0]} material={mats.chrome}>
        <torusGeometry args={[0.2, 0.022, 16, 64]} />
      </mesh>
      <group position={[0, 0.98, 0]}>
        <mesh scale={[0.42, 0.55, 0.38]} material={mats.porcelain}>
          <sphereGeometry args={[1, 64, 48]} />
        </mesh>
        <mesh position={[0, -0.03, 0.36]} rotation={[0.12, 0, 0]} material={mats.porcelain}>
          <capsuleGeometry args={[0.04, 0.22, 8, 20]} />
        </mesh>
        <mesh rotation={[0, PI / 2, 0]} scale={[0.38 * 1.02, 0.55 * 1.02, 1]} material={mats.champagne}>
          <torusGeometry args={[1, 0.011, 10, 96]} />
        </mesh>
      </group>
    </group>
  )
}
