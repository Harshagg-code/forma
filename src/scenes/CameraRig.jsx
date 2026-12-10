import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { SHOTS, easeInOutCubic } from './cameraShots.js'
import usePointer from './usePointer.js'

// Moves the camera between named shots with eased transitions, and adds a few degrees
// of smoothed mouse parallax on top of every shot. No orbit controls.
export default function CameraRig({ shot, initial, fov = 40 }) {
  const camera = useThree((s) => s.camera)
  const pointer = usePointer()
  const cur = useRef(null) // current base pose (without parallax)
  const move = useRef(null) // active transition
  const par = useRef({ x: 0, y: 0 })

  if (!cur.current) {
    // `initial` is a shot name or an explicit { pos, target } (e.g. where the player was standing)
    const s = typeof initial === 'object' ? initial : SHOTS[initial ?? shot]
    cur.current = { pos: new THREE.Vector3(...s.pos), tgt: new THREE.Vector3(...(s.target)) }
  }

  // start a transition whenever the requested shot changes
  useEffect(() => {
    move.current = {
      to: SHOTS[shot],
      fromPos: cur.current.pos.clone(),
      fromTgt: cur.current.tgt.clone(),
      t0: null,
      toPos: new THREE.Vector3(...SHOTS[shot].pos),
      toTgt: new THREE.Vector3(...SHOTS[shot].target),
    }
  }, [shot])

  useFrame(({ clock }, dt) => {
    const m = move.current
    if (m) {
      if (m.t0 === null) m.t0 = clock.elapsedTime
      const k = m.to.duration > 0 ? Math.min(1, (clock.elapsedTime - m.t0) / m.to.duration) : 1
      const e = easeInOutCubic(k)
      cur.current.pos.lerpVectors(m.fromPos, m.toPos, e)
      cur.current.tgt.lerpVectors(m.fromTgt, m.toTgt, e)
      if (k >= 1) move.current = null
    }
    const k = 1 - Math.exp(-dt * 2.5)
    if (Math.abs(camera.fov - fov) > 0.01) { // ease the lens, e.g. from walking (wide) to a shot
      camera.fov += (fov - camera.fov) * (1 - Math.exp(-dt * 3))
      camera.updateProjectionMatrix()
    }
    par.current.x += (pointer.current.x * 0.4 - par.current.x) * k
    par.current.y += (-pointer.current.y * 0.14 - par.current.y) * k
    camera.position.set(cur.current.pos.x + par.current.x, cur.current.pos.y + par.current.y, cur.current.pos.z)
    camera.lookAt(cur.current.tgt)
  })
  return null
}
