import { Suspense, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { createPortal, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import Avatar from './Avatar.jsx'

// Real faces for screens, billboards and boards: the Rocketbox hero avatars are rendered once, at load, into small
// render targets (head and shoulders, soft amber light) and the textures are shared through a tiny store.
//   <FaceStudio />  renders every face in FACE_SET once (static portraits)
//   <LiveFace />    renders the hero continuously (the free mirror's live view)
//   useFace(key)    the texture for a key like faceKey('f', 'elevated', 'optimised'), or null until it is ready

export const faceKey = (gender, preset, skin = 'optimised') => `${gender}:${preset}:${skin}`

// every portrait used in the city and clinic: [gender, preset, skin]
const FACE_SET = [
  ['f', 'original', 'natural'], ['m', 'original', 'natural'],
  ['f', 'refined', 'optimised'], ['f', 'elevated', 'optimised'], ['f', 'signature', 'optimised'],
  ['m', 'refined', 'optimised'], ['m', 'elevated', 'optimised'], ['m', 'signature', 'optimised'],
  ['f', 's07', 'porcelain'],
]
// scene 09 (old photos) and scene 10 (original against current)
export const NATURAL_FACES = [['f', 'original', 'natural'], ['m', 'original', 'natural']]
export const ARCHIVE_FACES = [['f', 'original', 'natural'], ['f', 's07', 'optimised']]
// the apartment (scenes 06-07) only needs the season portraits
export const SEASON_FACES = [['f', 's06', 'optimised'], ['f', 's07', 'optimised'], ['f', 'signature', 'optimised']]

const W = 384
const H = 480
const store = { tex: {}, img: {}, subs: new Set() }
const subscribe = (fn) => { store.subs.add(fn); return () => store.subs.delete(fn) }
const publish = (key, tex) => {
  if (store.tex[key] === tex) return
  store.tex[key] = tex
  store.subs.forEach((f) => f(key))
}
export const useFace = (key) => useSyncExternalStore(subscribe, () => store.tex[key] ?? null)
// the same portrait as an image URL, for 2D overlays (scene 07)
export const useFaceImage = (key) => useSyncExternalStore(subscribe, () => store.img[key] ?? null)

function toImage(gl, rt) {
  const px = new Uint8Array(W * H * 4)
  gl.readRenderTargetPixels(rt, 0, 0, W, H, px)
  const c = document.createElement('canvas')
  c.width = W; c.height = H
  const g = c.getContext('2d')
  g.putImageData(new ImageData(new Uint8ClampedArray(px.buffer), W, H), 0, 0)
  const o = document.createElement('canvas') // render targets are bottom-up
  o.width = W; o.height = H
  const og = o.getContext('2d')
  og.translate(0, H); og.scale(1, -1); og.drawImage(c, 0, 0)
  return o.toDataURL('image/jpeg', 0.92)
}

const HEAD_Y = { f: 1.6, m: 1.68 }

function makeCamera(gender) {
  const cam = new THREE.PerspectiveCamera(28, W / H, 0.1, 10)
  cam.position.set(0, HEAD_Y[gender] - 0.05, 1.3)
  cam.lookAt(0, HEAD_Y[gender] - 0.1, 0)
  return cam
}

function makeScene() {
  const s = new THREE.Scene()
  s.background = new THREE.Color('#2a231e')
  return s
}

function Lights() {
  return (
    <>
      <hemisphereLight args={['#ffe6c8', '#4a3f36', 0.9]} />
      <directionalLight position={[1.4, 1.9, 2.4]} intensity={2.2} color="#ffc98f" />
      <directionalLight position={[-1.6, 1.4, 1.6]} intensity={0.8} color="#ffeedd" />
      <directionalLight position={[0.4, 2, -2]} intensity={1.2} color="#ffd9a8" />
    </>
  )
}

const newTarget = (samples = 4) => new THREE.WebGLRenderTarget(W, H, { colorSpace: THREE.SRGBColorSpace, samples })

function Studio({ set }) {
  const gl = useThree((s) => s.gl)
  const [scene] = useState(makeScene)
  const cams = useMemo(() => ({ f: makeCamera('f'), m: makeCamera('m') }), [])
  const [i, setI] = useState(() => set.findIndex(([g, p, k]) => !store.tex[faceKey(g, p, k)])) // skip what is already rendered
  const wait = useRef(0)
  useLayoutEffect(() => { wait.current = 0 }, [i])
  const done = i < 0 || i >= set.length
  const [gender, preset, skin] = set[Math.min(Math.max(i, 0), set.length - 1)]

  useFrame(() => {
    if (done) return
    wait.current += 1
    // Only capture once per committed preset, even if React is still
    // preparing the next one when the frame loop runs again.
    if (wait.current !== 4) return
    const rt = newTarget(4)
    const prev = gl.getRenderTarget()
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cams[gender])
    gl.setRenderTarget(prev)
    store.img = { ...store.img, [faceKey(gender, preset, skin)]: toImage(gl, rt) }
    publish(faceKey(gender, preset, skin), rt.texture)
    const next = set.findIndex(([g, p, k], index) => index > i && !store.tex[faceKey(g, p, k)])
    setI(next)
  })

  return createPortal(
    <>
      <Lights />
      {!done && (
        <>
          <Avatar model="hero_female" clip="idle" timeScale={0} offset={0} snap blink={false} facePreset={preset} skin={skin} visible={gender === 'f'} />
          <Avatar model="hero_male" clip="idle" timeScale={0} offset={0} snap blink={false} facePreset={preset} skin={skin} visible={gender === 'm'} />
        </>
      )}
    </>,
    scene,
  )
}

// `set` limits what is rendered (default: every portrait used in the city and clinic)
export function FaceStudio({ set = FACE_SET }) {
  return <Suspense fallback={null}><Studio set={set} /></Suspense>
}

// The free mirror's live view: the hero avatar breathing and blinking, rendered every frame while the player is near.
// `at` = [x, z] of the mirror; `skin` follows the scan (natural, then porcelain).
const LIVE_KEY = 'live'
function Live({ at, skin }) {
  const gl = useThree((s) => s.gl)
  const camera = useThree((s) => s.camera)
  const [scene] = useState(makeScene)
  const cam = useMemo(() => makeCamera('f'), [])
  const [rt] = useState(newTarget)
  useEffect(() => { publish(LIVE_KEY, rt.texture) }, [rt])
  const frame = useRef(0)
  useFrame(() => {
    if (Math.hypot(camera.position.x - at[0], camera.position.z - at[1]) > 22) return // out of sight: skip
    if ((frame.current += 1) % 2) return // 30 fps is plenty for a mirror
    const prev = gl.getRenderTarget()
    gl.setRenderTarget(rt)
    gl.clear()
    gl.render(scene, cam)
    gl.setRenderTarget(prev)
  })
  return createPortal(
    <>
      <Lights />
      <Avatar model="hero_female" clip="idle" facePreset="original" skin={skin} />
    </>,
    scene,
  )
}
export function LiveFace(props) {
  return <Suspense fallback={null}><Live {...props} /></Suspense>
}
// A single portrait can appear on many city boards. Bind the finished
// texture to their materials without scheduling a React update per copy.
export function FaceMaterial({ face = LIVE_KEY }) {
  const material = useRef()
  useLayoutEffect(() => {
    const m = material.current
    const update = (key) => {
      if (key !== face) return
      const tex = store.tex[key] ?? null
      if (!!m.map !== !!tex) m.needsUpdate = true
      m.map = tex
      m.color.set(tex ? '#ffffff' : '#2a231e')
    }
    update(face)
    return subscribe(update)
  }, [face])
  return <meshBasicMaterial ref={material} toneMapped={false} />
}

// ---- placing portraits ----
// one portrait on a plane (dark placeholder until the texture exists)
export function Portrait({ k, w, h, position = [0, 0, 0] }) {
  return (
    <mesh position={position}>
      <planeGeometry args={[w, h]} />
      <FaceMaterial face={k} />
    </mesh>
  )
}
// a row of portraits fitted into a w x h area (cells are 4:5)
export function PortraitRow({ keys, w, h, position = [0, 0, 0.01] }) {
  const n = keys.length
  const pw = Math.min(w / n, h * 0.8)
  const ph = pw / 0.8
  return (
    <group position={position}>
      {keys.map((k, i) => <Portrait key={i} k={k} w={pw * 0.96} h={ph * 0.96} position={[(i - (n - 1) / 2) * (w / n), 0, 0]} />)}
    </group>
  )
}
