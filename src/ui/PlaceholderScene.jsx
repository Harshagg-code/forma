import { getScene } from '../content/scenes.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import { useFade } from './Fade.jsx'

// Stand-in for scenes whose environment isn't built yet.
export default function PlaceholderScene({ over = false }) {
  const { state, actions } = useExperience()
  const fadeThrough = useFade()
  const isEnd = state.stage === 'end'
  const scene = isEnd ? null : getScene(state.stage)
  return (
    <div className={`placeholder ${over ? 'placeholder--over' : ''}`}>
      <p className="placeholder__num">
        {isEnd ? 'Fin' : `Scene ${String(scene.id).padStart(2, '0')} of 10 · ${scene.environment}`}
      </p>
      <h2 className="placeholder__title">{isEnd ? 'The End' : scene.title}</h2>
      <button className="glass-btn" onClick={() => fadeThrough(isEnd ? actions.restart : actions.nextScene)}>
        {isEnd ? 'Restart' : 'Continue'}
      </button>
    </div>
  )
}
