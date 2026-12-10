import { mats } from './materials.js'

const PI = Math.PI

// Preview Mask: a porcelain face shell with eye apertures and a champagne guide line.
// Natural size ~0.85 wide x 1.1 tall; pass `scale` for teasers.
export default function PreviewMask(props) {
  return (
    <group {...props}>
      <group rotation={[0.08, 0, 0]}>
        <mesh scale={[0.42, 0.56, 0.3]} material={mats.porcelainShell}>
          <sphereGeometry args={[1, 64, 48, PI / 2 - 1.0, 2.0, 0.45, 2.0]} />
        </mesh>
        {/* eye apertures */}
        {[-0.16, 0.16].map((x) => (
          <mesh key={x} position={[x, 0.14, 0.268]} scale={[0.075, 0.028, 0.02]} material={mats.charcoal}>
            <sphereGeometry args={[1, 24, 16]} />
          </mesh>
        ))}
        {/* champagne centre guide line */}
        <group rotation={[0, -PI / 2, 0]} scale={[0.3 * 1.015, 0.56 * 1.015, 1]}>
          <mesh rotation={[0, 0, PI / 2 - 2.45]} material={mats.champagne}>
            <torusGeometry args={[1, 0.012, 8, 96, 2.0]} />
          </mesh>
        </group>
        {/* chrome brow edge */}
        <mesh position={[0, 0.4, 0.0]} rotation={[0.35, 0, 0]} scale={[1, 1, 0.74]} material={mats.chrome}>
          <torusGeometry args={[0.2, 0.008, 8, 64, PI]} />
        </mesh>
      </group>
    </group>
  )
}
