import { useEffect, useRef, useState } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import Apartment, { APT_TIMES } from '../environments/Apartment.jsx'
import { APT_OBSTACLES, DOCK, HEADS_ROW, SEASON_TIMES } from '../environments/layout.js'
import { FACE_PRESETS } from '../avatars/facePresets.js'
import { COPY } from '../content/copy.js'
import CameraRig from './CameraRig.jsx'
import Walker from './Walker.jsx'
import { StationPrompt, GuideMarker } from './StationPrompt.jsx'

// The 'apartment' environment (scenes 06-07), at night over the city.
//   scene 06: walk to the Maintenance Dock, E: the Night Wand lifts out and touches the six zones (checklist ticks),
//             then the Season Key slides into the dock and it lights up; fade to scene 07
//   scene 07: the FORMA app overlay (2D) over a fixed shot; Accept syncs the Season 07 key; then three heads side by side
const SHOT_ROUTINE = { pos: [-3.2, 1.62, 1.95], target: [-4.35, 1.5, -0.4], duration: 2.4 }
const SHOT_KEY = { pos: [-3.4, 1.32, 2.7], target: [-4.6, 0.93, 1.75], duration: 2.2 } // close on the tray, the key and the slot
const SHOT_APP = { pos: [-1.2, 1.55, 2.5], target: [-4.2, 1.4, 0.3], duration: 0 }
// scene 04's home beat: over her shoulder, so her face is only ever seen in the mirror, under the mask
const SHOT_MASK = { pos: [-2.0, 1.62, 0.4], target: [-4.9, 1.5, -0.3], duration: 0 }
const MASK_HOME = 14.5 // s at the mirror before heading back to the clinic (the beat's narration is waited for as well)
// over her shoulder at the mirror: her reflected face fills the frame and the wand is dragged over it
const SHOT_WAND = { pos: [-3.25, 1.66, -0.95], target: [-5.0, 1.57, -0.75], duration: 2.2 }
const SHOT_HEADS = { pos: [0, 1.6, 0.1], target: [0, 1.58, HEADS_ROW.z], duration: 3 }

