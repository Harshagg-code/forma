import { useEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import { useFrame, useThree } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { hdr } from '../environments/finish.jsx'

// floating "press E" label that turns to face the player; shows only while `near` holds
export function StationPrompt({ position, label, near, enabled, onTrigger }) {
  const camera = useThree((s) => s.camera)
  const ref = useRef()
  const on = useRef(false)
  useFrame(() => {
    const g = ref.current
    on.current = enabled && near(camera.position)
    g.visible = on.current
    if (on.current) g.lookAt(camera.position.x, g.position.y, camera.position.z)
  })
  useEffect(() => {
    const onKey = (e) => { if (e.code === 'KeyE' && on.current) onTrigger() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onTrigger])
  return (
    <group ref={ref} position={position} visible={false}>
      <mesh position={[0, 0, -0.01]}><planeGeometry args={[label.length * 0.05 + 0.3, 0.18]} /><meshBasicMaterial color="#1b1714" transparent opacity={0.7} /></mesh>
      <Text font={fontUrl} fontSize={0.075} letterSpacing={0.12} anchorX="center" anchorY="middle">
        {label}
        <meshBasicMaterial color="#fff2d0" toneMapped={false} />
      </Text>
    </group>
  )
}

// fires onExit once when `test(camera.position)` holds (a door, a hatch)
export function ExitZone({ test, onExit }) {
  const camera = useThree((s) => s.camera)
  const done = useRef(false)
  useFrame(() => {
    if (!done.current && test(camera.position)) { done.current = true; onExit?.() }
  })
  return null
}

// A subtle guidance marker toward the next trigger: a slow amber ring on the floor and a faint rising column of light.
// Fades out when the player is within `hide` metres. `position` is the floor point (y = floor height).
const ringTex = (() => {
  let t
  return () => {
    if (t) return t
    const c = document.createElement('canvas'); c.width = 64; c.height = 256
    const g = c.getContext('2d')
    const gr = g.createLinearGradient(0, 256, 0, 0)
    gr.addColorStop(0, 'rgba(255,196,120,0.9)'); gr.addColorStop(0.6, 'rgba(255,196,120,0.18)'); gr.addColorStop(1, 'rgba(255,196,120,0)')
    g.fillStyle = gr; g.fillRect(0, 0, 64, 256)
    t = new THREE.CanvasTexture(c)
    return t
  }
})()
export function GuideMarker({ position, hide = 2.2, height = 2.6 }) {
  const camera = useThree((s) => s.camera)
  const ring = useRef(), col = useRef(), grp = useRef()
  const tex = useMemo(ringTex, [])
  useFrame(({ clock }) => {
    const d = Math.hypot(camera.position.x - position[0], camera.position.z - position[2])
    const a = THREE.MathUtils.clamp((d - hide) / 2, 0, 1) // fades as you arrive
    const pulse = 0.5 + 0.5 * Math.sin(clock.elapsedTime * 1.8)
    grp.current.visible = a > 0.01
    ring.current.opacity = a * (0.25 + 0.25 * pulse)
    col.current.opacity = a * (0.2 + 0.1 * pulse)
  })
  return (
    <group ref={grp} position={position}>
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[0.55, 0.62, 48]} />
        <meshBasicMaterial ref={ring} color={hdr('#ffc27a', 2)} transparent opacity={0} depthWrite={false} toneMapped={false} fog={false} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, height / 2, 0]}>
        <cylinderGeometry args={[0.3, 0.3, height, 24, 1, true]} />
        <meshBasicMaterial ref={col} map={tex} color={hdr('#ffd8a8', 2.4)} transparent opacity={0} depthWrite={false} toneMapped={false} fog={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} />
      </mesh>
    </group>
  )
}
