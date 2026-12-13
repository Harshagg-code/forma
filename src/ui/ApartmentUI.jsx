import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'

// Apartment (scene 06) overlay: movement hint, guidance to the dock; while the wand is in use the checklist, a drag hint,
// and "press E to put the wand back". The mirror's widgets and the dock status are in the scene.
export default function ApartmentUI() {
  const { state } = useExperience()
  const phase = state.homePhase
  return (
    <div className="scene-ui">
      {phase === 'walk' && <p className="entry-hint">{COPY.hint}</p>}
      {phase === 'walk' && <div className="guide guide--late guide--bottom guide--dark">{COPY.guidance.home}</div>}
      {(phase === 'wand' || phase === 'return') && (
        <div className="wandlist">
          <h3>{COPY.apartment.routine}</h3>
          {COPY.apartment.wandZones.map((z, i) => (
            <p key={z} className={i < state.wandDone ? 'is-done' : i === state.wandDone && phase === 'wand' ? 'is-now' : ''}><span className="wandlist__tick" />{z}</p>
          ))}
        </div>
      )}
      {phase === 'wand' && <p className="status status--light">{COPY.apartment.wandHint}</p>}
      {phase === 'return' && <button className="prompt apt-return" onClick={() => window.dispatchEvent(new KeyboardEvent('keydown', { code: 'KeyE', key: 'e' }))}><span className="prompt__dot" />{COPY.apartment.returnPrompt}</button>}
    </div>
  )
}
