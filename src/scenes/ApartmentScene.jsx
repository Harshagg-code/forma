import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { Hdri, useCloseUp } from './look.jsx'
import Apartment, { APT_TIMES } from '../environments/Apartment.jsx'
import { APT_MIRROR, APT_OBSTACLES, DECAY_TIMES, DOCK, HEADS_ROW, SEASON_TIMES } from '../environments/layout.js'
import { FACE_PRESETS } from '../avatars/facePresets.js'
import { COPY } from '../content/copy.js'
import { quick } from '../state/tempo.js'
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
const SHOT_APP = { pos: [-1.2, 1.55, 2.5], target: [-4.2, 1.4, 0.3], duration: 1.8 }
// scene 04's home beat: over her shoulder, so her face is only ever seen in the mirror, under the mask
const SHOT_MASK = { pos: [-2.0, 1.62, 0.4], target: [-4.9, 1.5, -0.3], duration: 1.8 }
const MASK_HOME = 10 // s at the mirror before heading back to the clinic (the beat's narration is waited for as well)
// over her shoulder at the mirror: her reflected face fills the frame and the wand is dragged over it
const SHOT_WAND = { pos: [-3.25, 1.66, -0.95], target: [-5.0, 1.57, -0.75], duration: 2.2 }
// scene 08: the opening is the dock (SHOT_KEY: wand untouched, "SYNC OVERDUE"), then close on her face in the mirror
// `via` swings the move out into the room so it never passes through her
const SHOT_DECAY = { pos: [-3.4, 1.62, -1.3], target: [-5.0, 1.575, -0.78], duration: 2.4, via: { pos: [-1.9, 1.65, 0.2], target: [-5.0, 1.5, 0] } }
const DECAY_FACE = { dock: 's07', mirror: 'lapse3', alerts: 'decayed', fade: 'decayed' }
// the optimised sheen goes as the profile comes apart (mix / roughness feed Avatar's `look`)
const DECAY_LOOK = { dock: { mix: 0.45, rough: 0.8 }, mirror: { mix: 0.3, rough: 0.6 }, alerts: { mix: 0.12, rough: 0.4 }, fade: { mix: 0.12, rough: 0.4 } }
// her face in the mirror on the same framing for scene 07's morph, a little wider
const SHOT_MORPH = { ...SHOT_DECAY, target: [-5.0, 1.56, -1.08] }
const MORPH_RATE = 0.17 // face blend rate: about 4 s to settle
const SHOT_HEADS = { pos: [0, 1.6, 0.1], target: [0, 1.58, HEADS_ROW.z], duration: 3 }

