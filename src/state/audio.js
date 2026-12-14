// Audio engine for FORMA: narration, subtitles, ambient beds and small UI sounds.
// - Nothing is created until the first user gesture (browser autoplay rules), see unlock().
// - Narration plays public/audio/vo/<id>.mp3 (made by `npm run vo` from docs/narration.md, with the sentence timing in
//   vo/manifest.json); a recorded file at public/audio/<id>.(mp3|ogg|wav|m4a) also works. With no file the subtitles carry
//   the timing at WPS words per second. The same timing model is used either way, and muted
//   narration still "plays" silently, so scene changes are paced the same.
// - Ambient beds and UI sounds are synthesised with Web Audio, so there are no audio assets to ship.
import { SCENES } from '../content/scenes.js'

const WPS = 2.6 // fallback narration pace, words per second
const START_DELAY = 350 // ms after a scene begins before its narration starts (scene 10 keeps 900)
const MIN_GAP = 0.9 // seconds a subtitle cue stays at least

// ---------- tiny store for React (useSyncExternalStore) ----------
const listeners = new Set()
const store = { cue: '', narrating: false, sceneId: null, waiting: false }
let snapshot = { ...store }
function emit() {
  snapshot = { ...store }
  listeners.forEach((l) => l())
}
export const subscribe = (fn) => { listeners.add(fn); return () => listeners.delete(fn) }
export const getSnapshot = () => snapshot

// ---------- context ----------
let ctx = null
let master = null
let muted = false
let unlocked = false
const unlockWaiters = []

export function isUnlocked() { return unlocked }

export function unlock() {
  if (unlocked) { ctx?.state === 'suspended' && ctx.resume(); return }
  unlocked = true
  const AC = window.AudioContext || window.webkitAudioContext
  if (AC) {
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : 1
    master.connect(ctx.destination)
    ctx.resume?.()
  }
  unlockWaiters.splice(0).forEach((f) => f())
  if (wantEnv) setEnvironment(wantEnv, true)
}

export function installUnlock() {
  const go = () => {
    unlock()
    window.removeEventListener('pointerdown', go, true)
    window.removeEventListener('keydown', go, true)
    window.removeEventListener('click', go, true)
  }
  window.addEventListener('pointerdown', go, true)
  window.addEventListener('keydown', go, true)
  window.addEventListener('click', go, true)
  return () => {
    window.removeEventListener('pointerdown', go, true)
    window.removeEventListener('keydown', go, true)
    window.removeEventListener('click', go, true)
  }
}

export function setMuted(m) {
  muted = m
  if (master) master.gain.setTargetAtTime(m ? 0 : 1, ctx.currentTime, 0.05)
  if (nar.el) nar.el.muted = m
}

// ---------- noise / helpers ----------
let noiseBuf = null
function noise() {
  if (noiseBuf) return noiseBuf
  const len = ctx.sampleRate * 4
  noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
  const d = noiseBuf.getChannelData(0)
  let last = 0
  for (let i = 0; i < len; i++) { // brown-ish noise
    last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02
    d[i] = last * 3.5
  }
  return noiseBuf
}
function noiseSrc() {
  const s = ctx.createBufferSource()
  s.buffer = noise()
  s.loop = true
  s.start()
  return s
}
function filt(type, freq, q = 0.7) {
  const f = ctx.createBiquadFilter()
  f.type = type; f.frequency.value = freq; f.Q.value = q
  return f
}
function gain(v) { const g = ctx.createGain(); g.gain.value = v; return g }
function osc(freq, type = 'sine') {
  const o = ctx.createOscillator()
  o.type = type; o.frequency.value = freq; o.start()
  return o
}
// slow wobble on a param
function lfo(param, rate, depth) {
  const o = osc(rate)
  const g = gain(depth)
  o.connect(g); g.connect(param)
  return o
}

