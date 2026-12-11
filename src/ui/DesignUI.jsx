import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import { useFade } from './Fade.jsx'

// Atelier (scene 04): choose a face, then confirm.
export default function DesignUI() {
  const { state, actions } = useExperience()
  const fadeThrough = useFade()
  const chosen = state.selectedFace !== 'original'
  return (
    <>
      <p className="scene2__heading">{COPY.design.heading}</p>
      <div className="scene-ui scene-ui--design">
        <p className="status">{COPY.design.hint}</p>
        <div className="options">
          {COPY.design.options.map((o) => (
            <button
              key={o.id}
              className={`option ${state.selectedFace === o.id ? 'option--on' : ''}`}
              onClick={() => actions.selectFace(o.id)}
            >
              <span className="option__head"><span className="option__name">{o.name}</span><span className="option__score">{o.score}</span></span>
              <span className="option__line">{o.line}</span>
            </button>
          ))}
        </div>
        <div className={`confirm ${chosen ? 'confirm--on' : ''}`}>
          <button className="glass-btn" disabled={!chosen} onClick={() => fadeThrough(actions.nextScene)}>
            {COPY.design.confirm}
          </button>
        </div>
      </div>
    </>
  )
}
