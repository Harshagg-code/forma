import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import '@fontsource/cormorant-garamond/latin-300.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import './ui/ui.css'
import { ExperienceProvider, useExperience } from './state/ExperienceContext.jsx'
import { FadeProvider } from './ui/Fade.jsx'
import Landing from './ui/Landing.jsx'
import PlaceholderScene from './ui/PlaceholderScene.jsx'
import ScanUI from './ui/ScanUI.jsx'
import DesignUI from './ui/DesignUI.jsx'
import { getScene } from './content/scenes.js'
import LandingScene from './scenes/LandingScene.jsx'
import ShowroomScene from './scenes/ShowroomScene.jsx'
import CityScene from './scenes/CityScene.jsx'

function Shell() {
  const { state, actions } = useExperience()
  const scene = typeof state.stage === 'number' ? getScene(state.stage) : null
  const env = scene?.environment // 'city' | 'clinic' | 'apartment' | 'underground' | 'archive'
  // the clinic environment (current showroom) covers scenes 03-05
  const cityVariant = state.stage === 1 ? 'platform' : state.stage === 2 ? 'mirror' : 'drift'
  const cool = state.stage === 8 || state.stage === 9 // cooler, desaturated grade only for scenes 08 and 09
  const clinicStep = state.stage === 3 ? 'scan' : state.stage === 4 ? 'design' : 'hold'

  return (
    <div className={`app ${cool ? 'app--cool' : ''}`}>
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
        {/* the canvas renders by environment; apartment, underground and archive are 2D placeholders for now */}
        {state.stage === 'landing' && <LandingScene />}
        {env === 'clinic' && (
          <ShowroomScene
            step={clinicStep}
            spawn={scene.spawn}
            bounds={scene.bounds}
            scanPhase={state.scanPhase}
            selectedFace={state.selectedFace}
            faceFitScore={state.faceFitScore}
            actions={actions}
          />
        )}
        {env === 'city' && <CityScene variant={cityVariant} spawn={scene.spawn} bounds={scene.bounds} />}
      </Canvas>
      <div className="overlay">
        {state.stage === 'landing' && <Landing />}
        {env === 'clinic' && clinicStep === 'scan' && <ScanUI />}
        {env === 'clinic' && clinicStep === 'design' && <DesignUI />}
        {state.stage !== 'landing' && !(env === 'clinic' && clinicStep !== 'hold') && (
          <PlaceholderScene over={env === 'clinic' || env === 'city'} />
        )}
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
