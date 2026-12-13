import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'

// Atelier (scene 04) overlay, by phase: walk to the screen, choose a profile, approve the comparison,
// then, with the mask in its case: take it, try it on (caption), the time card, and guidance to the Permanence Suite on return.
export default function DesignUI() {
  const { state, actions } = useExperience()
  const phase = state.atelierPhase
  const chosen = state.selectedFace !== 'original'
  if (phase === 'walk') {
    return <div className="scene-ui"><p className="entry-hint">{COPY.hint}</p></div>
  }
  if (phase === 'design') {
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
            <button className="glass-btn" disabled={!chosen} onClick={() => actions.setAtelierPhase('compare')}>
              {COPY.design.confirm}
            </button>
          </div>
        </div>
      </>
    )
  }
  if (phase === 'compare') {
    return (
      <div className="scene-ui scene-ui--design">
        <button className="glass-btn" onClick={() => actions.setAtelierPhase('print')}>{COPY.design.approve}</button>
      </div>
    )
  }
  if (phase === 'done') return <div className="guide guide--late guide--bottom guide--dark">{COPY.mask.pickup}</div>
  if (phase === 'tryon') return <p className="scene2__heading">{COPY.mask.caption}</p>
  if (phase === 'timecard') return <div className="timecard"><p>{COPY.mask.timecard}</p></div>
  if (phase === 'return') return <div className="guide guide--late guide--bottom guide--dark">{COPY.guidance.clinic3}</div>
  return null
}
