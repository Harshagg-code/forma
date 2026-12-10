import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { MeshReflectorMaterial, Text } from '@react-three/drei'
import * as THREE from 'three'
import fontUrl from '@fontsource/cormorant-garamond/files/cormorant-garamond-latin-300-normal.woff?url'
import { COLORS, lathe, mats } from '../products/materials.js'
import ScanningCradle from '../products/ScanningCradle.jsx'
import PreviewMask from '../products/PreviewMask.jsx'
import PermanenceCartridge from '../products/PermanenceCartridge.jsx'
import GuidedApplicator from '../products/GuidedApplicator.jsx'
import PlaceholderBust from '../face/PlaceholderBust.jsx'
import { CRADLE_POS } from './layout.js'

const R = 8 // room radius
const H = 7 // wall height
const ARC_START = 0.3 * Math.PI // wall arc: the back ~3/4 of a circle (theta=PI is straight behind)
const ARC_LEN = 1.4 * Math.PI

// ---------- small helpers ----------

// Mark every mesh inside as shadow caster/receiver.
function Shadowed({ children, ...props }) {
  const ref = useRef()
  useLayoutEffect(() => {
    ref.current.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true }
    })
  }, [])
  return <group ref={ref} {...props}>{children}</group>
}

// Slow sway + gentle bob for pieces on show.
function Showpiece({ y = 0, children, ...props }) {
  const ref = useRef()
  const [phase] = useState(() => Math.random() * 6)
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase
    ref.current.rotation.y = Math.sin(t * 0.4) * 0.55
    ref.current.position.y = y + Math.sin(t * 0.9) * 0.025
  })
  return <group ref={ref} position-y={y} {...props}>{children}</group>
}

function canvasTexture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w; c.height = h
  draw(c.getContext('2d'), w, h)
  const t = new THREE.CanvasTexture(c)
  t.colorSpace = THREE.SRGBColorSpace
  return t
}

function Pedestal({ position, radius = 0.5, height = 1.05, children }) {
  const geo = useMemo(() => {
    const r = radius, h = height
    return lathe([[0, 0], [r * 0.96, 0], [r, 0.04], [r, h - 0.05], [r * 0.97, h - 0.02], [r * 0.92, h], [0, h]])
  }, [radius, height])
  return (
    <Shadowed position={position}>
      <mesh geometry={geo} material={mats.ivory} />
      <mesh position={[0, height + 0.015, 0]} material={mats.chrome}>
        <cylinderGeometry args={[radius * 0.94, radius * 0.94, 0.03, 64]} />
      </mesh>
      <group position={[0, height + 0.03, 0]}>{children}</group>
    </Shadowed>
  )
}

// ---------- room shell ----------

function Walls() {
  const wallMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#f2ece0', roughness: 0.85, side: THREE.BackSide }), [])
  const glow = useMemo(() => new THREE.MeshBasicMaterial({ color: '#fff0cf', toneMapped: false, side: THREE.BackSide }), [])
  const silverBand = useMemo(() => { const m = mats.silver.clone(); m.side = THREE.BackSide; return m }, [])
  const seg = (radius, y, h, material) => (
    <mesh position={[0, y, 0]} material={material}>
      <cylinderGeometry args={[radius, radius, h, 96, 1, true, ARC_START, ARC_LEN]} />
    </mesh>
  )
  return (
    <group>
      {seg(R, H / 2, H, wallMat)}
      {seg(R - 0.02, 1.0, 0.14, silverBand)}   {/* brushed-silver band */}
      {seg(R - 0.03, 0.55, 0.05, glow)}        {/* recessed light strip, low */}
      {seg(R - 0.03, H - 0.45, 0.07, glow)}    {/* cove light strip, high */}
      <mesh position={[0, H, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <circleGeometry args={[R + 0.5, 64]} />
        <meshBasicMaterial color="#f3eee3" />
      </mesh>
    </group>
  )
}

function Floor() {
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[R + 0.3, 96]} />
      <MeshReflectorMaterial
        color="#75726e" roughness={0.6} metalness={0.1}
        resolution={512} blur={[300, 100]} mixBlur={1} mixStrength={0.5} mirror={0.6}
      />
    </mesh>
  )
}

function Wordmark() {
  // soft charcoal backing, curved to follow the wall, so the lit champagne lettering reads on ivory
  const backTex = useMemo(
    () => canvasTexture(256, 256, (g, w, h) => {
      const gr = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2)
      gr.addColorStop(0, 'rgba(74,66,58,0.62)')
      gr.addColorStop(0.55, 'rgba(74,66,58,0.4)')
      gr.addColorStop(1, 'rgba(74,66,58,0)')
      g.fillStyle = gr
      g.fillRect(0, 0, w, h)
    }),
    [],
  )
  const span = 9.5 / R // arc length in radians
  return (
    <group>
      <mesh position={[0, 5.3, 0]}>
        <cylinderGeometry args={[R - 0.03, R - 0.03, 2.6, 48, 1, true, Math.PI - span / 2, span]} />
        <meshBasicMaterial map={backTex} transparent depthWrite={false} side={THREE.BackSide} />
      </mesh>
      {/* floats in front of the curve so the wall never clips the lettering */}
      <Text
        position={[0, 5.3, -R + 0.75]} font={fontUrl} fontSize={0.95} letterSpacing={0.5} anchorX="center" anchorY="middle"
        outlineWidth={0.05} outlineBlur={0.12} outlineColor="#d8b46a" outlineOpacity={0.35}
      >
        FORMA
        <meshBasicMaterial color="#f6e4b8" toneMapped={false} />
      </Text>
    </group>
  )
}

