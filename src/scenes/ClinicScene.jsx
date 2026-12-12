import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Environment, Lightformer, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import Clinic from '../environments/Clinic.jsx'
import { PERM } from '../environments/Clinic.jsx'
import { AMPOULE, CASE, CHAMBER, DESIGN_SCREEN, PROCEDURE, ROOMS } from '../environments/layout.js'
import { COPY } from '../content/copy.js'
import CameraRig from './CameraRig.jsx'
import Walker from './Walker.jsx'

// The 'clinic' environment (scenes 03-05): three connected rooms, walked on foot, with guided camera moments.
//   step 'scan'   (scene 03): walk to the chair, E, takeover + scan, then walk on to the Atelier
//   step 'design' (scene 04): walk to the design screen, E, choose / compare / print / display case, then on to the Permanence Suite
//   step 'permanence' (scene 05): walk to the ampoule, E, then authorisation lines, the arm and the facial map, her new face, fade out
// State arrives as props; the exit zones call onExit (a fade into the next scene).

const SCAN_SHOT = { pos: [0.55, 1.45, 2.9], target: [0.5, 1.2, -0.6], duration: 3.2 }
const AFTER_SCAN = { pos: [0, 1.65, 3.4], look: [9, 1.7, 0] }
const AFTER_ATELIER = { pos: [14.4, 1.65, 1.8], look: [40, 1.6, 0] }

// camera stands `dist` in front of a station (facing angle rotY) looking at its centre
const front = (o, dist, y, ty) => {
  const x = o.pos[0] + Math.sin(o.rotY) * dist
  const z = o.pos[2] + Math.cos(o.rotY) * dist
  return { x, z, shot: { pos: [x, y, z], target: [o.pos[0], ty, o.pos[2]], duration: 2.4 } }
}
// Permanence Suite shots: a wide view of the chair from beside the ampoule, then in close to her face
const AMPOULE_STAND = front(AMPOULE, 1.7, 1.65, 1.6)
const PERM_WIDE = { pos: [ROOMS.permanence.x - 3.6, 1.8, 1.5], target: [PROCEDURE.pos[0] + 0.2, 1.15, PROCEDURE.pos[2] - 0.1], duration: 3.2 }
const PERM_CLOSE = { pos: [ROOMS.permanence.x + 0.4, 1.8, 0.35], target: [PROCEDURE.pos[0] + 0.6, 1.0, PROCEDURE.pos[2] + 0.15], duration: 4 }
const DESIGN_FRONT = front(DESIGN_SCREEN, 6.4, 1.5, 1.1)
const DESIGN_STAND = front(DESIGN_SCREEN, 3.2, 1.9, 1.9) // where the viewer stands to open the interface
const CHAMBER_FRONT = front(CHAMBER, 4.1, 1.6, 1.45)
const CASE_FRONT = front(CASE, 3.2, 1.55, 1.5)
const SHOTS = { design: DESIGN_FRONT.shot, print: CHAMBER_FRONT.shot, done: CASE_FRONT.shot }

