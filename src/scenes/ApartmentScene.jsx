import { useEffect, useMemo, useRef, useState } from 'react'
import { Environment, Lightformer } from '@react-three/drei'
import Apartment, { APT_TIMES } from '../environments/Apartment.jsx'
import { APT_OBSTACLES, DOCK, HEADS_ROW, SEASON_TIMES } from '../environments/layout.js'
import { FACE_PRESETS } from '../avatars/facePresets.js'
import { COPY } from '../content/copy.js'
import { whenNarrationDone } from '../state/audio.js'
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
// scene 08: the opening is the dock (SHOT_KEY: wand untouched, "SYNC OVERDUE"), then the over-the-shoulder mirror view
const SHOT_LAPSE = { pos: [-3.4, 1.62, -1.3], target: [-5.0, 1.56, -1.08], duration: 0 } // from beside her, so the mirror's near edge is in frame and the face fills about a third of the height
const LAPSE_FACE = { start: 's07', step1: 'lapse1', step2: 'lapse2', step3: 'lapse3', end: 'lapse3' }
// her skin loses a little of its optimised sheen as the profile lapses (mix / roughness feed Avatar's `look`)
const LAPSE_LOOK = { s07: { mix: 0.45, rough: 0.8 }, lapse1: { mix: 0.42, rough: 0.74 }, lapse2: { mix: 0.38, rough: 0.66 }, lapse3: { mix: 0.32, rough: 0.58 } }
const SHOT_MORPH = SHOT_LAPSE // scene 07's morph: the same mirror framing as the lapse
const MORPH_RATE = 0.12 // face blend rate: about 5 s to settle
const SHOT_HEADS = { pos: [0, 1.6, 0.1], target: [0, 1.58, HEADS_ROW.z], duration: 3 }

export default function ApartmentScene({ scene, maskBeat, onBeat, onLapse, spawn, bounds, homePhase, lapsePhase, seasonPhase, season, selectedFace, actions, onExit }) {
  const s6 = scene === 6
  const s7 = scene === 7
  const s8 = scene === 8
  const exitRef = useRef(onExit)
  exitRef.current = onExit
  const lapseRef = useRef(onLapse)
  lapseRef.current = onLapse
  // scene 08: the phase steps (through a fade that waits for the narration), and her face follows each step after its time card
  const [lapseFace, setLapseFace] = useState(LAPSE_FACE[lapsePhase] ?? 's07')
  const faceAtMount = useRef(lapseFace)
  useEffect(() => {
    if (!s8) return undefined
    const t = setTimeout(() => setLapseFace(LAPSE_FACE[lapsePhase]), lapsePhase === 'start' || lapsePhase === 'end' ? 0 : 2000)
    return () => clearTimeout(t)
  }, [s8, lapsePhase])
  useEffect(() => {
    if (!s8) return undefined
    const go = (phase, s) => { const t = setTimeout(() => lapseRef.current?.(phase), s * 1000); return () => clearTimeout(t) }
    if (lapsePhase === 'start') return go('step1', 6.5)
    if (lapsePhase === 'step1') return go('step2', 11)
    if (lapsePhase === 'step2') return go('step3', 11)
    if (lapsePhase === 'step3') return go('end', 11)
    if (lapsePhase === 'end') { const t = setTimeout(() => exitRef.current?.(), 9000); return () => clearTimeout(t) }
    return undefined
  }, [s8, lapsePhase])
  const lapse = useMemo(() => (s8 ? { preset: lapseFace, look: LAPSE_LOOK[lapseFace], rate: lapseFace === faceAtMount.current ? 4 : 0.15 } : undefined), [s8, lapseFace])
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
    if (s6 || s8 || maskBeat) return undefined
    if (seasonPhase === 'syncing') { // the key syncs, then (once the narration is done) the cut to her mirror
      let off = false
      const a = setTimeout(() => whenNarrationDone(() => { if (!off) actions.setSeasonPhase('morph') }), (SEASON_TIMES.sync + 0.6) * 1000)
      return () => { off = true; clearTimeout(a) }
    }
    if (seasonPhase === 'morph') { // her face blends from Season 06 to 07 after a short beat, then the three heads
      const a = setTimeout(() => setLate(true), 600)
      const b = setTimeout(() => actions.setSeasonPhase('heads'), SEASON_TIMES.morph * 1000)
      return () => { clearTimeout(a); clearTimeout(b) }
    }
    if (seasonPhase === 'heads') { const t = setTimeout(() => onExit?.(), SEASON_TIMES.heads * 1000); return () => clearTimeout(t) }
  }, [s6, s8, maskBeat, seasonPhase, actions, onExit])

  const takeover = s6 && !maskBeat ? homePhase !== 'walk' : true
  useEffect(() => {
    if (!takeover) return undefined
    const release = () => { if (document.pointerLockElement) document.exitPointerLock() }
    release()
    document.addEventListener('pointerlockchange', release)
    return () => document.removeEventListener('pointerlockchange', release)
  }, [takeover])

  const chosen = selectedFace in FACE_PRESETS && selectedFace !== 'original' ? selectedFace : 'elevated'
  const preset = s6 ? chosen : s8 ? lapseFace : late || seasonPhase === 'heads' ? 's07' : 's06'
  const wandCam = s6 && !maskBeat && (homePhase === 'wand' || homePhase === 'return')
  const shot = maskBeat ? SHOT_MASK : s8 ? (lapsePhase === 'start' ? SHOT_KEY : SHOT_LAPSE) : s6 ? (wandCam ? SHOT_WAND : SHOT_KEY) : seasonPhase === 'morph' ? SHOT_MORPH : seasonPhase === 'heads' ? SHOT_HEADS : SHOT_APP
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
        phase={maskBeat ? 'walk' : s8 ? 'lapse' : s6 ? (homePhase === 'phone' ? 'done' : homePhase) : 'done'} s6={s6 && !maskBeat} onWand={() => actions.setHomePhase('return')} onZone={actions.setWandDone} season={season} preset={preset} maskMode={maskBeat} selectedFace={selectedFace}
        syncing={s7 && seasonPhase !== 'ready' ? 'on' : 'off'} headsOn={s7 && seasonPhase === 'heads'} lapse={lapse} morph={s7 && (seasonPhase === 'morph' || seasonPhase === 'heads')} faceRate={s7 && seasonPhase === 'morph' ? (late ? MORPH_RATE : 4) : undefined}
      />

      {takeover ? (
        <CameraRig shot={shot} initial={pose.current ?? { pos: spawn.pos, target: spawn.look }} fov={maskBeat ? 42 : wandCam ? 22 : s8 ? (lapsePhase === 'start' ? 42 : 20) : s6 ? 42 : seasonPhase === 'morph' ? 20 : seasonPhase === 'heads' ? 30 : 45} parallax={wandCam ? 0 : 0.3} />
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
