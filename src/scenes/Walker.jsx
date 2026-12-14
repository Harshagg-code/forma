import { useEffect, useLayoutEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { PointerLockControls } from '@react-three/drei'
import * as THREE from 'three'
import { easeInOutCubic } from './cameraShots.js'
import { sway } from './sway.js'
import { quick } from '../state/tempo.js'

const WALK = 3.0
const RUN = 4.5

const KEYS = {
  KeyW: 'f', ArrowUp: 'f', KeyS: 'b', ArrowDown: 'b', KeyA: 'l', ArrowLeft: 'l', KeyD: 'r', ArrowRight: 'r',
}

const inZone = (z, x, y) => (z.r ? Math.hypot(x - z.cx, y - z.cz) <= z.r : x >= z.minX && x <= z.maxX && y >= z.minZ && y <= z.maxZ)

// First-person walking: WASD / arrows + mouse look (click to lock), smooth accel, boundary clamp.
// `spawn` = { pos, look } (pos[1] is eye height, so raised decks work); `bounds` is either
// { cx, cz, r } (circle), { minX, maxX, minZ, maxZ } (rectangle) or { zones: [...] } (union of both), from scenes.js.
// `pose` is kept up to date so a guided shot can start from where the player stands.
// `obstacles` = furniture: { cx, cz, r } circles or { minX, maxX, minZ, maxZ } boxes; the player (radius PLAYER_R) is pushed out of them.
const PLAYER_R = 0.3
function pushOut(p, o) {
  if (o.r) {
    const dx = p.x - o.cx, dz = p.z - o.cz, d = Math.hypot(dx, dz), m = o.r + PLAYER_R
    if (d < m) { const k = d > 1e-4 ? m / d : 0; p.x = o.cx + (d > 1e-4 ? dx * k : m); p.z = o.cz + dz * k }
    return
  }
  const x0 = o.minX - PLAYER_R, x1 = o.maxX + PLAYER_R, z0 = o.minZ - PLAYER_R, z1 = o.maxZ + PLAYER_R
  if (p.x <= x0 || p.x >= x1 || p.z <= z0 || p.z >= z1) return
  const l = p.x - x0, r = x1 - p.x, t = p.z - z0, b = z1 - p.z, m = Math.min(l, r, t, b)
  if (m === l) p.x = x0; else if (m === r) p.x = x1; else if (m === t) p.z = z0; else p.z = z1
}

export default function Walker({ pose, spawn, bounds, obstacles }) {
  const camera = useThree((s) => s.camera)
  const down = useRef(new Set())
  const vel = useRef(new THREE.Vector3())
  const shift = useRef(false)

  const ease = useRef(null) // the hand-back from a guided shot: glide to the spawn instead of jumping there

  // a layout effect: it must run before the first frame below overwrites `pose`
  useLayoutEffect(() => {
    // `pose` is where this scene's walker last stood; if the camera has since left it, a guided shot moved it
    const last = pose?.current
    const away = last ? camera.position.distanceTo(new THREE.Vector3(...last.pos)) : 0
    const toPos = new THREE.Vector3(...spawn.pos)
    if (spawn.via || (away > 0.3 && camera.position.distanceTo(toPos) < 12)) {
      const toQuat = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().lookAt(toPos, new THREE.Vector3(...spawn.look), camera.up))
      ease.current = { t: 0, via: spawn.via && new THREE.Vector3(...spawn.via), fromPos: camera.position.clone(), fromQuat: camera.quaternion.clone(), fromFov: camera.fov, toPos, toQuat }
    } else {
      ease.current = null
      camera.fov = 70
      camera.updateProjectionMatrix()
      camera.position.copy(toPos)
      camera.lookAt(...spawn.look)
    }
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

  useEffect(() => { if (import.meta.env.DEV) window.__forma = { ...window.__forma, camera } }, [camera]) // dev only: for timing runs

  useFrame(({ clock }, dt) => {
    const d = Math.min(dt, 0.05)
    const h = ease.current
    if (h) {
      h.t = Math.min(1, h.t + d / quick(h.via ? 3.6 : 1.2))
      const e = easeInOutCubic(h.t)
      if (h.via) {
      // Curve through the gap between the street mirrors.
      camera.position.copy(h.fromPos).multiplyScalar((1 - e) ** 2)
        .addScaledVector(h.via, 2 * e * (1 - e)).addScaledVector(h.toPos, e * e)
    } else camera.position.lerpVectors(h.fromPos, h.toPos, e)
      camera.quaternion.slerpQuaternions(h.fromQuat, h.toQuat, e)
      camera.fov = h.fromFov + (70 - h.fromFov) * e
      camera.updateProjectionMatrix()
      if (h.t === 1) ease.current = null
      return
    }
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
    camera.position.y = spawn.pos[1] + (vel.current.lengthSq() < 0.01 ? sway(clock.elapsedTime * 1.1) * 0.005 : 0) // breathing, when still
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

    if (obstacles) for (let i = 0; i < 2; i++) obstacles.forEach((o) => pushOut(camera.position, o))
    const dir = new THREE.Vector3()
    camera.getWorldDirection(dir)
    if (pose) pose.current = { pos: camera.position.toArray(), target: camera.position.clone().add(dir.multiplyScalar(5)).toArray() }
  })

  return <PointerLockControls />
}
