import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'

const EYE = 1.65
const WALK = 2.0
const RUN = 3.0
const LIMIT = 7.2 // room radius clamp (curved wall is at 8)

const KEYS = {
  KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r',
}

// First-person walking: WASD / arrows + mouse look (click to lock), smooth accel, radius clamp.
// `pose` is kept up to date so a guided shot can start from where the player stands.
export default function Walker({ pose, spawn }) {
  const camera = useThree((s) => s.camera)
  const down = useRef(new Set())
  const vel = useRef(new THREE.Vector3())
  const shift = useRef(false)

  useEffect(() => {
    camera.fov = 70
    camera.updateProjectionMatrix()
    camera.position.set(spawn.pos[0], EYE, spawn.pos[2]) // spawn comes from scenes.js
    camera.lookAt(...spawn.look)
    const onDown = (e) => {
      if (KEYS[e.code]) down.current.add(KEYS[e.code])
      if (e.key === 'Shift') shift.current = true
    }
    const onUp = (e) => {
      if (KEYS[e.code]) down.current.delete(KEYS[e.code])
      if (e.key === 'Shift') shift.current = false
    }
    window.addEventListener('keydown', onDown)
    window.addEventListener('keyup', onUp)
    return () => {
      window.removeEventListener('keydown', onDown)
      window.removeEventListener('keyup', onUp)
      document.exitPointerLock?.()
    }
  }, [camera, spawn])

  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    const k = down.current
    const fwd = new THREE.Vector3()
    camera.getWorldDirection(fwd)
    fwd.y = 0
    fwd.normalize()
    const right = new THREE.Vector3().crossVectors(fwd, camera.up)
    const wish = new THREE.Vector3()
    if (k.has('f')) wish.add(fwd)
    if (k.has('b')) wish.sub(fwd)
    if (k.has('r')) wish.add(right)
    if (k.has('l')) wish.sub(right)
    if (wish.lengthSq() > 0) wish.normalize().multiplyScalar(shift.current ? RUN : WALK)
    vel.current.lerp(wish, 1 - Math.exp(-d * 7)) // smooth accel and damping

    camera.position.x += vel.current.x * d
    camera.position.z += vel.current.z * d
    camera.position.y = EYE
    const r = Math.hypot(camera.position.x, camera.position.z)
    if (r > LIMIT) {
      camera.position.x *= LIMIT / r
      camera.position.z *= LIMIT / r
    }

    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    pose.current = { pos: camera.position.toArray(), target: camera.position.clone().add(dir.multiplyScalar(5)).toArray() }
  })

  return <PointerLockControls />
}
