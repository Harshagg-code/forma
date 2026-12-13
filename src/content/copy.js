// All on-screen text: billboards, scores, UI labels. Edit text here. (Narration lives in scenes.js.)
// Source: docs/context1.md. Items marked [board] come from docs/ref-board-*.jpeg, not the script.

export const SCORES = {
  mirror: 58, // scene 02 public mirror
  baseline: 62, // scene 03 baseline scan
  profiles: { refined: 76, elevated: 84, signature: 88 }, // scene 04 target profiles
}

export const COPY = {
  guidance: { city1: 'Walk to the street entrance', city2: 'Walk to the FORMA clinic entrance', clinic1: 'Walk to the Atelier', clinic2: 'Walk to the design screen', clinic3: 'Walk to the Permanence Suite', suite: 'Walk to the ampoule', home: 'Walk to the Maintenance Dock' }, // bottom hint once you can move in scene 01
  hint: 'WASD to move · Click to look',

  // ---- scene 01 · city ----
  city: {
    billboards: [
      'SEASON 07 IS HERE. YOUR NEXT VERSION AWAITS.',
      'THE NEW STANDARD OF BEAUTY — UPDATED EVERY SEASON.',
    ],
    ffsLabel: 'PREVIEW APPROVAL',
    street: 'COMMERCIAL STREET', // archway at the end of the platform
    pavilion: ['FORMA', 'FACIAL TRANSFORMATION SYSTEM'], // [board]
    ffsTiers: [ // [board]
      { name: 'TRENDING', range: '90 – 100' },
      { name: 'APPROVED', range: '75 – 89' },
      { name: 'STANDARD', range: '60 – 74' },
      { name: 'IN REVIEW', range: '< 60' },
    ],
  },

  // ---- scene 02 · social mirror ----
  mirror: {
    score: `PREVIEW APPROVAL: ${SCORES.mirror}%.`,
    verdict: 'NOT YET A TRENDING PROFILE.',
    upgrade: 'TRENDING PROFILE AVAILABLE — SEASON 07.',
    trends: 'POPULAR PROFILES — THIS SEASON', // [board]
    prompt: 'PRESS E TO SCAN', // [mirror]
    rankings: 'SEASON 07 RANKINGS', // [board]
    rankRows: [['01', 'SIGNATURE', SCORES.profiles.signature], ['02', 'ELEVATED', SCORES.profiles.elevated], ['03', 'REFINED', SCORES.profiles.refined]], // [board]
    natural: 'NATURAL', refined: 'REFINED', // [mirror, NPC comparison]
    npc: { label: 'PREVIEW APPROVAL', score: '84%', verdict: 'TRENDING PROFILE' }, // [mirror, NPC]
    clinic: 'FORMA CLINIC', // [door]
  },

  // ---- scene 03 · clinic scan ----
  scan: {
    prompt: 'PRESS E TO BEGIN BASELINE SCAN', // [chair]
    analysing: 'Analysing…',
    panel: 'BASELINE SCAN', // [hologram panel]
    checks: ['STRUCTURE', 'VOLUME', 'SYMMETRY', 'TISSUE MAP'], // [hologram panel]
    complete: 'BASELINE SCAN COMPLETE.',
    registered: 'ORIGINAL PROFILE REGISTERED.',
    score: `FACE FIT SCORE: ${SCORES.baseline}/100.`,
  },

  // ---- scene 04 · atelier ----
  design: {
    heading: 'Design your ideal',
    hint: 'Choose a face',
    profileLabels: ['PROFILE 01 — REFINED', 'PROFILE 02 — ELEVATED', 'PROFILE 03 — SIGNATURE'],
    original: 'ORIGINAL PROFILE',
    target: 'TARGET PROFILE',
    options: [
      { id: 'refined', name: 'Refined', score: SCORES.profiles.refined, line: 'Softer symmetry, quietly balanced.' },
      { id: 'elevated', name: 'Elevated', score: SCORES.profiles.elevated, line: 'Sharper contours and a lifted profile.' },
      { id: 'signature', name: 'Signature', score: SCORES.profiles.signature, line: 'A one-of-one face, entirely yours.' },
    ],
    confirm: 'Confirm design',
    approve: 'Approve for preview',
    interface: 'AI DESIGN INTERFACE', // [screen]
    prompt: 'PRESS E TO OPEN DESIGN INTERFACE', // [screen]
    printing: 'PREVIEW MASK — FABRICATION', // [chamber]
    layer: (n) => `LAYER ${n} / 812`, // [chamber]
    caseLabel: 'PREVIEW MASK', // [display case]
  },

  // ---- scene 04 · the Preview Mask, worn (try-on, two months later, at home) ----
  mask: {
    prompt: 'PRESS E TO TAKE THE PREVIEW MASK',
    pickup: 'Walk to the display case',
    callouts: ['CHEEK LIFT', 'JAW TAPER', 'BROW'],
    caption: 'PREVIEW ONLY — YOUR FACE IS UNCHANGED.',
    timecard: 'TWO MONTHS LATER',
    home: 'Home', // scene indicator while she is at the apartment mirror
    messages: [ // first names only; the stamps suggest the days in between
      { name: 'Maya', text: 'You look incredible lately.', when: '1w' },
      { name: 'Theo', text: "What's your secret?", when: '4d' },
      { name: 'Priya', text: 'Is that a new profile? It suits you.', when: '2d' },
    ],
  },

  // ---- scene 05 · commitment ----
  commitment: {
    prompt: 'PRESS E TO ACTIVATE THE AMPOULE',
    ampoule: 'PERMANENCE AMPOULE',
    suite: 'PERMANENCE SUITE',
    confirmed: 'TARGET PROFILE CONFIRMED.',
    accepted: 'SUBSCRIPTION AGREEMENT ACCEPTED.',
    authorised: 'PERMANENCE PROCESS AUTHORISED.',
  },

  // ---- scene 06 · apartment ----
  apartment: {
    season: 'SEASON 06 — ACTIVE.',
    status: 'MAINTENANCE STATUS — UP TO DATE.',
    zones: ['BROW', 'CHEEKS', 'JAWLINE', 'CHIN', 'TEMPLES', 'NECK'],
    prompt: 'PRESS E TO TAKE THE NIGHT WAND',
    wandZones: ['FOREHEAD', 'CHEEKS', 'JAWLINE', 'CHIN'], // the handheld routine's checklist
    wandHint: 'HOLD AND DRAG THE WAND OVER THE GLOWING ZONE',
    returnPrompt: 'PRESS E TO PUT THE WAND BACK',
    dockStatus: { overdue: 'SYNC OVERDUE', charged: 'CHARGED · SYNCED', use: 'IN USE', syncing: 'SYNCING…', complete: 'MAINTENANCE COMPLETE' },
    routine: 'MAINTENANCE ROUTINE',
    running: 'Night Wand — maintenance in progress…',
    key: 'SEASON KEY',
    keyStatus: 'SEASON KEY — AUTHENTICATED.',
    dock: 'MAINTENANCE DOCK',
  },

  // ---- scene 06 · app notifications (her phone, after the routine) ----
  phone: {
    app: 'FORMA',
    time: '9:41 PM',
    alerts: [
      ['SEASON 07 IS HERE', 'A new seasonal upgrade is available.'],
      ['NEW FACIAL PROFILES', '3 profiles added to your library.'],
      ['MAINTENANCE REMINDER', 'Night Wand service due this week.'],
      ['RENEWAL DUE', 'Your subscription renews in 14 days.'],
    ],
    profiles: 'NEW PROFILES',
    cards: { current: 'SEASON 06 — CURRENT', season7: 'SEASON 07', signature: 'SIGNATURE' },
    notes: { current: 'Your active face.', season7: 'Brow +1.5 mm · Cheeks +3% · Jawline +2%', signature: 'Fuller cheeks, sharper taper.' },
    permanent: 'An upgrade changes your permanent face — not a filter, not a mask.',
    upgrade: 'Upgrade',
    later: 'Not now',
  },

  // ---- scene 07 · season update ----
  season: {
    renewed: 'RENEWAL DATE REACHED. SEASON 07 APPLIED AUTOMATICALLY.',
    ready: 'YOUR NEXT VERSION IS READY.',
    available: 'SEASON 07 — PROFILE UPDATE AVAILABLE.',
    stages: ['ORIGINAL PROFILE', 'SEASON 06', 'SEASON 07'],
    app: 'FORMA',
    current: 'SEASON 06 — CURRENT',
    update: 'SEASON 07 — UPDATE',
    changes: [['BROW', '+1.5 MM'], ['CHEEKS', '+3%'], ['JAWLINE', '+2%']],
    accept: 'Accept',
    syncing: 'SEASON 07 KEY — SYNCING',
    synced: 'SEASON 07 — ACTIVE.',
    callouts: ['BROW +1.5 mm', 'CHEEK +3%', 'JAW +2%'], // beside her reflection while the face changes
    applied: ['SEASON 07 APPLIED.', 'PERMANENT PROFILE UPDATED.'],
  },

  // ---- scene 08 · the lapse (her phone and the time cards) ----
  lapse: {
    cards: ['ONE MONTH LATER', 'THREE MONTHS LATER', 'SIX MONTHS LATER'],
    notices: [
      ['MAINTENANCE MISSED', 'Night Wand sync is 30 days overdue.'],
      ['RENEWAL OVERDUE', 'Season 07 access lapsed 3 months ago.'],
      ['PROFILE SUPPORT PAUSED', 'Season 07 contours are no longer maintained.'],
    ],
    compare: ['SEASON 07', 'NOW'],
    restore: 'RESTORE ORIGINAL PROFILE',
    unavailable: 'UNAVAILABLE',
    archived: 'Original geometry archived.',
    renewal: 'Renewal restores Season 07 only.',
  },

  // ---- (old) scene 08 · the drift: kept, not in the flow ----
  drift: {
    ad: 'STAY UPDATED. STAY RELEVANT.',
    outdated: 'YOUR PROFILE IS OUTDATED.',
    update: 'UPDATE REQUIRED TO REMAIN RELEVANT.',
    title: 'SEVERAL YEARS LATER',
    hatch: 'Walk to the maintenance hatch',
  },

  // ---- scene 09 · resistance ----
  resistance: {
    walls: ['YOUR FACE IS NOT A SUBSCRIPTION.', 'NATURAL FACES STILL EXIST.'],
    group: 'Natural Registry',
    door: 'Walk to the door',
  },

  // ---- scene 10 · original face archive ----
  archive: {
    label: 'ORIGINAL PROFILE — BEFORE FORMA.',
    statement: ['ORIGINAL PROFILE: ARCHIVED. NOT RESTORABLE.', 'YOU WERE NEVER INCOMPLETE.', 'YOU WERE MADE TO FEEL THAT WAY.'],
    prompt: 'PRESS E TO VIEW THE ORIGINAL PROFILE',
  },

  // ---- end screen ----
  end: {
    line: 'The face is no longer yours.',
    restart: 'Restart',
    credits: 'Credits',
    creditLines: [
      ['Avatars', 'Microsoft Rocketbox Avatar Library (MIT License)'],
      ['Built with', 'React, Three.js, React Three Fiber, Drei'],
      ['Typeface', 'Cormorant Garamond (SIL Open Font License)'],
    ],
  },
}
