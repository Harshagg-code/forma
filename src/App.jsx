import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import '@fontsource/cormorant-garamond/latin-300.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import './ui/ui.css'
import { ExperienceProvider, useExperience } from './state/ExperienceContext.jsx'
import { FadeProvider } from './ui/Fade.jsx'
import Landing from './ui/Landing.jsx'
import PlaceholderScene from './ui/PlaceholderScene.jsx'
import LandingScene from './scenes/LandingScene.jsx'
import ShowroomScene from './scenes/ShowroomScene.jsx'

function Shell() {
  const { state } = useExperience()
  return (
    <div className="app">
      <div className="backdrop" />
      <Canvas
        dpr={[1, 1.5]}
        camera={{ position: [0, 0, 6], fov: 35 }}
        gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
      >
        {/* canvas renders only the active stage's content; scenes 3-6 are 2D placeholders for now */}
        {state.stage === 'landing' && <LandingScene />}
        {(state.stage === 1 || state.stage === 2) && <ShowroomScene />}
      </Canvas>
      <div className="overlay">{state.stage === 'landing' ? <Landing /> : <PlaceholderScene />}</div>
    </div>
  )
}

export default function App() {
  return (
    <ExperienceProvider>
      <FadeProvider>
        <Shell />
      </FadeProvider>
    </ExperienceProvider>
  )
}
