# Mikrofonskolen

Teaching tool for microphones: type, polar pattern, distance and angle, heard live with Web Audio. A Lab project on allanasp.dk. Sibling of Signalvej and Patchbay.

## Stack
- Nuxt 4, prerendered (`ssr: true`, routes `/` and `/en`), built static with `nuxt generate`
- Grundtone (`@grundtone/nuxt`, components prefixed `GT`) for UI and tokens; only Grundtone tokens in styles
- `@grundtone/vue`'s Checkbox.css and RadioGroup.css are added in `nuxt.config.ts`, because GTRadioGroup's styles are not in the design system CSS
- Bun as package manager

## Structure
- `app/mikrofon/model.ts`: pure maths (patterns, proximity filter, tone filters, levels and noise). Drives sound, diagrams and text
- `app/mikrofon/sources.ts`: the synthesised sources and room impulse
- `app/mikrofon/engine.ts`: the Web Audio graph, crossfades to a new filter path on every change
- `app/components/mikrofon/`: `MikrofonLab` (the whole lesson), `MikrofonPolar`, `MikrofonResponse`, `MikrofonForklaring`
- Texts: `i18n/locales/lesson.*.json` for the lesson, `da.json`/`en.json` for the page

## Conventions
- Visible copy is Danish first, no dashes as pause marks
- Scoped SFC styles use `/* */` comments. No `any`, no `withDefaults`
- WCAG 2.2 AA: sound never starts by itself, everything works by keyboard, diagrams have a text alternative, nothing is told by colour alone
- Only write audio facts we are sure of; mark doubt with `[MANGLER]`; say where the simulation simplifies
