import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'

const WALK = 2.0
const RUN = 3.0

const KEYS = {
  KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r',
}

const inZone = (z, x, y) => (z.r ? Math.hypot(x - z.cx, y - z.cz) <= z.r : x >= z.minX && x <= z.maxX && y >= z.minZ && y <= z.maxZ)

// First-person walking: WASD / arrows + mouse look (click to lock), smooth accel, boundary clamp.
// `spawn` = { pos, look } (pos[1] is eye height, so raised decks work); `bounds` is either
// { cx, cz, r } (circle), { minX, maxX, minZ, maxZ } (rectangle) or { zones: [...] } (union of both), from scenes.js.
// `pose` is kept up to date so a guided shot can start from where the player stands.
export default function Walker({ pose, spawn, bounds }) {
  const camera = useThree((s) => s.camera)
  const down = useRef(new Set())
  const vel = useRef(new THREE.Vector3())
  const shift = useRef(false)

  useEffect(() => {
    camera.fov = 70
    camera.updateProjectionMatrix()
    camera.position.set(...spawn.pos)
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

    const prevX = camera.position.x
    const prevZ = camera.position.z
    camera.position.x += vel.current.x * d
    camera.position.z += vel.current.z * d
    camera.position.y = spawn.pos[1]
    const b = bounds
    if (b?.zones) {
      // union of zones (rooms + corridors): if a step leaves them, slide along one axis or stay put
      const p = camera.position
      if (!b.zones.some((z) => inZone(z, p.x, p.z))) {
        if (b.zones.some((z) => inZone(z, p.x, prevZ))) p.z = prevZ
        else if (b.zones.some((z) => inZone(z, prevX, p.z))) p.x = prevX
        else { p.x = prevX; p.z = prevZ }
      }
    } else if (b?.r) {
      const dx = camera.position.x - b.cx
      const dz = camera.position.z - b.cz
      const r = Math.hypot(dx, dz)
      if (r > b.r) {
        camera.position.x = b.cx + (dx * b.r) / r
        camera.position.z = b.cz + (dz * b.r) / r
      }
    } else if (b) {
      camera.position.x = Math.min(b.maxX, Math.max(b.minX, camera.position.x))
      camera.position.z = Math.min(b.maxZ, Math.max(b.minZ, camera.position.z))
    }

    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    if (pose) pose.current = { pos: camera.position.toArray(), target: camera.position.clone().add(dir.multiplyScalar(5)).toArray() }
  })

  return <PointerLockControls />
}
