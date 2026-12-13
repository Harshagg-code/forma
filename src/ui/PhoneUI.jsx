import { useEffect, useState } from 'react'
import { COPY } from '../content/copy.js'
import { useFaceImage } from '../avatars/FaceStudio.jsx'
import { useExperience } from '../state/ExperienceContext.jsx'
import * as audio from '../state/audio.js'

// Scene 06's last beat: her phone buzzes. Four FORMA alerts arrive in turn, then she browses 3 profile cards and picks
// Upgrade or Not now. Both continue to scene 07 (the choice only changes how 07 opens).
const ALERT_MS = 3000
const CARDS = [['f:s06:optimised', 'current'], ['f:s07:optimised', 'season7'], ['f:signature:optimised', 'signature']]

export default function PhoneUI({ onDone }) {
  const { actions } = useExperience()
  const C = COPY.phone
  const [n, setN] = useState(0) // alerts shown so far (0..4); 4 = browsing
  const [card, setCard] = useState(1)
  const [chosen, setChosen] = useState(false)
  const imgs = [useFaceImage(CARDS[0][0]), useFaceImage(CARDS[1][0]), useFaceImage(CARDS[2][0])]

  useEffect(() => {
    if (n >= C.alerts.length) return undefined
    const t = setTimeout(() => { setN(n + 1); if (n + 1 < C.alerts.length) audio.sfx('tick') }, n === 0 ? 1400 : ALERT_MS)
    return () => clearTimeout(t)
  }, [n, C.alerts.length])
  useEffect(() => { if (n > 0 && n <= C.alerts.length) audio.sfx('tick') }, [n, C.alerts.length])

  const choose = (key) => {
    if (chosen) return
    setChosen(true)
    actions.setUpgradeChoice(key)
    audio.playBeat(6, key === 'upgrade' ? 'upgrade' : 'later')
    if (key === 'upgrade') audio.sfx('confirm')
    onDone?.()
  }

  const browsing = n >= C.alerts.length
  const shown = Math.min(n, C.alerts.length)
  const [, kind] = CARDS[card]
  return (
    <div className="phone">
      <div className="phone__body">
        <div className="phone__bar"><span className="phone__logo">{C.app}</span><span>{C.time}</span></div>
        {!browsing && (
          <div className="phone__alerts">
            {C.alerts.slice(0, shown).map((a, i) => (
              <div key={a[0]} className="phone__alert" style={{ opacity: i === shown - 1 ? 1 : 0.55 }}>
                <b>{a[0]}</b><span>{a[1]}</span>
              </div>
            ))}
          </div>
        )}
        {browsing && (
          <>
            <h3 className="phone__title">{C.profiles}</h3>
            <div className="phone__browse">
              <button className="phone__nav" aria-label="Previous profile" onClick={() => setCard((card + CARDS.length - 1) % CARDS.length)}>‹</button>
              <figure className="phone__card">
                <div className="phone__img">{imgs[card] ? <img src={imgs[card]} alt={C.cards[kind]} draggable={false} style={{ transform: 'scale(1.7)', transformOrigin: '51% 36%' }} /> : null}</div>
                <figcaption>{C.cards[kind]}</figcaption>
                <small>{C.notes[kind]}</small>
              </figure>
              <button className="phone__nav" aria-label="Next profile" onClick={() => setCard((card + 1) % CARDS.length)}>›</button>
            </div>
            <p className="phone__permanent">{C.permanent}</p>
            <div className="phone__actions">
              <button className="glass-btn" disabled={chosen} onClick={() => choose('upgrade')}>{C.upgrade}</button>
              <button className="glass-btn phone__later" disabled={chosen} onClick={() => choose('later')}>{C.later}</button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
