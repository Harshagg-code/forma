import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { FACE_BONES, boneTarget } from './facePresets.js'
import { Shadow } from '../environments/dressing.jsx'

// Microsoft Rocketbox (MIT) avatar, converted by scripts/rocketbox-to-glb.py into public/models/avatars.
// model: 'hero_female' | 'hero_male' (with ARKit blend shapes) | 'crowd_*' (body only)
// clip: 'idle' | 'walk' | 'talk' | 'look' (from clips.glb) or none for a static pose
// facePreset: see facePresets.js   expression: 'neutral' | 'closed' | 'smile'
// skin: 'natural' | 'optimised' | 'porcelain' (blended in the shader, so switching is smooth)
// snap: apply preset / skin / expression instantly (used when rendering portraits)
// pose: 'stand' (default, or the clip) | 'seated' (hips, legs and arms posed by hand) | 'reclined' (procedure chair: torso tipped back)

const base = `${import.meta.env.BASE_URL}models/avatars/`
export const AVATAR_URL = (name) => `${base}${name}.glb`
export const isMale = (model) => /(^|_)(male|m\d+)(_|$)/.test(model)
export const CLIPS_URL = (model) => `${base}${isMale(model) ? 'clips_male' : 'clips'}.glb`
// forward speed baked into the walk clip at timeScale 1 (m/s, measured in Blender: pelvis travel per cycle / cycle time)
export const WALK_SPEED = { female: 1.214, male: 1.0115 }
export const walkSpeed = (model) => (isMale(model) ? WALK_SPEED.male : WALK_SPEED.female)

export const RECLINE = 1.0 // torso tilt back from vertical, radians
const RECLINE_HIP_Y = 0.6 // hip height above the avatar's origin when reclined
const AXIS_X = new THREE.Vector3(1, 0, 0)
const SKINS = {
  natural: { mix: 0.08, tint: '#e5a987', rough: 0.82 },
  optimised: { mix: 0.22, tint: '#edb899', rough: 0.94 },
  porcelain: { mix: 0.29, tint: '#efbf9f', rough: 1 },
}
const EXPRESSIONS = {
  neutral: {},
  closed: { AK_09: 1, AK_10: 1, AK_11: 0.25, AK_12: 0.25 },
  smile: { AK_44: 0.55, AK_45: 0.55, AK_07: 0.2, AK_08: 0.2 },
}
const BLINK = ['AK_09', 'AK_10']

// Skin-only colour grade: mixes skin-coloured texels toward a tint and sets a matte-satin finish (metalness 0, roughness ~0.5). Skin is found by hue
// (flesh tones), so clothes, hair, eyes and brows keep their own textures.
// hair (the alpha 'opacity' material): recoloured towards uHair, keeping the strand shading
function patchHair(mat, u) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uHair = u.hair
    shader.uniforms.uHairMix = u.hairMix
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform vec3 uHair;\nuniform float uHairMix;\nvoid main() {')
      .replace('#include <map_fragment>', `#include <map_fragment>
        float hLum = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, uHair * clamp(0.55 + 1.6 * hLum, 0.5, 1.4), uHairMix);`)
  }
  mat.customProgramCacheKey = () => 'forma-hair'
}

