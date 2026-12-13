<script setup lang="ts">
const SITE = 'https://mikrofonskolen.allanasp.dk'
const REPO = 'https://github.com/allanasp/mikrofonskolen'

const { t, tm, rt, locale } = useI18n()
const switchLocalePath = useSwitchLocalePath()
const other = computed(() => (locale.value === 'da' ? 'en' : 'da'))

/* ---------- SEO: one head per language ---------- */

const pageUrl = computed(() => (locale.value === 'da' ? SITE : `${SITE}/en`))
const i18nHead = useLocaleHead({ dir: false, lang: true, seo: true })

useHead(() => ({
  htmlAttrs: { lang: i18nHead.value.htmlAttrs?.lang },
  link: [
    /* hreflang alternates from the i18n module; canonical is set here so it is always the full address */
    ...(i18nHead.value.link ?? []).filter(l => l.rel !== 'canonical'),
    { rel: 'canonical', href: pageUrl.value },
  ],
  meta: [...(i18nHead.value.meta ?? [])],
  script: [{
    type: 'application/ld+json',
    innerHTML: JSON.stringify({
      '@context': 'https://schema.org',
      '@type': 'LearningResource',
      'name': t('meta.learningName'),
      'description': t('meta.description'),
      'url': pageUrl.value,
      'inLanguage': locale.value === 'da' ? 'da-DK' : 'en-GB',
      'learningResourceType': ['Interactive resource', 'Simulation'],
      'educationalLevel': 'Beginner',
      'interactivityType': 'active',
      'isAccessibleForFree': true,
      'teaches': (tm('meta.about') as unknown[]).map(x => rt(x as Parameters<typeof rt>[0])),
      'author': { '@type': 'Person', 'name': 'Allan Asp', 'url': 'https://www.allanasp.dk' },
      'license': 'https://opensource.org/licenses/MIT',
      'isBasedOn': REPO,
    }),
  }],
}))

/* [MANGLER] Open Graph image: none made yet */
useSeoMeta({
  title: () => t('meta.title'),
  description: () => t('meta.description'),
  ogTitle: () => t('meta.title'),
  ogDescription: () => t('meta.description'),
  ogType: 'website',
  ogUrl: () => pageUrl.value,
  ogSiteName: 'Mikrofonskolen',
  twitterCard: 'summary',
  twitterTitle: () => t('meta.title'),
  twitterDescription: () => t('meta.description'),
})
</script>

<template>
  <div class="page">
    <GTSkipLink href="#mikrofon">{{ t('page.skip') }}</GTSkipLink>

    <header class="head">
      <div class="topline">
        <p class="kicker">{{ t('page.kicker') }}</p>
        <NuxtLink class="lang" :to="switchLocalePath(other)" :hreflang="other" :lang="other" :aria-label="t('page.langSwitchLabel')">
          {{ t('page.langSwitch') }}
        </NuxtLink>
      </div>
      <h1 class="title">Mikrofonskolen</h1>
      <p class="lead">{{ t('page.lead') }}</p>
    </header>

    <main id="mikrofon" tabindex="-1">
      <ClientOnly>
        <MikrofonLab />
        <template #fallback>
          <p class="fallback">{{ t('page.loading') }}</p>
        </template>
      </ClientOnly>
    </main>

    <footer class="foot">
      <section class="issues" aria-labelledby="issues-title">
        <h2 id="issues-title" class="h3">{{ t('page.foot.issuesTitle') }}</h2>
        <p>{{ t('page.foot.issuesLead') }}</p>
        <ul class="issue-links">
          <li><a :href="`${REPO}/issues/new`" rel="noopener" target="_blank">{{ t('page.foot.bug') }}</a></li>
          <li><a :href="`${REPO}/issues/new`" rel="noopener" target="_blank">{{ t('page.foot.feature') }}</a></li>
          <li><a :href="REPO" rel="noopener" target="_blank">{{ t('page.foot.source') }}</a></li>
        </ul>
      </section>
      <p>{{ t('page.foot.sound') }}</p>
      <p>{{ t('page.foot.lab') }}</p>
    </footer>
  </div>
</template>

<style scoped>
.page {
  max-width: 1400px;
  margin: 0 auto;
  padding: var(--space-xl) var(--space-lg) var(--space-3xl);
  display: flex;
  flex-direction: column;
  gap: var(--space-2xl);
}

.head {
  display: flex;
  flex-direction: column;
  gap: var(--space-sm);
  max-width: 52rem;
}

.topline {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: var(--space-md);
}

.kicker {
  margin: 0;
  font-family: var(--font-family-heading);
  letter-spacing: 0.14em;
  color: var(--color-text-tertiary);
}

.lang {
  font-family: var(--font-family-heading);
  letter-spacing: 0.12em;
  color: var(--color-text);
  text-decoration: underline;
  text-underline-offset: 0.2em;
}

.title {
  margin: 0;
  font-family: var(--font-family-heading);
  font-weight: var(--font-weight-normal);
  font-size: clamp(3rem, 9vw, 6.5rem);
  line-height: 0.9;
}

.lead {
  margin: 0;
  font-size: var(--font-size-lg);
  line-height: var(--line-height-relaxed);
  color: var(--color-text-secondary);
}

main:focus {
  outline: none;
}

.fallback {
  color: var(--color-text-tertiary);
}

.foot {
  border-top: 1px solid var(--color-border-light);
  padding-top: var(--space-lg);
  color: var(--color-text-tertiary);
  font-size: var(--font-size-sm);
  line-height: var(--line-height-relaxed);
}

.h3 {
  margin: 0;
  font-family: var(--font-family-heading);
  font-weight: var(--font-weight-normal);
  font-size: var(--font-size-xl);
  color: var(--color-text);
}

.issue-links {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-md);
  padding: 0;
  list-style: none;
}

.issue-links a {
  color: var(--color-text);
}
</style>
