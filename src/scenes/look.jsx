// The look of every environment in one place: HDRI fill and reflections, and the post-processing stack.
// Post (high quality): ambient occlusion, depth of field in close-ups only, bloom only on things brighter than white
// (light sources are given HDR colours, see environments/finish.jsx), ACES filmic tone mapping, a soft vignette, very faint
// grain and SMAA. Low quality keeps tone mapping, vignette and SMAA.
import { useLayoutEffect, useSyncExternalStore } from 'react'
import { Environment } from '@react-three/drei'
import { Bloom, DepthOfField, EffectComposer, N8AO, Noise, SMAA, ToneMapping, Vignette } from '@react-three/postprocessing'
import { BlendFunction, ToneMappingMode } from 'postprocessing'

const BASE = { bloom: 0.55, threshold: 1.05, vignette: 0.42, grain: 0.11, aoRadius: 0.55, ao: 1.8 }
export const LOOK = {
  city: { hdri: 'shanghai_bund', env: 0.3, bloom: 0.6, vignette: 0.5, aoRadius: 1.4, ao: 1.4 },
  clinic: { hdri: 'studio_small_09', env: 0.35, bloom: 0.45, vignette: 0.36 },
  apartment: { hdri: 'hotel_room', env: 0.35, bloom: 0.6 },
  archive: { hdri: 'studio_small_03', env: 0.22, vignette: 0.48 },
  underground: { hdri: 'empty_warehouse_01', env: 0.22, bloom: 0.5, vignette: 0.55, ao: 2.2 },
}
const url = (name) => `${import.meta.env.BASE_URL || './'}hdri/${name}_1k.hdr`

// local HDRI as the scene's environment map (reflections and soft fill); `scale` lets a beat run dimmer
export function Hdri({ env, scale = 1 }) {
  const l = LOOK[env]
  return <Environment files={url(l.hdri)} environmentIntensity={l.env * scale} />
}

// ---------- close-ups ----------
// A scene calls useCloseUp([x, y, z]) while it holds a close shot (null otherwise); only then is depth of field on.
// `range` is how deep the sharp zone is, in metres.
let closeUp = null
const listeners = new Set()
const setCloseUp = (v) => { closeUp = v; listeners.forEach((f) => f()) }
const subscribe = (f) => { listeners.add(f); return () => listeners.delete(f) }
export function useCloseUp(target, range = 1.4, bokeh = 2.5) {
  const [x, y, z] = target ?? []
  useLayoutEffect(() => {
    if (x === undefined) return undefined
    const mine = { target: [x, y, z], range, bokeh }
    setCloseUp(mine)
    return () => { if (closeUp === mine) setCloseUp(null) }
  }, [x, y, z, range, bokeh])
}

export function PostFX({ env, quality = 'high' }) {
  const l = { ...BASE, ...LOOK[env] }
  const focus = useSyncExternalStore(subscribe, () => closeUp)
  const high = quality === 'high'
  return (
    <EffectComposer multisampling={0}>
      {high && <N8AO halfRes aoRadius={l.aoRadius} distanceFalloff={l.aoRadius} intensity={l.ao} color="#1c130c" quality="performance" />}
      {high && focus && <DepthOfField target={focus.target} worldFocusRange={focus.range} bokehScale={focus.bokeh} height={480} />}
      {high && <Bloom mipmapBlur intensity={l.bloom} luminanceThreshold={l.threshold} luminanceSmoothing={0.2} radius={0.7} />}
      <ToneMapping mode={ToneMappingMode.ACES_FILMIC} />
      <Vignette offset={0.28} darkness={l.vignette} />
      {high && <Noise blendFunction={BlendFunction.SOFT_LIGHT} opacity={l.grain} />}
      <SMAA />
    </EffectComposer>
  )
}