// Sparse life in a bed: calls `fn(t)` at random gaps of lo..hi seconds so a long, quiet walk is never dead air.
function events(fn, lo, hi, first = 2) {
  let alive = true, timer
  const next = (s) => { timer = setTimeout(() => { if (!alive) return; fn(ctx.currentTime); next(lo + Math.random() * (hi - lo)) }, s * 1000) }
  next(first)
  return () => { alive = false; clearTimeout(timer) }
}
// a soft pass of filtered noise (a far vehicle, a vent) into `out`
function pass(out, t, dur, f0, f1, vol) {
  const s = ctx.createBufferSource(); s.buffer = noise(); s.loop = true
  const bp = filt('bandpass', f0, 0.8)
  bp.frequency.setValueAtTime(f0, t); bp.frequency.exponentialRampToValueAtTime(f1, t + dur)
  const g = gain(0)
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.5); g.gain.linearRampToValueAtTime(0, t + dur)
  s.connect(bp); bp.connect(g); g.connect(out)
  s.start(t); s.stop(t + dur + 0.05)
}
// a quiet two-note chime into `out`
function chime(out, t, f, vol) {
  ;[f, f * 1.5].forEach((fr, i) => {
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = fr
    const g = gain(0); g.gain.setValueAtTime(0, t + i * 0.16)
    g.gain.linearRampToValueAtTime(vol, t + i * 0.16 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.16 + 2.2)
    o.connect(g); g.connect(out); o.start(t + i * 0.16); o.stop(t + i * 0.16 + 2.4)
  })
}

// ---------- ambient beds ----------
// Each builder returns { out, stop } where `out` is a gain node feeding the ambient bus.
const BEDS = {
  // city hum: low traffic rumble, thin wind, a mains hum
  city(bus) {
    const out = gain(0.9); out.connect(bus)
    const n = noiseSrc(), lp = filt('lowpass', 230); const ng = gain(0.5)
    n.connect(lp); lp.connect(ng); ng.connect(out)
    const w = noiseSrc(), bp = filt('bandpass', 900, 0.5); const wg = gain(0.05)
    w.connect(bp); bp.connect(wg); wg.connect(out)
    lfo(wg.gain, 0.07, 0.025)
    const h1 = osc(55), h2 = osc(110.4); const hg = gain(0.035)
    h1.connect(hg); h2.connect(hg); hg.connect(out)
    // a far vehicle passing every so often, and now and then a soft tone from a billboard
    const stop = events((t) => { Math.random() < 0.8 ? pass(out, t, 4 + Math.random() * 3, 160, 520, 0.16) : chime(out, t, 660, 0.012) }, 6, 12)
    return { out, nodes: [n, w, h1, h2], extraStop: stop }
  },
  // clinic tone: a pure, steady, slightly beating tone and a bit of air handling
  clinic(bus) {
    const out = gain(0.9); out.connect(bus)
    const a = osc(196), b = osc(197.6), c = osc(392.4); const g = gain(0.03)
    const cg = gain(0.35)
    a.connect(g); b.connect(g); c.connect(cg); cg.connect(g); g.connect(out)
    lfo(g.gain, 0.05, 0.008)
    const n = noiseSrc(), hp = filt('highpass', 1800); const ng = gain(0.012)
    n.connect(hp); hp.connect(ng); ng.connect(out)
    // a soft vent swell, and a rare quiet chime from the system
    const stop = events((t) => { Math.random() < 0.6 ? pass(out, t, 5, 500, 1400, 0.05) : chime(out, t, 523, 0.018) }, 8, 15)
    return { out, nodes: [a, b, c, n], extraStop: stop }
  },
  // apartment quiet: a soft room tone and a far, low sub
  apartment(bus) {
    const out = gain(0.9); out.connect(bus)
    const n = noiseSrc(), lp = filt('lowpass', 140); const ng = gain(0.22)
    n.connect(lp); lp.connect(ng); ng.connect(out)
    const s = osc(43); const sg = gain(0.012)
    s.connect(sg); sg.connect(out)
    // the night city far below: a slow pass now and then, a faint chime from her devices
    const stop = events((t) => { Math.random() < 0.75 ? pass(out, t, 6, 120, 380, 0.12) : chime(out, t, 784, 0.01) }, 9, 16)
    return { out, nodes: [n, s], extraStop: stop }
  },
  // underground: a heavy low drone and irregular drips with a short echo
  underground(bus) {
    const out = gain(0.9); out.connect(bus)
    const n = noiseSrc(), lp = filt('lowpass', 110); const ng = gain(0.55)
    n.connect(lp); lp.connect(ng); ng.connect(out)
    const v = osc(62), v2 = osc(62.7); const vg = gain(0.018)
    v.connect(vg); v2.connect(vg); vg.connect(out)
    const dl = ctx.createDelay(1); dl.delayTime.value = 0.23
    const fb = gain(0.38); dl.connect(fb); fb.connect(dl)
    const wet = gain(0.5); dl.connect(wet); wet.connect(out)
    let alive = true, timer
    const drip = () => {
      if (!alive) return
      const t = ctx.currentTime
      const o = ctx.createOscillator(); o.type = 'sine'
      const f0 = 900 + Math.random() * 700
      o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f0 * 0.55, t + 0.09)
      const g = gain(0); g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(0.06, t + 0.004); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12)
      o.connect(g); g.connect(out); g.connect(dl)
      o.start(t); o.stop(t + 0.2)
      timer = setTimeout(drip, 1600 + Math.random() * 3800)
    }
    timer = setTimeout(drip, 900)
    return { out, nodes: [n, v, v2], extraStop: () => { alive = false; clearTimeout(timer) } }
  },
  // archive silence: nearly nothing, a faint air floor and a deep tone you feel more than hear
  archive(bus) {
    const out = gain(0.9); out.connect(bus)
    const n = noiseSrc(), lp = filt('lowpass', 90); const ng = gain(0.06)
    n.connect(lp); lp.connect(ng); ng.connect(out)
    const s = osc(38); const sg = gain(0.008)
    s.connect(sg); sg.connect(out)
    return { out, nodes: [n, s] }
  },
}

