import { useEffect, useState } from 'react'
import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'
import * as audio from '../state/audio.js'

// Scene 08 (missed maintenance), over the close view of her mirror: the screen's readouts as her face comes apart, then
// notifications arriving faster and faster, stacking, and fading out. The face itself changes in the scene.
const GAPS = [0.2, 1.9, 1.5, 1.2, 0.95, 0.75, 0.6, 0.5, 0.42, 0.36, 0.32, 0.3, 0.28, 0.26] // s before each one (14 in all)
// where each lands, in % of the screen (left, top): either side of the face, overlapping as the pile grows
const SPOTS = [[6, 24], [68, 34], [10, 52], [65, 16], [70, 62], [4, 70], [8, 13], [66, 48], [13, 38], [71, 76], [3, 44], [63, 27], [9, 80], [68, 6]]
const ORDER = [0, 1, 2, 3, 4, 5, 0, 3, 2, 5, 1, 3, 4, 5] // the six lines, then again in a rush

export default function DecayUI() {
  const { state } = useExperience()
  const phase = state.decayPhase
  const C = COPY.decay
  const [n, setN] = useState(0)
  const flooding = phase === 'alerts'
  useEffect(() => {
    if (!flooding || n >= GAPS.length) return undefined
    const t = setTimeout(() => { setN(n + 1); audio.sfx('notify') }, GAPS[n] * 1000)
    return () => clearTimeout(t)
  }, [flooding, n])
  if (phase === 'dock') return null
  return (
    <div className="decay">
      <div className="decay__frame">
        <p className="decay__heading">{C.heading}</p>
        {C.tags.map((tag, i) => <p key={tag} className="decay__tag" style={{ bottom: `${3.2 - i * 1.3}rem`, animationDelay: `${2.5 + i * 3.5}s` }}>{tag}</p>)}
      </div>
      <div className={`decay__alerts ${phase === 'fade' ? 'decay__alerts--out' : ''}`}>
        {ORDER.slice(0, n).map((k, i) => (
          <div key={i} className="decay__note" style={{ left: `${SPOTS[i][0]}%`, top: `${SPOTS[i][1]}%` }}>
            <b>{C.notices[k].from}</b>
            <span>{C.notices[k].text}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
