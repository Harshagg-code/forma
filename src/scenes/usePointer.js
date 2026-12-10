import { useEffect, useRef } from 'react'

// Normalised window pointer (-1..1), tracked on window so the HTML overlay doesn't block it.
export default function usePointer() {
  const p = useRef({ x: 0, y: 0 })
  useEffect(() => {
    const onMove = (e) => {
      p.current.x = (e.clientX / window.innerWidth) * 2 - 1
      p.current.y = (e.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', onMove)
    return () => window.removeEventListener('pointermove', onMove)
  }, [])
  return p
}