let ambBus = null
let bed = null // { name, out, nodes, extraStop }
let wantEnv = null
let duckOn = false

function ambientBus() {
  if (!ambBus) { ambBus = gain(duckOn ? 0 : store.narrating ? AMB * VOICE_DUCK : AMB); ambBus.connect(master) }
  return ambBus
}

export function setEnvironment(name, force = false) {
  wantEnv = name
  if (!ctx) return // applied on unlock
  if (!force && bed?.name === name) return
  const t = ctx.currentTime
  const old = bed
  if (old) {
    old.out.gain.cancelScheduledValues(t)
    old.out.gain.setTargetAtTime(0, t, 0.5)
    setTimeout(() => { old.extraStop?.(); old.nodes.forEach((n) => { try { n.stop() } catch { /* already stopped */ } }); old.out.disconnect() }, 2500)
    bed = null
  }
  if (!name || !BEDS[name]) return
  const bus = ambientBus()
  const b = BEDS[name](bus)
  const target = b.out.gain.value
  b.out.gain.value = 0
  b.out.gain.setTargetAtTime(target, t, 0.7)
  bed = { name, ...b }
}

// the archive's silence: pull the ambience away entirely, or bring it back
export function duckAmbient(on) {
  duckOn = on
  applyAmbient(on ? 1.2 : 0.8)
}
// the ambient bus level: silent in the archive's silence, 40% lower under the voice
const AMB = 0.55, VOICE_DUCK = 0.6
function applyAmbient(tc = 0.4) {
  if (ambBus) ambBus.gain.setTargetAtTime(duckOn ? 0 : store.narrating ? AMB * VOICE_DUCK : AMB, ctx.currentTime, tc)
}

