import { useState } from 'react'
import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import { useFade } from './Fade.jsx'

// The end screen: FORMA mark, Restart, Credits.
export default function EndUI() {
  const { actions } = useExperience()
  const fadeThrough = useFade()
  const [credits, setCredits] = useState(false)
  return (
    <div className="end">
      <p className="end__year">2037</p>
      <h1 className="end__mark">FORMA</h1>
      <p className="end__line">{COPY.end.line}</p>
      <div className="end__buttons">
        <button className="glass-btn" onClick={() => fadeThrough(actions.restart)}>{COPY.end.restart}</button>
        <button className="glass-btn" onClick={() => setCredits((c) => !c)}>{COPY.end.credits}</button>
      </div>
      {credits && (
        <ul className="end__credits">
          {COPY.end.creditLines.map(([k, v]) => <li key={k}><span>{k}</span>{v}</li>)}
        </ul>
      )}
    </div>
  )
}
