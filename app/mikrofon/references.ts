/*
 * Sources behind the formulas and numbers in model.ts and sources.ts.
 * The citation stays in its original language. What each source supports is in the lesson texts
 * under lesson.sources.uses.<id>.
 */
export interface Reference {
  id: string
  citation: string
  url: string
}

export const REFERENCES: Reference[] = [
  {
    id: 'robjohns',
    citation: 'Hugh Robjohns, "Q. What mic polar pattern is best for recording speech?", Sound On Sound, May 2021',
    url: 'https://www.soundonsound.com/sound-advice/q-what-mic-polar-pattern-best-recording-speech',
  },
  {
    id: 'maher',
    citation: 'Robert C. Maher, "EE417: Microphone Characteristic Summary", Montana State University, 2008',
    url: 'https://fdn.montana.edu/rmaher/ee417_fl08/MIC%20HANDOUT.pdf',
  },
  {
    id: 'shure',
    citation: 'Gino Sigismondi, "Introduction to Recording and Sound Reinforcement", Shure, 2008',
    url: 'https://www.shure.com/damfiles/default/global/documents/publications/en/performance-production/us_pro_al1568_recordingsound.pdf-e34f397187ade9accae4834d9a22b716.pdf',
  },
  {
    id: 'inglis',
    citation: 'Sam Inglis, "Proximity Effect", Sound On Sound, November 2021',
    url: 'https://www.soundonsound.com/techniques/proximity-effect',
  },
  {
    id: 'sm58',
    citation: 'Shure, "SM58 user guide" (specifications)',
    url: 'https://www.fullcompass.com/common/files/1626-ShureSM58SpecsSheet.pdf',
  },
  {
    id: 'u87',
    citation: 'Neumann, "U 87 Ai" (product page and specifications)',
    url: 'https://www.neumann.com/en-en/products/microphones/u-87-ai/',
  },
  {
    id: 'neumannLdc',
    citation: 'Neumann, "Difference between large and small diaphragm microphones"',
    url: 'https://www.neumann.com/en-de/knowledge-base/neumann-im-homestudio/homestudio-academy/difference-between-large-and-small-diaphragm-microphones',
  },
  {
    id: 'r121',
    citation: 'Royer Labs, "R-121" (specifications)',
    url: 'https://www.royerlabs.com/r-121/',
  },
  {
    id: 'rme',
    citation: 'RME, "Fireface UFX III" (technical specifications)',
    url: 'https://rme-audio.de/fireface-ufx-3.html',
  },
  {
    id: 'sengpielSpl',
    citation: 'Eberhard Sengpiel, sengpielaudio.com, calculators for sound level and dB to volt',
    url: 'https://sengpielaudio.com/calculator-soundlevel.htm',
  },
  {
    id: 'dpaSpeech',
    citation: 'DPA Microphones, Mic University, "Facts about speech intelligibility"',
    url: 'https://www.dpamicrophones.com/mic-university/facts-about-speech-intelligibility',
  },
  {
    id: 'skalevik',
    citation: 'Magne Skålevik, Forum Acusticum 2023 (sound power of a snare drum), doi:10.61782/fa.2023.0125',
    url: 'https://doi.org/10.61782/fa.2023.0125',
  },
  {
    id: 'maherRoom',
    citation: 'Robert C. Maher, EELE 217 lecture 12a (room acoustics, critical distance), Montana State University',
    url: 'https://www.montana.edu/rmaher/eele217_fl19/lectures/lecture_12a.html',
  },
  {
    id: 'karplus',
    citation: 'Kevin Karplus and Alex Strong, "Digital Synthesis of Plucked-String and Drum Timbres", Computer Music Journal 7(2), 1983, doi:10.2307/3680062',
    url: 'https://doi.org/10.2307/3680062',
  },
  {
    id: 'peterson',
    citation: 'Gordon E. Peterson and Harold L. Barney, "Control Methods Used in a Study of the Vowels", JASA 24(2), 175–184, 1952, doi:10.1121/1.1906875',
    url: 'https://doi.org/10.1121/1.1906875',
  },
  {
    id: 'cookbook',
    citation: 'Robert Bristow-Johnson, ed. Raymond Toy, "Audio EQ Cookbook", W3C Working Group Note, 2021',
    url: 'https://www.w3.org/TR/audio-eq-cookbook/',
  },
]