export default function ApartmentScene({ scene, maskBeat, onBeat, spawn, bounds, homePhase, decayPhase, seasonPhase, season, selectedFace, actions, onExit }) {
  const s6 = scene === 6
  const s7 = scene === 7
  const s8 = scene === 8
  const exitRef = useRef(onExit)
  exitRef.current = onExit
  // scene 08: dock -> mirror -> notifications -> they fade -> the Archive (the exit also waits for the narration)
  useEffect(() => {
    if (!s8) return undefined
    const go = (s, fn) => { const t = setTimeout(fn, s * 1000); return () => clearTimeout(t) }
    const set = actions.setDecayPhase
    if (decayPhase === 'dock') return go(DECAY_TIMES.dock, () => set('mirror'))
    if (decayPhase === 'mirror') return go(DECAY_TIMES.mirror, () => set('alerts'))
    if (decayPhase === 'alerts') return go(DECAY_TIMES.alerts, () => set('fade'))
    return go(DECAY_TIMES.fade, () => exitRef.current?.())
  }, [s8, decayPhase, actions])
  // how far gone her face is, 0..1, from the moment the camera turns to the mirror
  const decay = useRef(decayPhase === 'alerts' ? DECAY_TIMES.mirror / (DECAY_TIMES.mirror + DECAY_TIMES.alerts) : decayPhase === 'fade' ? 1 : 0)
  useFrame((_, dt) => {
    if (s8 && decayPhase !== 'dock') decay.current = Math.min(1, decay.current + Math.min(dt, 0.1) / (DECAY_TIMES.mirror + DECAY_TIMES.alerts))
  })
  const lapse = useMemo(() => (s8 ? { preset: DECAY_FACE[decayPhase], look: DECAY_LOOK[decayPhase], rate: 0.15, decay } : undefined), [s8, decayPhase])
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
    if (homePhase === 'done') { const t = setTimeout(() => onExit?.(), APT_TIMES.hold * 1000); return () => clearTimeout(t) }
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
      const a = setTimeout(() => setLate(true), quick(600))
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
  const preset = s6 ? chosen : s8 ? DECAY_FACE[decayPhase] : late || seasonPhase === 'heads' ? 's07' : 's06'
  const wandCam = s6 && !maskBeat && (homePhase === 'wand' || homePhase === 'return')
  const atDock = s8 && decayPhase === 'dock'
  const shot = maskBeat ? SHOT_MASK : s8 ? (atDock ? SHOT_KEY : SHOT_DECAY) : s6 ? (wandCam ? SHOT_WAND : SHOT_KEY) : seasonPhase === 'morph' ? SHOT_MORPH : seasonPhase === 'heads' ? SHOT_HEADS : SHOT_APP
  const near = (p) => Math.hypot(p.x - (DOCK.pos[0] + 1.3), p.z - DOCK.pos[2]) < 1.5
  // depth of field only on close shots: the mirror (mask, wand, upgrade, lapse) and the dock that opens the lapse.
  // A mirror writes the depth of its own glass, so focusing there keeps the whole reflection sharp.
  const atMirror = maskBeat || wandCam || (s8 && !atDock) || (s7 && seasonPhase === 'morph')
  useCloseUp(atMirror ? APT_MIRROR.pos : atDock ? SHOT_KEY.target : null, atDock ? 0.7 : 1.5, 3.5)

  return (
    <>
      <color attach="background" args={['#2b2326']} />
      <fog attach="fog" args={['#2b2326', 40, 250]} />

      {/* night: dim cool ambient, pale moonlight, and warm pools of interior light */}
      <hemisphereLight args={['#6a7694', '#2a2325', 0.3]} />
      <directionalLight position={[-80, 70, -50]} intensity={0.45} color="#9fb2d4" />
      <pointLight position={[-2.2, 2.7, 0.3]} intensity={6} distance={11} decay={1.3} color="#ffc98f" />
      <pointLight position={[2.4, 2.7, -0.8]} intensity={6} distance={11} decay={1.3} color="#ffc98f" />
      <pointLight position={[-3.4, 2.5, 1.3]} intensity={3.5} distance={6} decay={1.3} color="#ffe2bd" />
      <Hdri env="apartment" />

      <Apartment
        phase={maskBeat ? 'walk' : s8 ? 'lapse' : s6 ? homePhase : 'done'} s6={s6 && !maskBeat} onWand={() => actions.setHomePhase('return')} onZone={actions.setWandDone} season={season} preset={preset} maskMode={maskBeat} selectedFace={selectedFace}
        syncing={s7 && seasonPhase !== 'ready' ? 'on' : 'off'} headsOn={s7 && seasonPhase === 'heads'} lapse={lapse} morph={s7 && (seasonPhase === 'morph' || seasonPhase === 'heads')} faceRate={s7 && seasonPhase === 'morph' ? (late ? MORPH_RATE : 4) : undefined}
      />

      {takeover ? (
        <CameraRig shot={shot} initial={pose.current ?? { pos: spawn.pos, target: spawn.look }} fov={maskBeat ? 42 : wandCam ? 22 : s8 ? (atDock ? 42 : 13.5) : s6 ? 42 : seasonPhase === 'morph' ? 20 : seasonPhase === 'heads' ? 30 : 45} parallax={wandCam ? 0 : s8 && !atDock ? 0.08 : 0.3} />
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
