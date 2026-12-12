import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'

// Apartment (scene 06) overlay: movement hint, guidance to the dock, then a quiet status line during the routine.
// The mirror's widgets and the checklist are in the scene.
export default function ApartmentUI() {
  const { state } = useExperience()
  const phase = state.homePhase
  return (
    <div className="scene-ui">
      {phase === 'walk' && <p className="entry-hint">{COPY.hint}</p>}
      {phase === 'walk' && <div className="guide guide--late guide--bottom guide--dark">{COPY.guidance.home}</div>}
      {phase === 'routine' && <p className="status">{COPY.apartment.running}</p>}
    </div>
  )
}
