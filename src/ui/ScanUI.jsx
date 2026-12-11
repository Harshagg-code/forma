import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import { useDelayed } from './useTimers.js'

// Clinic scan (scene 03) bottom overlay: scanning status, then the call to action once the result has played.
export default function ScanUI() {
  const { state, actions } = useExperience()
  const showCta = useDelayed(state.scanPhase === 'done', 3600)
  return (
    <div className="scene-ui">
      {state.scanPhase === 'idle' && <p className="entry-hint">{COPY.hint}</p>}
      {state.scanPhase === 'scanning' && <p className="status">{COPY.scan.analysing}</p>}
      {showCta && (
        <div className="cta">
          <p className="cta__line">{COPY.result.improvements}</p>
          {/* scene 1 -> 2 is a camera move, not a fade */}
          <button className="glass-btn" onClick={actions.nextScene}>{COPY.result.cta}</button>
        </div>
      )}
    </div>
  )
}
