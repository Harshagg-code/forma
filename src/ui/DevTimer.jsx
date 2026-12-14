import { useEffect, useRef, useState } from 'react'
import { useExperience } from '../state/ExperienceContext.jsx'

// Dev timer (toggle with T): wall-clock time in each scene and the total, from Enter to the end screen. It always
// counts, so it can be opened at any point; the table is also logged to the console when the run ends.
const fmt = (s) => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`

export default function DevTimer() {
  const { state } = useExperience()
  const [open, setOpen] = useState(false)
  const [, redraw] = useState(0)
  const run = useRef({ times: {}, stage: null, since: 0 })

  useEffect(() => {
    const onKey = (e) => { if (e.code === 'KeyT' && !e.repeat && !e.metaKey && !e.ctrlKey) setOpen((o) => !o) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  useEffect(() => {
    const r = run.current
    const now = performance.now()
    if (typeof r.stage === 'number') r.times[r.stage] = (r.times[r.stage] ?? 0) + (now - r.since) / 1000
    if (state.stage === 'landing') r.times = {}
    if (state.stage === 'end' && r.stage !== 'end') {
      const rows = Object.entries(r.times).map(([k, v]) => `scene ${k}: ${fmt(v)}`)
      console.info(`[timer] ${rows.join(' | ')} | total ${fmt(Object.values(r.times).reduce((a, b) => a + b, 0))}`)
    }
    r.stage = state.stage
    r.since = now
  }, [state.stage])

  useEffect(() => {
    if (!open) return undefined
    const t = setInterval(() => redraw((n) => n + 1), 200)
    return () => clearInterval(t)
  }, [open])

  if (!open) return null
  const r = run.current
  const times = { ...r.times }
  if (typeof state.stage === 'number') times[state.stage] = (times[state.stage] ?? 0) + (performance.now() - r.since) / 1000
  const total = Object.values(times).reduce((a, b) => a + b, 0)
  return (
    <div className="devtimer">
      {Object.entries(times).map(([k, v]) => `scene ${k.padStart(2, '0')}  ${fmt(v)}`).join('\n')}
      {`\ntotal     ${fmt(total)}`}
    </div>
  )
}
