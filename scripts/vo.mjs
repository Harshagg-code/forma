// Voice-over generator: reads docs/narration.md and writes public/audio/vo/<id>.mp3 plus manifest.json
// (the text, the length and the sentence timing the subtitles follow). macOS only: it uses `say` and ffmpeg.
//   npm run vo                 only lines that changed (text, voice or rate). If only the pause lengths changed, the
//                              existing audio is re-cut by its sentence timing: nothing is voiced again.
//   npm run vo -- --force      everything again
//   VO_VOICE="Ava (Premium)" VO_RATE=165 npm run vo
//   VO_ENGINE=elevenlabs npm run vo     ElevenLabs text-to-speech (eleven_multilingual_v2); needs ELEVENLABS_API_KEY and
//                                       ELEVENLABS_VOICE_ID in .env (git-ignored). The key is never printed. Default engine: the Mac voice.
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
const SENT_PAUSE = 0.2, PARA_PAUSE = 0.4, TAIL = 0.1 // seconds
const PAUSES = `${SENT_PAUSE}/${PARA_PAUSE}/${TAIL}`
const KEEP = ['scene-10'] // the Archive keeps the delivery it has
// trim the dead air at both ends of a spoken sentence, so the pauses above are the only ones
const TRIM = 'silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.03,areverse,silenceremove=start_periods=1:start_threshold=-45dB:start_silence=0.06,areverse'
const force = process.argv.includes('--force')
try { process.loadEnvFile(join(root, '.env')) } catch { /* no .env: the Mac voice needs none */ }
const ENGINE = (process.env.VO_ENGINE || 'mac').toLowerCase()
if (!['mac', 'elevenlabs'].includes(ENGINE)) throw new Error(`VO_ENGINE must be mac or elevenlabs (got "${ENGINE}")`)
const EL_KEY = process.env.ELEVENLABS_API_KEY, EL_VOICE = process.env.ELEVENLABS_VOICE_ID
const EL_MODEL = 'eleven_multilingual_v2'
const EL_SETTINGS = { stability: 0.6, similarity_boost: 0.75, style: 0, use_speaker_boost: true, speed: 0.95 } // calm and steady
if (ENGINE === 'elevenlabs' && (!EL_KEY || !EL_VOICE)) throw new Error('VO_ENGINE=elevenlabs needs ELEVENLABS_API_KEY and ELEVENLABS_VOICE_ID in .env')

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
let voice, rate
if (ENGINE === 'elevenlabs') {
  voice = `elevenlabs:${EL_MODEL}:${EL_VOICE}`; rate = JSON.stringify(EL_SETTINGS)
  console.log(`voice: ElevenLabs ${EL_MODEL} (voice id ${EL_VOICE.slice(0, 4)}…) · stability ${EL_SETTINGS.stability} · ${lines.length} lines`)
} else {
  const installed = run('say', ['-v', '?']).split('\n').map((l) => l.replace(/\s{2,}.*$/, '').replace(/\s+\w\w_\w\w.*$/, '').trim())
  voice = process.env.VO_VOICE || PREFER.find((v) => installed.some((i) => i.startsWith(v))) || 'Samantha'
  rate = RATE
  console.log(`voice: ${voice} · ${RATE} wpm · ${lines.length} lines`)
}

