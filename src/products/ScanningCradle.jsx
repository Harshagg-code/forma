import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { lathe, mats } from './materials.js'

const PI = Math.PI
const HALO_R = 0.88
const HALO_Y = 1.88
const HALO_Z = -0.1

// Facial Scanning Cradle. ~3 units tall; the head sits at the centre of the halo.
// `boost` is an optional ref (0..1) that brightens the glowing rings, e.g. while scanning.
export default function ScanningCradle({ boost, ...props }) {
  const base = useMemo(
    () => lathe([[0, 0], [1.05, 0], [1.08, 0.05], [1.08, 0.12], [0.95, 0.2], [0.6, 0.3], [0.34, 0.55], [0.28, 0.9], [0.3, 1.2], [0, 1.2]]),
    [],
  )
  // own copy so the pulse doesn't touch the shared champagne material
  const glow = useMemo(() => mats.champagne.clone(), [])

  useFrame(({ clock }) => {
    const p = (Math.sin(clock.elapsedTime * 1.1) + 1) / 2
    glow.emissiveIntensity = 1.1 + 2.4 * p + 3.5 * (boost?.current ?? 0)
  })

  return (
    <group {...props}>
      {/* porcelain base + column */}
      <mesh geometry={base} material={mats.porcelain} />
      {/* chrome inlay and glowing ring in the foot */}
      <mesh position={[0, 0.2, 0]} rotation={[PI / 2, 0, 0]} material={mats.chrome}>
        <torusGeometry args={[0.95, 0.014, 12, 128]} />
      </mesh>
      <mesh position={[0, 0.13, 0]} rotation={[PI / 2, 0, 0]} material={glow}>
        <torusGeometry args={[1.0, 0.011, 12, 128]} />
      </mesh>

      {/* soft concave chin / head rest */}
      <group position={[0, 1.66, 0.08]} scale={[1, 1, 0.85]}>
        <mesh material={mats.porcelainShell}>
          <sphereGeometry args={[0.46, 48, 24, 0, PI * 2, PI - 1.05, 1.05]} />
        </mesh>
        <mesh position={[0, -0.46 * Math.cos(1.05), 0]} rotation={[PI / 2, 0, 0]} material={mats.chrome}>
          <torusGeometry args={[0.46 * Math.sin(1.05), 0.012, 12, 96]} />
        </mesh>
      </group>

      {/* chrome halo arc, open at the bottom where it meets the column */}
      <group position={[0, HALO_Y, HALO_Z]}>
        <mesh rotation={[0, 0, -0.375 * PI]} material={mats.chrome}>
          <torusGeometry args={[HALO_R, 0.032, 24, 160, 1.75 * PI]} />
        </mesh>
        {/* slowly pulsing champagne ring, just inside the halo */}
        <mesh material={glow}>
          <torusGeometry args={[HALO_R - 0.14, 0.01, 12, 160]} />
        </mesh>
      </group>
    </group>
  )
}

// The cradle's sensor ring on its own: a chrome hoop with a pulsing champagne ring inside, circling the head
// about the vertical axis. radius is the hoop radius; speed in rad/s; boost is an optional ref (0..1) that
// speeds it up and brightens the glow (scene 03 scan).
export function ScanRing({ radius = 0.36, speed = 0.5, boost, ...props }) {
  const spin = useRef()
  const glow = useMemo(() => mats.champagne.clone(), [])
  useFrame(({ clock }, dt) => {
    const b = boost?.current ?? 0
    spin.current.rotation.y += dt * (speed + 2.2 * b)
    glow.emissiveIntensity = 1.4 + 1.2 * Math.sin(clock.elapsedTime * 1.4) + 3.5 * b
  })
  return (
    <group {...props}>
      <group ref={spin}>
        <mesh material={mats.chrome}><torusGeometry args={[radius, 0.012, 16, 96]} /></mesh>
        <mesh material={glow}><torusGeometry args={[radius - 0.035, 0.005, 10, 96]} /></mesh>
      </group>
    </group>
  )
}