// ---------- UI sounds ----------
function blip(t, freq, dur, vol, type = 'sine', slideTo) {
  const o = ctx.createOscillator(); o.type = type
  o.frequency.setValueAtTime(freq, t)
  if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t + dur)
  const g = gain(0)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
  o.connect(g); g.connect(master)
  o.start(t); o.stop(t + dur + 0.05)
}
function sweep(t, dur, from, to, vol) {
  const s = ctx.createBufferSource(); s.buffer = noise(); s.loop = true
  const bp = filt('bandpass', from, 1.2)
  bp.frequency.setValueAtTime(from, t); bp.frequency.exponentialRampToValueAtTime(to, t + dur)
  const g = gain(0)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(vol, t + dur * 0.4); g.gain.linearRampToValueAtTime(0, t + dur)
  s.connect(bp); bp.connect(g); g.connect(master)
  s.start(t); s.stop(t + dur + 0.05)
}
const SFX = {
  click: (t) => blip(t, 1500, 0.05, 0.05, 'triangle', 900),
  tick: (t) => blip(t, 2200, 0.07, 0.045, 'sine'),
  confirm: (t) => { blip(t, 660, 0.35, 0.05); blip(t + 0.09, 990, 0.5, 0.045) },
  scan: (t) => { sweep(t, 1.6, 300, 3200, 0.28); blip(t + 1.5, 1320, 0.4, 0.03) },
  activate: (t) => { blip(t, 110, 0.7, 0.14, 'sine', 55); blip(t + 0.05, 440, 0.9, 0.04); blip(t + 0.14, 660, 1.1, 0.035) },
  whoosh: (t) => sweep(t, 1.1, 250, 1400, 0.16),
  toggle: (t) => blip(t, 880, 0.08, 0.04, 'triangle'),
  // scene 08: a soft phone-like two-note, slightly different each time; a small electrical tear
  notify: (t) => { const f = 700 + Math.random() * 260; blip(t, f, 0.12, 0.028); blip(t + 0.07, f * 1.34, 0.2, 0.022) },
  glitch: (t) => { sweep(t, 0.35, 2400, 500, 0.08); blip(t + 0.1, 180, 0.18, 0.04, 'square', 90) },
}
export function sfx(name) {
  if (!ctx || muted || !SFX[name]) return
  if (ctx.state === 'suspended') ctx.resume()
  SFX[name](ctx.currentTime)
}

// ---------- narration ----------
const nar = {
  id: null, // scene id currently requested
  cues: [], // [{ text, start (s), end (s) }]
  duration: 0,
  el: null,
  t0: 0,
  timer: null,
  delay: null,
  done: true,
  waiters: [],
}
const probeCache = new Map()
const sceneNo = (n) => String(n).padStart(2, '0')

// public/audio/vo/manifest.json: { <id>: { text, duration, cues: [{ text, start, end }] } }, written by `npm run vo`
let manifestP = null
function voManifest() {
  if (!manifestP) {
    const base = import.meta.env.BASE_URL || './'
    manifestP = fetch(`${base}audio/vo/manifest.json`).then((r) => (r.ok ? r.json() : {})).catch(() => ({}))
  }
  return manifestP
}

async function findFile(name) {
  if (probeCache.has(name)) return probeCache.get(name)
  const base = import.meta.env.BASE_URL || './'
  let found = null
  for (const ext of ['mp3', 'ogg', 'wav', 'm4a']) {
    const url = `${base}audio/${name}.${ext}`
    try {
      const r = await fetch(url, { method: 'HEAD' })
      const type = r.headers.get('content-type') || ''
      // a dev server may answer a missing file with index.html (200), so check the type
      if (r.ok && /audio|ogg|octet-stream/.test(type)) { found = url; break }
    } catch { /* offline or blocked: try the next one */ }
  }
  probeCache.set(name, found)
  return found
}

