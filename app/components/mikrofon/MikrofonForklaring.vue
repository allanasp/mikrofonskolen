<script setup lang="ts">
/* The explanations next to the lesson. The "Right now" lines follow the settings */
import type { MicSettings, MicState } from '~/mikrofon/model'
import { MIC_ORDER, randomEnergyEfficiency, toDb } from '~/mikrofon/model'
import { REFERENCES } from '~/mikrofon/references'

const props = defineProps<{
  settings: MicSettings
  state: MicState
  proximity: number
}>()

const { t, tm, rt, locale } = useI18n()

const fmt = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1 }))
const signed = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1, signDisplay: 'exceptZero' }))

function db(x: number): string {
  if (!Number.isFinite(x) || x < -60) return '−∞'
  return signed.value.format(Math.round(x * 10) / 10).replace('-', '−')
}

const isOmni = computed(() => props.settings.pattern === 'omni')
const patternName = computed(() => t(`lesson.patterns.${props.settings.pattern}`).toLowerCase())

const proximityNow = computed(() => t('lesson.explain.proximity.now', {
  db: db(props.proximity),
  hz: fmt.value.format(Math.round(props.state.proximityCorner)),
}))

const directionNow = computed(() => {
  const ree = randomEnergyEfficiency(props.settings.pattern)
  return t('lesson.explain.direction.now', {
    pattern: patternName.value,
    room: db(10 * Math.log10(ree)),
    factor: fmt.value.format(Math.round(Math.sqrt(1 / ree) * 10) / 10),
    cd: fmt.value.format(Math.round(props.state.criticalDistance * 100)),
  })
})

const angleNow = computed(() => t('lesson.explain.direction.angleNow', {
  angle: props.settings.angle,
  db: db(toDb(props.state.polar)),
}))

const typesNow = computed(() => t('lesson.explain.types.now', {
  mic: t(`lesson.mics.${props.settings.mic}`).toLowerCase(),
  level: db(props.state.micLevelDbu),
  gain: fmt.value.format(Math.round(props.state.preampGainDb)),
  snr: fmt.value.format(Math.round(props.state.snrDb)),
}))

const uid = useId()

const simplified = computed(() => (tm('lesson.explain.simplified.items') as unknown[]).map(x => rt(x as Parameters<typeof rt>[0])))
</script>

<template>
  <section class="explain" :aria-labelledby="`${uid}-explain`">
    <h2 :id="`${uid}-explain`" class="h2">{{ t('lesson.explain.title') }}</h2>

    <div class="cards">
      <article class="card">
        <h3 class="h3">{{ t('lesson.explain.proximity.title') }}</h3>
        <p>{{ t('lesson.explain.proximity.body') }}</p>
        <p class="now">{{ isOmni ? t('lesson.explain.proximity.omni') : proximityNow }}</p>
        <p>{{ t('lesson.explain.proximity.use') }}</p>
      </article>

      <article class="card">
        <h3 class="h3">{{ t('lesson.explain.direction.title') }}</h3>
        <p>{{ t('lesson.explain.direction.body') }}</p>
        <p class="now">{{ angleNow }}</p>
        <p>{{ t('lesson.explain.direction.room') }}</p>
        <p class="now">{{ directionNow }}</p>
      </article>

      <article class="card">
        <h3 class="h3">{{ t('lesson.explain.types.title') }}</h3>
        <p v-for="m in MIC_ORDER" :key="m" :class="{ current: m === settings.mic }">{{ t(`lesson.explain.types.${m}`) }}</p>
        <p class="now">{{ typesNow }}</p>
        <p>{{ t('lesson.explain.types.try') }}</p>
      </article>
    </div>

    <GTDetails :summary="t('lesson.explain.simplified.title')">
      <ul class="list">
        <li v-for="(item, i) in simplified" :key="i">{{ item }}</li>
      </ul>
    </GTDetails>

    <GTDetails :summary="t('lesson.explain.sources.title')">
      <p class="intro">{{ t('lesson.explain.sources.intro') }}</p>
      <ol class="list">
        <li v-for="source in REFERENCES" :key="source.id">
          <a :href="source.url" class="cite" rel="noopener">{{ source.citation }}</a>
          <span class="use">{{ t(`lesson.explain.sources.uses.${source.id}`) }}</span>
        </li>
      </ol>
    </GTDetails>
  </section>
</template>

<style scoped>
.explain {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
}

.h2 {
  margin: 0;
  font-family: var(--font-family-heading);
  font-weight: var(--font-weight-normal);
  font-size: var(--font-size-4xl);
  line-height: var(--line-height-none);
}

.h3 {
  margin: 0;
  font-family: var(--font-family-heading);
  font-weight: var(--font-weight-normal);
  font-size: var(--font-size-2xl);
  letter-spacing: 0.04em;
  color: var(--color-text);
}

.cards {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 22rem), 1fr));
  gap: var(--space-lg);
}

.card {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
  padding: var(--space-lg);
  border: 1px solid var(--color-border-light);
  background: var(--color-background-alt);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.card p {
  margin: 0;
}

/* The line that follows the settings: a bar on the left, not only a colour */
.now {
  padding-left: var(--space-md);
  border-left: 3px solid var(--color-primary);
  color: var(--color-text);
}

.current {
  color: var(--color-text);
}

.list {
  margin: 0;
  padding-left: var(--space-lg);
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.intro {
  margin: 0 0 var(--space-md);
  color: var(--color-text-secondary);
}

/* Each source: the citation as a link, and below it what it is used for */
.cite {
  display: block;
  color: var(--color-primary);
  overflow-wrap: anywhere;
}

.use {
  display: block;
}
</style>
