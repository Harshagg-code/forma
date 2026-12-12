import { useEffect, useMemo, useRef, useState } from 'react'
import * as THREE from 'three'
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

// Fires onExit once when `test(camera.position)` holds: the street-entrance archway in scene 01,
// the FORMA clinic door in scene 02.
function ExitZone({ test, onExit }) {
  const camera = useThree((s) => s.camera)
  const done = useRef(false)
  useFrame(() => {
    if (!done.current && test(camera.position)) {
      done.current = true
      onExit?.()
    }
  })
  return null
}
const ENTRANCE = (p) => p.x > 10.8 && Math.abs(p.z - 29.5) < 1.6
const CLINIC = (p) => Math.hypot(p.x - 5.43, p.z + 17.15) < 4.4

// Scene 02 camera takeover: eases from wherever the walker stood to a close view of the free mirror.
const MIRROR_AT = [7, 7]
function Takeover() {
  const camera = useThree((s) => s.camera)
  const init = useMemo(() => {
    const d = new THREE.Vector3()
    camera.getWorldDirection(d)
    return { pos: camera.position.toArray(), target: camera.position.clone().addScaledVector(d, 5).toArray() }
  }, [camera])
  return <CameraRig shot={{ pos: [MIRROR_AT[0], 1.75, MIRROR_AT[1] + 4.6], target: [MIRROR_AT[0], 1.8, MIRROR_AT[1]], duration: 2.2 }} initial={init} fov={48} parallax={0.4} />
}
// after the result the walker is released in front of the mirror, facing the clinic door
const AFTER_MIRROR = { pos: [7, 1.65, 11.6], look: [4, 2, -14] }

// Scenes 01, 02 and 08: the same city at night, walked on foot. variant: 'platform' | 'mirror' | 'drift'.
// Scene 01 opens with a cinematic glide, then hands control to WASD. Drift is the cooler,
// desaturated grade (a CSS saturate filter is also applied in App).
export default function CityScene({ variant, spawn, bounds, onExit, scanPhase = 'idle', onScan, onScanDone }) {
  const [walking, setWalking] = useState(variant !== 'platform') // scene 01 glides in first
  const [released, setReleased] = useState(false) // scene 02: result shown, walker back in control
  const mirror = variant === 'mirror'
  useEffect(() => {
    if (!mirror) return
    if (scanPhase === 'scanning') {
      const t = setTimeout(() => onScanDone?.(), 4200)
      return () => clearTimeout(t)
    }
    if (scanPhase === 'done') {
      const t = setTimeout(() => setReleased(true), 8500)
      return () => clearTimeout(t)
    }
  }, [mirror, scanPhase, onScanDone])
  const takeover = mirror && scanPhase !== 'idle' && !released
  const cool = variant === 'drift'
  const fog = cool ? '#262b31' : '#2b2326'
  return (
    <>
      <color attach="background" args={[fog]} />
      <fog attach="fog" args={[fog, 40, 250]} />

      {/* night: dim cool ambient, a pale moon, a warm fill and a few amber pools of light */}
      <hemisphereLight args={cool ? ['#6b7783', '#1c1e20', 0.6] : ['#55607a', '#1f1a1b', 0.55]} />
      <directionalLight position={[-80, 70, -50]} intensity={cool ? 0.6 : 0.65} color={cool ? '#b8c6d4' : '#9fb2d4'} />
      <directionalLight position={[40, 20, 60]} intensity={0.25} color={cool ? '#9fb0c0' : '#ffb878'} />
      <pointLight position={[0, 6, 14]} intensity={cool ? 40 : 70} distance={48} decay={1.6} color={cool ? '#d7e0ea' : '#ffc27f'} />
      <pointLight position={[0, 6, -9]} intensity={cool ? 36 : 60} distance={44} decay={1.6} color={cool ? '#d7e0ea' : '#ffc27f'} />
      <pointLight position={[0, 3, 34]} intensity={cool ? 20 : 35} distance={30} decay={1.6} color={cool ? '#d7e0ea' : '#ffc27f'} />
      {/* generated local environment so chrome and glass have something to reflect */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={[cool ? '#20262b' : '#1c1816']} />
        <Lightformer form="rect" intensity={1.2} position={[-8, 3, -6]} scale={[4, 6, 1]} color={cool ? '#cfdae4' : '#ffc68a'} />
        <Lightformer form="rect" intensity={0.7} position={[0, 7, 4]} scale={[10, 3, 1]} color={cool ? '#dfe7ee' : '#ffe2bd'} />
        <Lightformer form="rect" intensity={0.5} position={[8, 2, 5]} scale={[3, 5, 1]} color="#dfe6f2" />
      </Environment>

      <City variant={variant} scanPhase={scanPhase} onScan={onScan} />
      {takeover ? (
        <Takeover />
      ) : walking ? (
        <>
          <Walker spawn={released ? AFTER_MIRROR : spawn} bounds={bounds} />
          {variant === 'platform' && <ExitZone test={ENTRANCE} onExit={onExit} />}
          {mirror && released && <ExitZone test={CLINIC} onExit={onExit} />}
        </>
      ) : (
        <CameraRig shot={glide(spawn)} initial={GLIDE_START} fov={70} parallax={0} onArrive={() => setWalking(true)} />
      )}
    </>
  )
}
