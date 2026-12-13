/**
 * The three sound sources, synthesised in the browser. No recordings, so no licence beyond this code (MIT).
 * Each is a loop of a few seconds, rendered once when the sound is started.
 */
import type { SourceId } from './model'

/* Loudness of every source after rendering, so switching source does not jump in level */
const TARGET_RMS = 0.12

/* A small deterministic random generator, so the sources sound the same every time */
function rng(seed: number) {
  let s = seed >>> 0
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0
    return s / 4294967296
  }
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number, seed: number): AudioBuffer {
  const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * seconds), ctx.sampleRate)
  const d = buf.getChannelData(0)
  const r = rng(seed)
  for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1
  return buf
}

function normalise(buf: AudioBuffer): AudioBuffer {
  const d = buf.getChannelData(0)
  let sum = 0
  for (let i = 0; i < d.length; i++) sum += d[i]! * d[i]!
  const rms = Math.sqrt(sum / d.length) || 1
  const k = TARGET_RMS / rms
  for (let i = 0; i < d.length; i++) d[i] = d[i]! * k
  return buf
}

/* A sung vowel: a sawtooth (the vocal folds) through three formant filters (the mouth and throat) */
async function renderVoice(rate: number): Promise<AudioBuffer> {
  const bpm = 84
  const beat = 60 / bpm
  const notes = [
    { f: 196, v: 'a', len: 2 }, { f: 220, v: 'a', len: 1 }, { f: 247, v: 'o', len: 1 },
    { f: 220, v: 'o', len: 2 }, { f: 196, v: 'a', len: 1.5 }, { rest: true, len: 0.5 },
  ] as const
  const total = notes.reduce((n, x) => n + x.len, 0) * beat
  const ctx = new OfflineAudioContext(1, Math.round(total * rate), rate)
  /* Formants F1, F2, F3 in Hz for "a" and "o" */
  const VOWELS: Record<'a' | 'o', [number, number, number]> = { a: [730, 1090, 2440], o: [570, 840, 2410] }

  const osc = ctx.createOscillator()
  osc.type = 'sawtooth'
  const vib = ctx.createOscillator()
  vib.frequency.value = 5.5
  const vibDepth = ctx.createGain()
  vibDepth.gain.value = 3
  vib.connect(vibDepth).connect(osc.frequency)

  const env = ctx.createGain()
  env.gain.value = 0
  const breath = ctx.createBufferSource()
  breath.buffer = noiseBuffer(ctx, total, 7)
  const breathGain = ctx.createGain()
  breathGain.gain.value = 0.04
  breath.connect(breathGain).connect(env)
  osc.connect(env)

  const out = ctx.createGain()
  out.connect(ctx.destination)
  const formants = [0, 1, 2].map((i) => {
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.Q.value = [9, 11, 18][i]!
    const g = ctx.createGain()
    g.gain.value = [1, 0.6, 0.3][i]!
    env.connect(bp).connect(g).connect(out)
    return bp
  })

  let t = 0
  for (const n of notes) {
    const dur = n.len * beat
    if (!('rest' in n)) {
      osc.frequency.setValueAtTime(n.f, t)
      formants.forEach((bp, i) => bp.frequency.setTargetAtTime(VOWELS[n.v][i]!, t, 0.03))
      env.gain.setTargetAtTime(1, t, 0.04)
      env.gain.setTargetAtTime(0, t + dur - 0.12, 0.04)
    }
    t += dur
  }
  osc.start(0)
  vib.start(0)
  breath.start(0)
  return normalise(await ctx.startRendering())
}

/* An acoustic guitar: Karplus-Strong strings, strummed down and up through a chord change */
function renderGuitar(rate: number): AudioBuffer {
  const bpm = 92
  const eighth = 60 / bpm / 2
  const bars = 2
  const total = bars * 8 * eighth
  const len = Math.round(total * rate)
  const out = new Float32Array(len)
  const r = rng(3)
  /* E major and A major, low string first */
  const chords = [[82.41, 123.47, 164.81, 207.65, 246.94, 329.63], [110, 164.81, 220, 277.18, 329.63]]
  const pattern = [1, 0, 1, -1, 0, -1, 1, -1]

  function pluck(start: number, f: number, amp: number) {
    const n = Math.max(2, Math.round(rate / f))
    const line = new Float32Array(n)
    for (let i = 0; i < n; i++) line[i] = (r() * 2 - 1) * amp
    let idx = 0
    let prev = 0
    const s0 = Math.round(start * rate)
    const ring = Math.min(len - s0, Math.round(rate * 2.2))
    for (let i = 0; i < ring; i++) {
      const cur = line[idx]!
      const next = 0.996 * 0.5 * (cur + prev)
      prev = cur
      line[idx] = next
      out[(s0 + i) % len]! += cur
      idx = (idx + 1) % n
    }
  }

  for (let bar = 0; bar < bars; bar++) {
    const chord = chords[bar % chords.length]!
    pattern.forEach((dir, step) => {
      if (!dir) return
      const t = (bar * 8 + step) * eighth
      const strings = dir > 0 ? chord : [...chord].reverse().slice(0, 4)
      strings.forEach((f, i) => pluck(t + i * 0.012, f, dir > 0 ? 0.5 : 0.32))
    })
  }

  /* A soft body: a gentle low pass so the plucks are not harsh */
  let y = 0
  for (let i = 0; i < len; i++) {
    y += 0.55 * (out[i]! - y)
    out[i] = y
  }
  const buf = new AudioBuffer({ length: len, sampleRate: rate, numberOfChannels: 1 })
  buf.copyToChannel(out, 0)
  return normalise(buf)
}