// ---------- digital ad panels ----------

const PANEL_W = 1.7
const PANEL_H = 3.2

function AdPanel({ theta, slogan, stops, textColor, phase }) {
  const { map, band } = useMemo(() => {
    const map = canvasTexture(64, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h)
      gr.addColorStop(0, stops[0])
      gr.addColorStop(1, stops[1])
      g.fillStyle = gr
      g.fillRect(0, 0, w, h)
    })
    const band = canvasTexture(4, 256, (g, w, h) => {
      const gr = g.createLinearGradient(0, 0, 0, h)
      gr.addColorStop(0, 'rgba(255,255,255,0)')
      gr.addColorStop(0.3, 'rgba(255,255,255,0)')
      gr.addColorStop(0.5, 'rgba(255,255,255,0.22)')
      gr.addColorStop(0.7, 'rgba(255,255,255,0)')
      gr.addColorStop(1, 'rgba(255,255,255,0)')
      g.fillStyle = gr
      g.fillRect(0, 0, w, h)
    })
    band.wrapT = THREE.RepeatWrapping
    return { map, band }
  }, [stops])

  useFrame(({ clock }) => {
    band.offset.y = (clock.elapsedTime * 0.035 + phase) % 1 // slow shimmer
  })

  const rp = R - 0.1
  return (
    <group position={[rp * Math.sin(theta), 2.6, rp * Math.cos(theta)]} rotation={[0, theta + Math.PI, 0]}>
      <mesh position={[0, 0, -0.012]} material={mats.silver}>
        <planeGeometry args={[PANEL_W + 0.12, PANEL_H + 0.12]} />
      </mesh>
      <mesh>
        <planeGeometry args={[PANEL_W, PANEL_H]} />
        <meshBasicMaterial map={map} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0, 0.004]}>
        <planeGeometry args={[PANEL_W, PANEL_H]} />
        <meshBasicMaterial map={band} transparent depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
      </mesh>
      <Text
        font={fontUrl} position={[0, 0.1, 0.01]} fontSize={0.2} maxWidth={1.3} lineHeight={1.25}
        textAlign="center" anchorX="center" anchorY="middle" color={textColor} letterSpacing={0.02}
      >
        {slogan}
        <meshBasicMaterial color={textColor} toneMapped={false} />
      </Text>
      <Text font={fontUrl} position={[0, -1.35, 0.01]} fontSize={0.09} letterSpacing={0.4} anchorX="center" color={textColor}>
        FORMA
        <meshBasicMaterial color={textColor} toneMapped={false} />
      </Text>
    </group>
  )
}

const PANELS = [
  { theta: Math.PI + 0.62, slogan: 'Your face is your first impression.', stops: ['#f8f3e8', '#e6d4ae'], textColor: '#2b2a2a', phase: 0 },
  { theta: Math.PI - 0.82, slogan: '68 is not a future.', stops: ['#fbf9f5', '#c4c4c6'], textColor: '#2b2a2a', phase: 0.35 },
  { theta: Math.PI - 0.42, slogan: 'Become your ideal.', stops: ['#4a4745', '#1f1e1e'], textColor: '#e9cf98', phase: 0.7 },
]

// ---------- the room ----------

export default function Showroom({ boost, onCradleClick, onCradleHover }) {
  return (
    <group>
      <Walls />
      <Floor />
      <Wordmark />
      {PANELS.map((p) => <AdPanel key={p.slogan} {...p} />)}

      <Shadowed
        position={CRADLE_POS}
        onClick={onCradleClick}
        onPointerOver={() => onCradleHover?.(true)}
        onPointerOut={() => onCradleHover?.(false)}
      >
        <ScanningCradle boost={boost} />
      </Shadowed>

      <Pedestal position={[-4.5, 0, -1.2]}>
        <Showpiece y={0.1} scale={0.62}><PlaceholderBust /></Showpiece>
      </Pedestal>
      <Pedestal position={[4.4, 0, -1.5]}>
        <Showpiece y={0.3} scale={0.6}><PreviewMask position={[0, 0.55, 0]} /></Showpiece>
      </Pedestal>
      <Pedestal position={[-2.9, 0, -4.6]} radius={0.7}>
        <Showpiece y={0.1} position-x={-0.27} scale={0.62}><PermanenceCartridge /></Showpiece>
        <Showpiece y={0.1} position-x={0.28} scale={0.62}><GuidedApplicator /></Showpiece>
      </Pedestal>
    </group>
  )
}
