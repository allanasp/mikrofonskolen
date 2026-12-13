/**
 * The microphone model. Pure maths, no Web Audio, so the same numbers drive the sound,
 * the diagrams and the text.
 *
 * A first order microphone is a mix of a pressure part (omni) and a pressure gradient part
 * (figure eight): g(θ) = A + B·cos θ with A + B = 1. Close to a point source the gradient
 * part gets a bass lift, the proximity effect: 1 + 1/(j·k·r), k = 2πf/c.
 */

export type MicType = 'dynamic' | 'condenser' | 'ribbon'
export type Pattern = 'omni' | 'cardioid' | 'supercardioid' | 'figure8'
export type SourceId = 'voice' | 'guitar' | 'drums'

export interface MicSettings {
  mic: MicType
  pattern: Pattern
  source: SourceId
  /* Distance from source to capsule in centimetres */
  distance: number
  /* Angle of the source from the front axis in degrees, 0 to 180 */
  angle: number
}

export const SPEED_OF_SOUND = 343

/* Pressure part A and gradient part B. Supercardioid uses the common A = 0.37 */
export const PATTERNS: Record<Pattern, { a: number, b: number }> = {
  omni: { a: 1, b: 0 },
  cardioid: { a: 0.5, b: 0.5 },
  supercardioid: { a: 0.37, b: 0.63 },
  figure8: { a: 0, b: 1 },
}

export const PATTERN_ORDER: Pattern[] = ['omni', 'cardioid', 'supercardioid', 'figure8']
export const MIC_ORDER: MicType[] = ['dynamic', 'condenser', 'ribbon']
export const SOURCE_ORDER: SourceId[] = ['voice', 'guitar', 'drums']

/**
 * Values taken from well-known models (see the sources in references.ts):
 * dynamic from Shure SM58 (1.85 mV/Pa), condenser from Neumann U 87 Ai in cardioid (28 mV/Pa, 12 dB-A),
 * ribbon from Royer R-121 (4.5 mV/Pa). The frequency response is still a sketch of each type, not of the model.
 * sensitivity: output in volt per pascal. selfNoise: equivalent noise in dB SPL (A), only for condensers,
 * whose own electronics set the noise floor. offAxisTop: how much treble is lost at 90° (dB at 8 kHz and up).
 */
export interface MicSpec {
  patterns: Pattern[]
  defaultPattern: Pattern
  sensitivity: number
  selfNoise: number | null
  offAxisTop: number
}

export const MICS: Record<MicType, MicSpec> = {
  dynamic: { patterns: ['omni', 'cardioid', 'supercardioid'], defaultPattern: 'cardioid', sensitivity: 0.00185, selfNoise: null, offAxisTop: -3 },
  condenser: { patterns: ['omni', 'cardioid', 'supercardioid', 'figure8'], defaultPattern: 'cardioid', sensitivity: 0.028, selfNoise: 12, offAxisTop: -6 },
  ribbon: { patterns: ['figure8'], defaultPattern: 'figure8', sensitivity: 0.0045, selfNoise: null, offAxisTop: -2 },
}

/* Level of each source at 30 cm, in dB SPL. Assumptions for the simulation, not measurements */
export const SOURCE_SPL: Record<SourceId, number> = { voice: 80, guitar: 80, drums: 105 }

export const REF_DISTANCE = 0.3
/* Distance where an omni hears as much room as direct sound. A choice for a medium room */
export const CRITICAL_DISTANCE = 1
/* Preamp noise (equivalent input noise) in dBu. RME Fireface UFX III states -129.8 dBu (A), the thermal limit at 150 ohm is about -131 dBu */
export const PREAMP_EIN = -128
/* The level the preamp brings the signal to */
export const TARGET_DBU = 4
/* The proximity lift is capped here. A point source gives more (over 20 dB at 5 cm for a figure-8, Sound On Sound 2021), real sources are bigger than a point */
export const PROXIMITY_CAP_DB = 16

export function polarGain(pattern: Pattern, angleDeg: number): number {
  const { a, b } = PATTERNS[pattern]
  return a + b * Math.cos((angleDeg * Math.PI) / 180)
}

/* Random energy efficiency: how much of a diffuse sound field (the room) the mic picks up, compared to an omni */
export function randomEnergyEfficiency(pattern: Pattern): number {
  const { a, b } = PATTERNS[pattern]
  return a * a + (b * b) / 3
}

