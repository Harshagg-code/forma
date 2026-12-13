import { useEffect, useRef, useSyncExternalStore } from 'react'
import { useExperience } from '../state/ExperienceContext.jsx'
import { useFade } from './Fade.jsx'
import { envFor, getScene } from '../content/scenes.js'
import { COPY } from '../content/copy.js'
import * as audio from '../state/audio.js'

// Drives the audio engine from app state. Renders nothing.
export function AudioLayer() {
  const { state } = useExperience()
  const prev = useRef({})

  useEffect(() => audio.installUnlock(), [])
  useEffect(() => {
    audio.setMuted(state.muted)
  }, [state.muted])

  // narration + ambience follow the scene
  useEffect(() => {
    const scene = typeof state.stage === 'number' ? getScene(state.stage) : null
    if (scene) audio.playNarration(scene.id)
    else audio.stopNarration()
    if (prev.current.stage !== undefined && prev.current.stage !== state.stage) audio.sfx('whoosh')
    prev.current.stage = state.stage
  }, [state.stage])

  // the ambient bed follows what is on screen (scene 04's home beat is the apartment)
  const env = envFor(state)
  useEffect(() => {
    audio.setEnvironment(env ?? (state.stage === 'landing' ? 'clinic' : state.stage === 'end' ? 'archive' : null))
  }, [env, state.stage])

  // scene 04's short narrations: the mirror try-on, and two months later at home
  useEffect(() => {
    if (state.stage === 4 && (state.atelierPhase === 'tryon' || state.atelierPhase === 'home')) audio.playBeat(4, state.atelierPhase)
  }, [state.stage, state.atelierPhase])

  // scene 06's phone beat
  useEffect(() => {
    if (state.stage === 6 && state.homePhase === 'phone') audio.playBeat(6, 'phone')
  }, [state.stage, state.homePhase])

  // scene 07: the face changes at her mirror
  useEffect(() => {
    if (state.stage === 7 && state.seasonPhase === 'morph') audio.playBeat(7, 'morph')
  }, [state.stage, state.seasonPhase])

  // scene 08's steps: the lapse narrates as it goes
  useEffect(() => {
    if (state.stage === 8 && state.lapsePhase !== 'start') audio.playBeat(8, state.lapsePhase)
  }, [state.stage, state.lapsePhase])

  // the archive's silence
  useEffect(() => {
    audio.duckAmbient(state.stage === 10 && state.archivePhase !== 'walk')
  }, [state.stage, state.archivePhase])

  // small UI sounds on phase changes (prev ref keeps StrictMode's double effect quiet)
  useEffect(() => {
    const p = prev.current
    const note = (key, val, map) => {
      if (p[key] !== undefined && p[key] !== val && map[val]) audio.sfx(map[val])
      p[key] = val
    }
    note('scan', state.scanPhase, { scanning: 'scan', done: 'confirm' })
    note('atelier', state.atelierPhase, { design: 'confirm', print: 'activate', done: 'confirm', pickup: 'activate', tryon: 'confirm', timecard: 'whoosh', return: 'confirm' })
    note('perm', state.permanencePhase, { authorising: 'confirm', applying: 'activate', done: 'confirm' })
    note('home', state.homePhase, { pickup: 'activate', docking: 'activate', key: 'confirm', done: 'confirm', phone: 'activate' })
    note('lapse', state.lapsePhase, { step1: 'whoosh', step2: 'whoosh', step3: 'whoosh', end: 'tick' })
    note('season', state.seasonPhase, { syncing: 'activate', morph: 'scan', heads: 'confirm' })
    note('archive', state.archivePhase, { silence: 'activate' })
  }, [state.scanPhase, state.atelierPhase, state.permanencePhase, state.homePhase, state.seasonPhase, state.archivePhase, state.lapsePhase])

  // every button gets a soft click; M mutes, C toggles subtitles
  useEffect(() => {
    const onDown = (e) => { if (e.target.closest?.('button')) audio.sfx('click') }
    window.addEventListener('pointerdown', onDown)
    return () => window.removeEventListener('pointerdown', onDown)
  }, [])
  return null
}

const Icon = {
  cc: <svg viewBox="0 0 24 24"><rect x="3" y="5.5" width="18" height="13" rx="2.5" /><path d="M10 10.2a2.2 2.2 0 1 0 0 3.6M16.5 10.2a2.2 2.2 0 1 0 0 3.6" /></svg>,
  sound: <svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11" /></svg>,
  mute: <svg viewBox="0 0 24 24"><path d="M4 9.5h3.5L12 6v12l-4.5-3.5H4z" /><path d="M16 9.5l5 5M21 9.5l-5 5" /></svg>,
  restart: <svg viewBox="0 0 24 24"><path d="M5 12a7 7 0 1 0 2.3-5.2" /><path d="M5 4.5v4h4" /></svg>,
}

// Minimal scene indicator (top left) and subtitles / mute / restart (top right)
export function Hud() {
  const { state, actions } = useExperience()
  const fadeThrough = useFade()
  const scene = typeof state.stage === 'number' ? getScene(state.stage) : null
  const home = state.stage === 4 && state.atelierPhase === 'home' // scene 04's beat at the apartment: no scene number, just where she is

  useEffect(() => {
    const onKey = (e) => {
      if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return
      if (e.code === 'KeyM') { audio.sfx('toggle'); actions.toggleMute() }
      if (e.code === 'KeyC') { audio.sfx('toggle'); actions.toggleSubtitles() }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [actions])

  if (state.stage === 'landing') return null
  const restart = () => fadeThrough(actions.restart)
  return (
    <>
      {home && <div className="hud-scene"><span className="hud-scene__title">{COPY.mask.home}</span></div>}
      {scene && !home && (
        <div className="hud-scene" aria-label={`Scene ${scene.id} of 10`}>
          <span className="hud-scene__no">{String(scene.id).padStart(2, '0')}</span>
          <span className="hud-scene__dots">
            {Array.from({ length: 10 }, (_, i) => <i key={i} className={i + 1 === scene.id ? 'on' : i + 1 < scene.id ? 'past' : ''} />)}
          </span>
          <span className="hud-scene__title">{scene.title}</span>
        </div>
      )}
      <div className="hud-tools">
        <button className={`hud-btn ${state.subtitlesOn ? 'hud-btn--on' : ''}`} onClick={actions.toggleSubtitles} aria-pressed={state.subtitlesOn} aria-label="Subtitles (C)" title="Subtitles (C)">{Icon.cc}</button>
        <button className={`hud-btn ${state.muted ? 'hud-btn--on' : ''}`} onClick={actions.toggleMute} aria-pressed={state.muted} aria-label={state.muted ? 'Unmute (M)' : 'Mute (M)'} title={state.muted ? 'Unmute (M)' : 'Mute (M)'}>{state.muted ? Icon.mute : Icon.sound}</button>
        <button className="hud-btn" onClick={restart} aria-label="Restart" title="Restart">{Icon.restart}</button>
      </div>
    </>
  )
}

export function Subtitles() {
  const { state } = useExperience()
  const { cue, waiting } = useSyncExternalStore(audio.subscribe, audio.getSnapshot)
  return (
    <>
      {waiting && <div className={`listen ${state.subtitlesOn ? 'listen--up' : ''}`} role="status">listening…</div>}
      {state.subtitlesOn && cue && <div className="subs" key={cue} role="status"><p>{cue}</p></div>}
    </>
  )
}
