import { Suspense, useEffect, useRef, useState } from 'react'
import { Environment, Html, Lightformer } from '@react-three/drei'
import Showroom from '../environments/Showroom.jsx'
import { HEAD_POS } from '../environments/layout.js'
import FaceBust from '../face/FaceBust.jsx'
import ScanFX from '../face/ScanFX.jsx'
import ScanPrompt from '../ui/ScanPrompt.jsx'
import ResultPanel from '../ui/ResultPanel.jsx'
import { COPY } from '../content/copy.js'
import CameraRig from './CameraRig.jsx'
import Walker from './Walker.jsx'

// The 'clinic' environment (scenes 03-05) is this one showroom; only the camera shot, bust and overlays change.
// step: 'scan' (scene 03) | 'design' (scene 04) | 'hold' (scene 05, not built yet)
// State arrives as props (not context) because the Html overlays render in their own React roots.
export default function ShowroomScene({ step, spawn, bounds, scanPhase, selectedFace, faceFitScore, actions }) {
  const [hover, setHover] = useState(false)
  const boost = useRef(0)
  // drei <Html> must not mount inside the very first commit (React dev double-effects tear its root down
  // mid-render, e.g. when jumping straight in with ?scene=N), so arm it a moment later
  const [armed, setArmed] = useState(false)
  useEffect(() => {
    const t = setTimeout(() => setArmed(true), 50)
    return () => clearTimeout(t)
  }, [])
  const pose = useRef(null) // where the player is standing, for handing over to guided shots

  // free walking until the scan starts; the scan and later steps are guided shots
  const walking = step === 'scan' && scanPhase === 'idle'
  const canScan = walking

  // make sure pointer lock is released once a guided moment takes over
  useEffect(() => {
    if (walking) return undefined
    const release = () => { if (document.pointerLockElement) document.exitPointerLock() }
    release()
    document.addEventListener('pointerlockchange', release)
    return () => document.removeEventListener('pointerlockchange', release)
  }, [walking])

  // E also starts the scan while walking
  useEffect(() => {
    if (!canScan) return undefined
    const onKey = (e) => { if (e.code === 'KeyE') actions.startScan() }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [canScan, actions])

  useEffect(() => {
    document.body.style.cursor = canScan && hover ? 'pointer' : ''
    return () => { document.body.style.cursor = '' }
  }, [canScan, hover])

  const shot = step === 'scan' ? 'scan' : 'hero'
  const startScan = (e) => {
    e?.stopPropagation?.()
    if (canScan) actions.startScan()
  }

  return (
    <>
      <color attach="background" args={['#ece6da']} />
      <fog attach="fog" args={['#e9e3d8', 20, 40]} />
      {walking ? <Walker pose={pose} spawn={spawn} bounds={bounds} /> : <CameraRig shot={shot} initial={pose.current ?? 'settle'} />}

      <hemisphereLight args={['#fff8ee', '#a9a6a0', 0.7]} />
      <directionalLight
        position={[5, 10, 6]} intensity={1.7} color="#fff4e2" castShadow
        shadow-mapSize={[1024, 1024]} shadow-bias={-0.0004}
        shadow-camera-left={-9} shadow-camera-right={9} shadow-camera-top={9} shadow-camera-bottom={-9}
        shadow-camera-near={1} shadow-camera-far={30}
      />
      {/* generated local environment: gallery softboxes for the chrome to reflect */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#a89f90']} />
        <Lightformer form="rect" intensity={2.5} position={[0, 6, 2]} scale={[10, 4, 1]} color="#fff8ec" />
        <Lightformer form="rect" intensity={1.5} position={[-6, 2, 2]} scale={[2, 6, 1]} color="#f5e3bd" />
        <Lightformer form="rect" intensity={1.2} position={[6, 2, -2]} scale={[2, 6, 1]} color="#ffffff" />
      </Environment>

      <Suspense fallback={null}>
        <Showroom boost={boost} onCradleClick={startScan} onCradleHover={setHover} />
      </Suspense>

      <FaceBust
        variant={step === 'scan' ? 'original' : selectedFace}
        position={HEAD_POS}
        onClick={startScan}
        onPointerOver={() => setHover(true)}
        onPointerOut={() => setHover(false)}
      />
      <ScanFX position={HEAD_POS} phase={scanPhase} stage={step === 'scan' ? 1 : 2} boost={boost} onComplete={actions.finishScan} />

      {armed && canScan && (
        <Html position={[1.25, 2.4, -1.2]} center zIndexRange={[5, 0]}>
          <ScanPrompt label={COPY.scan.prompt} onClick={startScan} />
        </Html>
      )}
      {armed && scanPhase === 'done' && (
        <Html position={[1.25, 1.9, -1.2]} zIndexRange={[5, 0]}>
          <ResultPanel score={faceFitScore} copy={COPY.result} out={step !== 'scan'} />
        </Html>
      )}
    </>
  )
}
