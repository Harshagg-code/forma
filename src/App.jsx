import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import '@fontsource/cormorant-garamond/latin-300.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import './ui/ui.css'
import { ExperienceProvider, useExperience } from './state/ExperienceContext.jsx'
import { FadeProvider } from './ui/Fade.jsx'
import Landing from './ui/Landing.jsx'
import PlaceholderScene from './ui/PlaceholderScene.jsx'
import Scene1UI from './ui/Scene1UI.jsx'
import Scene2UI from './ui/Scene2UI.jsx'
import LandingScene from './scenes/LandingScene.jsx'
import ShowroomScene from './scenes/ShowroomScene.jsx'

function Shell() {
  const { state, actions } = useExperience()
  return (
    <div className="app">
      <div className="backdrop" />
      <Canvas
        dpr={[1, 1.5]}
        // while the pointer is locked the cursor is frozen, so aim clicks from the screen centre
        raycaster={{
          computeOffsets: (e, st) => (document.pointerLockElement
            ? { offsetX: st.size.width / 2, offsetY: st.size.height / 2 }
            : { offsetX: e.offsetX, offsetY: e.offsetY }),
        }}
        camera={{ position: [0, 0, 6], fov: 35 }}
        gl={{ alpha: true, antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 0.95 }}
      >
        {/* canvas renders only the active stage's content; scenes 3-6 are 2D placeholders for now */}
        {state.stage === 'landing' && <LandingScene />}
        {(state.stage === 1 || state.stage === 2) && (
          <ShowroomScene
            stage={state.stage}
            scanPhase={state.scanPhase}
            selectedFace={state.selectedFace}
            faceFitScore={state.faceFitScore}
            actions={actions}
          />
        )}
      </Canvas>
      <div className="overlay">
        {state.stage === 'landing' && <Landing />}
        {state.stage === 1 && <Scene1UI />}
        {state.stage === 2 && <Scene2UI />}
        {state.stage !== 'landing' && state.stage !== 1 && state.stage !== 2 && <PlaceholderScene />}
      </div>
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