// Scene 08's deterioration, on the same skin shader. It works in a head frame (metres; origin between the eyes, x to
// her left, y up, z out of the face) so patches, folds and mask seams stay put on the skin. All off while uDecay is 0.
const DECAY_PARS = `
uniform float uDecay;
uniform float uGlitch;
uniform float uTime;
varying vec3 vFaceP;
float gGlow = 0.0;
float dHash(float n) { return fract(sin(n) * 43758.5453); }
float dNoise(vec3 x) {
  vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  float n = dot(i, vec3(1.0, 57.0, 113.0));
  return mix(mix(mix(dHash(n), dHash(n + 1.0), f.x), mix(dHash(n + 57.0), dHash(n + 58.0), f.x), f.y),
    mix(mix(dHash(n + 113.0), dHash(n + 114.0), f.x), mix(dHash(n + 170.0), dHash(n + 171.0), f.x), f.y), f.z);
}
float dFbm(vec3 x) { return dNoise(x) * 0.65 + dNoise(x * 2.3) * 0.35; }
`
const DECAY_FRAG = `
if (uDecay > 0.001) {
  vec3 p = vFaceP;
  float ax = abs(p.x);
  float front = smoothstep(-0.06, -0.025, p.z) * (1.0 - smoothstep(0.075, 0.095, ax)) * smoothstep(-0.15, -0.125, p.y) * (1.0 - smoothstep(0.07, 0.095, p.y));
  float skin = skinMask * front;
  // dull, sallow skin
  float dl = dot(diffuseColor.rgb, vec3(0.3, 0.55, 0.15));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(dl) * vec3(1.04, 0.96, 0.82), uDecay * 0.45 * skin);
  diffuseColor.rgb *= 1.0 - 0.04 * uDecay * skin;
  // uneven patches, reddish or ashen
  float blot = smoothstep(0.52, 0.7, dFbm(p * 70.0) + 0.14 * uDecay - 0.08) * smoothstep(0.12, 0.65, uDecay);
  vec3 tone = mix(vec3(1.08, 0.64, 0.54), vec3(0.8, 0.76, 0.64), step(0.5, dFbm(p * 23.0 + 7.0)));
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * tone, blot * skin);
  // shadows under the eyes and folds from nose to mouth
  float eyes = 1.0 - smoothstep(0.4, 1.0, length(vec2((ax - 0.031) / 0.022, (p.y + 0.018) / 0.01)));
  float fy = clamp((-p.y - 0.035) / 0.045, 0.0, 1.0);
  float fold = (1.0 - smoothstep(0.001, 0.005, abs(ax - mix(0.018, 0.033, fy)))) * smoothstep(0.03, 0.045, -p.y) * (1.0 - smoothstep(0.075, 0.09, -p.y));
  diffuseColor.rgb *= 1.0 - (0.24 * eyes + 0.26 * fold) * smoothstep(0.2, 0.9, uDecay) * skin;
  // the Preview Mask's seams come through: a jagged line round the face and along the cheek contour
  float jag = (dNoise(p * 260.0) - 0.5) * 0.004;
  float oval = (length(vec2(p.x / 0.064, (p.y + 0.028) / 0.092)) - 1.0) * 0.064 + jag;
  vec2 a = vec2(0.062, 0.0), b = vec2(0.022, -0.056), q = vec2(ax, p.y);
  float cheek = length(q - a - (b - a) * clamp(dot(q - a, b - a) / dot(b - a, b - a), 0.0, 1.0)) + abs(jag);
  float open = smoothstep(0.0, 0.22, uDecay - 0.22 - dFbm(p * 28.0 + 3.0) * 0.5);
  float line = (1.0 - smoothstep(0.0006, 0.0018, min(abs(oval), cheek))) * open * front;
  // and peel: a paler lifted edge inside the seam, with a shadow beneath it
  float flap = open * step(0.5, dFbm(p * 19.0 + 11.0)) * front;
  float lift = smoothstep(0.0, 0.0012, -oval) * (1.0 - smoothstep(0.0028, 0.0048, -oval)) * flap;
  float under = smoothstep(0.0, 0.0008, oval) * (1.0 - smoothstep(0.002, 0.0055, oval)) * flap;
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.8, 0.72, 0.63), lift);
  diffuseColor.rgb *= 1.0 - 0.6 * under - 0.55 * line;
  // glitch: torn amber bands
  float band = step(0.74, dHash(floor(p.y * 110.0) + floor(uTime * 16.0))) * uGlitch * front;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * vec3(1.45, 1.05, 0.6), band);
  gGlow = line * (0.12 + uGlitch) + band * 0.12;
}
`
// sagging (jowls, mouth corners, brows; her left a little more) and the glitch's sideways tear
const DECAY_VERT = `
vec4 fw = modelMatrix * vec4(transformed, 1.0);
vFaceP = (uFaceInv * fw).xyz;
if (uDecay > 0.001) {
  float near = smoothstep(-0.03, 0.01, vFaceP.z) * (1.0 - smoothstep(0.08, 0.1, abs(vFaceP.x)));
  float jowl = smoothstep(0.015, 0.06, -vFaceP.y) * (1.0 - smoothstep(0.11, 0.16, -vFaceP.y)) * smoothstep(0.012, 0.045, abs(vFaceP.x));
  float brow = smoothstep(0.008, 0.018, vFaceP.y) * (1.0 - smoothstep(0.028, 0.05, vFaceP.y)) * smoothstep(0.02, 0.05, abs(vFaceP.x));
  fw.y -= smoothstep(0.15, 1.0, uDecay) * near * (jowl * 0.009 + brow * 0.0035) * (vFaceP.x > 0.0 ? 1.0 : 0.65);
  float slice = floor(vFaceP.y * 80.0) + floor(uTime * 18.0);
  float face = near * (1.0 - smoothstep(0.1, 0.16, abs(vFaceP.y + 0.03)));
  fw.xyz += uFaceRight * (dHash(slice) - 0.5) * step(0.66, dHash(slice + 9.0)) * 0.014 * uGlitch * face;
}
vec4 mvPosition = viewMatrix * fw;
gl_Position = projectionMatrix * mvPosition;
`

