import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'

// Scan Suite (scene 03) overlay: the movement hint on entry, status while scanning, then where to go next.
// The result lines themselves are on the hologram panel in the scene.
export default function ScanUI() {
  const { state } = useExperience()
  return (
    <div className="scene-ui">
      {state.scanPhase === 'idle' && <p className="entry-hint">{COPY.hint}</p>}
      {state.scanPhase === 'scanning' && <p className="status">{COPY.scan.analysing}</p>}
      {state.scanPhase === 'done' && <div className="guide guide--late guide--bottom guide--dark">{COPY.guidance.clinic1}</div>}
    </div>
  )
}
