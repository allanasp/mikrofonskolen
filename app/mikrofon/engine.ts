/**
 * The audio graph. Built only after the person presses play, never on page load.
 *
 *  source ─┬─ direct ─┬─ A (pressure) ──────────────┬─ off axis ─┐
 *          │          └─ B·cos θ ─ proximity filter ─┘            ├─ mic tone ─ level ─┐
 *          ├─ room (convolver) ─ √(random energy efficiency) ─────┘                    ├─ volume ─ limiter ─ out
 *          └─ reference (the source without mic or room) ──────────────────────────────┤
 *  preamp hiss ────────────────────────────────────────────────────────────────────────┘
 *
 * Everything that depends on the settings is one "path" of fixed filters. A change builds a new path
 * and crossfades to it, so the filters are exactly the ones drawn in the response curve.
 */
import type { Iir, MicSettings, SourceId } from './model'
import { fromDb, micState, offAxisFilter, proximityFilter, toneFilters } from './model'
import { hissBuffer, renderSources, roomImpulse } from './sources'

export interface PlayOptions {
  /* Turn the preamp gain so the level stays the same, as an engineer would */
  matchLevel: boolean
  /* Hear the source itself, without microphone or room */
  reference: boolean
  /* 0 to 1 */
  volume: number
}

interface Path {
  nodes: AudioNode[]
  out: GainNode
}

const FADE = 0.015

export class MicEngine {
  private ctx: AudioContext | null = null
  private sources: Record<SourceId, AudioBuffer> | null = null
  private player: AudioBufferSourceNode | null = null
  private playingSource: SourceId | null = null
  private srcBus!: GainNode
  private roomBus!: GainNode
  private micBus!: GainNode
  private refBus!: GainNode
  private hiss!: GainNode
  private master!: GainNode
  private path: Path | null = null
  private pending: { s: MicSettings, o: PlayOptions } | null = null
  private frame = 0

  get running(): boolean {
    return this.ctx?.state === 'running' && this.player !== null
  }

  /* Must be called from a click or key press, so the browser allows sound */
  async start(s: MicSettings, o: PlayOptions): Promise<void> {
    if (!this.ctx) {
      this.ctx = new AudioContext({ latencyHint: 'interactive' })
      this.build()
    }
    await this.ctx.resume()
    if (!this.sources) this.sources = await renderSources(this.ctx.sampleRate)
    this.apply(s, o)
  }

  async stop(): Promise<void> {
    if (!this.ctx) return
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(0, now, FADE)
    const player = this.player
    this.player = null
    this.playingSource = null
    window.setTimeout(() => {
      player?.stop()
      player?.disconnect()
      if (!this.player) void this.ctx?.suspend()
    }, 120)
  }

  /* Coalesce fast changes (a dragged slider) to one rebuild per frame */
  update(s: MicSettings, o: PlayOptions): void {
    if (!this.running) return
    this.pending = { s, o }
    if (this.frame) return
    this.frame = requestAnimationFrame(() => {
      this.frame = 0
      if (this.pending) this.apply(this.pending.s, this.pending.o)
      this.pending = null
    })
  }

  async close(): Promise<void> {
    cancelAnimationFrame(this.frame)
    this.player?.stop()
    await this.ctx?.close()
    this.ctx = null
    this.player = null
  }

  private build(): void {
    const ctx = this.ctx!
    this.srcBus = ctx.createGain()
    this.roomBus = ctx.createGain()
    const conv = ctx.createConvolver()
    conv.normalize = false
    conv.buffer = roomImpulse(ctx)
    this.srcBus.connect(conv).connect(this.roomBus)

    this.micBus = ctx.createGain()
    this.refBus = ctx.createGain()
    this.refBus.gain.value = 0
    this.srcBus.connect(this.refBus)

    this.hiss = ctx.createGain()
    this.hiss.gain.value = 0
    const hissSrc = ctx.createBufferSource()
    hissSrc.buffer = hissBuffer(ctx)
    hissSrc.loop = true
    hissSrc.connect(this.hiss)
    hissSrc.start()

    /* A limiter at the end, so nothing gets painfully loud */
    const limiter = ctx.createDynamicsCompressor()
    limiter.threshold.value = -6
    limiter.knee.value = 0
    limiter.ratio.value = 20
    limiter.attack.value = 0.003
    limiter.release.value = 0.1

    this.master = ctx.createGain()
    this.master.gain.value = 0
    this.micBus.connect(this.master)
    this.refBus.connect(this.master)
    this.hiss.connect(this.master)
    this.master.connect(limiter).connect(ctx.destination)
  }

