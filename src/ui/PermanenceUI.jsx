import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import { quick } from '../state/tempo.js'

// Permanence Suite (scene 05) overlay: the movement hint on entry, then the three authorisation lines, one after
// another, once the ampoule is activated. The scene (ClinicScene) times the phases; the lines are CSS-delayed.
export default function PermanenceUI() {
  const { state } = useExperience()
  const phase = state.permanencePhase
  const { confirmed, accepted, authorised } = COPY.commitment
  return (
    <div className="scene-ui">
      {phase === 'walk' && <p className="entry-hint">{COPY.hint}</p>}
      {phase !== 'walk' && (
        <ol className="auth">
          {[confirmed, accepted, authorised].map((l, i) => (
            <li key={l} className="auth__line" style={{ animationDelay: `${quick(0.4 + i * 2.2)}s` }}>{l}</li>
          ))}
        </ol>
      )}
    </div>
  )
}