/* A drum kit: kick (falling sine), snare (tone and noise) and hi-hat (high noise) */
async function renderDrums(rate: number): Promise<AudioBuffer> {
  const bpm = 100
  const eighth = 60 / bpm / 2
  const total = 16 * eighth
  const ctx = new OfflineAudioContext(1, Math.round(total * rate), rate)
  const noise = noiseBuffer(ctx, 0.5, 11)

  function kick(t: number) {
    const o = ctx.createOscillator()
    const g = ctx.createGain()
    o.frequency.setValueAtTime(140, t)
    o.frequency.exponentialRampToValueAtTime(45, t + 0.18)
    g.gain.setValueAtTime(1, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + 0.45)
    o.connect(g).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.5)
  }

  function snare(t: number) {
    const o = ctx.createOscillator()
    o.type = 'triangle'
    o.frequency.value = 185
    const og = ctx.createGain()
    og.gain.setValueAtTime(0.5, t)
    og.gain.exponentialRampToValueAtTime(0.001, t + 0.12)
    o.connect(og).connect(ctx.destination)
    o.start(t)
    o.stop(t + 0.15)
    const n = ctx.createBufferSource()
    n.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 1200
    const ng = ctx.createGain()
    ng.gain.setValueAtTime(0.6, t)
    ng.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
    n.connect(hp).connect(ng).connect(ctx.destination)
    n.start(t)
    n.stop(t + 0.25)
  }

  function hat(t: number, open: boolean) {
    const n = ctx.createBufferSource()
    n.buffer = noise
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 7000
    const g = ctx.createGain()
    const len = open ? 0.25 : 0.05
    g.gain.setValueAtTime(0.25, t)
    g.gain.exponentialRampToValueAtTime(0.001, t + len)
    n.connect(hp).connect(g).connect(ctx.destination)
    n.start(t)
    n.stop(t + len + 0.02)
  }

  for (let i = 0; i < 16; i++) {
    const t = i * eighth
    hat(t, i === 7 || i === 15)
    if (i === 0 || i === 5 || i === 8 || i === 10) kick(t)
    if (i === 4 || i === 12) snare(t)
  }
  return normalise(await ctx.startRendering())
}

export async function renderSources(rate: number): Promise<Record<SourceId, AudioBuffer>> {
  const [voice, drums] = await Promise.all([renderVoice(rate), renderDrums(rate)])
  return { voice, guitar: renderGuitar(rate), drums }
}

/* The room: an impulse response of decaying stereo noise, about 0.6 s reverberation time */
export function roomImpulse(ctx: BaseAudioContext, rt60 = 0.6): AudioBuffer {
  const rate = ctx.sampleRate
  const len = Math.round(rate * rt60 * 1.3)
  const buf = ctx.createBuffer(2, len, rate)
  const pre = Math.round(rate * 0.012)
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch)
    const r = rng(20 + ch)
    let energy = 0
    let lp = 0
    for (let i = pre; i < len; i++) {
      /* -60 dB over rt60 seconds */
      const decay = 10 ** ((-3 * (i - pre)) / (rate * rt60))
      lp += 0.35 * ((r() * 2 - 1) - lp)
      d[i] = lp * decay
      energy += d[i]! * d[i]!
    }
    /* Unit energy, so the room level is set only by the gain after it */
    const k = 1 / Math.sqrt(energy || 1)
    for (let i = 0; i < len; i++) d[i] = d[i]! * k
  }
  return buf
}

/* Preamp hiss: white noise, a few seconds that loop */
export function hissBuffer(ctx: BaseAudioContext): AudioBuffer {
  const buf = noiseBuffer(ctx, 3, 99)
  const d = buf.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = d[i]! * Math.sqrt(3) * TARGET_RMS
  return buf
}

export { TARGET_RMS }
