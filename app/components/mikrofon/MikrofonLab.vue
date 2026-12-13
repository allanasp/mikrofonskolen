<script setup lang="ts">
/**
 * Mikrofonskolen as one self-contained lesson. It needs only its own files in ~/mikrofon,
 * the `lesson.*` texts and Grundtone, so it can be moved into a Signalvej school unchanged.
 * Wrap it in <ClientOnly>: the sound and the generated ids belong to the browser.
 */
import type { MicSettings, MicType, Pattern, SourceId } from '~/mikrofon/model'
import type { PlayOptions } from '~/mikrofon/engine'
import { MICS, MIC_ORDER, PATTERN_ORDER, SOURCE_ORDER, directResponse, micState, polarGain, proximityLiftDb, toDb } from '~/mikrofon/model'
import { MicEngine } from '~/mikrofon/engine'

const { t, locale } = useI18n()

const DEFAULTS: MicSettings = { mic: 'condenser', pattern: 'cardioid', source: 'voice', distance: 30, angle: 0 }
const settings = reactive<MicSettings>({ ...DEFAULTS })
const options = reactive<PlayOptions>({ matchLevel: true, reference: false, volume: 0.6 })
const QUICK = [3, 10, 30, 100, 150]

const state = computed(() => micState(settings))

/* ---------- Controls ---------- */

type SliderValue = number | [number, number]
const single = (v: SliderValue): number => (typeof v === 'number' ? v : v[0])

const micModel = computed({
  get: () => settings.mic,
  set: (v: string) => {
    const mic = v as MicType
    settings.mic = mic
    if (!MICS[mic].patterns.includes(settings.pattern)) settings.pattern = MICS[mic].defaultPattern
  },
})
const patternModel = computed({
  get: () => settings.pattern,
  set: (v: string) => { settings.pattern = v as Pattern },
})
const sourceModel = computed({
  get: () => settings.source,
  set: (v: string) => { settings.source = v as SourceId },
})
const volumeModel = computed({
  get: () => Math.round(options.volume * 100),
  set: (v: SliderValue) => { options.volume = single(v) / 100 },
})
/* GTSlider's model is a number or a range; these are single */
const distanceModel = computed({
  get: () => settings.distance,
  set: (v: SliderValue) => { settings.distance = single(v) },
})
const angleModel = computed({
  get: () => settings.angle,
  set: (v: SliderValue) => { settings.angle = single(v) },
})

const micOptions = computed(() => MIC_ORDER.map(id => ({ value: id, label: t(`lesson.mics.${id}`), hint: t(`lesson.mics.${id}Hint`) })))
const patternOptions = computed(() => PATTERN_ORDER.map(id => ({
  value: id,
  label: t(`lesson.patterns.${id}`),
  disabled: !MICS[settings.mic].patterns.includes(id),
})))
const sourceOptions = computed(() => SOURCE_ORDER.map(id => ({ value: id, label: t(`lesson.sources.${id}`) })))

function reset() {
  Object.assign(settings, DEFAULTS)
  options.matchLevel = true
  options.reference = false
}

/* ---------- Sound ---------- */

const supported = ref(true)
const playing = ref(false)
const preparing = ref(false)
let engine: MicEngine | null = null

onMounted(() => {
  supported.value = typeof window.AudioContext === 'function'
})

async function toggle() {
  if (!supported.value) return
  if (playing.value) {
    playing.value = false
    await engine?.stop()
    return
  }
  engine ??= new MicEngine()
  preparing.value = true
  try {
    await engine.start({ ...settings }, { ...options })
    playing.value = true
  }
  finally {
    preparing.value = false
  }
}

watch([settings, options], () => {
  if (playing.value) engine?.update({ ...settings }, { ...options })
}, { deep: true })

onBeforeUnmount(() => {
  void engine?.close()
})

/* ---------- Numbers and text ---------- */

const n1 = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1, minimumFractionDigits: 0 }))
const signed = computed(() => new Intl.NumberFormat(locale.value, { maximumFractionDigits: 1, signDisplay: 'exceptZero' }))

function db(x: number): string {
  if (!Number.isFinite(x) || x < -60) return '−∞'
  return signed.value.format(Math.round(x * 10) / 10).replace('-', '−')
}

function whole(x: number): string {
  return n1.value.format(Math.round(x))
}

const FS = 48000
const proximity = computed(() => proximityLiftDb(settings, 100, FS))
const patternName = computed(() => t(`lesson.patterns.${settings.pattern}`))
const micName = computed(() => t(`lesson.mics.${settings.mic}`))

