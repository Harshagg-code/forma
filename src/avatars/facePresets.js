// Face presets for Rocketbox avatars. Each preset reshapes the face by scaling/offsetting the Bip01 face bones
// (the skinned mesh follows). Bones are unit-scaled around their rest pose: `s` multiplies the rest scale
// (number or [x,y,z]) and `o` adds to the rest position in the bone's own axes, in the skeleton's units (about cm).
// Presets are blended smoothly by Avatar (exponential lerp), so switching preset morphs the face over ~half a second.

export const FACE_BONES = [
  'Bip01_LCheek', 'Bip01_RCheek', 'Bip01_MJaw', 'Bip01_LMasseter', 'Bip01_RMasseter',
  'Bip01_LInnerEyebrow', 'Bip01_RInnerEyebrow', 'Bip01_LOuterEyebrow', 'Bip01_ROuterEyebrow', 'Bip01_MMiddleEyebrow',
  'Bip01_MNose',
]

const both = (v) => ({ Bip01_LCheek: v, Bip01_RCheek: v })
const mass = (v) => ({ Bip01_LMasseter: v, Bip01_RMasseter: v })
const brows = (v) => ({ Bip01_LInnerEyebrow: v, Bip01_RInnerEyebrow: v, Bip01_LOuterEyebrow: v, Bip01_ROuterEyebrow: v, Bip01_MMiddleEyebrow: v })

export const FACE_PRESETS = {
  // the customer as they are
  original: {},
  // Season-free design profiles: softer symmetry -> sharper contours -> one-of-one
  refined: {
    ...both({ s: 1.1, o: [0, 0.2, 0] }), Bip01_MJaw: { s: [0.95, 0.95, 0.95] }, ...mass({ s: 0.93 }), ...brows({ o: [0, 0.1, 0] }),
  },
  elevated: {
    ...both({ s: 1.25, o: [0, 0.4, 0] }), Bip01_MJaw: { s: [0.88, 0.88, 0.88], o: [0, 0.15, 0] }, ...mass({ s: 0.82 }),
    ...brows({ o: [0, 0.25, 0] }), Bip01_MNose: { s: [1, 0.94, 0.94] },
  },
  signature: {
    ...both({ s: 1.4, o: [0, 0.65, 0] }), Bip01_MJaw: { s: [0.8, 0.8, 0.8], o: [0, 0.25, 0] }, ...mass({ s: 0.7 }),
    ...brows({ o: [0, 0.4, 0] }), Bip01_MNose: { s: [1, 0.88, 0.88] },
  },
  // season updates: S06 is a mild tuck of the elevated look, S07 pushes past signature
  s06: {
    ...both({ s: 1.1, o: [0, 0.22, 0] }), Bip01_MJaw: { s: [0.95, 0.95, 0.95] }, ...mass({ s: 0.93 }), ...brows({ o: [0, 0.18, 0] }),
  },
  s07: {
    ...both({ s: 1.5, o: [0, 0.75, 0] }), Bip01_MJaw: { s: [0.75, 0.75, 0.75], o: [0, 0.35, 0] }, ...mass({ s: 0.65 }),
    ...brows({ o: [0, 0.5, 0] }), Bip01_MNose: { s: [1, 0.84, 0.84] },
  },
  // scene 08, a lapsed subscription in three soft steps from s07 towards an in-between look. Never the original:
  // the floor (lapse3) keeps cheeks 1.2, jaw 0.9, a little brow lift. Cheeks go first, then the jaw, then the brow, then a slight asymmetry.
  lapse1: {
    ...both({ s: 1.3, o: [0, 0.5, 0] }), Bip01_MJaw: { s: [0.75, 0.75, 0.75], o: [0, 0.35, 0] }, ...mass({ s: 0.65 }),
    ...brows({ o: [0, 0.5, 0] }), Bip01_MNose: { s: [1, 0.84, 0.84] },
  },
  lapse2: {
    ...both({ s: 1.25, o: [0, 0.42, 0] }), Bip01_MJaw: { s: [0.86, 0.86, 0.86], o: [0, 0.2, 0] }, ...mass({ s: 0.78 }),
    ...brows({ o: [0, 0.42, 0] }), Bip01_MNose: { s: [1, 0.9, 0.9] },
  },
  lapse3: {
    Bip01_LCheek: { s: 1.22, o: [0, 0.36, 0] }, Bip01_RCheek: { s: 1.17, o: [0, 0.3, 0] }, Bip01_MJaw: { s: [0.9, 0.9, 0.9], o: [0, 0.12, 0] },
    Bip01_LMasseter: { s: 0.86 }, Bip01_RMasseter: { s: 0.82 },
    Bip01_LInnerEyebrow: { o: [0, 0.22, 0] }, Bip01_RInnerEyebrow: { o: [0, 0.17, 0] }, Bip01_LOuterEyebrow: { o: [0, 0.24, 0] }, Bip01_ROuterEyebrow: { o: [0, 0.16, 0] },
    Bip01_MMiddleEyebrow: { o: [0, 0.2, 0] }, Bip01_MNose: { s: [1, 0.95, 0.95] },
  },
  // a profile left to lapse: drifting back toward the original, slightly uneven
  lapsed: {
    Bip01_LCheek: { s: 1.08, o: [0, 0.2, 0] }, Bip01_RCheek: { s: 1.02 }, Bip01_MJaw: { s: [0.98, 0.98, 0.98] },
    Bip01_LMasseter: { s: 1.03 }, Bip01_RMasseter: { s: 0.94 }, Bip01_LOuterEyebrow: { o: [0, -0.15, 0] }, Bip01_ROuterEyebrow: { o: [0, 0.1, 0] },
  },
}
export const PRESET_NAMES = Object.keys(FACE_PRESETS)

// target [sx, sy, sz, ox, oy, oz] for one bone of a preset
export function boneTarget(preset, bone, out) {
  const p = FACE_PRESETS[preset]?.[bone]
  const s = p?.s ?? 1
  const o = p?.o ?? [0, 0, 0]
  if (typeof s === 'number') { out[0] = s; out[1] = s; out[2] = s } else { out[0] = s[0]; out[1] = s[1]; out[2] = s[2] }
  out[3] = o[0]; out[4] = o[1]; out[5] = o[2]
  return out
}