// one ElevenLabs request: a sentence, with its neighbours as context so the delivery flows. Returns mp3 bytes.
async function elevenlabs(text, before, after) {
  const body = { text, model_id: EL_MODEL, voice_settings: EL_SETTINGS }
  if (before) body.previous_text = before
  if (after) body.next_text = after
  for (let attempt = 1; ; attempt++) {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(EL_VOICE)}?output_format=mp3_44100_128`, {
      method: 'POST', headers: { 'xi-api-key': EL_KEY, 'Content-Type': 'application/json', Accept: 'audio/mpeg' }, body: JSON.stringify(body),
    })
    if (r.ok) return Buffer.from(await r.arrayBuffer())
    if ((r.status === 429 || r.status >= 500) && attempt < 4) { await new Promise((res) => setTimeout(res, 2000 * attempt)); continue }
    const detail = (await r.text()).replace(EL_KEY, '***').slice(0, 300)
    throw new Error(`ElevenLabs ${r.status}: ${detail}`)
  }
}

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
  const same = prev && prev.text === text && prev.voice === voice && prev.rate === rate && existsSync(join(out, `${id}.mp3`))
  if (same && (prev.pauses === PAUSES || KEEP.includes(id))) { man[id] = prev; console.log(`= ${id}`); continue }
  const retime = same ? join(out, `${id}.mp3`) : null // same words and voice, new pauses: cut them from the audio we have
  // paragraphs, then sentences (a closing quote stays with its sentence); each sentence is spoken on its own so its timing is exact
  const parts = [] // { text, pause }
  body.split(/\n\s*\n/).forEach((para, pi, all) => {
    const sents = clean(para).match(/[^.!?]+[.!?]+['’]?|[^.!?]+$/g)?.map((s) => s.trim()).filter(Boolean) ?? []
    sents.forEach((s, si) => parts.push({ text: s, pause: si < sents.length - 1 ? SENT_PAUSE : pi < all.length - 1 ? PARA_PAUSE : 0 }))
  })
  const list = [], cues = []
  let at = 0
  for (const [i, p] of parts.entries()) {
    const raw = join(tmp, `${id}-${i}.raw.wav`), wav = join(tmp, `${id}-${i}.wav`)
    if (retime) {
      const c = prev.cues[i]
      run('ffmpeg', ['-y', '-i', retime, '-ss', String(c.start), '-to', String(c.end), '-ar', '44100', '-ac', '1', raw])
    } else if (ENGINE === 'elevenlabs') {
      const mp3 = join(tmp, `${id}-${i}.src.mp3`)
      writeFileSync(mp3, await elevenlabs(p.text, parts[i - 1]?.text, parts[i + 1]?.text))
      run('ffmpeg', ['-y', '-i', mp3, '-ar', '44100', '-ac', '1', raw])
    } else {
      const aiff = join(tmp, `${id}-${i}.aiff`)
      run('say', ['-v', voice, '-r', String(RATE), '-o', aiff, p.text])
      run('ffmpeg', ['-y', '-i', aiff, '-ar', '44100', '-ac', '1', raw])
    }
    run('ffmpeg', ['-y', '-i', raw, '-af', TRIM, wav])
    const d = dur(wav)
    list.push(wav)
    cues.push({ text: p.text, start: +at.toFixed(3), end: +(at + d).toFixed(3) })
    at += d
    if (p.pause) { list.push(gap(p.pause)); at += p.pause }
  }
  list.push(gap(TAIL)); at += TAIL
  const listFile = join(tmp, `${id}.txt`)
  writeFileSync(listFile, list.map((f) => `file '${f}'`).join('\n'))
  run('ffmpeg', ['-y', '-f', 'concat', '-safe', '0', '-i', listFile, ...(retime ? [] : ['-af', 'loudnorm=I=-18:TP=-2:LRA=9']), '-ar', '44100', '-ac', '1', '-c:a', 'libmp3lame', '-b:a', '64k', join(out, `${id}.mp3`)])
  man[id] = { text, voice, rate, pauses: PAUSES, duration: +dur(join(out, `${id}.mp3`)).toFixed(3), cues }
  console.log(`+ ${id}  ${man[id].duration.toFixed(1)} s`)
}

// files for lines that no longer exist
for (const f of readdirSync(out)) if (f.endsWith('.mp3') && !man[f.slice(0, -4)]) { rmSync(join(out, f)); console.log(`- ${f}`) }
writeFileSync(manPath, JSON.stringify(man, null, 1) + '\n')
rmSync(tmp, { recursive: true, force: true })
console.log(`done: ${Object.keys(man).length} files in public/audio/vo`)
