// serpentine/species.js — the eight snakes in the knot.
//
// Sizes are scene units (the nest is ~3.4 units across). `pattern` picks the GLSL pattern
// function in snake.js; `keel` raises a ridge on every scale (vipers, rat snakes);
// `iridescence` turns on thin-film interference — the oily rainbow of sunbeam snakes and
// rainbow boas, which a plain clearcoat cannot fake.

export const SPECIES = [
  {
    id: 'python', pattern: 0, length: 6.0, radius: 0.165, speed: 0.15,
    rough: 0.36, coat: 0.55, keel: 0.0, iridescence: 0.0, headLen: 2.9, pupil: 'slit',
    iris: '#c9a24a', tongue: '#e0879a', belly: '#f4ead2',
    en: { name: 'Albino Burmese python', fact: 'No melanin: the golden network is what the pattern looks like without black.' },
    latin: 'Python bivittatus',
  },
  {
    id: 'milk', pattern: 1, length: 3.9, radius: 0.092, speed: 0.24,
    rough: 0.24, coat: 0.8, keel: 0.0, iridescence: 0.0, headLen: 2.4, pupil: 'round',
    iris: '#8a4a2a', tongue: '#d8343c', belly: '#e9d9c0',
    en: { name: 'Honduran milk snake', fact: 'Harmless, but dressed in the red–black–yellow of a coral snake.' },
    latin: 'Lampropeltis triangulum hondurensis',
  },
  {
    id: 'gtp', pattern: 2, length: 4.3, radius: 0.108, speed: 0.17,
    rough: 0.2, coat: 1.0, keel: 0.0, iridescence: 0.0, headLen: 2.8, pupil: 'slit',
    iris: '#c9c58a', tongue: '#2b2f3a', belly: '#e8e46a',
    en: { name: 'Green tree python', fact: 'Born yellow or red; turns emerald in its first year.' },
    latin: 'Morelia viridis',
  },
  {
    id: 'rainbow', pattern: 3, length: 4.6, radius: 0.118, speed: 0.19,
    rough: 0.18, coat: 1.0, keel: 0.0, iridescence: 0.75, headLen: 2.6, pupil: 'slit',
    iris: '#b0773e', tongue: '#2a2020', belly: '#e6c29a',
    en: { name: 'Brazilian rainbow boa', fact: 'Microscopic ridges on each scale split light into a rainbow.' },
    latin: 'Epicrates cenchria',
  },
  {
    id: 'sunbeam', pattern: 4, length: 3.5, radius: 0.09, speed: 0.22,
    rough: 0.08, coat: 1.0, keel: 0.0, iridescence: 1.0, headLen: 2.2, pupil: 'round',
    iris: '#3a3330', tongue: '#151416', belly: '#b8b4ac',
    en: { name: 'Sunbeam snake', fact: 'Nearly black — until light hits it and every scale turns into an oil slick.' },
    latin: 'Xenopeltis unicolor',
  },
  {
    id: 'gaboon', pattern: 5, length: 3.3, radius: 0.158, speed: 0.1,
    rough: 0.72, coat: 0.0, keel: 0.85, iridescence: 0.0, headLen: 3.4, pupil: 'slit',
    iris: '#c8b07a', tongue: '#1c1a1c', belly: '#d8cbb0',
    en: { name: 'Gaboon viper', fact: 'Its geometric pattern vanishes completely in leaf litter.' },
    latin: 'Bitis gabonica',
  },
  {
    id: 'bluecoral', pattern: 6, length: 3.7, radius: 0.07, speed: 0.31,
    rough: 0.16, coat: 1.0, keel: 0.0, iridescence: 0.0, headLen: 2.0, pupil: 'round',
    iris: '#2a1c1a', tongue: '#e23a30', belly: '#f0c8b8',
    en: { name: 'Blue Malayan coral snake', fact: 'Electric-blue stripes, a red head and tail — and the longest venom glands of any snake.' },
    latin: 'Calliophis bivirgatus',
  },
  {
    id: 'mandarin', pattern: 7, length: 3.6, radius: 0.084, speed: 0.23,
    rough: 0.34, coat: 0.5, keel: 0.25, iridescence: 0.0, headLen: 2.3, pupil: 'round',
    iris: '#9a6a2a', tongue: '#20171a', belly: '#ece0b8',
    en: { name: 'Mandarin rat snake', fact: 'Yellow-hearted black diamonds on grey — like lacquerware.' },
    latin: 'Euprepiophis mandarinus',
  },
];

export const TEXT = {
  en: {
    title: 'Serpentine', tagline: 'Eight snakes, one living knot.',
    knot: 'The knot', knotSub: 'eight species', knotFact: 'Eight species in one heap, each crawling its own way through the others. Tap a snake to meet it — or pick it up.',
    hint: 'Drag a snake · tap to focus · pinch or scroll to zoom',
    hintTouch: 'Drag a snake · tap to focus · pinch to zoom',
    cinematic: 'Cinematic', free: 'Free', quality: 'Quality', high: 'High', low: 'Light',
    sound: 'Sound', photo: 'Save a photo', loading: 'Growing scales', species: 'Species', focus: 'Focus',
    about: 'Live physics: every snake follows its own head through the pile, over and under the others. The knot you first see was grown by the same simulation; from there on nothing is played back.',
  },
};
