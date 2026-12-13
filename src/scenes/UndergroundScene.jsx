import { Environment, Lightformer } from '@react-three/drei'
import Underground from '../environments/Underground.jsx'
import { UG_DOOR, UG_OBSTACLES } from '../environments/layout.js'
import Walker from './Walker.jsx'
import { ExitZone, GuideMarker } from './StationPrompt.jsx'

// Scene 09: walk the room, read the walls, see the shelf of casts; the door in the north wall leads to scene 10.
const DOOR = (p) => p.z < -3.9 && Math.abs(p.x - UG_DOOR.x) < 0.9

export default function UndergroundScene({ spawn, bounds, onExit }) {
  return (
    <>
      <color attach="background" args={['#100e0d']} />
      <fog attach="fog" args={['#100e0d', 8, 26]} />
      {/* dim warm work lights over cold, damp ambient */}
      <hemisphereLight args={['#6c6f72', '#1a1816', 0.5]} />
      <pointLight position={[-5, 2.4, 1.7]} intensity={9} distance={10} decay={1.4} color="#ffb766" />
      <pointLight position={[0.2, 2.4, 1.7]} intensity={9} distance={10} decay={1.4} color="#ffb766" />
      <pointLight position={[-1, 2.4, -3]} intensity={9} distance={10} decay={1.4} color="#ffb766" />
      <pointLight position={[3.5, 2.4, -3]} intensity={6} distance={9} decay={1.4} color="#ffc98f" />
      <Environment resolution={128} frames={1}>
        <color attach="background" args={['#14120f']} />
        <Lightformer form="rect" intensity={0.6} position={[0, 3, 0]} scale={[8, 3, 1]} color="#ffb766" />
      </Environment>
      <Underground />
      <Walker spawn={spawn} bounds={bounds} obstacles={UG_OBSTACLES} />
      <GuideMarker position={[UG_DOOR.x, 0, -3.3]} hide={1.6} />
      <ExitZone test={DOOR} onExit={onExit} />
    </>
  )
}
