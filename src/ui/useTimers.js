import { useEffect, useState } from 'react'

// Counts from 0 to `target` (ease-out) after `delay` ms.
export function useCountUp(target, duration = 1500, delay = 0) {
  const [n, setN] = useState(0)
  useEffect(() => {
    let raf
    let start = null
    const tick = (t) => {
      if (start === null) start = t
      const k = Math.min(1, Math.max(0, (t - start - delay) / duration))
      setN(Math.round(target * (1 - Math.pow(1 - k, 3))))
      if (k < 1) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, duration, delay])
  return n
}

// Becomes true `ms` after `active` turns true.
export function useDelayed(active, ms) {
  const [on, setOn] = useState(false)
  useEffect(() => {
    if (!active) return undefined
    const t = setTimeout(() => setOn(true), ms)
    return () => { clearTimeout(t); setOn(false) }
  }, [active, ms])
  return on
}
