import { createContext, useCallback, useContext, useRef, useState } from 'react'
import { addAfterEffect, useFrame } from '@react-three/fiber'
import { useProgress } from '@react-three/drei'

const FadeContext = createContext(null)
const ReadyContext = createContext(null)

// Mounted inside the scene's Suspense boundary. Allow the new camera, materials
// and postprocessing to render before uncovering the incoming frame.
export function FadeReady() {
  const ready = useContext(ReadyContext)
  const frames = useRef(0)
  useFrame(() => {
    if (!ready || useProgress.getState().active) frames.current = 0
    else if (++frames.current === 3) ready()
  })
  return null
}

export function FadeProvider({ children }) {
  const busy = useRef(false)
  const [ready, setReady] = useState(null)

  const fadeThrough = useCallback((fn) => {
    if (busy.current) return
    busy.current = true
    // Copy immediately after WebGL renders, before the drawing buffer clears.
    const remove = addAfterEffect(() => {
      remove()
      const app = document.querySelector('.app')
      const previous = app.cloneNode(true)
      previous.inert = true
      previous.setAttribute('aria-hidden', 'true')
      previous.classList.add('fade')
      const canvas = previous.querySelector('canvas')
      canvas.getContext('2d').drawImage(app.querySelector('canvas'), 0, 0)
      document.body.append(previous)

      let started = false
      const reveal = () => {
        if (started) return
        started = true
        clearTimeout(timeout)
        setReady(null)
        const animation = previous.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, easing: 'ease-in-out' })
        animation.onfinish = () => {
          previous.remove()
          busy.current = false
        }
      }
      const timeout = setTimeout(reveal, 8000)
      setReady(() => reveal)
      fn()
    })
  }, [])

  return (
    <FadeContext.Provider value={fadeThrough}>
      <ReadyContext.Provider value={ready}>{children}</ReadyContext.Provider>
    </FadeContext.Provider>
  )
}

export function useFade() {
  const ctx = useContext(FadeContext)
  if (!ctx) throw new Error('useFade must be used inside FadeProvider')
  return ctx
}
