import { createTheme } from '@grundtone/core'

/* Same night, ink and one blue as the other Lab projects. Always dark, so light gets the same tokens */
const labTokens = {
  typography: {
    fontFamily: {
      base: '\'Alata\', system-ui, sans-serif',
      heading: '\'Staatliches\', sans-serif',
      mono: '\'Alata\', system-ui, sans-serif',
    },
  },
  radius: {
    none: '0', xs: '0', sm: '0', md: '0', lg: '0',
    xl: '0', '2xl': '0', '3xl': '0', full: '9999px',
  },
  colors: {
    primary: '#6b99ff',
    primaryLight: '#93b5ff',
    primaryDark: '#4a78e0',
    onPrimary: '#0a0a09',
    secondary: '#c9c3b4',
    secondaryLight: '#f2ede0',
    secondaryDark: '#9a9486',
    warning: '#e8c547',
    background: '#0a0a09',
    backgroundAlt: '#121210',
    surface: '#141412',
    surfaceAlt: '#1b1b18',
    surfaceRaised: '#20201d',
    text: '#f2ede0',
    textSecondary: '#c9c3b4',
    textTertiary: '#9a9486',
    borderLight: '#24241f',
    borderMedium: '#3a3a33',
    focus: '#6b99ff',
    focusRing: 'rgba(107, 153, 255, 0.35)',
  },
}

const labTheme = createTheme({ light: labTokens, dark: labTokens })

/* The page's own address. Used for canonical, hreflang, og:url and the sitemap. [MANGLER] subdomain not yet created */
const siteUrl = 'https://mikrofonskolen.allanasp.dk'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },
  /*
   * Rendered at build time, so each language gets its own title, description and text in the HTML.
   * The interactive lesson sits in <ClientOnly>, because sound and Grundtone's generated ids belong to the browser.
   */
  ssr: true,
  nitro: { prerender: { routes: ['/', '/en'] } },

  modules: ['@grundtone/nuxt', '@nuxtjs/i18n', '@nuxt/eslint'],

  i18n: {
    baseUrl: siteUrl,
    defaultLocale: 'da',
    strategy: 'prefix_except_default',
    locales: [
      { code: 'da', language: 'da-DK', name: 'Dansk', files: ['da.json', 'lesson.da.json'] },
      { code: 'en', language: 'en-GB', name: 'English', files: ['en.json', 'lesson.en.json'] },
    ],
    detectBrowserLanguage: false,
  },

  grundtone: {
    /* Spread into plain objects to match the module's option type */
    theme: { light: { ...labTheme.light }, dark: { ...labTheme.dark } },
  },

  css: [
    '@grundtone/design-system/dist/index.css',
    /* GTRadioGroup's styles (the choice rows live in the checkbox file) ship with @grundtone/vue, not with the design system */
    '~~/node_modules/@grundtone/vue/dist/atoms/Checkbox/Checkbox.css',
    '~~/node_modules/@grundtone/vue/dist/molecules/RadioGroup/RadioGroup.css',
    '@fontsource/alata/400.css',
    '@fontsource/staatliches/400.css',
    '~/assets/css/main.css',
  ],

  app: {
    head: {
      /* Title, description, canonical, hreflang and Open Graph are set per language in the page */
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        { name: 'theme-color', content: '#0a0a09' },
        { name: 'color-scheme', content: 'dark' },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/favicon.svg' }],
    },
  },

  eslint: {
    config: { stylistic: false },
  },
})