function patchSkin(mat, u, body, scanHead) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMix = u.mix
    shader.uniforms.uCloth = body ? u.cloth : u.none
    shader.uniforms.uClothMix = body ? u.clothMix : u.none0
    shader.uniforms.uTint = u.tint
    shader.uniforms.uRough = u.rough
    shader.uniforms.uDecay = u.decay
    shader.uniforms.uGlitch = u.glitch
    shader.uniforms.uTime = u.time
    shader.uniforms.uFaceInv = u.faceInv
    shader.uniforms.uFaceRight = u.faceRight
    shader.vertexShader = shader.vertexShader
      .replace('void main() {', 'uniform mat4 uFaceInv;\nuniform vec3 uFaceRight;\nuniform float uDecay;\nuniform float uGlitch;\nuniform float uTime;\nvarying vec3 vFaceP;\nfloat dHash(float n) { return fract(sin(n) * 43758.5453); }\nvoid main() {')
      .replace('#include <project_vertex>', DECAY_VERT)
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', `uniform float uMix;\nuniform vec3 uTint;\nuniform float uRough;\nuniform vec3 uCloth;\nuniform float uClothMix;\n${DECAY_PARS}\nvoid main() {`)
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float skinMask = smoothstep(0.015, 0.05, diffuseColor.g - diffuseColor.b) * smoothstep(0.02, 0.07, diffuseColor.r - diffuseColor.g) * step(0.12, diffuseColor.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (0.8 + 0.4 * dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) ), uMix * skinMask * 0.96);
        // clothing (body material, non-skin texels): recoloured towards uCloth, keeping the folds and shading
        float clLum = dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2));
        diffuseColor.rgb = mix(diffuseColor.rgb, uCloth * clamp(0.7 + 1.1 * clLum, 0.7, 1.25), uClothMix * (1.0 - skinMask));
        ${DECAY_FRAG}`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.46, uRough * skinMask);
        roughnessFactor = mix(roughnessFactor, 0.92, uDecay * 0.8 * skinMask);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.0, skinMask);`,
      )
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(1.0, 0.6, 0.22) * gGlow;')
    if (scanHead) {
      // The crown seam splits at v=0.007 on the opaque head atlas. Lift only
      // crushed shadows around that seam, using bind coordinates before posing.
      shader.vertexShader = 'varying float vCrown;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>', '#include <begin_vertex>\n vCrown = smoothstep(1.68, 1.73, position.y);')
      shader.fragmentShader = 'varying float vCrown;\n' + shader.fragmentShader.replace(
        '#include <map_fragment>', `#include <map_fragment>
        diffuseColor.rgb += vCrown * vec3(0.024, 0.016, 0.012) * (1.0 - smoothstep(0.0, 0.055, diffuseColor.r));`)
    }
  }
  mat.customProgramCacheKey = () => scanHead ? 'forma-scan-head' : 'forma-skin'
}

