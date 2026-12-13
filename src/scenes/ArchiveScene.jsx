import { useEffect, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { Environment, Lightformer } from '@react-three/drei'
import Archive from '../environments/Archive.jsx'
import { AR_CASE, AR_OBSTACLES } from '../environments/layout.js'
import { COPY } from '../content/copy.js'
import CameraRig from './CameraRig.jsx'
import Walker from './Walker.jsx'
import { StationPrompt, GuideMarker } from './StationPrompt.jsx'

// Scene 10: walk up to the case and press E. The room goes quiet (silence), the statement and the FORMA mark play
// over a darkened room, then the end screen.
export const ARCHIVE_TIMES = { silence: 4.2, statement: 13 }
const SHOT = { pos: [0, 1.5, 1.0], target: [0, 1.25, AR_CASE.pos[2]], duration: 3.5 }

function Lights({ phase }) {
  const hemi = useRef()
  const fill = useRef()
  const k = useRef(1)
  useFrame((_, dt) => {
    k.current += ((phase === 'walk' ? 1 : 0.22) - k.current) * (1 - Math.exp(-dt * 0.9))
    if (hemi.current) hemi.current.intensity = 0.85 * k.current
    if (fill.current) fill.current.intensity = 14 * k.current
  })
  return (
    <>
      <hemisphereLight ref={hemi} args={['#fff1dc', '#8d8578', 0.85]} />
      <pointLight ref={fill} position={[0, 3, 1.2]} intensity={14} distance={9} decay={1.3} color="#ffd9a6" />
      <pointLight position={[0, 3.0, AR_CASE.pos[2] + 0.2]} intensity={22} distance={5} decay={1.4} color="#fff2dc" />
    </>
  )
}

export default function ArchiveScene({ spawn, bounds, archivePhase, actions, onExit }) {
  const pose = useRef(null)
  useEffect(() => {
    const set = actions.setArchivePhase
    if (archivePhase === 'silence') { const t = setTimeout(() => set('statement'), ARCHIVE_TIMES.silence * 1000); return () => clearTimeout(t) }
    if (archivePhase === 'statement') { const t = setTimeout(() => onExit?.(), ARCHIVE_TIMES.statement * 1000); return () => clearTimeout(t) }
  }, [archivePhase, actions, onExit])
  const takeover = archivePhase !== 'walk'
  useEffect(() => {
    if (!takeover) return undefined
    const release = () => { if (document.pointerLockElement) document.exitPointerLock() }
    release()
    document.addEventListener('pointerlockchange', release)
    return () => document.removeEventListener('pointerlockchange', release)
  }, [takeover])
  const near = (p) => Math.hypot(p.x - AR_CASE.pos[0], p.z - (AR_CASE.pos[2] + 1.5)) < 1.3
  return (
    <>
      <color attach="background" args={['#1b1917']} />
      <Lights phase={archivePhase} />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#6e675b']} />
        <Lightformer form="rect" intensity={1.2} position={[0, 4, 0]} scale={[6, 3, 1]} color="#fff2dc" />
      </Environment>
      <Archive />
      {takeover ? (
        <CameraRig shot={SHOT} initial={pose.current ?? { pos: spawn.pos, target: spawn.look }} fov={38} parallax={0.2} />
      ) : (
        <>
          <Walker pose={pose} spawn={spawn} bounds={bounds} obstacles={AR_OBSTACLES} />
          <GuideMarker position={[0, 0, AR_CASE.pos[2] + 1.5]} />
          <StationPrompt position={[0, 1.95, AR_CASE.pos[2] + 0.55]} label={COPY.archive.prompt} near={near} enabled onTrigger={() => actions.setArchivePhase('silence')} />
        </>
      )}
    </>
  )
}
