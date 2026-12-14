import { useEffect, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Hdri, useCloseUp } from './look.jsx'
import * as THREE from 'three'
import Clinic from '../environments/Clinic.jsx'
import { PERM } from '../environments/Clinic.jsx'
import { AMPOULE, ATELIER_MIRROR, CASE, CHAMBER, CLINIC_OBSTACLES, DESIGN_SCREEN, PROCEDURE, ROOMS, TRYON } from '../environments/layout.js'
import { COPY } from '../content/copy.js'
import CameraRig from './CameraRig.jsx'
import Walker from './Walker.jsx'
import { StationPrompt, GuideMarker } from './StationPrompt.jsx'
import { quick } from '../state/tempo.js'

// The 'clinic' environment (scenes 03-05): three connected rooms, walked on foot, with guided camera moments.
//   step 'scan'   (scene 03): walk to the chair, E, takeover + scan, then walk on to the Atelier
//   step 'design' (scene 04): walk to the design screen, E, choose / compare / print / display case, then on to the Permanence Suite
//   step 'permanence' (scene 05): walk to the ampoule, E, then authorisation lines, the arm and the facial map, her new face, fade out
// State arrives as props; the exit zones call onExit (a fade into the next scene).

const SCAN_SHOT = { pos: [0.55, 1.45, 2.9], target: [0.5, 1.2, -0.6], duration: 3.2 }
const AFTER_SCAN = { pos: [4, 1.65, 0.6], look: [11, 1.7, 0] } // beside the chair, facing the Atelier corridor
const BACK_IN_ATELIER = { pos: [19.5, 1.65, 0], look: [30, 1.7, 0] } // after the home beat: already at the Permanence Suite end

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
const CASE_STAND = front(CASE, 2.0, 1.55, 1.5) // where the viewer stands to take the Preview Mask
// scene 04, after the print: she stands at the case, then the try-on: over her shoulder at the mirror, so her face is seen only in the glass, under the mask
const AFTER_PRINT = { pos: [CASE_STAND.x, 1.65, CASE_STAND.z - 0.6], look: [CASE.pos[0], 1.4, CASE.pos[2]] }
const MIRROR_SHOT = { pos: [TRYON.pos[0] - 0.55, 1.62, TRYON.pos[2] + 1.25], target: [ATELIER_MIRROR.pos[0] + 0.15, 1.55, ATELIER_MIRROR.pos[2]], duration: 2.6 }
const MASK_GUIDED = ['design', 'compare', 'print', 'done', 'pickup', 'tryon', 'timecard']
const SHOTS = { design: DESIGN_FRONT.shot, print: CHAMBER_FRONT.shot, done: CASE_FRONT.shot, pickup: CASE_FRONT.shot, tryon: MIRROR_SHOT, timecard: MIRROR_SHOT }
const TRYON_HOLD = quick(9.5) // s of try-on before the time card (the beat's narration is waited for as well)
const TIMECARD_HOLD = 3 // matches the .timecard animation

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

