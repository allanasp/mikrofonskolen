# Mikrofonskolen

Et undervisningsværktøj om mikrofoner. Vælg en mikrofon, dens polarmønster og hvor den står i forhold til en stemme, en akustisk guitar eller et trommesæt, og hør forskellen live i browseren. Et Lab-projekt på allanasp.dk.

## Hvad kan den

- **Mikrofoner:** dynamisk, kondensator med stor membran og båndmikrofon. Hver type har sin egen klang, følsomhed og støj.
- **Polarmønstre:** kugle, nyre, supernyre og ottetal. Den dynamiske kan være kugle, nyre eller supernyre, kondensatoren alle fire, og båndmikrofonen er ottetal.
- **Afstand og vinkel:** 2 til 200 cm og 0 til 180 grader fra mikrofonens front, med skydere og hurtigknapper.
- **Lyd:** tryk på Start lyd. Lyden starter aldrig af sig selv. Alle ændringer høres med det samme. Hold niveauet (som at skrue på gain) kan slås fra, og man kan sammenligne med kilden uden mikrofon og rum.
- **Polardiagram** i dB med kilden tegnet ind. Bagsiden af et ottetal og en supernyre er stiplet, fordi den har modsat polaritet.
- **Frekvenskurve** for den direkte lyd, regnet med præcis de samme filtre som lyden. Den stiplede kurve er samme mikrofon langt væk på aksen.
- **Aflæsning:** dæmpning i kildens retning, nærhedseffekt ved 100 Hz, direkte lyd mod rum, gain på preampen og støjafstand.
- **Forklaringer** om nærhedseffekt, retningskarakteristik og forskellen på dynamisk, kondensator og bånd. Hver har en linje, der følger indstillingerne.
- **Hvor simulationen forenkler** står på siden og herunder.

## Sådan regnes der

- En førsteordens mikrofon er en blanding af en trykdel A og en trykforskelsdel B: g(θ) = A + B·cos θ. Kugle 1 + 0, nyre 0,5 + 0,5, supernyre 0,37 + 0,63, ottetal 0 + 1.
- Nærhedseffekten er trykforskelsdelens løft fra en punktkilde, 1 + 1/(jkr), lavet som et førsteordens filter (s + c/r)/(s + ωL) og bilineært transformeret til et IIR-filter. Løftet er sat til højst 16 dB.
- Den direkte lyd falder med 1/r. Rummet er et diffust felt, som mikrofonen hører med kvadratroden af sin random energy efficiency, A² + B²/3. For en kugle er direkte lyd og rum lige kraftige ved 1 m.
- Følsomhed (dynamisk og bånd 2 mV/Pa, kondensator 20 mV/Pa), kondensatorens egenstøj (10 dB SPL A) og preampens støj (−128 dBu) giver gain og støjafstand. Suset i lyden følger støjafstanden.
- Alt ligger i `app/mikrofon/model.ts` og er rene funktioner uden Web Audio.

## Hvor simulationen forenkler

- Kilden regnes som et punkt. Virkelige kilder er større, så nærhedseffekten tæt på er ofte mindre.
- Mikrofontyperne har typiske træk, ikke klangen fra en bestemt model. Tallene er eksempler, ikke databladsværdier.
- Polarmønsteret er det samme ved alle frekvenser, bortset fra et enkelt toptab fra siden.
- Rummet er en jævn efterklang på cirka 0,6 s uden tidlige refleksioner.
- Kildeniveauerne er antagelser: 80 dB SPL for stemme og guitar, 105 dB SPL for trommer, 30 cm væk.
- Transienter vises kun gennem frekvensgangen. Membranens masse og overstyring er ikke med.
- Vinklen er i ét plan.

## Lydkilder og licens

Der er ingen optagelser. Al lyd syntetiseres i browseren af koden i `app/mikrofon/sources.ts` og er dermed under samme MIT-licens som resten:

- **Stemme:** en savtakket tone (stemmebåndene) gennem tre formantfiltre for vokalerne a og o, med vibrato og lidt ånde.
- **Akustisk guitar:** Karplus-Strong-strenge, der slås an op og ned gennem E-dur og A-dur.
- **Trommer:** stortromme (faldende sinustone), lilletromme (tone og støj) og hi-hat (højpasfiltreret støj).
- **Rum:** et impulssvar af aftagende stereostøj, cirka 0,6 s efterklang.
- **Preampsus:** hvid støj.

Skrifterne Alata og Staatliches kommer fra Fontsource under SIL Open Font License.

## Til en senere Signalvej-skole

Selve lektionen er `<MikrofonLab />` i `app/components/mikrofon/` med logikken i `app/mikrofon/` og teksterne under `lesson.*` i `i18n/locales/lesson.da.json` og `lesson.en.json`. Den afhænger ikke af sidens layout (den bruger container queries) og kan flyttes som en mappe plus de to tekstfiler. Pak den ind i `<ClientOnly>`.

## Sprog, søgning og statistik

- Dansk på `/` og engelsk på `/en` med `@nuxtjs/i18n`. Begge sider prerendres med titel, beskrivelse, canonical, hreflang og JSON-LD (`LearningResource`).
- Matomo kører uden cookies og respekterer Do Not Track (`app/plugins/matomo.client.ts`), på samme site 3 som allanasp.dk med domænet foran sidetitlen, som Signalvej.
- [MANGLER] Subdomænet `mikrofonskolen.allanasp.dk` er ikke oprettet, og GitHub-repoet `allanasp/mikrofonskolen`, som linkene i bunden peger på, findes ikke endnu.
- [MANGLER] Open Graph-billede.

## Kom i gang

```bash
bun install
bun run dev
bun run lint
bun run typecheck
bun run generate
```

Nuxt 4, TypeScript og Grundtone (`@grundtone/nuxt`, komponenter med præfiks `GT`). Bygges statisk med `nuxt generate`.

## Licens

MIT
