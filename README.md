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
- Følsomhed (dynamisk 1,85 mV/Pa som Shure SM58, kondensator 28 mV/Pa som Neumann U 87 Ai i nyre, bånd 4,5 mV/Pa som Royer R-121), kondensatorens egenstøj (12 dB-A som U 87 Ai) og preampens støj (−128 dBu) giver gain og støjafstand. Suset i lyden følger støjafstanden.
- Alt ligger i `app/mikrofon/model.ts` og er rene funktioner uden Web Audio.

## Hvor simulationen forenkler

- Kilden regnes som et punkt. Virkelige kilder er større, så nærhedseffekten tæt på er ofte mindre. Løftet er sat til højst 16 dB, selvom et ottetal kan give over 20 dB ved 100 Hz på 5 cm (Inglis 2021).
- Følsomhed og egenstøj er databladsværdier for kendte modeller, men frekvensgangen er en skitse af hver type. Kondensatorens lille løft i toppen er en antagelse; Neumann kalder U 87 Ai flad på aksen.
- Polarmønsteret er det samme ved alle frekvenser, bortset fra et enkelt toptab fra siden.
- Rummet er en jævn efterklang på cirka 0,6 s uden tidlige refleksioner.
- Kildeniveauerne 30 cm væk er antagelser: stemme 80 dB SPL (svarer til kraftig tale hos DPA), trommer 105 dB SPL (lidt over en lilletrommes gennemsnit hos Skålevik), guitar 80 dB SPL [MANGLER kilde].
- Transienter vises kun gennem frekvensgangen. Membranens masse og overstyring er ikke med.
- Vinklen er i ét plan.

## Kilder

Formlerne og tallene bygger på disse kilder. Listen vises også på siden under Kilder og ligger i `app/mikrofon/references.ts`.

1. [Hugh Robjohns, "Q. What mic polar pattern is best for recording speech?", Sound On Sound, May 2021](https://www.soundonsound.com/sound-advice/q-what-mic-polar-pattern-best-recording-speech). Polarmønstrenes formel, supernyre 0,37 + 0,63 og nul ved 126 grader, retningsindeks.
2. [Robert C. Maher, "EE417: Microphone Characteristic Summary", Montana State University, 2008](https://fdn.montana.edu/rmaher/ee417_fl08/MIC%20HANDOUT.pdf). Andel af rumlyd (1/3 for nyre og ottetal) og afstandsfaktor 1,7.
3. [Gino Sigismondi, "Introduction to Recording and Sound Reinforcement", Shure, 2008](https://www.shure.com/damfiles/default/global/documents/publications/en/performance-production/us_pro_al1568_recordingsound.pdf-e34f397187ade9accae4834d9a22b716.pdf). Vinklen med bedst dæmpning: 180 grader for nyre og 126 grader for supernyre.
4. [Sam Inglis, "Proximity Effect", Sound On Sound, November 2021](https://www.soundonsound.com/techniques/proximity-effect). Nærhedseffekten stiger 6 dB pr. oktav, over 20 dB ved 100 Hz på 5 cm for ottetal, cirka det halve for nyre.
5. [Shure, "SM58 user guide" (specifications)](https://www.fullcompass.com/common/files/1626-ShureSM58SpecsSheet.pdf). Følsomhed for dynamisk mikrofon: 1,85 mV/Pa.
6. [Neumann, "U 87 Ai" (product page and specifications)](https://www.neumann.com/en-en/products/microphones/u-87-ai/). Følsomhed og egenstøj for kondensator: 28 mV/Pa og 12 dB-A i nyre. Neumann beskriver frekvensgangen som flad på aksen.
7. [Neumann, "Difference between large and small diaphragm microphones"](https://www.neumann.com/en-de/knowledge-base/neumann-im-homestudio/homestudio-academy/difference-between-large-and-small-diaphragm-microphones). En stor membran bliver smallere i toppen fra cirka 8 kHz, så lyd fra siden mister diskant.
8. [Royer Labs, "R-121" (specifications)](https://www.royerlabs.com/r-121/). Følsomhed for bånd: 4,5 mV/Pa, og frekvensgang 30 Hz til 15 kHz ±3 dB.
9. [RME, "Fireface UFX III" (technical specifications)](https://rme-audio.de/fireface-ufx-3.html). Preampens egenstøj: −129,8 dBu. Simulationen bruger −128 dBu.
10. [Eberhard Sengpiel, sengpielaudio.com, calculators for sound level and dB to volt](https://sengpielaudio.com/calculator-soundlevel.htm). 94 dB SPL er 1 Pa, 0 dBu er 0,775 V, og +4 dBu er studieniveau.
11. [DPA Microphones, Mic University, "Facts about speech intelligibility"](https://www.dpamicrophones.com/mic-university/facts-about-speech-intelligibility). Tale 25 cm væk: 70 dB normal, 82 dB kraftig.
12. [Magne Skålevik, Forum Acusticum 2023 (sound power of a snare drum), doi:10.61782/fa.2023.0125](https://doi.org/10.61782/fa.2023.0125). En lilletrommes lydeffekt, som giver cirka 100 dB(A) 30 cm væk.
13. [Robert C. Maher, EELE 217 lecture 12a (room acoustics, critical distance), Montana State University](https://www.montana.edu/rmaher/eele217_fl19/lectures/lecture_12a.html). Kritisk afstand ud fra rummets absorption. Værdien 1 m er et valg for et mellemstort rum.
14. [Kevin Karplus and Alex Strong, "Digital Synthesis of Plucked-String and Drum Timbres", Computer Music Journal 7(2), 1983, doi:10.2307/3680062](https://doi.org/10.2307/3680062). Algoritmen bag guitarens strenge.
15. [Gordon E. Peterson and Harold L. Barney, "Control Methods Used in a Study of the Vowels", JASA 24(2), 175–184, 1952, doi:10.1121/1.1906875](https://doi.org/10.1121/1.1906875). Formanterne for vokalerne a og o (730, 1090, 2440 Hz og 570, 840, 2410 Hz).
16. [Robert Bristow-Johnson, ed. Raymond Toy, "Audio EQ Cookbook", W3C Working Group Note, 2021](https://www.w3.org/TR/audio-eq-cookbook/). Filtrene til nærhedseffekt og klang, lavet med bilineær transformation.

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