const rearText = computed(() => {
  if (settings.pattern === 'figure8') return t('lesson.polar.rearSame')
  if (state.value.rearDb < -60) return t('lesson.polar.rearNull')
  return t('lesson.polar.rearDb', { db: db(state.value.rearDb) })
})

const polarDesc = computed(() => {
  const base = t('lesson.polar.desc', {
    pattern: patternName.value,
    angle: settings.angle,
    db: db(toDb(polarGain(settings.pattern, settings.angle))),
    rear: rearText.value,
  })
  const nul = state.value.nullAngle
  return nul !== null && settings.pattern !== 'cardioid' ? base + t('lesson.polar.nullAt', { angle: whole(nul) }) : base
})

const responseDesc = computed(() => {
  const [low, mid, high] = directResponse(settings, [100, 1000, 10000], FS)
  return t('lesson.response.desc', { low: db(low ?? 0), mid: db(mid ?? 0), high: db(high ?? 0) })
})

/* A short sentence for screen readers, sent a moment after the last change */
const status = ref('')
let statusTimer = 0
watch(() => ({ ...settings }), (s) => {
  window.clearTimeout(statusTimer)
  statusTimer = window.setTimeout(() => {
    status.value = t('lesson.status', {
      mic: micName.value,
      pattern: patternName.value,
      source: t(`lesson.sources.${s.source}`),
      cm: s.distance,
      angle: s.angle,
      prox: db(proximity.value),
      ratio: db(state.value.directToRoomDb),
    })
  }, 700)
})

const uid = useId()
</script>

<template>
  <section class="mic-lab" :aria-labelledby="`${uid}-title`">
    <h2 :id="`${uid}-title`" class="sr-only">{{ t('lesson.title') }}</h2>

    <div class="play">
      <GTButton
        :variant="playing ? 'outlined' : 'primary'"
        size="lg"
        :aria-pressed="playing"
        :loading="preparing"
        :disabled="!supported"
        @click="toggle"
      >
        {{ preparing ? t('lesson.preparing') : playing ? t('lesson.stop') : t('lesson.start') }}
      </GTButton>
      <p class="note">{{ supported ? t('lesson.soundNote') : t('lesson.noAudio') }}</p>
    </div>

    <div class="layout">
      <div class="controls">
        <h3 class="h3">{{ t('lesson.controlsTitle') }}</h3>
        <GTRadioGroup v-model="sourceModel" :name="`${uid}-source`" :label="t('lesson.source')" :options="sourceOptions" />
        <GTRadioGroup v-model="micModel" :name="`${uid}-mic`" :label="t('lesson.mic')" :options="micOptions" />
        <GTRadioGroup
          v-model="patternModel"
          :name="`${uid}-pattern`"
          :label="t('lesson.pattern')"
          :help-text="t(`lesson.patternNote.${settings.mic}`)"
          :options="patternOptions"
        />

        <div class="sliders">
          <GTSlider v-model="distanceModel" :min="2" :max="200" :step="1" :label="t('lesson.distance')" show-value />
          <div class="quick" role="group" :aria-label="t('lesson.quick')">
            <GTButton
              v-for="cm in QUICK"
              :key="cm"
              size="sm"
              :variant="settings.distance === cm ? 'primary' : 'outlined'"
              :aria-pressed="settings.distance === cm"
              @click="settings.distance = cm"
            >
              {{ t('lesson.quickDistances', { cm }) }}
            </GTButton>
          </div>
          <GTSlider v-model="angleModel" :min="0" :max="180" :step="5" :label="t('lesson.angle')" show-value />
          <GTSlider v-model="volumeModel" :min="0" :max="100" :step="5" :label="t('lesson.volume')" show-value />
        </div>

        <GTToggle v-model="options.matchLevel" :label="t('lesson.matchLevel')" />
        <GTToggle v-model="options.reference" :label="t('lesson.reference')" />
        <p v-if="options.reference" class="note" role="status">{{ t('lesson.referenceOn') }}</p>
        <GTButton variant="unstyled" size="sm" class="reset" @click="reset">{{ t('lesson.reset') }}</GTButton>
      </div>

      <div class="views">
        <figure class="figure">
          <figcaption class="caption">{{ t('lesson.polar.title') }}</figcaption>
          <MikrofonPolar
            :pattern="settings.pattern"
            :angle="settings.angle"
            :title="t('lesson.polar.title')"
            :desc-id="`${uid}-polar`"
            :labels="{ front: t('lesson.polar.front'), back: t('lesson.polar.back'), source: t('lesson.polar.source') }"
          />
          <p :id="`${uid}-polar`" class="desc">{{ polarDesc }}</p>
          <p v-if="settings.pattern === 'figure8' || settings.pattern === 'supercardioid'" class="key">
            <span class="sym sym--inverted" aria-hidden="true" />{{ t('lesson.polar.inverted') }}
          </p>
        </figure>

        <figure class="figure">
          <figcaption class="caption">{{ t('lesson.response.title') }}</figcaption>
          <MikrofonResponse :settings="settings" :title="t('lesson.response.title')" :desc-id="`${uid}-resp`" />
          <p :id="`${uid}-resp`" class="desc">{{ responseDesc }}</p>
          <p class="key"><span class="sym sym--far" aria-hidden="true" />{{ t('lesson.response.far') }}</p>
        </figure>

        <section class="readouts" :aria-labelledby="`${uid}-read`">
          <h3 :id="`${uid}-read`" class="h3">{{ t('lesson.readouts.title') }}</h3>
          <dl>
            <div>
              <dt>{{ t('lesson.readouts.direction') }}</dt>
              <dd>{{ db(state.polarDb) }} dB</dd>
            </div>
            <div>
              <dt>{{ t('lesson.readouts.proximity') }}</dt>
              <dd>{{ db(proximity) }} dB</dd>
            </div>
            <div>
              <dt>{{ t('lesson.readouts.ratio') }}</dt>
              <dd>{{ db(state.directToRoomDb) }} dB</dd>
            </div>
            <div>
              <dt>{{ t('lesson.readouts.gain') }}</dt>
              <dd>
                {{ whole(options.matchLevel ? state.preampGainDb : micState({ ...settings, distance: 30, angle: 0 }).preampGainDb) }} dB
                <span v-if="!options.matchLevel" class="small">({{ t('lesson.readouts.fixedGain') }})</span>
              </dd>
            </div>
            <div>
              <dt>{{ t('lesson.readouts.snr') }}</dt>
              <dd>{{ whole(state.snrDb) }} dB</dd>
            </div>
          </dl>
        </section>
      </div>
    </div>

    <p class="sr-only" aria-live="polite">{{ status }}</p>

    <MikrofonForklaring :settings="settings" :state="state" :proximity="proximity" />
  </section>