// The avatar GLBs drop the skeleton's end-nubs, so their tracks go too. The walk clip also loses its root (Bip01) and
// hip (Bip01_Pelvis) tracks: they carry the forward travel and the hip sway/tilt that made walkers lean and drift.
// Movement is done by the scene instead, at walkSpeed() x timeScale, so the feet do not slide.
const cleaned = new WeakMap()
const ROOT_TRACK = /^(Bip01|Bip01_Pelvis)\.(position|quaternion|scale)$/
function cleanClips(clips) {
  if (!cleaned.has(clips)) {
    cleaned.set(clips, clips.map((c) => new THREE.AnimationClip(
      c.name, c.duration,
      c.tracks.filter((t) => !t.name.includes('Nub') && !(c.name === 'walk' && ROOT_TRACK.test(t.name))),
    )))
  }
  return cleaned.get(clips)
}

export default function Avatar({
  model = 'hero_female', clip, facePreset = 'original', expression = 'neutral', skin = 'natural',
  look, decay, blink = true, pose = 'stand', snap = false, offset, timeScale = 1, rate = 1, ref: outerRef, ...props
}) {
  const { scene } = useGLTF(AVATAR_URL(model))
  const { animations: rawClips } = useGLTF(CLIPS_URL(model))
  const animations = useMemo(() => cleanClips(rawClips), [rawClips])
  const group = useRef()
  const { actions, mixer } = useAnimations(animations, group)

  // own copy of the skeleton, meshes and (skin) materials for this instance
  const rig = useMemo(() => {
    const root = cloneSkinned(scene)
    const u = { mix: { value: 0 }, tint: { value: new THREE.Color('#ffffff') }, rough: { value: 0 }, cloth: { value: new THREE.Color('#ffffff') }, clothMix: { value: 0 }, hair: { value: new THREE.Color('#ffffff') }, hairMix: { value: 0 }, none: { value: new THREE.Color('#ffffff') }, none0: { value: 0 }, decay: { value: 0 }, glitch: { value: 0 }, time: { value: 0 }, faceInv: { value: new THREE.Matrix4() }, faceRight: { value: new THREE.Vector3(1, 0, 0) } }
    const hair = [] // cloned hair materials (the 'opacity' material), tinted per person
    const morphs = [] // { mesh, index, key }
    root.traverse((o) => {
      if (!o.isMesh) return
      o.frustumCulled = false
      const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        if (/opacity|hair|lash/i.test(m.name)) {
          const h = m.clone()
          // Cut out transparent hair texels so overlapping cards can depth-test during the scan.
          if (pose === 'seated' && model === 'hero_female') {
            h.transparent = false
            h.alphaTest = 0.35
            h.depthWrite = true
          }
          patchHair(h, u)
          hair.push(h)
          return h
        }
        const c = m.clone()
        patchSkin(c, u, /body/i.test(m.name), pose === 'seated' && m.name === 'f001_head')
        return c
      })
      o.material = Array.isArray(o.material) ? mats : mats[0]
      if (o.morphTargetDictionary) {
        Object.entries(o.morphTargetDictionary).forEach(([name, index]) => morphs.push({ mesh: o, index, key: name.slice(0, 5) }))
      }
    })
    const bones = FACE_BONES.map((name) => {
      const b = root.getObjectByName(name)
      return b ? { b, p: b.position.clone(), s: b.scale.clone() } : null
    })
    const get = (n) => root.getObjectByName(n)
    // the head frame for the decay effects: between the eyes, axes of the avatar, carried by the head bone
    let face = null
    const head = get('Bip01_Head'), le = get('Bip01_LEye'), re = get('Bip01_REye')
    if (head && le && re) {
      root.updateMatrixWorld(true)
      const mid = new THREE.Vector3().setFromMatrixPosition(le.matrixWorld).add(new THREE.Vector3().setFromMatrixPosition(re.matrixWorld)).multiplyScalar(0.5)
      face = { head, local: new THREE.Matrix4().copy(head.matrixWorld).invert().multiply(new THREE.Matrix4().setPosition(mid)), world: new THREE.Matrix4() }
    }
    // limbs for the seated pose: [bone, child it points at, direction (model space; +z forward, x mirrored per side)]
    // Keep the wrist and middle finger aligned with the padded armrest.
    const supportedArm = (side, sx) => [
      [`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [sx * 0.05, 0.045, 1]],
      [`Bip01_${side}_Hand`, `Bip01_${side}_Finger2`, [0, 0.05, 1]],
    ]
    const L = (side) => {
      const sx = side === 'L' ? 1 : -1
      return [
        [`Bip01_${side}_Thigh`, `Bip01_${side}_Calf`, [sx * 0.07, -0.02, 1]],
        [`Bip01_${side}_Calf`, `Bip01_${side}_Foot`, [sx * 0.03, -1, -0.1]],
        [`Bip01_${side}_Foot`, `Bip01_${side}_Toe0`, [0, -0.15, 1]],
        [`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [sx * (model === 'hero_female' ? 0.52 : 0.16), -1, 0.06]],
        ...(model === 'hero_female' ? supportedArm(side, sx) : [
          [`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [sx * 0.05, -0.3, 1]],
        ]),
      ]
    }
    // reclined (procedure chair): legs nearly level, arms resting along the tilted torso
    const LR = (side) => {
      const sx = side === 'L' ? 1 : -1
      return [
        [`Bip01_${side}_Thigh`, `Bip01_${side}_Calf`, [sx * 0.1, 0.05, 1]],
        [`Bip01_${side}_Calf`, `Bip01_${side}_Foot`, [sx * 0.05, -0.2, 1]],
        [`Bip01_${side}_Foot`, `Bip01_${side}_Toe0`, [0, 0.35, 1]],
        [`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [sx * 0.52, -0.46, 0.55]],
        ...supportedArm(side, sx),
      ]
    }
    const mk = (list) => list.map(([b, c, d]) => ({ b: get(b), c: get(c), d: new THREE.Vector3(...d).normalize() })).filter((l) => l.b && l.c)
    const limbs = mk([...L('L'), ...L('R')])
    const limbsR = mk([...LR('L'), ...LR('R')])
    ;[...limbs, ...limbsR].forEach((l) => { l.rest = l.b.quaternion.clone() })
    const hips = get('Bip01')
    const foot = get('Bip01_L_Foot')
    const chest = get('Bip01_Spine2')
    const idle = { head, chest, rotation: head?.quaternion.clone(), depth: chest?.scale.y, applied: false, phase: Math.random() * 20 }
    return { root, idle, u, face, hair, morphs, bones, limbs, limbsR, hips, hipsRest: hips?.quaternion.clone(), foot, hipsY: hips?.position.y ?? 0, footY: null }
  }, [scene, pose, model])

  // per-person look (crowd): skin tone and strength, hair and clothing colour, small face jitter, accessories
  const skinTarget = useMemo(() => new THREE.Color(look?.tone ?? (SKINS[skin] ?? SKINS.natural).tint), [look, skin])
  const jit = useMemo(() => {
    if (!look?.jit) return null
    let s = (look.jit[0] * 2654435761) >>> 0
    const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 - 0.5 }
    return FACE_BONES.map(() => [rnd() * 2, rnd() * 2, rnd() * 2, rnd() * 2].map((x) => x * look.jit[1]))
  }, [look])
  useEffect(() => {
    rig.u.hair.value.set(look?.hair ?? '#ffffff')
    rig.u.hairMix.value = look?.hair ? 0.85 : 0
    rig.u.cloth.value.set(look?.cloth ?? '#ffffff')
    rig.u.clothMix.value = look?.cloth ? look.clothMix ?? 0.8 : 0
  }, [rig, look])
  // accessories ride on the head bone (placed once, from the rest pose, in the avatar's own frame: +y up, +z forward)
  useEffect(() => {
    if (!look?.acc) return undefined
    const head = rig.root.getObjectByName('Bip01_Head')
    if (!head) return undefined
    rig.root.updateMatrixWorld(true)
    // seated on the eyes: midpoint and spacing of the eye bones, in the avatar's own frame
    const le = rig.root.getObjectByName('Bip01_LEye'), re = rig.root.getObjectByName('Bip01_REye')
    const hp = new THREE.Vector3().setFromMatrixPosition(head.matrixWorld).add(new THREE.Vector3(0, ACC_UP, ACC_FWD))
    let half = 0.032
    if (le && re) {
      const a = new THREE.Vector3().setFromMatrixPosition(le.matrixWorld), b = new THREE.Vector3().setFromMatrixPosition(re.matrixWorld)
      half = a.distanceTo(b) / 2
      hp.copy(a).add(b).multiplyScalar(0.5).add(new THREE.Vector3(0, 0, 0.026))
    }
    const acc = buildAccessories(look.acc, look.accCol, half)
    const inv = new THREE.Matrix4().copy(head.matrixWorld).invert()
    acc.position.copy(hp).applyMatrix4(inv)
    const hq = new THREE.Quaternion(); head.getWorldQuaternion(hq)
    acc.quaternion.copy(hq.invert())
    const ws = new THREE.Vector3(); head.getWorldScale(ws)
    acc.scale.set(1 / ws.x, 1 / ws.y, 1 / ws.z)
    head.add(acc)
    return () => { head.remove(acc) }
  }, [rig, look])

  const state = useRef({
    face: rig.bones.map(() => [1, 1, 1, 0, 0, 0]),
    morph: {},
    mix: look ? (look.mix ?? 0) : 0, tint: look ? skinTarget.clone() : new THREE.Color(), rough: look ? look.rough ?? 0 : 0,
    nextBlink: null, blinkT: -1,
  })
  const tmp = useMemo(() => new Array(6).fill(0), [])
  const v = useMemo(() => ({ a: new THREE.Vector3(), b: new THREE.Vector3(), qa: new THREE.Quaternion(), qb: new THREE.Quaternion(), qg: new THREE.Quaternion() }), [])

  useEffect(() => {
    const a = actions[clip]
    if (!a) return undefined
    a.reset().setEffectiveTimeScale(timeScale)
    if (!snap) a.fadeIn(0.35)
    a.play()
    if (offset !== undefined) a.time = offset
    return () => { a.fadeOut(0.3) }
  }, [actions, clip, offset, timeScale, snap])

  // Restore the unmodified pose before Drei advances its mixer, even for
  // clips without a head track. This keeps additive motion from accumulating.
  useFrame(() => {
    const idle = rig.idle
    if (!idle.applied) return
    idle.head.quaternion.copy(idle.rotation)
    idle.chest.scale.y = idle.depth
    idle.applied = false
  }, -1)

  useFrame(({ clock }, dt) => {
    // distant crowd members are frozen by Crowd (userData.frozen): no mixer update, no face / pose work
    const frozen = !!group.current?.userData.frozen
    mixer.timeScale = frozen ? 0 : 1
    if (frozen) return
    const st = state.current
    const k = snap ? 1 : 1 - Math.exp(-dt * 5 * rate)
    const kSkin = snap ? 1 : 1 - Math.exp(-dt * 2.5 * rate)

    const idle = rig.idle
    if (!snap && timeScale && idle.head && idle.chest && (clip === 'idle' || pose !== 'stand' || !clip)) {
      const t = clock.elapsedTime + idle.phase
      idle.rotation.copy(idle.head.quaternion)
      idle.depth = idle.chest.scale.y
      // Rocketbox local Y points forward through the chest, X up the neck.
      idle.chest.scale.y *= 1 + (pose === 'stand' ? 0.018 : 0.009) * Math.sin(t * 1.48)
      const amplitude = pose === 'reclined' ? 0.009 : expression === 'closed' ? 0.014 : 0.045
      idle.head.rotateX(amplitude * Math.sin(t * 0.86) * Math.sin(t * 0.39))
      idle.applied = true
    }

    // skin grade
    const sk = SKINS[skin] ?? SKINS.natural
    st.mix += ((look?.mix ?? sk.mix) - st.mix) * kSkin
    st.rough += ((look?.rough ?? sk.rough) - st.rough) * kSkin
    st.tint.lerp(skinTarget, kSkin)
    rig.u.mix.value = st.mix
    rig.u.rough.value = st.rough
    rig.u.tint.value.copy(st.tint)

    // deterioration (scene 08): `decay` is a ref 0..1; glitch bursts start once it is well under way
    const dk = decay?.current ?? 0
    rig.u.decay.value = dk
    if (dk > 0 && rig.face) {
      const t = clock.elapsedTime
      rig.u.time.value = t
      rig.u.glitch.value = Math.sin(t * 4.3) + Math.sin(t * 7.1) > 1.25 ? Math.min(1, Math.max(0, (dk - 0.4) / 0.3)) : 0
      rig.face.head.updateWorldMatrix(true, false)
      rig.face.world.multiplyMatrices(rig.face.head.matrixWorld, rig.face.local)
      rig.u.faceRight.value.setFromMatrixColumn(rig.face.world, 0).normalize()
      rig.u.faceInv.value.copy(rig.face.world).invert()
    }

    // face preset: smooth lerp of face-bone scale and offset (applied after the clip so it sticks)
    rig.bones.forEach((e, i) => {
      if (!e) return
      const cur = st.face[i]
      const tgt = boneTarget(facePreset, FACE_BONES[i], tmp)
      if (jit) { const j = jit[i]; const m = 1 + j[0] * 0.05; tgt[0] *= m; tgt[1] *= m; tgt[2] *= m; tgt[3] += j[1] * 0.1; tgt[4] += j[2] * 0.1; tgt[5] += j[3] * 0.08 }
      for (let j = 0; j < 6; j++) cur[j] += (tgt[j] - cur[j]) * k
      e.b.scale.set(e.s.x * cur[0], e.s.y * cur[1], e.s.z * cur[2])
      e.b.position.set(e.p.x + cur[3], e.p.y + cur[4], e.p.z + cur[5])
    })

    // reclined pose: the pelvis tips the torso back (about the group's x axis), the legs and arms are re-aimed as when seated
    if (pose === 'reclined' && rig.limbsR.length) {
      const g = group.current
      g.updateWorldMatrix(true, true)
      g.getWorldQuaternion(v.qg)
      rig.hips.position.y = RECLINE_HIP_Y
      rig.hips.parent.getWorldQuaternion(v.qa)
      v.qb.setFromAxisAngle(AXIS_X, -RECLINE).premultiply(v.qg).multiply(v.qg.clone().invert()) // world tilt
      rig.hips.quaternion.copy(v.qa.clone().invert().multiply(v.qb).multiply(v.qa).multiply(rig.hipsRest))
      rig.limbsR.forEach((l) => {
        l.b.quaternion.copy(l.rest)
        l.b.updateWorldMatrix(true, true)
        l.b.getWorldPosition(v.a); l.c.getWorldPosition(v.b)
        v.b.sub(v.a).normalize()
        const want = l.d.clone().applyQuaternion(v.qg)
        v.qa.setFromUnitVectors(v.b, want)
        l.b.getWorldQuaternion(v.qb)
        v.qb.premultiply(v.qa)
        l.b.parent.getWorldQuaternion(v.qa)
        l.b.quaternion.copy(v.qa.invert().multiply(v.qb))
        l.b.updateWorldMatrix(false, true)
      })
    }

    // seated pose: re-aim the legs and arms from their rest orientation, then drop the hips so the feet stay on the floor
    if (pose === 'seated' && rig.limbs.length) {
      const g = group.current
      g.updateWorldMatrix(true, true)
      g.getWorldQuaternion(v.qg)
      if (rig.footY === null) { rig.foot.getWorldPosition(v.a); rig.footY = g.worldToLocal(v.a).y }
      rig.hips.position.y = rig.hipsY
      rig.limbs.forEach((l) => {
        l.b.quaternion.copy(l.rest)
        l.b.updateWorldMatrix(true, true)
        l.b.getWorldPosition(v.a); l.c.getWorldPosition(v.b)
        v.b.sub(v.a).normalize() // current direction, world
        const want = l.d.clone().applyQuaternion(v.qg)
        v.qa.setFromUnitVectors(v.b, want)
        l.b.getWorldQuaternion(v.qb)
        v.qb.premultiply(v.qa)
        l.b.parent.getWorldQuaternion(v.qa)
        l.b.quaternion.copy(v.qa.invert().multiply(v.qb))
        l.b.updateWorldMatrix(false, true)
      })
      rig.foot.getWorldPosition(v.a)
      rig.hips.position.y = rig.hipsY + (rig.footY - g.worldToLocal(v.a).y)
    }

    // expression + slow random blink on the ARKit blend shapes
    if (rig.morphs.length) {
      const want = EXPRESSIONS[expression] ?? EXPRESSIONS.neutral
      let blinkW = 0
      if (blink && expression !== 'closed') {
        const t = clock.elapsedTime
        if (st.nextBlink === null) st.nextBlink = t + 3 + Math.random() * 3
        if (st.blinkT < 0 && t >= st.nextBlink) {
          st.blinkT = t
          st.nextBlink = t + 3 + Math.random() * 3
        }
        if (st.blinkT >= 0) {
          const x = (t - st.blinkT) / 0.22
          blinkW = x < 1 ? Math.sin(Math.PI / 2 * Math.min(x / 0.32, (1 - x) / 0.68)) : 0
          if (x >= 1) st.blinkT = -1
        }
      }
      for (const m of rig.morphs) {
        let target = want[m.key] ?? 0
        if (BLINK.includes(m.key)) target = Math.max(target, blinkW)
        const cur = st.morph[m.key] ?? 0
        const v = snap ? target : cur + (target - cur) * (1 - Math.exp(-dt * (blinkW ? 50 : 14)))
        m.mesh.morphTargetInfluences[m.index] = v
        if (m === rig.morphs.findLast((q) => q.key === m.key)) st.morph[m.key] = v
      }
    }
  })

  return (
    <group
      ref={(el) => {
        group.current = el
        if (typeof outerRef === 'function') outerRef(el)
        else if (outerRef) outerRef.current = el
      }}
      {...props}
    >
      <primitive object={rig.root} />
      {pose === 'stand' && <Shadow size={[0.5, 0.42]} round opacity={0.5} />}
    </group>
  )
}

