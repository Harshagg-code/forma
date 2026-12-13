import { useEffect, useState } from 'react'
import { COPY } from '../content/copy.js'
import { SEASON_TIMES } from '../environments/layout.js'
import { useFaceImage } from '../avatars/FaceStudio.jsx'
import { useExperience } from '../state/ExperienceContext.jsx'

// Scene 07: the FORMA app (2D) over the apartment. 'ready': Season 06 against Season 07 with the changes highlighted,
// Accept; 'syncing': the Season 07 key syncs (progress bar); 'heads': the overlay fades and the scene shows three heads.
// The portraits are shown zoomed on the face (ZOOM about ZO); pins are placed on the face in portrait percent and mapped through the zoom.
const ZOOM = 1.7, ZO = [51, 36]
const onFace = (x, y) => ({ x: ZO[0] + (x - ZO[0]) * ZOOM, y: ZO[1] + (y - ZO[1]) * ZOOM })
const PINS = [ // which change each pin marks: 0 brow, 1 cheeks, 2 jawline
  { ...onFace(51, 30), i: 0 }, { ...onFace(42, 39), i: 1 }, { ...onFace(61, 39), i: 1 }, { ...onFace(44, 47), i: 2 }, { ...onFace(59, 47), i: 2 },
]

function Card({ label, src, pins }) {
  return (
    <figure className="fcard">
      <div className="fcard__img">
        {src ? <img src={src} alt={label} draggable={false} style={{ transform: `scale(${ZOOM})`, transformOrigin: `${ZO[0]}% ${ZO[1]}%` }} /> : <div className="fcard__wait" />}
        {pins && src && PINS.map((p, k) => <span key={k} className="pin" style={{ left: `${p.x}%`, top: `${p.y}%`, animationDelay: `${p.i * 0.35}s` }} />)}
      </div>
      <figcaption>{label}</figcaption>
    </figure>
  )
}

// the morph at her mirror: a thin amber scan line sweeps the reflection while the face changes, with small callouts beside it
function Morph() {
  const C = COPY.season
  const [applied, setApplied] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setApplied(true), 6000)
    return () => clearTimeout(t)
  }, [])
  return (
    <div className="morph">
      <div className="morph__scan" />
      {C.callouts.map((c, i) => <div key={c} className="morph__tag" style={{ top: `${27 + i * 11}%`, animationDelay: `${1.2 + i * 1.3}s` }}><i />{c}</div>)}
      {applied && <p className="morph__done">{C.applied[0]}<br />{C.applied[1]}</p>}
    </div>
  )
}

export default function SeasonUI() {
  const { state, actions } = useExperience()
  const phase = state.seasonPhase
  const s06 = useFaceImage('f:s06:optimised')
  const s07 = useFaceImage('f:s07:optimised')
  const ready = !!(s06 && s07) // both portraits rendered: the panel waits for them
  const C = COPY.season
  const auto = state.upgradeChoice === 'later' // 'Not now' in scene 06: the upgrade lands at renewal, nothing to accept
  useEffect(() => {
    if (!auto || phase !== 'ready' || !ready) return undefined
    const t = setTimeout(() => actions.setSeasonPhase('syncing'), 4500)
    return () => clearTimeout(t)
  }, [auto, phase, ready, actions])
  if (phase === 'morph') return <Morph />
  if (phase === 'heads') return null
  return (
    <div className="fapp" style={ready ? undefined : { opacity: 0 }}>
      <div className="fapp__panel">
        <div className="fapp__bar"><span className="fapp__logo">{C.app}</span><span>{C.available}</span></div>
        <h2 className="fapp__title">{auto ? C.renewed : C.ready}</h2>
        <div className="fapp__cards">
          <Card label={C.current} src={s06} />
          <div className="fapp__arrow" aria-hidden="true" />
          <Card label={C.update} src={s07} pins />
        </div>
        <ul className="fapp__changes">
          {C.changes.map(([z, v]) => <li key={z}><span>{z}</span><b>{v}</b></li>)}
        </ul>
        {phase === 'ready' && !auto && <button className="glass-btn fapp__accept" onClick={() => actions.setSeasonPhase('syncing')}>{C.accept}</button>}
        {phase !== 'ready' && (
          <div className="fapp__sync">
            <p>{C.syncing}</p>
            <div className="fapp__track"><div className="fapp__fill" style={{ animationDuration: `${SEASON_TIMES.sync}s` }} /></div>
            <p className="fapp__done" style={{ animationDelay: `${SEASON_TIMES.sync}s` }}>{C.synced}</p>
          </div>
        )}
      </div>
    </div>
  )
}
