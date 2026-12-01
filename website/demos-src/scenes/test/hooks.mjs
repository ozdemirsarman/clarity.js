// Node resolve hooks for the scenes' tests: the packages are this repository's own sources (as in the build).
const ROOT = new URL('../../../../', import.meta.url).href
const MAP = {
  '@clarity-js/audio': 'packages/clarity-audio/src/index.js',
  '@clarity-js/gl': 'packages/clarity-gl/src/index.js',
}
export async function resolve(specifier, context, next) {
  if (MAP[specifier]) return { url: ROOT + MAP[specifier], shortCircuit: true }
  const sub = /^@ozsarman\/clarityjs\/(.+)$/.exec(specifier)
  if (sub) return { url: ROOT + 'src/' + sub[1] + '.js', shortCircuit: true }
  return next(specifier, context)
}