// thin AR glasses and/or an earpiece, built around the head centre (metres). Tweak ACC_UP / ACC_FWD to seat them on the eyes.
const ACC_UP = 0.075, ACC_FWD = 0.105
const ACC_MATS = {} // shared by every wearer: one material per metal colour, one lens, one LED
const accMat = (col) => (ACC_MATS[col] ??= new THREE.MeshStandardMaterial({ color: col, metalness: 0.9, roughness: 0.3 }))
const ACC_LENS = new THREE.MeshStandardMaterial({ color: '#f0dcb0', transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0.2, depthWrite: false })
const ACC_GLOW = new THREE.MeshBasicMaterial({ color: '#ffb347', toneMapped: false })
const ACC_GEO = {
  rim: new THREE.TorusGeometry(0.0235, 0.0016, 6, 24),
  lens: new THREE.CircleGeometry(0.0235, 20),
  arm: new THREE.BoxGeometry(0.0025, 0.0025, 0.1),
  bridge: new THREE.BoxGeometry(0.012, 0.0025, 0.0025),
  ear: new THREE.CapsuleGeometry(0.0055, 0.016, 4, 8),
  dot: new THREE.SphereGeometry(0.0022, 8, 6),
}
function buildAccessories(kind, col = '#cdb487', half = 0.032) {
  const g = new THREE.Group()
  const metal = accMat(col)
  if (kind === 'glasses' || kind === 'both') {
    ;[-1, 1].forEach((s) => {
      const rim = new THREE.Mesh(ACC_GEO.rim, metal)
      rim.scale.set(1.18, 0.82, 1); rim.position.set(s * half, 0, 0)
      const l = new THREE.Mesh(ACC_GEO.lens, ACC_LENS)
      l.scale.set(1.18, 0.82, 1); l.position.set(s * half, 0, 0)
      const arm = new THREE.Mesh(ACC_GEO.arm, metal)
      arm.position.set(s * (half + 0.03), 0, -0.05)
      g.add(rim, l, arm)
    })
    g.add(new THREE.Mesh(ACC_GEO.bridge, metal))
  }
  if (kind === 'earpiece' || kind === 'both') {
    const e = new THREE.Mesh(ACC_GEO.ear, metal)
    e.position.set(half + 0.045, -0.012, -0.075); e.rotation.x = 0.3
    const d = new THREE.Mesh(ACC_GEO.dot, ACC_GLOW)
    d.position.set(half + 0.0505, -0.008, -0.075)
    g.add(e, d)
  }
  g.traverse((o) => { o.frustumCulled = false })
  return g
}

export function preloadAvatars(models) {
  models.forEach((m) => useGLTF.preload(AVATAR_URL(m)))
  useGLTF.preload(CLIPS_URL('female'))
  useGLTF.preload(CLIPS_URL('crowd_male'))
}
