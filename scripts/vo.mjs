// Voice-over generator: reads docs/narration.md and writes public/audio/vo/<id>.mp3 plus manifest.json
// (the text, the length and the sentence timing the subtitles follow). macOS only: it uses `say` and ffmpeg.
//   npm run vo                 only lines that changed (text, voice or rate)
//   npm run vo -- --force      everything again
//   VO_VOICE="Ava (Premium)" VO_RATE=165 npm run vo
// To use a recorded voice instead: drop <id>.mp3 into public/audio/ (same ids) and delete the matching vo/ file and manifest entry.
import { execFileSync } from 'node:child_process'
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const out = join(root, 'public/audio/vo')
const RATE = Number(process.env.VO_RATE || 165) // words per minute: calm and a little slow
const PREFER = ['Ava (Premium)', 'Zoe (Premium)', 'Samantha']
const SENT_PAUSE = 0.35, PARA_PAUSE = 0.8, TAIL = 0.25 // seconds
const force = process.argv.includes('--force')

const run = (cmd, args, opts = {}) => execFileSync(cmd, args, { stdio: ['ignore', 'pipe', 'pipe'], ...opts }).toString()
const clean = (t) => t.replace(/["“”]/g, '').replace(/\s+/g, ' ').trim() // the same as the app's subtitle text

// ---- the script ----
const lines = []
readFileSync(join(root, 'docs/narration.md'), 'utf8').split(/^## /m).slice(1).forEach((sec) => {
  const [head, ...rest] = sec.split('\n')
  const id = head.split(/\s/)[0]
  const body = rest.filter((l) => !l.startsWith('>')).join('\n').trim()
  if (/^scene-\d\d(-\w+)?$/.test(id) && body) lines.push({ id, body })
})
if (!lines.length) throw new Error('no narration sections found in docs/narration.md')

// ---- the voice ----
const installed = run('say', ['-v', '?']).split('\n').map((l) => l.replace(/\s{2,}.*$/, '').replace(/\s+\w\w_\w\w.*$/, '').trim())
const voice = process.env.VO_VOICE || PREFER.find((v) => installed.some((i) => i.startsWith(v))) || 'Samantha'
console.log(`voice: ${voice} · ${RATE} wpm · ${lines.length} lines`)

mkdirSync(out, { recursive: true })
const manPath = join(out, 'manifest.json')
const old = existsSync(manPath) && !force ? JSON.parse(readFileSync(manPath, 'utf8')) : {}
const man = {}
const tmp = mkdtempSync(join(tmpdir(), 'forma-vo-'))
const dur = (f) => Number(run('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]))

// ---- silence clips (one per length) ----
const silence = {}
const gap = (s) => {
  if (!silence[s]) {
    silence[s] = join(tmp, `sil-${s}.wav`)
    run('ffmpeg', ['-y', '-f', 'lavfi', '-i', 'anullsrc=r=44100:cl=mono', '-t', String(s), silence[s]])
  }
  return silence[s]
}

for (const { id, body } of lines) {
  const text = clean(body)
  const prev = old[id]
  if (prev && prev.text === text && prev.voice === voice && prev.rate === RATE && existsSync(join(out, `${id}.mp3`))) { man[id] = prev; console.log(`= ${id}`); continue }
  // paragraphs, then sentences (a closing quote stays with its sentence); each sentence is spoken on its own so its timing is exact
  const parts = [] // { text, pause }
  body.split(/\n\s*\n/).forEach((para, pi, all) => {
    const sents = clean(para).match(/[^.!?]+[.!?]+['’]?|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? []
    sents.forEach((s, si) => parts.push({ text: s, pause: si < sents.length - 1 ? SENT_PAUSE : pi < all.length - 1 ? PARA_PAUSE : 0 }))
  })
  const list = [], cues = []
  let at = 0
  parts.forEach((p, i) => {
    const aiff = join(tmp, `${id}-${i}.aiff`), wav = join(tmp, `${id}-${i}.wav`)
    run('say', ['-v', voice, '-r', String(RATE), '-o', aiff, p.text])
    run('ffmpeg', ['-y', '-i', aiff, '-ar', '44100', '-ac', '1', wav])
    const d = dur(wav)
    list.push(wav)
    cues.push({ text: p.text, start: +at.toFixed(3), end: +(at + d).toFixed(3) })
    at += d
    if (p.pause) { list.push(gap(p.pause)); at += p.pause }
  })
  list.push(gap(TAIL)); at += TAIL
  const listFile = join(tmp, `${id}.txt`)
  writeFileSync(listFile, list.map((f) => `file '${f}'`).join('\n'))
  run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, '-af', 'loudnorm=I=-18:TP=-2:LRA=9', '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', join(out, `${id}.mp3`)])
  man[id] = { text, voice, rate: RATE, duration: +dur(join(out, `${id}.mp3`)).toFixed(3), cues }
  console.log(`+ ${id}  ${man[id].duration.toFixed(1)} s`)
}

// files for lines that no longer exist
for (const f of readdirSync(out)) if (f.endsWith('.mp3') && !man[f.slice(0, -4)]) { rmSync(join(out, f)); console.log(`- ${f}`) }
writeFileSync(manPath, JSON.stringify(man, null, 1) + '\n')
rmSync(tmp, { recursive: true, force: true })
console.log(`done: ${Object.keys(man).length} files in public/audio/vo`)
