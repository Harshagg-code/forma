import { createContext, useContext, useMemo, useReducer } from 'react'

const initialState = {
  stage: 'landing', // 'landing' | 1..6 | 'end'
  selectedFace: 'original', // 'original' | 'refined' | 'elevated' | 'signature'
  faceFitScore: 68,
  chosenTier: null,
  muted: false,
  subtitlesOn: false,
}

function reducer(state, action) {
  switch (action.type) {
    case 'start':
      return state.stage === 'landing' ? { ...state, stage: 1 } : state
    case 'nextScene':
      if (typeof state.stage !== 'number') return state
      return { ...state, stage: state.stage >= 6 ? 'end' : state.stage + 1 }
    case 'goToScene':
      return action.n >= 1 && action.n <= 6 ? { ...state, stage: action.n } : state
    case 'selectFace':
      return { ...state, selectedFace: action.face }
    case 'chooseTier':
      return { ...state, chosenTier: action.tier }
    case 'toggleMute':
      return { ...state, muted: !state.muted }
    case 'toggleSubtitles':
      return { ...state, subtitlesOn: !state.subtitlesOn }
    case 'restart':
      // keep the viewer's audio / subtitle preferences
      return { ...initialState, muted: state.muted, subtitlesOn: state.subtitlesOn }
    default:
      return state
  }
}

const ExperienceContext = createContext(null)

export function ExperienceProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, initialState)
  const actions = useMemo(
    () => ({
      start: () => dispatch({ type: 'start' }),
      nextScene: () => dispatch({ type: 'nextScene' }),
      goToScene: (n) => dispatch({ type: 'goToScene', n }),
      selectFace: (face) => dispatch({ type: 'selectFace', face }),
      chooseTier: (tier) => dispatch({ type: 'chooseTier', tier }),
      toggleMute: () => dispatch({ type: 'toggleMute' }),
      toggleSubtitles: () => dispatch({ type: 'toggleSubtitles' }),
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
