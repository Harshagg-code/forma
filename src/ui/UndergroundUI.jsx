import { COPY } from '../content/copy.js'

// Scene 09 overlay: movement hint, then where to go.
export default function UndergroundUI() {
  return (
    <div className="scene-ui">
      <p className="entry-hint">{COPY.hint}</p>
      <div className="guide guide--late guide--bottom">{COPY.resistance.door}</div>
    </div>
  )
}
