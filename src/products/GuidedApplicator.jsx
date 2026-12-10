import { mats } from './materials.js'

const PI = Math.PI

// Guided Applicator: brushed-silver handle with a porcelain halo head and a champagne light.
// Natural height ~1.3; origin at the handle's base.
export default function GuidedApplicator(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.41, 0]} material={mats.silver}>
        <capsuleGeometry args={[0.06, 0.7, 10, 32]} />
      </mesh>
      <mesh position={[0, 0.78, 0]} rotation={[PI / 2, 0, 0]} material={mats.chrome}>
        <torusGeometry args={[0.066, 0.015, 12, 40]} />
      </mesh>
      <mesh position={[0, 0.9, 0]} material={mats.chrome}>
        <capsuleGeometry args={[0.028, 0.1, 8, 20]} />
      </mesh>
      <group position={[0, 1.1, 0]}>
        <mesh rotation={[0, 0, -0.3 * PI]} material={mats.porcelain}>
          <torusGeometry args={[0.2, 0.03, 20, 64, 1.6 * PI]} />
        </mesh>
        <mesh material={mats.champagne}>
          <sphereGeometry args={[0.035, 24, 16]} />
        </mesh>
      </group>
    </group>
  )
}
