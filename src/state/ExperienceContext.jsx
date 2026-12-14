import { createContext, useContext, useMemo, useReducer } from 'react'
import { SCORES } from '../content/copy.js'

const SCENE_COUNT = 10

const initialState = {
  stage: 'landing', // 'landing' | 1..10 | 'end'
  selectedFace: 'original', // 'original' | 'refined' | 'elevated' | 'signature'
  faceFitScore: SCORES.mirror, // current score: mirror 58, baseline 62 from scene 03
  targetScore: null, // score of the chosen profile (76 / 84 / 88), set when a face is selected
  atelierPhase: 'walk', // scene 04: 'walk' | 'design' | 'compare' | 'print' | 'done' | 'pickup' | 'tryon' | 'timecard' | 'home' | 'return'
  permanencePhase: 'walk', // scene 05: 'walk' | 'authorising' | 'applying' | 'done'
  homePhase: 'walk', // scene 06: 'walk' | 'pickup' | 'wand' | 'return' | 'docking' | 'key' | 'done'
  decayPhase: 'dock', // scene 08 (missed maintenance): 'dock' | 'mirror' | 'alerts' | 'fade'
  wandDone: 0, // scene 06: zones the wand has finished (the on-screen checklist)
  archivePhase: 'walk', // scene 10: 'walk' | 'silence' | 'statement'
  seasonPhase: 'ready', // scene 07: 'ready' | 'syncing' | 'heads'
  season: 'S06', // 'S06' | 'S07'
  maintenanceProgress: 0, // 0..100, night-wand sync / maintenance routine
  scanPhase: 'idle', // scenes 02 (public mirror) and 03: 'idle' | 'scanning' | 'done'
  muted: false,
  subtitlesOn: false,
  quality: 'high', // 'high' | 'low' (low drops the costly post effects); Q or the HUD button
}

// Moving into scene n: reset per-scene state and set the score that scene shows.
function enter(state, n) {
  return {
    ...state,
    stage: n,
    scanPhase: n === 2 || n === 3 ? 'idle' : state.scanPhase,
    atelierPhase: n === 4 ? 'walk' : state.atelierPhase,
    permanencePhase: n === 5 ? 'walk' : state.permanencePhase,
    homePhase: n === 6 ? 'walk' : state.homePhase,
    wandDone: n === 6 ? 0 : state.wandDone,
    decayPhase: n === 8 ? 'dock' : state.decayPhase,
    seasonPhase: n === 7 ? 'ready' : state.seasonPhase,
    archivePhase: n === 10 ? 'walk' : state.archivePhase,
    faceFitScore: n <= 2 ? SCORES.mirror : SCORES.baseline,
  }
}

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return state.stage === 'landing' ? enter(state, 1) : state
    case 'nextScene':
      if (typeof state.stage !== 'number') return state
      // the Resistance scene (09) is out of the main flow: 08 goes straight to the Archive (?scene=9 still works)
      return state.stage >= SCENE_COUNT ? { ...state, stage: 'end' } : enter(state, state.stage === 8 ? 10 : state.stage + 1)
    case 'goToScene':
      return action.n >= 1 && action.n <= SCENE_COUNT ? enter(state, action.n) : state
    case 'setDecayPhase':
      return state.stage === 8 ? { ...state, decayPhase: action.phase } : state
    case 'setWandDone':
      return state.stage === 6 ? { ...state, wandDone: action.n } : state
    case 'startScan':
      return (state.stage === 2 || state.stage === 3) && state.scanPhase === 'idle' ? { ...state, scanPhase: 'scanning' } : state
    case 'finishScan':
      return state.scanPhase === 'scanning' ? { ...state, scanPhase: 'done' } : state
    case 'setAtelierPhase':
      return state.stage === 4 ? { ...state, atelierPhase: action.phase } : state
    case 'setPermanencePhase':
      return state.stage === 5 ? { ...state, permanencePhase: action.phase } : state
    case 'setHomePhase':
      return state.stage === 6 ? { ...state, homePhase: action.phase } : state
    case 'setSeasonPhase':
      return state.stage === 7 ? { ...state, seasonPhase: action.phase, season: action.phase === 'heads' ? 'S07' : state.season } : state
    case 'setArchivePhase':
      return state.stage === 10 ? { ...state, archivePhase: action.phase } : state
    case 'selectFace':
      return { ...state, selectedFace: action.face, targetScore: SCORES.profiles[action.face] ?? null }
    case 'setSeason':
      return { ...state, season: action.season }
    case 'setMaintenance':
      return { ...state, maintenanceProgress: Math.min(100, Math.max(0, action.progress)) }
    case 'toggleMute':
      return { ...state, muted: !state.muted }
    case 'toggleQuality':
      return { ...state, quality: state.quality === 'high' ? 'low' : 'high' }
    case 'toggleSubtitles':
      return { ...state, subtitlesOn: !state.subtitlesOn }
    case 'restart':
      // keep the viewer's audio / subtitle preferences
      return { ...initialState, muted: state.muted, subtitlesOn: state.subtitlesOn, quality: state.quality }
    default:
      return state
  }
}

