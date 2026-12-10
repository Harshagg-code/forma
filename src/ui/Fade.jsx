import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'

const FadeContext = createContext(null)

// Reusable fade-through-ivory. fadeThrough(fn) fades out, runs fn at full cover, fades back in.
// Total time is ~2 * HALF ms (1.2s).
const HALF = 600

export function FadeProvider({ children }) {
  const [covered, setCovered] = useState(true) // start covered, fade in on load
  const busy = useRef(false)

  useEffect(() => {
    const t = setTimeout(() => setCovered(false), 50)
    return () => clearTimeout(t)
  }, [])

  const fadeThrough = useCallback((fn) => {
    if (busy.current) return
    busy.current = true
    setCovered(true)
    setTimeout(() => {
      fn()
      setCovered(false)
      setTimeout(() => (busy.current = false), HALF)
    }, HALF)
  }, [])

  return (
    <FadeContext.Provider value={fadeThrough}>
      {children}
      <div className={`fade ${covered ? 'fade--on' : ''}`} style={{ transitionDuration: `${HALF}ms` }} />
    </FadeContext.Provider>
  )
}

export function useFade() {
  const ctx = useContext(FadeContext)
  if (!ctx) throw new Error('useFade must be used inside FadeProvider')
  return ctx
}
