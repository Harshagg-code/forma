import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer } from '@react-three/drei'

const CHAMPAGNE = '#e3c58a'

function Porcelain(props) {
  return <meshPhysicalMaterial color="#f5f1e9" roughness={0.3} clearcoat={1} clearcoatRoughness={0.15} {...props} />
}
function Chrome(props) {
  return <meshStandardMaterial color="#ececee" metalness={1} roughness={0.07} {...props} />
}

// Sculptural porcelain face-form: split by a glowing champagne seam, ringed in chrome.
function Sculpture() {
  return (
    <group>
      {/* head */}
      <mesh scale={[1, 1.3, 0.9]}>
        <sphereGeometry args={[1, 64, 64]} />
        <Porcelain />
      </mesh>
      {/* nose ridge */}
      <mesh position={[0, -0.05, 0.86]} rotation={[0.12, 0, 0]}>
        <capsuleGeometry args={[0.085, 0.5, 8, 24]} />
        <Porcelain />
      </mesh>
      {/* champagne seam running down the centre line */}
      <mesh rotation={[0, Math.PI / 2, 0]} scale={[0.9 * 1.02, 1.3 * 1.02, 1]}>
        <torusGeometry args={[1, 0.014, 12, 128]} />
        <meshStandardMaterial color={CHAMPAGNE} emissive={CHAMPAGNE} emissiveIntensity={3} />
      </mesh>
      {/* chrome orbit ring */}
      <mesh rotation={[Math.PI / 2.2, 0.35, 0]}>
        <torusGeometry args={[1.55, 0.026, 24, 160]} />
        <Chrome />
      </mesh>
    </group>
  )
}

export default function LandingScene() {
  const outer = useRef()
  const spin = useRef()
  const pointer = useRef({ x: 0, y: 0 })

  useEffect(() => {
    const onMove = (e) => {
      pointer.current.x = (e.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime
    spin.current.rotation.y += dt * 0.18
    // gentle float
    outer.current.position.y = 0.2 + Math.sin(t * 0.8) * 0.07
    // mouse parallax (eased)
    const k = 1 - Math.exp(-dt * 3)
    outer.current.rotation.x += (pointer.current.y * 0.12 - outer.current.rotation.x) * k
    outer.current.rotation.z += (-pointer.current.x * 0.05 - outer.current.rotation.z) * k
    outer.current.position.x += (pointer.current.x * 0.18 - outer.current.position.x) * k
  })

  return (
    <>
      <hemisphereLight args={['#fffaf0', '#b9ae9c', 0.35]} />
      <directionalLight position={[3, 4, 5]} intensity={1.7} color="#fff6e8" />
      <directionalLight position={[-4, 2, -3]} intensity={2.6} color="#f0cf96" />
      {/* local, generated environment so chrome has something to reflect; no remote HDR */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#a89f90']} />
        <Lightformer form="rect" intensity={2.5} position={[0, 4, 3]} scale={[8, 3, 1]} color="#fff8ec" />
        <Lightformer form="rect" intensity={1.5} position={[-5, 0, 2]} scale={[2, 6, 1]} color="#f5e3bd" />
        <Lightformer form="rect" intensity={1.2} position={[5, 1, -2]} scale={[2, 6, 1]} color="#ffffff" />
      </Environment>

      <group ref={outer} scale={0.7}>
        <group ref={spin}>
          <Sculpture />
        </group>
      </group>

      <ContactShadows position={[0, -1.1, 0]} opacity={0.32} scale={6} blur={2.8} far={2} resolution={256} color="#5a4a30" />
    </>
  )
}