</template>

<style scoped>
.mic-lab {
  display: flex;
  flex-direction: column;
  gap: var(--space-xl);
  container-type: inline-size;
}

.play {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-md);
}

.note {
  margin: 0;
  color: var(--color-text-tertiary);
  max-width: 40rem;
}

.layout {
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  gap: var(--space-xl);
}

@container (min-width: 60rem) {
  .layout {
    grid-template-columns: minmax(18rem, 26rem) minmax(0, 1fr);
  }
}

.controls {
  display: flex;
  flex-direction: column;
  gap: var(--space-lg);
  padding: var(--space-lg);
  border: 1px solid var(--color-border-light);
  background: var(--color-background-alt);
  min-width: 0;
}

.sliders {
  display: flex;
  flex-direction: column;
  gap: var(--space-md);
}

.quick {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-xs);
}

.reset {
  align-self: flex-start;
  text-decoration: underline;
}

.views {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 20rem), 1fr));
  gap: var(--space-lg);
  align-content: start;
  min-width: 0;
}

.figure {
  margin: 0;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  padding: var(--space-lg);
  border: 1px solid var(--color-border-light);
  background: var(--color-background-alt);
  min-width: 0;
}

.caption,
.h3 {
  margin: 0;
  font-family: var(--font-family-heading);
  font-weight: var(--font-weight-normal);
  font-size: var(--font-size-xl);
  letter-spacing: 0.06em;
  color: var(--color-text);
}

.desc {
  margin: 0;
  color: var(--color-text-secondary);
  line-height: var(--line-height-relaxed);
}

.key {
  margin: 0;
  display: flex;
  align-items: center;
  gap: var(--space-sm);
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.sym {
  display: inline-block;
  width: 1.5rem;
  height: 0;
}

.sym--inverted {
  border-top: 3px dashed var(--color-warning);
}

.sym--far {
  border-top: 2px dashed var(--color-text-tertiary);
}

.readouts {
  grid-column: 1 / -1;
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
}

.readouts dl {
  margin: 0;
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(min(100%, 9rem), 1fr));
  gap: var(--space-sm);
}

.readouts dl > div {
  padding: var(--space-md);
  border: 1px solid var(--color-border-light);
  background: var(--color-surface);
}

.readouts dt {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}

.readouts dd {
  margin: var(--space-xs) 0 0;
  font-size: var(--font-size-2xl);
  color: var(--color-text);
}

.small {
  font-size: var(--font-size-sm);
  color: var(--color-text-tertiary);
}
</style>
