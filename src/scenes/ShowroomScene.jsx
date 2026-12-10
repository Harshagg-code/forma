import { Suspense, useEffect } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import Showroom from '../environments/Showroom.jsx'
import usePointer from './usePointer.js'

const BASE = { x: 0, y: 1.9, z: 8.4 }
const TARGET = [0, 1.75, -2]

// Establishing shot with a few degrees of smoothed mouse parallax. No orbit controls.
function CameraRig() {
  const camera = useThree((s) => s.camera)
  const pointer = usePointer()
  useEffect(() => {
    camera.fov = 40
    camera.position.set(BASE.x, BASE.y, BASE.z)
    camera.updateProjectionMatrix()
  }, [camera])
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 2.5)
    camera.position.x += (BASE.x + pointer.current.x * 0.45 - camera.position.x) * k
    camera.position.y += (BASE.y - pointer.current.y * 0.15 - camera.position.y) * k
    camera.lookAt(TARGET[0], TARGET[1], TARGET[2])
  })
  return null
}

export default function ShowroomScene() {
  return (
    <>
      <color attach="background" args={['#ece6da']} />
      <fog attach="fog" args={['#e9e3d8', 20, 40]} />
      <CameraRig />

      <hemisphereLight args={['#fff8ee', '#a9a6a0', 0.7]} />
      <directionalLight
        position={[5, 10, 6]} intensity={1.7} color="#fff4e2" castShadow
        shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004}
        shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9}
        shadow-camera-near={1} shadow-camera-far={30}
      />
      {/* generated local environment: gallery softboxes for the chrome to reflect */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#a89f90']} />
        <Lightformer form="rect" intensity={2.5} position={[0, 6, 2]} scale={[10, 4, 1]} color="#fff8ec" />
        <Lightformer form="rect" intensity={1.5} position={[-6, 2, 2]} scale={[2, 6, 1]} color="#f5e3bd" />
        <Lightformer form="rect" intensity={1.2} position={[6, 2, -2]} scale={[2, 6, 1]} color="#ffffff" />
      </Environment>

      <Suspense fallback={null}>
        <Showroom />
      </Suspense>
    </>
  )
}
