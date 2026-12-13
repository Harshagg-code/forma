import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { useAnimations, useGLTF } from '@react-three/drei'
import * as THREE from 'three'
import { clone as cloneSkinned } from 'three/examples/jsm/utils/SkeletonUtils.js'
import { FACE_BONES, boneTarget } from './facePresets.js'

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
  natural: { mix: 0, tint: '#ffffff', rough: 0 },
  optimised: { mix: 0.45, tint: '#f6e2d2', rough: 0.8 },
  porcelain: { mix: 0.97, tint: '#f2ede4', rough: 1 },
}
const EXPRESSIONS = {
  neutral: {},
  closed: { AK_09: 1, AK_10: 1, AK_11: 0.25, AK_12: 0.25 },
  smile: { AK_44: 0.55, AK_45: 0.55, AK_07: 0.2, AK_08: 0.2 },
}
const BLINK = ['AK_09', 'AK_10']

// Skin-only colour grade: mixes skin-coloured texels toward a tint and sets a matte-satin finish (metalness 0, roughness ~0.5). Skin is found by hue
// (flesh tones), so clothes, hair, eyes and brows keep their own textures.
function patchSkin(mat, u) {
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uMix = u.mix
    shader.uniforms.uTint = u.tint
    shader.uniforms.uRough = u.rough
    shader.fragmentShader = shader.fragmentShader
      .replace('void main() {', 'uniform float uMix;\nuniform vec3 uTint;\nuniform float uRough;\nvoid main() {')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        float skinMask = smoothstep(0.015, 0.05, diffuseColor.g - diffuseColor.b) * smoothstep(0.02, 0.07, diffuseColor.r - diffuseColor.g) * step(0.12, diffuseColor.r);
        diffuseColor.rgb = mix(diffuseColor.rgb, uTint * (0.8 + 0.4 * dot(diffuseColor.rgb, vec3(0.3, 0.5, 0.2)) ), uMix * skinMask * 0.96);`,
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `#include <roughnessmap_fragment>
        roughnessFactor = mix(roughnessFactor, 0.5, uRough * skinMask);`,
      )
      .replace(
        '#include <metalnessmap_fragment>',
        `#include <metalnessmap_fragment>
        metalnessFactor = mix(metalnessFactor, 0.0, skinMask);`,
      )
  }
  mat.customProgramCacheKey = () => 'forma-skin'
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
  blink = true, pose = 'stand', snap = false, offset, timeScale = 1, rate = 1, ref: outerRef, ...props
}) {
  const { scene } = useGLTF(AVATAR_URL(model))
  const { animations: rawClips } = useGLTF(CLIPS_URL(model))
  const animations = useMemo(() => cleanClips(rawClips), [rawClips])
  const group = useRef()
  const { actions, mixer } = useAnimations(animations, group)

  // own copy of the skeleton, meshes and (skin) materials for this instance
  const rig = useMemo(() => {
    const root = cloneSkinned(scene)
    const u = { mix: { value: 0 }, tint: { value: new THREE.Color('#ffffff') }, rough: { value: 0 } }
    const morphs = [] // { mesh, index, key }
    root.traverse((o) => {
      if (!o.isMesh) return
      o.frustumCulled = false
      const mats = (Array.isArray(o.material) ? o.material : [o.material]).map((m) => {
        if (/opacity|hair|lash/i.test(m.name)) return m
        const c = m.clone()
        patchSkin(c, u)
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
    // limbs for the seated pose: [bone, child it points at, direction (model space; +z forward, x mirrored per side)]
    const L = (side) => {
      const sx = side === 'L' ? 1 : -1
      return [
        [`Bip01_${side}_Thigh`, `Bip01_${side}_Calf`, [sx * 0.07, -0.02, 1]],
        [`Bip01_${side}_Calf`, `Bip01_${side}_Foot`, [sx * 0.03, -1, -0.1]],
        [`Bip01_${side}_Foot`, `Bip01_${side}_Toe0`, [0, -0.15, 1]],
        [`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [sx * 0.16, -1, 0.06]],
        [`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [sx * 0.05, -0.3, 1]],
      ]
    }
    // reclined (procedure chair): legs nearly level, arms resting along the tilted torso
    const LR = (side) => {
      const sx = side === 'L' ? 1 : -1
      return [
        [`Bip01_${side}_Thigh`, `Bip01_${side}_Calf`, [sx * 0.1, 0.05, 1]],
        [`Bip01_${side}_Calf`, `Bip01_${side}_Foot`, [sx * 0.05, -0.2, 1]],
        [`Bip01_${side}_Foot`, `Bip01_${side}_Toe0`, [0, 0.35, 1]],
        [`Bip01_${side}_UpperArm`, `Bip01_${side}_Forearm`, [sx * 0.2, -0.55, 0.5]],
        [`Bip01_${side}_Forearm`, `Bip01_${side}_Hand`, [sx * 0.1, -0.12, 1]],
      ]
    }
    const mk = (list) => list.map(([b, c, d]) => ({ b: get(b), c: get(c), d: new THREE.Vector3(...d).normalize() })).filter((l) => l.b && l.c)
    const limbs = mk([...L('L'), ...L('R')])
    const limbsR = mk([...LR('L'), ...LR('R')])
    ;[...limbs, ...limbsR].forEach((l) => { l.rest = l.b.quaternion.clone() })
    const hips = get('Bip01')
    const foot = get('Bip01_L_Foot')
    return { root, u, morphs, bones, limbs, limbsR, hips, hipsRest: hips?.quaternion.clone(), foot, hipsY: hips?.position.y ?? 0, footY: null }
  }, [scene])

  const state = useRef({
    face: rig.bones.map(() => [1, 1, 1, 0, 0, 0]),
    morph: {},
    mix: 0, tint: new THREE.Color(), rough: 0,
    nextBlink: 1 + Math.random() * 3, blinkT: -1,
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

  useFrame(({ clock }, dt) => {
    // distant crowd members are frozen by Crowd (userData.frozen): no mixer update, no face / pose work
    const frozen = !!group.current?.userData.frozen
    mixer.timeScale = frozen ? 0 : 1
    if (frozen) return
    const st = state.current
    const k = snap ? 1 : 1 - Math.exp(-dt * 5 * rate)
    const kSkin = snap ? 1 : 1 - Math.exp(-dt * 2.5 * rate)

    // skin grade
    const sk = SKINS[skin] ?? SKINS.natural
    st.mix += (sk.mix - st.mix) * kSkin
    st.rough += (sk.rough - st.rough) * kSkin
    st.tint.lerp(new THREE.Color(sk.tint), kSkin)
    rig.u.mix.value = st.mix
    rig.u.rough.value = st.rough
    rig.u.tint.value.copy(st.tint)

    // face preset: smooth lerp of face-bone scale and offset (applied after the clip so it sticks)
    rig.bones.forEach((e, i) => {
      if (!e) return
      const cur = st.face[i]
      const tgt = boneTarget(facePreset, FACE_BONES[i], tmp)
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
        if (st.blinkT < 0 && t > st.nextBlink) st.blinkT = t
        if (st.blinkT >= 0) {
          const x = (t - st.blinkT) / 0.18
          blinkW = x < 1 ? Math.sin(x * Math.PI) : 0
          if (x >= 1) { st.blinkT = -1; st.nextBlink = t + 2.5 + Math.random() * 4 }
        }
      }
      for (const m of rig.morphs) {
        let target = want[m.key] ?? 0
        if (BLINK.includes(m.key)) target = Math.max(target, blinkW)
        const cur = st.morph[m.key] ?? 0
        const v = snap ? target : cur + (target - cur) * (1 - Math.exp(-dt * 14))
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
    </group>
  )
}

export function preloadAvatars(models) {
  models.forEach((m) => useGLTF.preload(AVATAR_URL(m)))
  useGLTF.preload(CLIPS_URL('female'))
  useGLTF.preload(CLIPS_URL('crowd_male'))
}
