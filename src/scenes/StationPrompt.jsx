import { useEffect, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { Text } from '@react-three/drei'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'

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
