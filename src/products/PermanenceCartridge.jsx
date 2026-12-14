import { mats } from './materials.js'
import '../environments/finish.jsx'

const PI = Math.PI

// Permanence Cartridge: porcelain capsule, chrome cap, glowing champagne window, silver nozzle.
// Natural height ~1.2; origin at the nozzle tip.
export default function PermanenceCartridge(props) {
  return (
    <group {...props}>
      <mesh position={[0, 0.11, 0]} rotation={[PI, 0, 0]} material={mats.silver}>
        <coneGeometry args={[0.06, 0.22, 32]} />
      </mesh>
      <mesh position={[0, 0.665, 0]} material={mats.porcelain}>
        <capsuleGeometry args={[0.17, 0.55, 12, 36]} />
      </mesh>
      <mesh position={[0, 0.6, 0]} material={mats.champagne}>
        <bevelCylinderGeometry args={[0.174, 0.174, 0.05, 48]} />
      </mesh>
      <mesh position={[0, 0.98, 0]} rotation={[PI / 2, 0, 0]} material={mats.chrome}>
        <torusGeometry args={[0.165, 0.02, 16, 48]} />
      </mesh>
      <mesh position={[0, 1.13, 0]} material={mats.chrome}>
        <bevelCylinderGeometry args={[0.1, 0.13, 0.13, 40]} />
      </mesh>
    </group>
  )
}
