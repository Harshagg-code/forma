import { Canvas } from '@react-three/fiber'
import * as THREE from 'three'
import '@fontsource/cormorant-garamond/latin-300.css'
import '@fontsource/cormorant-garamond/latin-400.css'
import './ui/ui.css'
import { ExperienceProvider, useExperience } from './state/ExperienceContext.jsx'
import { FadeProvider, useFade } from './ui/Fade.jsx'
import { COPY } from './content/copy.js'
import Landing from './ui/Landing.jsx'
import ScanUI from './ui/ScanUI.jsx'
import DesignUI from './ui/DesignUI.jsx'
import PermanenceUI from './ui/PermanenceUI.jsx'
import ApartmentUI from './ui/ApartmentUI.jsx'
import SeasonUI from './ui/SeasonUI.jsx'
import ArchiveUI from './ui/ArchiveUI.jsx'
import EndUI from './ui/EndUI.jsx'
import UndergroundUI from './ui/UndergroundUI.jsx'
import { AudioLayer, Hud, Subtitles } from './ui/AudioUI.jsx'
import { whenNarrationDone } from './state/audio.js'
import { getScene } from './content/scenes.js'
import LandingScene from './scenes/LandingScene.jsx'
import ClinicScene from './scenes/ClinicScene.jsx'
import CityScene from './scenes/CityScene.jsx'
import ApartmentScene from './scenes/ApartmentScene.jsx'
import UndergroundScene from './scenes/UndergroundScene.jsx'
import ArchiveScene from './scenes/ArchiveScene.jsx'
import AvatarDebug from './avatars/AvatarDebug.jsx'

function Shell() {
  const { state, actions } = useExperience()
  const fade = useFade()
  // a scene change waits for the narration to finish (or happens at once if it already has)
  const fadeThrough = (fn) => whenNarrationDone(() => fade(fn))
  const scene = typeof state.stage === 'number' ? getScene(state.stage) : null
  const env = scene?.environment // 'city' | 'clinic' | 'apartment' | 'underground' | 'archive'
  // the clinic environment (current showroom) covers scenes 03-05
  const cityVariant = state.stage === 1 ? 'platform' : state.stage === 2 ? 'mirror' : 'drift'
  const grade = state.stage === 8 ? 'app--cool' : state.stage === 9 ? 'app--damp' : '' // colder, flatter grade for scene 08; damp and muted for 09
  const clinicStep = state.stage === 3 ? 'scan' : state.stage === 4 ? 'design' : 'permanence'

  return (
    <div className={`app ${grade} ${state.subtitlesOn ? 'app--subs' : ''}`}>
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
          <ClinicScene
            key={state.stage}
            step={clinicStep}
            spawn={scene.spawn}
            bounds={scene.bounds}
            scanPhase={state.scanPhase}
            atelierPhase={state.atelierPhase}
            permanencePhase={state.permanencePhase}
            selectedFace={state.selectedFace}
            actions={actions}
            onExit={() => fadeThrough(actions.nextScene)}
          />
        )}
        {env === 'apartment' && (
          <ApartmentScene
            key={state.stage}
            scene={state.stage}
            spawn={scene.spawn}
            bounds={scene.bounds}
            homePhase={state.homePhase}
            seasonPhase={state.seasonPhase}
            season={state.season}
            selectedFace={state.selectedFace}
            actions={actions}
            onExit={() => fadeThrough(actions.nextScene)}
          />
        )}
        {env === 'underground' && <UndergroundScene key={state.stage} spawn={scene.spawn} bounds={scene.bounds} onExit={() => fadeThrough(actions.nextScene)} />}
        {env === 'archive' && (
          <ArchiveScene key={state.stage} spawn={scene.spawn} bounds={scene.bounds} archivePhase={state.archivePhase} actions={actions} onExit={() => fadeThrough(actions.nextScene)} />
        )}
        {env === 'city' && <CityScene key={state.stage} variant={cityVariant} spawn={scene.spawn} bounds={scene.bounds} onExit={() => fadeThrough(actions.nextScene)} scanPhase={state.scanPhase} onScan={actions.startScan} onScanDone={actions.finishScan} />}
      </Canvas>
      <div className="overlay">
        {state.stage === 'landing' && <Landing />}
        {env === 'clinic' && clinicStep === 'scan' && <ScanUI />}
        {env === 'clinic' && clinicStep === 'design' && <DesignUI />}
        {env === 'clinic' && clinicStep === 'permanence' && <PermanenceUI />}
        {state.stage === 6 && <ApartmentUI />}
        {state.stage === 7 && <SeasonUI />}
        {state.stage === 1 && <div className="guide">{COPY.guidance.city1}</div>}
        {state.stage === 2 && state.scanPhase === 'done' && <div className="guide guide--late">{COPY.guidance.city2}</div>}
        {state.stage === 8 && (
          <>
            <div className="titlecard"><p>{COPY.drift.title}</p></div>
            <div className="guide guide--bottom guide--dark" style={{ animationDelay: '19s' }}>{COPY.drift.hatch}</div>
          </>
        )}
        {state.stage === 9 && <UndergroundUI />}
        {state.stage === 10 && <ArchiveUI />}
        {state.stage === 'end' && <EndUI />}
      </div>
      <AudioLayer />
      <Hud />
      <Subtitles />
    </div>
  )
}

export default function App() {
  // ?debug=avatars: avatar test page (hero head cycling face presets, crowd row)
  if (new URLSearchParams(window.location.search).get('debug') === 'avatars') return <AvatarDebug />
  return (
    <ExperienceProvider>
      <FadeProvider>
        <Shell />
      </FadeProvider>
    </ExperienceProvider>
  )
}