/* Angle of the null, where the mic hears nothing, or null if it has none */
export function nullAngle(pattern: Pattern): number | null {
  const { a, b } = PATTERNS[pattern]
  if (b === 0 || a > b) return null
  return (Math.acos(-a / b) * 180) / Math.PI
}

export function toDb(x: number): number {
  return 20 * Math.log10(Math.max(Math.abs(x), 1e-6))
}

export function fromDb(db: number): number {
  return 10 ** (db / 20)
}

/* ---------- Filters. Biquads (RBJ cookbook) and a first order shelf, as IIR coefficients ---------- */

export interface Iir {
  b: number[]
  a: number[]
}

function biquad(type: 'lowpass' | 'highpass' | 'peaking' | 'highshelf', f: number, q: number, gainDb: number, fs: number): Iir {
  const w = (2 * Math.PI * f) / fs
  const cos = Math.cos(w)
  const sin = Math.sin(w)
  const alpha = sin / (2 * q)
  const A = 10 ** (gainDb / 40)
  switch (type) {
    case 'lowpass':
      return { b: [(1 - cos) / 2, 1 - cos, (1 - cos) / 2], a: [1 + alpha, -2 * cos, 1 - alpha] }
    case 'highpass':
      return { b: [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2], a: [1 + alpha, -2 * cos, 1 - alpha] }
    case 'peaking':
      return { b: [1 + alpha * A, -2 * cos, 1 - alpha * A], a: [1 + alpha / A, -2 * cos, 1 - alpha / A] }
    case 'highshelf': {
      const s = 2 * Math.sqrt(A) * alpha
      return {
        b: [A * ((A + 1) + (A - 1) * cos + s), -2 * A * ((A - 1) + (A + 1) * cos), A * ((A + 1) + (A - 1) * cos - s)],
        a: [(A + 1) - (A - 1) * cos + s, 2 * ((A - 1) - (A + 1) * cos), (A + 1) - (A - 1) * cos - s],
      }
    }
  }
}

/**
 * Proximity filter for the gradient part: H(s) = (s + ω0) / (s + ωL), with ω0 = c / r.
 * Flat far away, rising 6 dB per octave below c/(2πr), levelling off at the cap. Bilinear transform.
 */
export function proximityFilter(distanceM: number, fs: number): Iir {
  const w0 = SPEED_OF_SOUND / distanceM
  const wl = Math.max(2 * Math.PI * 20, w0 / fromDb(PROXIMITY_CAP_DB))
  const k = 2 * fs
  return { b: [k + w0, w0 - k], a: [k + wl, wl - k] }
}

/* Where the proximity lift starts, in Hz: c / (2πr) */
export function proximityCorner(distanceM: number): number {
  return SPEED_OF_SOUND / (2 * Math.PI * distanceM)
}

/**
 * The character of each type, as filters. Simplified and typical, not a particular model:
 * dynamic: a presence lift and a top that falls off above about 10 kHz (the heavier diaphragm and coil).
 * condenser: extended top, often with a little lift up high.
 * ribbon: a light ribbon that follows transients well, but a top that rolls off gently.
 */
export function toneFilters(mic: MicType, fs: number): Iir[] {
  switch (mic) {
    case 'dynamic':
      return [biquad('peaking', 5000, 1, 4, fs), biquad('lowpass', 11000, 0.7, 0, fs), biquad('highpass', 50, 0.7, 0, fs)]
    case 'condenser':
      /* Neumann calls the U 87 Ai flat on axis. The small lift up high is an assumption for a typical large-diaphragm condenser */
      return [biquad('highshelf', 10000, 0.7, 1.5, fs)]
    case 'ribbon':
      return [biquad('highshelf', 7000, 0.6, -5, fs), biquad('lowpass', 16000, 0.6, 0, fs)]
  }
}

/* Treble loss off axis. Grows with the angle; larger diaphragms lose more */
export function offAxisFilter(mic: MicType, angleDeg: number, fs: number): Iir {
  const amount = Math.sin((Math.min(angleDeg, 180) * Math.PI) / 180)
  const behind = angleDeg > 90 ? 1 : amount
  return biquad('highshelf', 6000, 0.7, MICS[mic].offAxisTop * behind, fs)
}

