import { useEffect, useRef, useState } from 'react'
import { useProgress } from '@react-three/drei'

// FORMA loading screen: ivory, the wordmark, a thin champagne line that fills as GLBs and textures arrive.
// Shows at first load and any time a scene's assets are still coming in; fades out once everything is ready.
export default function Loader() {
  const { active, progress, loaded, total } = useProgress()
  const [shown, setShown] = useState(true)
  const [seen, setSeen] = useState(0) // highest progress seen, so the bar never runs backwards
  useEffect(() => { setSeen((p) => Math.max(p, progress)) }, [progress])
  const started = useRef(false) // assets begin loading a moment after the first chunk arrives
  useEffect(() => {
    if (active) { started.current = true; setShown(true); return undefined }
    // a short hold so the bar can reach the end; before anything has loaded, wait up to 8 s
    const t = setTimeout(() => setShown(false), started.current ? 700 : 8000)
    return () => clearTimeout(t)
  }, [active])
  useEffect(() => { if (!active && progress === 100) setSeen(100) }, [active, progress])
  // everything that started has finished but `active` never dropped (a late item can leave it stuck): let go after a moment
  useEffect(() => {
    if (!shown || !total || loaded < total) return undefined
    const t = setTimeout(() => setShown(false), 2500)
    return () => clearTimeout(t)
  }, [shown, loaded, total, active])
  const raw = Math.round(active ? seen : 100)
  const pct = Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : 100
  return (
    <div className={`loader ${shown ? '' : 'loader--off'}`} aria-hidden={!shown}>
      <div className="loader__mark">FORMA</div>
      <div className="loader__sub">Preparing your showroom</div>
      <div className="loader__bar"><i style={{ width: `${pct}%` }} /></div>
      <div className="loader__pct">{total ? `${loaded} / ${total} · ` : ''}{pct}%</div>
    </div>
  )
}
