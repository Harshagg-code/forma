import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'

// Scene 10 overlay: a hint, then (after E) a darkening veil, silence, the statement and the FORMA mark.
export default function ArchiveUI() {
  const { state } = useExperience()
  const phase = state.archivePhase
  return (
    <>
      {phase !== 'walk' && <div className="veil" />}
      {phase === 'walk' && <div className="scene-ui"><p className="entry-hint">{COPY.hint}</p></div>}
      {phase === 'statement' && (
        <div className="statement">
          {COPY.archive.statement.map((l, i) => <p key={l} className="statement__line" style={{ animationDelay: `${0.6 + i * 3}s` }}>{l}</p>)}
          <p className="statement__logo" style={{ animationDelay: '11s' }}>FORMA</p>
        </div>
      )}
    </>
  )
}