// Debug: ?scene=N jumps straight to scene N.
function init() {
  const q = new URLSearchParams(window.location.search)
  const n = Number(q.get('scene'))
  if (!(Number.isInteger(n) && n >= 1 && n <= SCENE_COUNT)) return initialState
  const s = enter(q.get('quality') === 'low' ? { ...initialState, quality: 'low' } : initialState, n)
  // ?scene=4&phase=home etc. jumps into a beat of scene 04 (debug)
  const phase = q.get('phase')
  if (n === 6 && phase) return { ...s, homePhase: phase, wandDone: ['return', 'docking', 'key', 'done'].includes(phase) ? 4 : 0 } // ?scene=6&phase=wand etc.
  if (n === 5 && ['authorising', 'applying'].includes(phase)) return { ...s, permanencePhase: phase } // ?scene=5&phase=applying
  if (n === 8 && ['mirror', 'alerts', 'fade'].includes(phase)) return { ...s, decayPhase: phase } // ?scene=8&phase=alerts
  if (n === 7 && phase === 'morph') return { ...s, seasonPhase: 'morph' }
  return n === 4 && phase ? { ...s, atelierPhase: phase, selectedFace: 'elevated' } : s
}

const ExperienceContext = createContext(null)

export function ExperienceProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, undefined, init)
  const actions = useMemo(
    () => ({
      start: () => dispatch({ type: 'start' }),
      nextScene: () => dispatch({ type: 'nextScene' }),
      goToScene: (n) => dispatch({ type: 'goToScene', n }),
      startScan: () => dispatch({ type: 'startScan' }),
      finishScan: () => dispatch({ type: 'finishScan' }),
      setAtelierPhase: (phase) => dispatch({ type: 'setAtelierPhase', phase }),
      setPermanencePhase: (phase) => dispatch({ type: 'setPermanencePhase', phase }),
      setHomePhase: (phase) => dispatch({ type: 'setHomePhase', phase }),
      setDecayPhase: (phase) => dispatch({ type: 'setDecayPhase', phase }),
      setWandDone: (n) => dispatch({ type: 'setWandDone', n }),
      setSeasonPhase: (phase) => dispatch({ type: 'setSeasonPhase', phase }),
      setArchivePhase: (phase) => dispatch({ type: 'setArchivePhase', phase }),
      selectFace: (face) => dispatch({ type: 'selectFace', face }),
      setSeason: (season) => dispatch({ type: 'setSeason', season }),
      setMaintenance: (progress) => dispatch({ type: 'setMaintenance', progress }),
      toggleMute: () => dispatch({ type: 'toggleMute' }),
      toggleSubtitles: () => dispatch({ type: 'toggleSubtitles' }),
      toggleQuality: () => dispatch({ type: 'toggleQuality' }),
      restart: () => dispatch({ type: 'restart' }),
    }),
    [],
  )
  const value = useMemo(() => ({ state, actions }), [state, actions])
  return <ExperienceContext.Provider value={value}>{children}</ExperienceContext.Provider>
}

export function useExperience() {
  const ctx = useContext(ExperienceContext)
  if (!ctx) throw new Error('useExperience must be used inside ExperienceProvider')
  return ctx
}
