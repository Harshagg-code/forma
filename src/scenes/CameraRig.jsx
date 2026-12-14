import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SHOTS, easeInOutCubic } from './cameraShots.js'
import usePointer from './usePointer.js'
import { sway } from './sway.js'
import { TEMPO } from '../state/tempo.js'

// Moves the camera between shots with eased transitions, plus smoothed mouse parallax on top.
// `shot` is a name from SHOTS or a shot object { pos, target, duration, via? }; `via` ({ pos, target })
// bends the move into a curve (quadratic Bezier) for glides. `initial` is a name or { pos, target }.
// onArrive fires once when a move finishes. No orbit controls.
export default function CameraRig({ shot, initial, fov = 40, parallax = 1, tempo = TEMPO, onArrive }) {
  const camera = useThree((s) => s.camera)
  const pointer = usePointer()
  const cur = useRef(null) // current base pose (without parallax)
  const move = useRef(null) // active transition
  const par = useRef({ x: 0, y: 0 })
  const arrive = useRef(onArrive)
  arrive.current = onArrive

  if (!cur.current) {
    const s = typeof initial === 'object' ? initial : SHOTS[initial ?? shot]
    cur.current = { pos: new THREE.Vector3(...s.pos), tgt: new THREE.Vector3(...s.target) }
  }

  useEffect(() => {
    const def = typeof shot === 'object' ? shot : SHOTS[shot]
    move.current = {
      duration: def.duration / tempo,
      fromPos: cur.current.pos.clone(),
      fromTgt: cur.current.tgt.clone(),
      toPos: new THREE.Vector3(...def.pos),
      toTgt: new THREE.Vector3(...def.target),
      viaPos: def.via ? new THREE.Vector3(...def.via.pos) : null,
      viaTgt: def.via ? new THREE.Vector3(...def.via.target) : null,
      t0: null,
    }
  }, [shot, tempo])

  useFrame(({ clock }, dt) => {
    const m = move.current
    if (m) {
      if (m.t0 === null) m.t0 = clock.elapsedTime
      const k = m.duration > 0 ? Math.min(1, (clock.elapsedTime - m.t0) / m.duration) : 1
      const e = easeInOutCubic(k)
      if (m.viaPos) {
        const a = (1 - e) * (1 - e)
        const b = 2 * e * (1 - e)
        const c = e * e
        cur.current.pos.set(0, 0, 0).addScaledVector(m.fromPos, a).addScaledVector(m.viaPos, b).addScaledVector(m.toPos, c)
        cur.current.tgt.set(0, 0, 0).addScaledVector(m.fromTgt, a).addScaledVector(m.viaTgt, b).addScaledVector(m.toTgt, c)
      } else {
        cur.current.pos.lerpVectors(m.fromPos, m.toPos, e)
        cur.current.tgt.lerpVectors(m.fromTgt, m.toTgt, e)
      }
      if (k >= 1) {
        move.current = null
        arrive.current?.()
      }
    }
    const k = 1 - Math.exp(-dt * 2.5)
    if (Math.abs(camera.fov - fov) > 0.01) { // ease the lens, e.g. from walking (wide) to a shot
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 3))
      camera.updateProjectionMatrix()
    }
    par.current.x += (pointer.current.x * 0.4 * parallax - par.current.x) * k
    par.current.y += (-pointer.current.y * 0.14 * parallax - par.current.y) * k
    const t = clock.elapsedTime
    camera.position.set(cur.current.pos.x + par.current.x + sway(t * 0.7) * 0.006, cur.current.pos.y + par.current.y + sway(t * 1.1 + 2) * 0.004, cur.current.pos.z)
    camera.lookAt(cur.current.tgt)
  })
  return null
}
