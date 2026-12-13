<script setup lang="ts">
import type { Pattern } from '~/mikrofon/model'
import { polarGain, toDb } from '~/mikrofon/model'

/* A polar diagram in dB, front at the top. The text alternative is written by the parent */
const props = defineProps<{
  pattern: Pattern
  angle: number
  descId: string
  title: string
  labels: { front: string, back: string, source: string }
}>()

const SIZE = 290
const C = SIZE / 2
const R = 100
const FLOOR = -25
const RINGS = [0, -10, -20]

function radius(db: number): number {
  return R * Math.max(0, (db - FLOOR) / -FLOOR)
}

function point(deg: number, r: number): [number, number] {
  const a = (deg * Math.PI) / 180
  return [C + r * Math.sin(a), C - r * Math.cos(a)]
}

/* The curve, split where the sign changes, so the inverted lobe of a figure eight can be dashed */
const segments = computed(() => {
  const out: { inverted: boolean, d: string }[] = []
  let current: { inverted: boolean, pts: string[] } | null = null
  for (let deg = -180; deg <= 180; deg += 2) {
    const g = polarGain(props.pattern, deg)
    const inverted = g < -1e-6
    const [x, y] = point(deg, radius(toDb(g)))
    const p = `${x.toFixed(1)},${y.toFixed(1)}`
    if (!current || current.inverted !== inverted) {
      if (current) {
        current.pts.push(p)
        out.push({ inverted: current.inverted, d: `M${current.pts.join(' L')}` })
      }
      current = { inverted, pts: [p] }
    }
    else {
      current.pts.push(p)
    }
  }
  if (current) out.push({ inverted: current.inverted, d: `M${current.pts.join(' L')}` })
  return out
})

const source = computed(() => point(props.angle, R + 12))
const onCurve = computed(() => point(props.angle, radius(toDb(polarGain(props.pattern, props.angle)))))
</script>

<template>
  <svg
    class="polar"
    :viewBox="`0 0 ${SIZE} ${SIZE}`"
    role="img"
    :aria-label="title"
    :aria-describedby="descId"
  >
    <g class="grid" aria-hidden="true">
      <circle v-for="db in RINGS" :key="db" :cx="C" :cy="C" :r="radius(db)" />
      <line :x1="C" :y1="C - R" :x2="C" :y2="C + R" />
      <line :x1="C - R" :y1="C" :x2="C + R" :y2="C" />
      <text v-for="db in RINGS" :key="`t${db}`" class="ring-label" :x="C + 3" :y="C - radius(db) + 11">{{ db }} dB</text>
      <text class="dir" :x="C" :y="12" text-anchor="middle">{{ labels.front }}</text>
      <text class="dir" :x="C" :y="SIZE - 3" text-anchor="middle">{{ labels.back }}</text>
    </g>
    <g aria-hidden="true">
      <path
        v-for="(s, i) in segments"
        :key="i"
        :d="s.d"
        class="curve"
        :class="{ 'curve--inverted': s.inverted }"
      />
      <rect class="capsule" :x="C - 5" :y="C - 9" width="10" height="18" rx="5" />
      <line class="ray" :x1="C" :y1="C" :x2="source[0]" :y2="source[1]" />
      <circle class="hit" :cx="onCurve[0]" :cy="onCurve[1]" r="4" />
      <circle class="source" :cx="source[0]" :cy="source[1]" r="7" />
    </g>
  </svg>
</template>

<style scoped>
.polar {
  width: 100%;
  max-width: 22rem;
  height: auto;
  display: block;
  overflow: visible;
}

.grid circle,
.grid line {
  fill: none;
  stroke: var(--color-border-medium);
  stroke-width: 1;
}

.ring-label {
  fill: var(--color-text-tertiary);
  font-size: 11px;
}

.dir {
  fill: var(--color-text-secondary);
  font-family: var(--font-family-heading);
  font-size: 12px;
  letter-spacing: 0.1em;
  text-transform: uppercase;
}

.curve {
  fill: none;
  stroke: var(--color-primary);
  stroke-width: 3;
  stroke-linejoin: round;
}

/* The back lobe with opposite polarity: dashed and in another colour, so it is not told by colour alone */
.curve--inverted {
  stroke: var(--color-warning);
  stroke-dasharray: 6 4;
}

.capsule {
  fill: var(--color-surface-raised);
  stroke: var(--color-text);
  stroke-width: 1.5;
}

.ray {
  stroke: var(--color-text-tertiary);
  stroke-width: 1;
  stroke-dasharray: 2 3;
}

.hit {
  fill: var(--color-text);
}

.source {
  fill: var(--color-background);
  stroke: var(--color-text);
  stroke-width: 2.5;
}
</style>