// floating "press E" label that turns to face the player; shows only while `near` holds
function StationPrompt({ position, label, near, enabled, onTrigger }) {
  const camera = useThree((s) => s.camera)
  const ref = useRef()
  const on = useRef(false)
  useFrame(() => {
    const g = ref.current
    on.current = enabled && near(camera.position)
    g.visible = on.current
    if (on.current) g.lookAt(camera.position.x, g.position.y, camera.position.z)
  })
  useEffect(() => {
    const onKey = (e) => { if (e.code === 'KeyE' && on.current) onTrigger() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onTrigger])
  return (
    <group ref={ref} position={position} visible={false}>
      <mesh position={[0, 0, -0.01]}><planeGeometry args={[label.length * 0.05 + 0.3, 0.18]} /><meshBasicMaterial color="#1b1714" transparent opacity={0.7} /></mesh>
      <Text font={fontUrl} fontSize={0.075} letterSpacing={0.12} anchorX="center" anchorY="middle">
        {label}
        <meshBasicMaterial color="#fff2d0" toneMapped={false} />
      </Text>
    </group>
  )
}

function ExitZone({ test, onExit }) {
  const camera = useThree((s) => s.camera)
  const done = useRef(false)
  useFrame(() => {
    if (!done.current && test(camera.position)) { done.current = true; onExit?.() }
  })
  return null
}
const TO_ATELIER = (p) => p.x > ROOMS.atelier.x - 4.2 && Math.abs(p.z) < 1.4
const TO_PERMANENCE = (p) => p.x > ROOMS.permanence.x - 4.2 && Math.abs(p.z) < 1.4

export default function ClinicScene({ step, spawn, bounds, scanPhase, atelierPhase, permanencePhase, selectedFace, actions, onExit }) {
  const boost = useRef(0)
  const scanProgress = useRef(0)
  const pose = useRef(null) // where the player stands, so a guided shot can start from there
  const [released, setReleased] = useState(false) // after a guided moment, the walker takes over again

  const scene3 = step === 'scan'
  const scene4 = step === 'design'
  const scene5 = step === 'permanence'
  const gl = useThree((st) => st.gl)
  useEffect(() => { // a touch dimmer in the Permanence Suite
    if (!scene5) return undefined
    const was = gl.toneMappingExposure
    gl.toneMappingExposure = 0.82
    return () => { gl.toneMappingExposure = was }
  }, [gl, scene5])
  const guided = (scene3 && scanPhase !== 'idle') || (scene4 && atelierPhase !== 'walk') || (scene5 && permanencePhase !== 'walk')
  const takeover = guided && !released

  // release timers: result read -> walker back in control
  useEffect(() => {
    if (scene3 && scanPhase === 'done') {
      const t = setTimeout(() => setReleased(true), 9000)
      return () => clearTimeout(t)
    }
    if (scene4 && atelierPhase === 'done') {
      const t = setTimeout(() => setReleased(true), 7500)
      return () => clearTimeout(t)
    }
  }, [scene3, scene4, scanPhase, atelierPhase])

  // scene 05 timeline: ampoule activated -> authorisation lines -> arm and map work through the zones -> her new face -> fade out
  useEffect(() => {
    if (!scene5) return undefined
    const set = actions.setPermanencePhase
    if (permanencePhase === 'authorising') { const t = setTimeout(() => set('applying'), PERM.authorise * 1000); return () => clearTimeout(t) }
    if (permanencePhase === 'applying') { const t = setTimeout(() => set('done'), (PERM.zone * 6 + 1.2) * 1000); return () => clearTimeout(t) }
    if (permanencePhase === 'done') { const t = setTimeout(() => onExit?.(), PERM.settle * 1000); return () => clearTimeout(t) }
  }, [scene5, permanencePhase, actions, onExit])

  // make sure pointer lock is released while a guided moment is playing
  useEffect(() => {
    if (!takeover) return undefined
    const release = () => { if (document.pointerLockElement) document.exitPointerLock() }
    release()
    document.addEventListener('pointerlockchange', release)
    return () => document.removeEventListener('pointerlockchange', release)
  }, [takeover])

  const shot = scene5 ? (permanencePhase === 'authorising' ? PERM_WIDE : PERM_CLOSE) : scene3 ? SCAN_SHOT : SHOTS[atelierPhase === 'compare' ? 'design' : atelierPhase] ?? SHOTS.design
  const walkSpawn = released ? (scene3 ? AFTER_SCAN : AFTER_ATELIER) : spawn

  const nearChair = (p) => Math.abs(p.x) < 1.7 && p.z > 0.6 && p.z < 3.8
  const nearAmpoule = (p) => Math.hypot(p.x - AMPOULE_STAND.x, p.z - AMPOULE_STAND.z) < 2.0
  const nearScreen = (p) => Math.hypot(p.x - DESIGN_STAND.x, p.z - DESIGN_STAND.z) < 2.3

  return (
    <>
      <color attach="background" args={['#e8dfd0']} />
      <fog attach="fog" args={['#e8dfd0', 24, 60]} />

      {/* soft amber interior: warm ambient plus a pool of light in each room; the Permanence Suite is quieter and more clinical */}
      <hemisphereLight args={scene5 ? ['#eef0ee', '#8f8a80', 0.42] : ['#ffe6c4', '#a59880', 0.6]} />
      <directionalLight position={[6, 12, 8]} intensity={scene5 ? 0.22 : 0.4} color={scene5 ? '#f4f2ec' : '#ffddb0'} />
      {[ROOMS.scan.x, ROOMS.atelier.x, ROOMS.permanence.x].map((x) => (
        scene5 && x === ROOMS.permanence.x
          ? <pointLight key={x} position={[PROCEDURE.pos[0], 3.6, PROCEDURE.pos[2]]} intensity={30} distance={11} decay={1.4} color="#f3f4f0" />
          : <pointLight key={x} position={[x, 3.7, 0]} intensity={scene5 ? 10 : 26} distance={16} decay={1.3} color="#ffc98f" />
      ))}
      <pointLight position={[0, 3.4, 10]} intensity={14} distance={10} decay={1.3} color="#ffc98f" />
      <Environment resolution={256} frames={1} environmentIntensity={scene5 ? 0.55 : 1}>
        <color attach="background" args={['#a89f90']} />
        <Lightformer form="rect" intensity={2.2} position={[0, 6, 2]} scale={[10, 4, 1]} color="#fff2dc" />
        <Lightformer form="rect" intensity={1.4} position={[-6, 2, 2]} scale={[2, 6, 1]} color="#f5d9a8" />
        <Lightformer form="rect" intensity={1.1} position={[6, 2, -2]} scale={[2, 6, 1]} color="#ffffff" />
      </Environment>

      <Clinic
        scanPhase={scanPhase}
        scanProgress={scanProgress}
        boost={boost}
        onScanDone={actions.finishScan}
        atelierPhase={atelierPhase}
        selectedFace={selectedFace}
        permanencePhase={permanencePhase}
        onPrinted={() => actions.setAtelierPhase('done')}
      />

      {takeover ? (
        <CameraRig shot={shot} initial={pose.current ?? SCAN_SHOT} fov={42} parallax={0.4} />
      ) : (
        <>
          <Walker pose={pose} spawn={walkSpawn} bounds={bounds} />
          {scene3 && !released && (
            <StationPrompt position={[0, 2.1, 1.2]} label={COPY.scan.prompt} near={nearChair} enabled={scanPhase === 'idle'} onTrigger={actions.startScan} />
          )}
          {scene4 && !released && (
            <StationPrompt
              position={[DESIGN_STAND.x, 1.9, DESIGN_STAND.z]}
              label={COPY.design.prompt} near={nearScreen} enabled={atelierPhase === 'walk'} onTrigger={() => actions.setAtelierPhase('design')}
            />
          )}
          {scene5 && (
            <StationPrompt
              position={[AMPOULE.pos[0], 1.95, AMPOULE.pos[2]]}
              label={COPY.commitment.prompt} near={nearAmpoule} enabled={permanencePhase === 'walk'} onTrigger={() => actions.setPermanencePhase('authorising')}
            />
          )}
          {scene3 && released && <ExitZone test={TO_ATELIER} onExit={onExit} />}
          {scene4 && released && <ExitZone test={TO_PERMANENCE} onExit={onExit} />}
        </>
      )}
    </>
  )
}
