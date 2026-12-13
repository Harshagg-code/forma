import { Suspense, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { rng } from '../environments/canvasTextures.js'
import Avatar, { walkSpeed } from './Avatar.jsx'

// Everyday 2037 looks: realistic, slightly optimised skin across a range of tones (never porcelain), refined faces with
// small jitter, clothing in the palette, a few hair colours, and now and then a thin AR glasses frame or an earpiece.
const TONES = ['#f3dccb', '#ecd0b6', '#e0b996', '#cc9a73', '#b17d57', '#8f5d3f', '#6e4430']
const CLOTHES = ['#e9e1d0', '#e9e1d0', '#3a3837', '#3a3837', '#cdb487', '#8a8f86', '#7a6a5d', '#5d6670', '#a58f7e', '#6b5650']
const HAIR = [undefined, undefined, '#cfa97a', '#7a5a3a', '#4a3326', '#2a2220', '#8d8f93', '#b99a6c']
const ACC_METAL = ['#cdb487', '#9a9a9c', '#3a3837']
const pickFrom = (r, arr) => arr[Math.floor(r() * arr.length)]
// one person's look; `converged` (scene 08): one profile, one tone and calm clothes, so the sameness reads without any porcelain
export function personLook(r, { converged = false, natural = false } = {}) {
  const ti = converged ? 1 : Math.floor(r() * TONES.length)
  const deep = ti >= 4
  const look = {
    tone: natural ? undefined : TONES[ti],
    mix: natural ? 0 : (deep ? 0.55 : 0.32) + r() * 0.18,
    rough: natural ? 0 : 0.55 + r() * 0.2,
    cloth: converged ? pickFrom(r, ['#e9e1d0', '#3a3837', '#8a8f86']) : pickFrom(r, CLOTHES),
    clothMix: 0.75 + r() * 0.2,
    hair: converged ? '#4a3326' : pickFrom(r, HAIR),
    jit: [Math.floor(r() * 1e6), converged ? 0.5 : 1],
  }
  if (!converged && r() < 0.3) {
    const k = r()
    look.acc = k < 0.55 ? 'glasses' : k < 0.85 ? 'earpiece' : 'both'
    look.accCol = pickFrom(r, ACC_METAL)
  }
  return look
}

// A crowd of Rocketbox avatars (six crowd models, idle / look / talk / walk clips, face presets).
// Each person is a real skinned avatar, so counts are kept low (about 20-30 in a scene).
// similarity 0..1: how alike the faces are. Scene 01 uses the refined/elevated presets; scene 08 uses one preset for everyone.

const ONE_MODEL = 'crowd_business_f01' // scene 08: everyone has converged on one model, one profile
const MAX_VISIBLE = 15 // people drawn and animated at once, nearest to the camera
const MAX_DIST = 38
const MODELS = ['crowd_business_f01', 'crowd_business_m01', 'crowd_female_02', 'crowd_female_03', 'crowd_male_02', 'crowd_male_03']

// groups: [{ at:[x,z], face:[x,z], n, r, y? }] standing people side by side facing a point (y = floor height).
// walkers: number of people walking straight lanes (north-south or east-west) across `area`.
export default function Crowd({ groups = [], walkers = 12, area = { x: [-20, 20], z: [-12, 22] }, similarity = 0.5, seed = 3 }) {
  const people = useMemo(() => {
    const r = rng(seed)
    const out = []
    const pick = (arr) => arr[Math.floor(r() * arr.length)]
    const mk = (extra) => {
      let facePreset
      if (similarity >= 0.99) facePreset = 's07' // everyone converged on one profile
      else if (r() < 0.04 * (1 - similarity) * 3) facePreset = 'original'
      else { const q = r(); facePreset = q < 0.45 ? 'refined' : q < 0.87 ? 'elevated' : 'signature' }
      return {
        model: similarity >= 0.99 ? ONE_MODEL : pick(MODELS),
        facePreset,
        look: personLook(r, { converged: similarity >= 0.99, natural: facePreset === 'original' }),
        sc: 0.94 + r() * 0.12,
        ph: r() * 10,
        sp: 0,
        ...extra,
      }
    }
    groups.forEach((gp) => {
      // people stand side by side, a little staggered, all facing the target point
      const dx = gp.face[0] - gp.at[0]
      const dz = gp.face[1] - gp.at[1]
      const len = Math.hypot(dx, dz) || 1
      const [fx, fz] = [dx / len, dz / len]
      const [px, pz] = [fz, -fx]
      for (let i = 0; i < gp.n; i++) {
        const side = (i - (gp.n - 1) / 2) * gp.r * 0.55 + (r() - 0.5) * 0.3
        const back = r() * gp.r * 0.8
        const x = gp.at[0] + px * side - fx * back
        const z = gp.at[1] + pz * side - fz * back
        out.push(mk({ x, z, y: gp.y ?? 0, ts: 0.92 + r() * 0.16, h: Math.atan2(gp.face[0] - x, gp.face[1] - z) + (r() - 0.5) * 0.25, clip: pick(['idle', 'idle', 'idle', 'look', 'talk']) }))
      }
    })
    for (let i = 0; i < walkers; i++) {
      const ns = r() < 0.6
      const dir = r() < 0.5 ? 1 : -1
      const model = similarity >= 0.99 ? ONE_MODEL : pick(MODELS)
      const ts = 0.85 + r() * 0.3 // playback speed; ground speed = clip speed x ts, so the feet do not slide
      const sp = walkSpeed(model) * ts
      const x = area.x[0] + r() * (area.x[1] - area.x[0])
      const z = area.z[0] + r() * (area.z[1] - area.z[0])
      const h = ns ? (dir > 0 ? 0 : Math.PI) : dir > 0 ? Math.PI / 2 : -Math.PI / 2
      out.push(mk({ model, x, z, sp, ts, ns, dir, clip: 'walk', h, hCur: h }))
    }
    return out
  }, [groups, walkers, area, similarity, seed])

  const refs = useRef([])
  const camera = useThree((st) => st.camera)
  const frame = useRef(0)
  // walkers go up and down their lane, face the direction of travel (yaw only) and turn on the spot at each end
  useFrame((_, dt) => {
    const d = Math.min(dt, 0.05)
    people.forEach((p, i) => {
      if (!p.sp) return
      const g = refs.current[i]
      if (!g) return
      const [lo, hi] = p.ns ? area.z : area.x
      const diff = Math.atan2(Math.sin(p.h - p.hCur), Math.cos(p.h - p.hCur))
      p.hCur += diff * (1 - Math.exp(-d * 6))
      if (Math.abs(diff) < 0.35) {
        if (p.ns) p.z += p.dir * p.sp * d
        else p.x += p.dir * p.sp * d
        const v = p.ns ? p.z : p.x
        if (v > hi || v < lo) { // end of the lane: turn around
          p.dir = -p.dir
          p.h = p.ns ? (p.dir > 0 ? 0 : Math.PI) : p.dir > 0 ? Math.PI / 2 : -Math.PI / 2
        }
      }
      g.position.set(p.x, p.y ?? 0, p.z)
      g.rotation.set(0, p.hCur, 0)
    })
    // keep only the nearest MAX_VISIBLE people visible and animated; the rest are hidden and frozen
    if (frame.current++ % 8 === 0) {
      const cx = camera.position.x, cz = camera.position.z
      const ranked = refs.current
        .map((g, i) => (g ? { g, d: Math.hypot(g.position.x - cx, g.position.z - cz) } : null))
        .filter(Boolean)
        .sort((a, b) => a.d - b.d)
      ranked.forEach((e, k) => {
        const show = k < MAX_VISIBLE && e.d < MAX_DIST
        e.g.visible = show
        e.g.userData.frozen = !show
      })
    }
  })

  return (
    <group>
      <Suspense fallback={null}>
        {people.map((p, i) => (
          <Avatar
            key={i}
            ref={(el) => { refs.current[i] = el }}
            model={p.model}
            clip={p.clip}
            offset={p.ph}
            timeScale={p.ts ?? 1}
            facePreset={p.facePreset}
            look={p.look}
            blink={false}
            position={[p.x, p.y ?? 0, p.z]}
            rotation={[0, p.h, 0]}
            scale={p.sc}
          />
        ))}
      </Suspense>
    </group>
  )
}
