import { SCENE_TITLES } from '../content/scenes.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import { useFade } from './Fade.jsx'

export default function PlaceholderScene() {
  const { state, actions } = useExperience()
  const fadeThrough = useFade()
  const isEnd = state.stage === 'end'
  return (
    <div className={`placeholder ${state.stage === 1 || state.stage === 2 ? 'placeholder--over' : ''}`}>
      <p className="placeholder__num">{isEnd ? 'Fin' : `Scene ${state.stage} of 6`}</p>
      <h2 className="placeholder__title">{isEnd ? 'The End' : SCENE_TITLES[state.stage]}</h2>
      <button
        className="glass-btn"
        onClick={() => fadeThrough(isEnd ? actions.restart : actions.nextScene)}
      >
        {isEnd ? 'Restart' : 'Continue'}
      </button>
    </div>
  )
}
