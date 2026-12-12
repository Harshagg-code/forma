import { useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import City from '../environments/City.jsx'
import Walker from './Walker.jsx'
import CameraRig from './CameraRig.jsx'

// Opening glide over the city, ending exactly on the spawn pose so the hand-over to WASD is seamless.
const glide = (spawn) => ({
  pos: spawn.pos, target: spawn.look, duration: 9,
  via: { pos: [-26, 40, 0], target: [0, 12, -30] },
})
const GLIDE_START = { pos: [18, 70, -95], target: [0, 20, -20] }

// Fires onExit once when the walker reaches the street-entrance archway (right end of the platform).
function ExitZone({ onExit }) {
  const camera = useThree((s) => s.camera)
  const done = useRef(false)
  useFrame(() => {
    if (!done.current && camera.position.x > 10.8 && Math.abs(camera.position.z - 29.5) < 1.6) {
      done.current = true
      onExit?.()
    }
  })
  return null
}

// Scenes 01, 02 and 08: the same city, walked on foot. variant: 'platform' | 'mirror' | 'drift'.
// Scene 01 opens with a cinematic glide, then hands control to WASD. Drift is the cooler,
// desaturated grade (a CSS saturate filter is also applied in App).
export default function CityScene({ variant, spawn, bounds, onExit }) {
  const [walking, setWalking] = useState(variant !== 'platform')
  const cool = variant === 'drift'
  const fog = cool ? '#bfc4c8' : '#eac7a0'
  return (
    <>
      <color attach="background" args={[fog]} />
      <fog attach="fog" args={[fog, 45, 260]} />

      <hemisphereLight args={cool ? ['#e3e8ec', '#6f7377', 0.75] : ['#ffe6cc', '#6a625c', 0.75]} />
      {/* low dusk sun from the west */}
      <directionalLight position={[-80, 22, -30]} intensity={cool ? 1.0 : 1.9} color={cool ? '#dfe6ec' : '#ffb470'} />
      <directionalLight position={[40, 30, 60]} intensity={0.35} color={cool ? '#cfd8e0' : '#ffe3c4'} />
      {/* generated local environment so chrome and glass have warm light to reflect */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={[cool ? '#9ca3a9' : '#b79c80']} />
        <Lightformer form="rect" intensity={2.2} position={[-8, 3, -6]} scale={[4, 6, 1]} color={cool ? '#e8eef2' : '#ffc68a'} />
        <Lightformer form="rect" intensity={1.4} position={[0, 7, 4]} scale={[10, 3, 1]} color={cool ? '#f2f5f7' : '#fff0d8'} />
        <Lightformer form="rect" intensity={1.0} position={[8, 2, 5]} scale={[3, 5, 1]} color="#ffffff" />
      </Environment>

      <City variant={variant} />
      {walking ? (
        <>
          <Walker spawn={spawn} bounds={bounds} />
          {variant === 'platform' && <ExitZone onExit={onExit} />}
        </>
      ) : (
        <CameraRig shot={glide(spawn)} initial={GLIDE_START} fov={70} parallax={0} onArrive={() => setWalking(true)} />
      )}
    </>
  )
}
