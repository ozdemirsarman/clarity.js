// The rows every app shows: an id that only grows, and a three-word label.
const A = ['quiet', 'rusty', 'brave', 'hollow', 'gentle', 'crooked', 'shiny', 'frozen', 'silent', 'wild', 'tiny', 'golden', 'rapid', 'sleepy', 'bitter', 'humble', 'lucky', 'proud', 'rough', 'soft']
const C = ['amber', 'teal', 'crimson', 'ivory', 'olive', 'cobalt', 'coral', 'slate', 'mint', 'plum', 'rust', 'sand']
const N = ['lantern', 'harbor', 'kettle', 'meadow', 'anchor', 'feather', 'compass', 'garden', 'lighthouse', 'ferry', 'orchard', 'pebble', 'window', 'violin']
let nextId = 1
let seed = 1
const pick = (list) => { seed = (seed * 16807) % 2147483647; return list[seed % list.length] }

export function buildData(count) {
  const out = new Array(count)
  for (let i = 0; i < count; i++) out[i] = { id: nextId++, label: `${pick(A)} ${pick(C)} ${pick(N)}` }
  return out
}
