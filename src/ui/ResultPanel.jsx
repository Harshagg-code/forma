import { useEffect, useState } from 'react'
import { useCountUp } from './useTimers.js'

function Metric({ label, value, delay }) {
  const n = useCountUp(value, 1400, delay)
  const [on, setOn] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setOn(true), delay)
    return () => clearTimeout(t)
  }, [delay])
  return (
    <li className="metric">
      <div className="metric__row"><span>{label}</span><span>{n}</span></div>
      <div className="metric__bar"><div className="metric__fill" style={{ width: on ? `${value}%` : '0%' }} /></div>
    </li>
  )
}

// Small glass panel beside the face. Props only: it renders inside a drei <Html> (its own React root).
export default function ResultPanel({ score, copy, out }) {
  const n = useCountUp(score, 1800, 300)
  return (
    <div className={`result glass ${out ? 'result--out' : ''}`}>
      <p className="result__label">{copy.title}</p>
      <p className="result__score">{n}<small>{copy.outOf}</small></p>
      <ul className="result__metrics">
        {copy.metrics.map((m, i) => <Metric key={m.label} label={m.label} value={m.value} delay={700 + i * 280} />)}
      </ul>
    </div>
  )
}