export default function ClinicScene({ step, spawn, bounds, scanPhase, atelierPhase, permanencePhase, selectedFace, actions, onExit, onBeat }) {
  const boost = useRef(0)
  const scanProgress = useRef(0)
  const pose = useRef(null) // where the player stands, so a guided shot can start from there
  const [released, setReleased] = useState(false) // after a guided moment, the walker takes over again
  const beat = useRef(onBeat)
  beat.current = onBeat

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
  const guided = (scene3 && scanPhase !== 'idle') || (scene4 && MASK_GUIDED.includes(atelierPhase)) || (scene5 && permanencePhase !== 'walk')
  const takeover = guided && !released

  // release timers: result read -> walker back in control
  useEffect(() => {
    if (scene3 && scanPhase === 'done') {
      const t = setTimeout(() => setReleased(true), quick(9000))
      return () => clearTimeout(t)
    }
    if (scene4 && atelierPhase === 'done') {
      const t = setTimeout(() => setReleased(true), quick(7500))
      return () => clearTimeout(t)
    }
  }, [scene3, scene4, scanPhase, atelierPhase])

  // scene 04, the Preview Mask: take it from the case -> try it on at the mirror -> time card -> (home, in the apartment) -> back here
  useEffect(() => {
    if (!scene4) return undefined
    if (atelierPhase === 'pickup' || atelierPhase === 'tryon' || atelierPhase === 'timecard') setReleased(false)
    if (atelierPhase === 'pickup') { const t = setTimeout(() => actions.setAtelierPhase('tryon'), quick(2400)); return () => clearTimeout(t) }
    if (atelierPhase === 'tryon') { const t = setTimeout(() => beat.current?.('timecard'), TRYON_HOLD * 1000); return () => clearTimeout(t) }
    if (atelierPhase === 'timecard') { const t = setTimeout(() => beat.current?.('home'), TIMECARD_HOLD * 1000); return () => clearTimeout(t) }
    return undefined
  }, [scene4, atelierPhase, actions])

  // scene 05 timeline: ampoule activated -> authorisation lines -> arm and map work through the zones -> her new face -> fade out
  useEffect(() => {
    if (!scene5) return undefined
    const set = actions.setPermanencePhase
    if (permanencePhase === 'authorising') { const t = setTimeout(() => set('applying'), PERM.authorise * 1000); return () => clearTimeout(t) }
    if (permanencePhase === 'applying') { const t = setTimeout(() => set('done'), (PERM.zone * 6 + quick(1.2)) * 1000); return () => clearTimeout(t) }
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
  // depth of field only on the two close shots: the try-on mirror and the procedure
  const onMirror = takeover && scene4 && (atelierPhase === 'tryon' || atelierPhase === 'timecard')
  const onChair = takeover && scene5 && (permanencePhase === 'applying' || permanencePhase === 'done')
  useCloseUp(onMirror ? ATELIER_MIRROR.pos : onChair ? [PROCEDURE.pos[0] + 0.6, 1.0, PROCEDURE.pos[2] + 0.15] : null, onMirror ? 1.0 : 0.9, 4)
  const walkSpawn = scene4 ? (atelierPhase === 'return' ? BACK_IN_ATELIER : AFTER_PRINT) : released ? AFTER_SCAN : spawn

  const nearChair = (p) => Math.abs(p.x) < 1.7 && p.z > 0.6 && p.z < 3.8
  const nearAmpoule = (p) => Math.hypot(p.x - AMPOULE_STAND.x, p.z - AMPOULE_STAND.z) < 2.0
  const nearCase = (p) => Math.hypot(p.x - CASE_STAND.x, p.z - CASE_STAND.z) < 1.7
  const nearScreen = (p) => Math.hypot(p.x - DESIGN_STAND.x, p.z - DESIGN_STAND.z) < 2.3

  return (
    <>
      <color attach="background" args={['#e8dfd0']} />
      <fog attach="fog" args={['#e8dfd0', 24, 60]} />

      {/* soft amber interior: warm ambient plus a pool of light in each room; the Permanence Suite is quieter and more clinical */}
      <hemisphereLight args={scene5 ? ['#eef0ee', '#8f8a80', 0.3] : ['#ffe6c4', '#a59880', 0.32]} />
      <directionalLight position={[6, 12, 8]} intensity={scene5 ? 0.14 : 0.2} color={scene5 ? '#f4f2ec' : '#ffddb0'} />
      {[ROOMS.scan.x, ROOMS.atelier.x, ROOMS.permanence.x].map((x) => (
        scene5 && x === ROOMS.permanence.x
          ? <pointLight key={x} position={[PROCEDURE.pos[0], 3.3, PROCEDURE.pos[2]]} intensity={13} distance={11} decay={1.4} color="#f3f4f0" />
          : <pointLight key={x} position={[x, 3.1, 0]} intensity={scene5 ? 5 : 11} distance={16} decay={1.3} color="#ffc98f" />
      ))}
      <pointLight position={[0, 3.4, 10]} intensity={7} distance={10} decay={1.3} color="#ffc98f" />
      <Hdri env="clinic" scale={scene5 ? 0.7 : 1} />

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
        <CameraRig shot={shot} initial={pose.current ?? SCAN_SHOT} fov={scene4 && (atelierPhase === 'tryon' || atelierPhase === 'timecard') ? 30 : 42} parallax={scene4 && atelierPhase === 'tryon' ? 0.15 : 0.4} />
      ) : (
        <>
          <Walker pose={pose} spawn={walkSpawn} bounds={bounds} obstacles={CLINIC_OBSTACLES} />
          {scene3 && !released && scanPhase === 'idle' && <GuideMarker position={[0, 0, 2.3]} />}
          {scene3 && released && <GuideMarker position={[11.6, 0, 0]} />}
          {scene4 && !released && atelierPhase === 'walk' && <GuideMarker position={[DESIGN_STAND.x, 0, DESIGN_STAND.z]} />}
          {scene4 && atelierPhase === 'done' && released && <GuideMarker position={[CASE_STAND.x, 0, CASE_STAND.z]} />}
          {scene4 && atelierPhase === 'return' && <GuideMarker position={[26.6, 0, 0]} />}
          {scene5 && permanencePhase === 'walk' && <GuideMarker position={[AMPOULE_STAND.x, 0, AMPOULE_STAND.z]} />}
          {scene3 && !released && (
            <StationPrompt position={[0, 2.1, 1.2]} label={COPY.scan.prompt} near={nearChair} enabled={scanPhase === 'idle'} onTrigger={actions.startScan} />
          )}
          {scene4 && !released && (
            <StationPrompt
              position={[DESIGN_STAND.x, 1.9, DESIGN_STAND.z]}
              label={COPY.design.prompt} near={nearScreen} enabled={atelierPhase === 'walk'} onTrigger={() => actions.setAtelierPhase('design')}
            />
          )}
          {scene4 && released && (
            <StationPrompt
              position={[CASE.pos[0] + Math.sin(CASE.rotY) * 0.9, 1.75, CASE.pos[2] + Math.cos(CASE.rotY) * 0.9]}
              label={COPY.mask.prompt} near={nearCase} enabled={atelierPhase === 'done'} onTrigger={() => actions.setAtelierPhase('pickup')}
            />
          )}
          {scene5 && (
            <StationPrompt
              position={[AMPOULE.pos[0], 1.95, AMPOULE.pos[2]]}
              label={COPY.commitment.prompt} near={nearAmpoule} enabled={permanencePhase === 'walk'} onTrigger={() => actions.setPermanencePhase('authorising')}
            />
          )}
          {scene3 && released && <ExitZone test={TO_ATELIER} onExit={onExit} />}
          {scene4 && atelierPhase === 'return' && <ExitZone test={TO_PERMANENCE} onExit={onExit} />}
        </>
      )}
    </>
  )
}
