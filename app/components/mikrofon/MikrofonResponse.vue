<script setup lang="ts">
import type { MicSettings } from '~/mikrofon/model'
import { directResponse, logFreqs } from '~/mikrofon/model'

/* Frequency response of the direct sound, computed from the same filters as the audio. Text alternative from the parent */
const props = defineProps<{
  settings: MicSettings
  descId: string
  title: string
}>()

const W = 480
const H = 220
const PAD = { l: 38, r: 14, t: 10, b: 26 }
const LO = 20
const HI = 20000
const DB = 20
const FS = 48000
const FREQS = logFreqs(140, LO, HI)

function x(f: number): number {
  return PAD.l + ((Math.log10(f) - Math.log10(LO)) / (Math.log10(HI) - Math.log10(LO))) * (W - PAD.l - PAD.r)
}

function y(db: number): number {
  const c = Math.max(-DB, Math.min(DB, db))
  return PAD.t + ((DB - c) / (2 * DB)) * (H - PAD.t - PAD.b)
}

function path(values: number[]): string {
  return values.map((v, i) => `${i ? 'L' : 'M'}${x(FREQS[i]!).toFixed(1)},${y(v).toFixed(1)}`).join(' ')
}

const now = computed(() => path(directResponse(props.settings, FREQS, FS)))
const far = computed(() => path(directResponse({ ...props.settings, distance: 1e5, angle: 0 }, FREQS, FS)))

const V_LINES = [100, 1000, 10000]
const V_LABELS: Record<number, string> = { 100: '100 Hz', 1000: '1 kHz', 10000: '10 kHz' }
const H_LINES = [-20, -10, 0, 10, 20]
</script>

<template>
  <svg class="resp" :viewBox="`0 0 ${W} ${H}`" role="img" :aria-label="title" :aria-describedby="descId">
    <g class="grid" aria-hidden="true">
      <line v-for="f in V_LINES" :key="f" :x1="x(f)" :x2="x(f)" :y1="PAD.t" :y2="H - PAD.b" />
      <line v-for="d in H_LINES" :key="`h${d}`" :x1="PAD.l" :x2="W - PAD.r" :y1="y(d)" :y2="y(d)" :class="{ zero: d === 0 }" />
      <text v-for="f in V_LINES" :key="`l${f}`" :x="x(f)" :y="H - 6" text-anchor="middle">{{ V_LABELS[f] }}</text>
      <text v-for="d in H_LINES" :key="`d${d}`" :x="PAD.l - 4" :y="y(d) + 3" text-anchor="end">{{ d > 0 ? `+${d}` : d }}</text>
    </g>
    <g aria-hidden="true">
      <path :d="far" class="far" />
      <path :d="now" class="now" />
    </g>
  </svg>
</template>

<style scoped>
.resp {
  width: 100%;
  height: auto;
  display: block;
}

.grid line {
  stroke: var(--color-border-light);
  stroke-width: 1;
}

.grid line.zero {
  stroke: var(--color-border-medium);
}

.grid text {
  fill: var(--color-text-tertiary);
  font-size: 13px;
}

.now {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 3;
  stroke-linejoin: round;
}

/* The reference curve is dashed and thinner, so it is not told apart by colour alone */
.far {
  fill: none;
  stroke: var(--color-text-tertiary);
  stroke-width: 1.5;
  stroke-dasharray: 5 4;
}
</style>