export default function ApartmentScene({ scene, maskBeat, onBeat, spawn, bounds, homePhase, seasonPhase, season, selectedFace, actions, onExit }) {
  const s6 = scene === 6
  const beat = useRef(onBeat)
  beat.current = onBeat
  useEffect(() => { // scene 04's home beat: messages arrive, then back to the clinic
    if (!maskBeat) return undefined
    const t = setTimeout(() => beat.current?.('return'), MASK_HOME * 1000)
    return () => clearTimeout(t)
  }, [maskBeat])
  const pose = useRef(null)
  const [late, setLate] = useState(false) // scene 07: her face follows the key sync

  // scene 06 timeline
  useEffect(() => {
    if (!s6) return undefined
    const set = actions.setHomePhase
    if (homePhase === 'pickup') { const t = setTimeout(() => set('wand'), APT_TIMES.pickup * 1000); return () => clearTimeout(t) }
    if (homePhase === 'docking') { const t = setTimeout(() => set('key'), (APT_TIMES.dock + APT_TIMES.sync + 0.6) * 1000); return () => clearTimeout(t) }
    if (homePhase === 'return') { // E puts the wand back in the dock
      const onKey = (e) => { if (e.code === 'KeyE') set('docking') }
      window.addEventListener('keydown', onKey)
      return () => window.removeEventListener('keydown', onKey)
    }
    if (homePhase === 'key') { const t = setTimeout(() => set('done'), APT_TIMES.key * 1000); return () => clearTimeout(t) }
    if (homePhase === 'done') { const t = setTimeout(() => set('phone'), APT_TIMES.hold * 1000); return () => clearTimeout(t) } // then her phone (PhoneUI); its buttons leave
  }, [s6, homePhase, actions, onExit])

  // scene 07 timeline (the overlay starts the sync on Accept)
  useEffect(() => {
    if (s6 || maskBeat) return undefined
    if (seasonPhase === 'syncing') {
      const a = setTimeout(() => setLate(true), SEASON_TIMES.sync * 400)
      const b = setTimeout(() => actions.setSeasonPhase('heads'), (SEASON_TIMES.sync + 1.6) * 1000)
      return () => { clearTimeout(a); clearTimeout(b) }
    }
    if (seasonPhase === 'heads') { const t = setTimeout(() => onExit?.(), SEASON_TIMES.heads * 1000); return () => clearTimeout(t) }
  }, [s6, maskBeat, seasonPhase, actions, onExit])

  const takeover = s6 && !maskBeat ? homePhase !== 'walk' : true
  useEffect(() => {
    if (!takeover) return undefined
    const release = () => { if (document.pointerLockElement) document.exitPointerLock() }
    release()
    document.addEventListener('pointerlockchange', release)
    return () => document.removeEventListener('pointerlockchange', release)
  }, [takeover])

  const chosen = selectedFace in FACE_PRESETS && selectedFace !== 'original' ? selectedFace : 'elevated'
  const preset = s6 ? chosen : late || seasonPhase === 'heads' ? 's07' : 's06'
  const wandCam = s6 && !maskBeat && (homePhase === 'wand' || homePhase === 'return')
  const shot = maskBeat ? SHOT_MASK : s6 ? (wandCam ? SHOT_WAND : SHOT_KEY) : seasonPhase === 'heads' ? SHOT_HEADS : SHOT_APP
  const near = (p) => Math.hypot(p.x - (DOCK.pos[0] + 1.3), p.z - DOCK.pos[2]) < 1.5

  return (
    <>
      <color attach="background" args={['#2b2326']} />
      <fog attach="fog" args={['#2b2326', 40, 250]} />

      {/* night: dim cool ambient, pale moonlight, and warm pools of interior light */}
      <hemisphereLight args={['#6a7694', '#2a2325', 0.5]} />
      <directionalLight position={[-80, 70, -50]} intensity={0.45} color="#9fb2d4" />
      <pointLight position={[-2.2, 2.7, 0.3]} intensity={9} distance={11} decay={1.3} color="#ffc98f" />
      <pointLight position={[2.4, 2.7, -0.8]} intensity={9} distance={11} decay={1.3} color="#ffc98f" />
      <pointLight position={[-3.4, 2.5, 1.3]} intensity={5} distance={6} decay={1.3} color="#ffe2bd" />
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#1c1816']} />
        <Lightformer form="rect" intensity={1.0} position={[-6, 3, 0]} scale={[3, 5, 1]} color="#ffc68a" />
        <Lightformer form="rect" intensity={0.8} position={[0, 7, 0]} scale={[10, 4, 1]} color="#ffe2bd" />
        <Lightformer form="rect" intensity={0.6} position={[0, 3, -8]} scale={[10, 4, 1]} color="#9fb2d4" />
      </Environment>

      <Apartment
        phase={maskBeat ? 'walk' : s6 ? (homePhase === 'phone' ? 'done' : homePhase) : 'done'} s6={s6 && !maskBeat} onWand={() => actions.setHomePhase('return')} onZone={actions.setWandDone} season={season} preset={preset} maskMode={maskBeat} selectedFace={selectedFace}
        syncing={!s6 && seasonPhase !== 'ready' ? 'on' : 'off'} headsOn={!s6 && seasonPhase === 'heads'}
      />

      {takeover ? (
        <CameraRig shot={shot} initial={pose.current ?? { pos: spawn.pos, target: spawn.look }} fov={maskBeat ? 42 : wandCam ? 22 : s6 ? 42 : seasonPhase === 'heads' ? 30 : 45} parallax={wandCam ? 0 : 0.3} />
      ) : (
        <>
          <Walker pose={pose} spawn={spawn} bounds={bounds} obstacles={APT_OBSTACLES} />
          {homePhase === 'walk' && <GuideMarker position={[DOCK.pos[0] + 1.3, 0, DOCK.pos[2]]} />}
          <StationPrompt position={[DOCK.pos[0] + 0.1, 1.55, DOCK.pos[2]]} label={COPY.apartment.prompt} near={near} enabled={homePhase === 'walk'} onTrigger={() => actions.setHomePhase('pickup')} />
        </>
      )}
    </>
  )
}