function clean(text) {
  return text.replace(/["“”]/g, '').replace(/\s+/g, ' ').trim()
}
// split into sentences, each weighted by its word count
function buildCues(text, duration) {
  const parts = clean(text).match(/[^.!?]+[.!?]+['\u2019]?|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? []
  const words = parts.map((p) => p.split(/\s+/).length)
  const total = words.reduce((a, b) => a + b, 0) || 1
  let at = 0
  return parts.map((text, i) => {
    const d = (words[i] / total) * duration
    const cue = { text, start: at, end: at + Math.max(d, MIN_GAP) }
    at += d
    return cue
  })
}

function finish() {
  clearInterval(nar.timer); nar.timer = null
  if (nar.el) { nar.el.pause(); nar.el.removeAttribute('src'); nar.el = null }
  nar.done = true
  store.narrating = false
  store.cue = ''
  store.waiting = false
  applyAmbient(0.8)
  emit()
  nar.waiters.splice(0).forEach((f) => f())
}

function tick() {
  const el = nar.el
  const elapsed = el && el.currentTime > 0 ? el.currentTime : (performance.now() - nar.t0) / 1000
  const cue = nar.cues.find((c) => elapsed >= c.start && elapsed < c.end)
  const text = cue?.text ?? ''
  if (text !== store.cue) { store.cue = text; emit() }
  const ended = el ? el.ended || (el.duration && elapsed >= el.duration - 0.05) : false
  if (ended || elapsed >= nar.duration + 0.4) finish()
}

async function begin(key, text, name) {
  const man = (await voManifest())[name]
  let file = null
  if (man) {
    if (man.text === clean(text)) file = `${import.meta.env.BASE_URL || './'}audio/vo/${name}.mp3`
    else console.warn(`[audio] vo/${name}.mp3 is out of date with docs/narration.md: run npm run vo`)
  }
  if (!file) file = await findFile(name)
  if (nar.id !== key) return // the scene moved on while probing
  let duration = clean(text).split(/\s+/).length / WPS
  let cues = null
  if (file) {
    const el = new Audio(file)
    el.muted = muted
    await new Promise((res) => {
      el.addEventListener('loadedmetadata', res, { once: true })
      el.addEventListener('error', () => { nar.el = null; res() }, { once: true })
    })
    if (nar.id !== key) return
    if (el.error) { /* fall back to estimated timing */ } else {
      if (Number.isFinite(el.duration) && el.duration > 0) duration = el.duration
      if (man?.cues && file.includes('/vo/')) { // the real sentence timing, scaled to the file's actual length
        const k = duration / (man.duration || duration)
        cues = man.cues.map((c) => ({ text: c.text, start: c.start * k, end: c.end * k }))
      }
      nar.el = el
      el.play().catch(() => { nar.el = null })
    }
  }
  nar.duration = duration
  nar.cues = cues ?? buildCues(text, duration)
  nar.t0 = performance.now()
  clearInterval(nar.timer)
  nar.timer = setInterval(tick, 120)
  store.narrating = true
  applyAmbient(0.3)
  emit()
}

// Start narrating `text` under `key`. Safe to call repeatedly (StrictMode): ignored if `key` is already active.
function run(key, sceneId, text, name) {
  if (nar.id === key) return
  stopNarration()
  nar.id = key
  nar.done = false
  store.sceneId = sceneId
  const start = () => { nar.delay = setTimeout(() => begin(key, text, name), sceneId === 10 ? 900 : START_DELAY) }
  if (unlocked) start(); else unlockWaiters.push(start)
}

// Ask for scene `id`'s narration (scenes.js `narration`; file public/audio/scene-NN.*).
export function playNarration(id) {
  const scene = SCENES.find((s) => s.id === id)
  if (!scene) return
  run(String(id), id, scene.narration, `scene-${sceneNo(id)}`)
}

// A short extra narration inside a scene (scenes.js `beats.<key>`; file public/audio/scene-NN-<key>.*).
export function playBeat(id, key) {
  const text = SCENES.find((s) => s.id === id)?.beats?.[key]
  if (text) run(`${id}:${key}`, id, text, `scene-${sceneNo(id)}-${key}`)
}

export function stopNarration() {
  clearTimeout(nar.delay)
  clearInterval(nar.timer); nar.timer = null
  if (nar.el) { nar.el.pause(); nar.el.removeAttribute('src'); nar.el = null }
  nar.id = null
  nar.cues = []
  nar.done = true
  store.sceneId = null
  store.narrating = false
  store.cue = ''
  store.waiting = false
  applyAmbient(0.8)
  emit()
  // a scene change that was waiting on this narration is released; the caller owns the move
  nar.waiters.splice(0).forEach((f) => f())
}

// Run `fn` once the current scene's narration has finished. If it already has (or there is none),
// it runs straight away. Combined with the scene's own trigger this gives "whichever is later".
export function whenNarrationDone(fn) {
  if (nar.done) fn()
  else {
    nar.waiters.push(fn)
    store.waiting = true // the viewer is ready but the narration is still going: the UI shows a soft hint
    emit()
  }
}
