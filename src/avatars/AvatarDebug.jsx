import { Suspense, useEffect, useState } from 'react'
import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import * as THREE from 'three'
import Avatar from './Avatar.jsx'
import { PRESET_NAMES } from './facePresets.js'
import { FaceStudio, PortraitRow } from './FaceStudio.jsx'
import { personLook } from './Crowd.jsx'
import { rng } from '../environments/canvasTextures.js'

// ?debug=avatars  (optional: &preset=elevated &skin=porcelain &view=head|body|row &expression=closed &pose=seated &cycle=0)
// Hero head cycling through the face presets, plus a row of the crowd avatars (all clips).
const CROWD = ['crowd_business_f01', 'crowd_business_m01', 'crowd_female_02', 'crowd_female_03', 'crowd_male_02', 'crowd_male_03']
const CLIPS = ['idle', 'walk', 'talk', 'look']
const q = new URLSearchParams(window.location.search)
const LOOKS = (() => { const r = rng(Number(q.get('seed') ?? 7)); return Array.from({ length: 12 }, () => personLook(r)) })()

export default function AvatarDebug() {
  const [i, setI] = useState(Math.max(0, PRESET_NAMES.indexOf(q.get('preset') ?? 'original')))
  const [skin, setSkin] = useState(q.get('skin') ?? 'natural')
  const [expression, setExpression] = useState(q.get('expression') ?? 'neutral')
  const view = q.get('view') ?? 'head'
  const cycle = q.get('cycle') !== '0'
  useEffect(() => {
    if (!cycle) return undefined
    const t = setInterval(() => setI((n) => (n + 1) % PRESET_NAMES.length), 2500)
    return () => clearInterval(t)
  }, [cycle])
  const cam = view === 'faces' ? { position: [0, 1.2, 4], target: [0, 1.2, 0] } : view === 'side' ? { position: [3.2, 1.0, 0.4], target: [0, 0.8, 0.2] } : view === 'head' ? { position: [0, 1.62, 0.8], target: [0, 1.55, 0] } : view === 'crowd' ? { position: [0, 1.45, 6.2], target: [0, 1.2, 0] } : view === 'crowdface' ? { position: [0, 1.62, 2.6], target: [0, 1.6, 0] } : view === 'row' ? { position: [0, 1.5, 7.5], target: [0, 1.0, 0] } : { position: [0, 1.2, 4.2], target: [0, 0.95, 0] }
  return (
    <div style={{ position: 'fixed', inset: 0, background: '#cfc8bb' }}>
      <Canvas dpr={[1, 1.5]} camera={{ position: cam.position, fov: 35 }} gl={{ toneMapping: THREE.ACESFilmicToneMapping }}>
        <color attach="background" args={['#d4cdc0']} />
        <hemisphereLight args={['#fff1dc', '#8f8576', 0.8]} />
        <directionalLight position={[3, 5, 4]} intensity={1.6} color="#ffe6c8" />
        <Environment resolution={128} frames={1}>
          <color attach="background" args={['#a89f90']} />
          <Lightformer form="rect" intensity={2} position={[0, 5, 3]} scale={[8, 3, 1]} color="#fff4e0" />
        </Environment>
        <Suspense fallback={null}>
          {!view.startsWith('crowd') && <Avatar model="hero_female" clip={q.get('pose') === 'seated' ? undefined : 'idle'} facePreset={PRESET_NAMES[i]} skin={skin} expression={expression} pose={q.get('pose') ?? 'stand'} position={[0, 0, 0]} />}
          {view === 'crowdface' && LOOKS.slice(0, 5).map((lk, k) => (
            <Avatar key={k} model={CROWD[k % 6]} clip="idle" facePreset={['refined', 'elevated', 'signature'][k % 3]} look={{ ...lk, cloth: q.get('cloth') ?? lk.cloth, hair: q.get('hair') ?? lk.hair, acc: ['glasses', 'both', 'earpiece', 'glasses', 'both'][k] }} position={[-1.0 + k * 0.5, 0, 0]} offset={k * 0.7} />
          ))}
          {view === 'crowd' && LOOKS.map((lk, k) => (
            <Avatar key={k} model={CROWD[k % 6]} clip="idle" facePreset={['refined', 'elevated', 'signature'][k % 3]} look={lk} position={[-4.4 + k * 0.8, 0, 0]} offset={k * 0.7} />
          ))}
          {view === 'row' && CROWD.map((m, k) => (
            <Avatar key={m} model={m} clip={CLIPS[k % 4]} facePreset="elevated" position={[-3.5 + k * 1.4, 0, 0]} offset={k * 1.3} />
          ))}
          {view === 'row' && <Avatar model="hero_male" clip="walk" facePreset="signature" position={[3.5 + 1.4, 0, 0]} />}
        </Suspense>
        <FaceStudio />
        {view === 'faces' && <PortraitRow keys={['f:original:natural', 'm:original:natural', 'f:elevated:optimised', 'm:signature:optimised', 'f:s07:porcelain']} w={4.5} h={1.4} position={[0, 1.2, 1]} />}
        <OrbitControls target={cam.target} />
      </Canvas>
      <div style={{ position: 'absolute', left: 16, top: 12, font: '14px/1.5 system-ui', color: '#2b2a2a' }}>
        <div>preset: <b>{PRESET_NAMES[i]}</b> · skin: <b>{skin}</b> · expression: <b>{expression}</b></div>
        <div style={{ display: 'flex', gap: 6, marginTop: 6, flexWrap: 'wrap' }}>
          {PRESET_NAMES.map((p, k) => <button key={p} onClick={() => setI(k)}>{p}</button>)}
          {['natural', 'optimised', 'porcelain'].map((s) => <button key={s} onClick={() => setSkin(s)}>{s}</button>)}
          {['neutral', 'closed', 'smile'].map((s) => <button key={s} onClick={() => setExpression(s)}>{s}</button>)}
        </div>
      </div>
    </div>
  )
}
