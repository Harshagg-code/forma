import { useEffect, useState } from 'react'
import { useFaceImage } from '../avatars/FaceStudio.jsx'
import { COPY } from '../content/copy.js'
import { useExperience } from '../state/ExperienceContext.jsx'

// Scene 08 (the lapse): a time card at each step, then an overdue notice on her phone; the end step shows that the
// original profile cannot be restored. The face itself changes in the scene (Apartment / ApartmentScene).
const STEP = { step1: 0, step2: 1, step3: 2 }
const NOW = ['f:lapse1:optimised', 'f:lapse2:optimised', 'f:lapse3:optimised']
// portrait zoomed on the face (the same crop as scene 07's cards); the amber line traces the Season 07 cheek and jaw contour
const ZOOM = 1.7, ZO = [51, 36]
const map = ([x, y]) => [ZO[0] + (x - ZO[0]) * ZOOM, ZO[1] + (y - ZO[1]) * ZOOM]
const OUTLINE = [[40, 36], [40.5, 43], [44, 48.5], [51, 51], [58, 48.5], [61.5, 43], [62, 36]].map(map).map((p) => p.join(',')).join(' ')
function Face({ src, label }) {
  return (
    <figure className="cmp__fig">
      <div className="cmp__img">
        {src && <img src={src} alt={label} draggable={false} style={{ transform: `scale(${ZOOM})`, transformOrigin: `${ZO[0]}% ${ZO[1]}%` }} />}
        <svg viewBox="0 0 100 100" preserveAspectRatio="none"><polyline points={OUTLINE} /></svg>
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

export default function LapseUI() {
  const { state } = useExperience()
  const p = state.lapsePhase
  const C = COPY.lapse
  const step = STEP[p] ?? -1
  const [show, setShow] = useState(false) // the phone arrives after the time card
  useEffect(() => {
    setShow(false)
    if (p === 'start') return undefined
    const t = setTimeout(() => setShow(true), p === 'end' ? 700 : 3200)
    return () => clearTimeout(t)
  }, [p])
  const [cmp, setCmp] = useState(false) // the Season 07 / now card is shown briefly, once the notice is up
  useEffect(() => {
    setCmp(false)
    if (step < 0) return undefined
    const a = setTimeout(() => setCmp(true), 3800)
    const b = setTimeout(() => setCmp(false), 10800)
    return () => { clearTimeout(a); clearTimeout(b) }
  }, [p, step])
  const before = useFaceImage('f:s07:optimised')
  const now = useFaceImage(NOW[Math.max(0, step)])
  const count = p === 'end' ? C.notices.length : step + 1
  return (
    <>
      {step >= 0 && <div key={p} className="timecard timecard--short"><p>{C.cards[step]}</p></div>}
      {show && (
        <div className="phone phone--lapse">
          <div className="phone__body">
            <div className="phone__bar"><span className="phone__logo">{COPY.phone.app}</span><span>{COPY.phone.time}</span></div>
            {cmp && step >= 0 && before && now && (
              <div className="cmp">
                <Face src={before} label={C.compare[0]} />
                <Face src={now} label={C.compare[1]} />
              </div>
            )}
            {p !== 'end' ? (
              <div className="phone__alerts">
                {C.notices.slice(0, count).map(([a, b], i) => (
                  <div key={a} className="phone__alert phone__alert--dim" style={{ opacity: i === count - 1 ? 1 : 0.5 }}><b>{a}</b><span>{b}</span></div>
                ))}
              </div>
            ) : (
              <div className="phone__locked">
                <b>{C.restore}</b>
                <em>{C.unavailable}</em>
                <span>{C.archived}</span>
                <span>{C.renewal}</span>
              </div>
            )}
          </div>
        </div>
      )}
    </>
  )
}