/* Complex response of an IIR at frequency f */
function response(f: Iir, freq: number, fs: number): { re: number, im: number } {
  const w = (2 * Math.PI * freq) / fs
  let nr = 0
  let ni = 0
  let dr = 0
  let di = 0
  f.b.forEach((c, i) => {
    nr += c * Math.cos(-w * i)
    ni += c * Math.sin(-w * i)
  })
  f.a.forEach((c, i) => {
    dr += c * Math.cos(-w * i)
    di += c * Math.sin(-w * i)
  })
  const d = dr * dr + di * di
  return { re: (nr * dr + ni * di) / d, im: (ni * dr - nr * di) / d }
}

function magnitude(f: Iir, freq: number, fs: number): number {
  const r = response(f, freq, fs)
  return Math.hypot(r.re, r.im)
}

/* ---------- The whole mic, for one setting ---------- */

export interface MicState {
  settings: MicSettings
  a: number
  /* B·cos θ, signed: negative is the back lobe of a figure eight, heard with opposite polarity */
  gradient: number
  polar: number
  polarDb: number
  /* Direct sound relative to 30 cm on axis */
  direct: number
  /* Room sound picked up, relative to the same */
  room: number
  directToRoomDb: number
  /* How far away the mic hears as much room as direct sound, on axis */
  criticalDistance: number
  proximityCorner: number
  /* Gain needed to reach the target level */
  preampGainDb: number
  /* Level out of the microphone in dBu before the preamp */
  micLevelDbu: number
  noiseDbu: number
  snrDb: number
  rearDb: number
  nullAngle: number | null
}

export function micState(s: MicSettings): MicState {
  const r = s.distance / 100
  const { a } = PATTERNS[s.pattern]
  const gradient = PATTERNS[s.pattern].b * Math.cos((s.angle * Math.PI) / 180)
  const polar = a + gradient
  const direct = REF_DISTANCE / r
  const ree = randomEnergyEfficiency(s.pattern)
  const roomOmni = REF_DISTANCE / CRITICAL_DISTANCE
  const room = roomOmni * Math.sqrt(ree)
  const total = Math.sqrt((direct * polar) ** 2 + room ** 2)
  const spec = MICS[s.mic]
  const sensDb = toDb(spec.sensitivity)
  /* dBV to dBu: +2.2 dB */
  const micLevelDbu = SOURCE_SPL[s.source] + toDb(total) - 94 + sensDb + 2.2
  const selfNoiseDbu = spec.selfNoise === null ? -Infinity : spec.selfNoise - 94 + sensDb + 2.2
  const noiseDbu = 10 * Math.log10(10 ** (PREAMP_EIN / 10) + (Number.isFinite(selfNoiseDbu) ? 10 ** (selfNoiseDbu / 10) : 0))
  return {
    settings: { ...s },
    a,
    gradient,
    polar,
    polarDb: toDb(polar),
    direct,
    room,
    directToRoomDb: toDb((direct * Math.abs(polar)) / room),
    criticalDistance: CRITICAL_DISTANCE / Math.sqrt(ree),
    proximityCorner: proximityCorner(r),
    preampGainDb: TARGET_DBU - micLevelDbu,
    micLevelDbu,
    noiseDbu,
    snrDb: micLevelDbu - noiseDbu,
    rearDb: toDb(polarGain(s.pattern, 180)),
    nullAngle: nullAngle(s.pattern),
  }
}

/**
 * Frequency response of the direct sound in dB, relative to the same mic far away on axis.
 * The same filters as the audio graph, so the curve is what you hear.
 */
export function directResponse(s: MicSettings, freqs: number[], fs: number, withTone = true): number[] {
  const st = micState(s)
  const prox = proximityFilter(s.distance / 100, fs)
  const off = offAxisFilter(s.mic, s.angle, fs)
  const tone = withTone ? toneFilters(s.mic, fs) : []
  return freqs.map((f) => {
    const p = response(prox, f, fs)
    const re = st.a + st.gradient * p.re
    const im = st.gradient * p.im
    let mag = Math.hypot(re, im) * magnitude(off, f, fs)
    for (const t of tone) mag *= magnitude(t, f, fs)
    return toDb(mag)
  })
}

/* Bass lift from the proximity effect at f, in dB, on axis compared to far away */
export function proximityLiftDb(s: MicSettings, f: number, fs: number): number {
  const near = directResponse(s, [f], fs, false)[0] ?? 0
  const far = directResponse({ ...s, distance: 1e5 }, [f], fs, false)[0] ?? 0
  return near - far
}

export function logFreqs(n: number, lo = 20, hi = 20000): number[] {
  return Array.from({ length: n }, (_, i) => lo * (hi / lo) ** (i / (n - 1)))
}