  private iir(f: Iir): IIRFilterNode {
    return this.ctx!.createIIRFilter(f.b, f.a)
  }

  private apply(s: MicSettings, o: PlayOptions): void {
    const ctx = this.ctx!
    const now = ctx.currentTime
    const st = micState(s)
    const ref = micState({ ...s, distance: 30, angle: 0 })
    const total = Math.hypot(st.direct * st.polar, st.room)
    const refTotal = Math.hypot(ref.direct * ref.polar, ref.room)
    const level = 1 / (o.matchLevel ? total : refTotal)

    this.setSource(s.source)

    /* The new path */
    const fs = ctx.sampleRate
    const direct = ctx.createGain()
    direct.gain.value = st.direct * level
    const omni = ctx.createGain()
    omni.gain.value = st.a
    const grad = ctx.createGain()
    grad.gain.value = st.gradient
    const prox = this.iir(proximityFilter(s.distance / 100, fs))
    const sum = ctx.createGain()
    const off = this.iir(offAxisFilter(s.mic, s.angle, fs))
    const room = ctx.createGain()
    room.gain.value = st.room * level
    const mix = ctx.createGain()
    this.srcBus.connect(direct)
    direct.connect(omni).connect(sum)
    direct.connect(grad).connect(prox).connect(sum)
    sum.connect(off).connect(mix)
    this.roomBus.connect(room).connect(mix)
    let last: AudioNode = mix
    const tone = toneFilters(s.mic, fs).map(f => this.iir(f))
    for (const t of tone) last = last.connect(t)
    const out = ctx.createGain()
    out.gain.value = 0
    last.connect(out).connect(this.micBus)
    out.gain.setTargetAtTime(1, now, FADE)

    const old = this.path
    this.path = { nodes: [direct, omni, grad, prox, sum, off, room, mix, ...tone], out }
    if (old) {
      old.out.gain.setTargetAtTime(0, now, FADE)
      window.setTimeout(() => {
        old.out.disconnect()
        old.nodes.forEach(n => n.disconnect())
      }, 200)
    }

    /* Hiss after the preamp. With level matching the gain follows the signal, so the hiss does too */
    const snr = o.matchLevel ? st.snrDb : ref.snrDb
    this.hiss.gain.setTargetAtTime(o.reference ? 0 : fromDb(-snr), now, FADE)
    this.micBus.gain.setTargetAtTime(o.reference ? 0 : 1, now, FADE)
    this.refBus.gain.setTargetAtTime(o.reference ? 1 : 0, now, FADE)
    this.master.gain.setTargetAtTime(o.volume * 0.7, now, FADE)
  }

  private setSource(id: SourceId): void {
    if (this.playingSource === id && this.player) return
    const ctx = this.ctx!
    const now = ctx.currentTime
    const old = this.player
    if (old) {
      this.srcBus.gain.setTargetAtTime(0, now, FADE)
      window.setTimeout(() => {
        old.stop()
        old.disconnect()
      }, 80)
    }
    const p = ctx.createBufferSource()
    p.buffer = this.sources![id]
    p.loop = true
    p.connect(this.srcBus)
    p.start(old ? now + 0.06 : now)
    this.srcBus.gain.setTargetAtTime(1, old ? now + 0.06 : now, FADE)
    this.player = p
    this.playingSource = id
  }
}
