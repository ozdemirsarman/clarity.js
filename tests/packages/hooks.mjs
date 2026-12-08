// Node resolve hooks for the packages' own tests: `@ozsarman/clarityjs/*` and `@clarity-js/*` are this
// repository's sources, as they are for an application that installs the packages.
const ROOT = new URL('../../', import.meta.url).href
const PACKAGES = {
  '@clarity-js/forms': 'packages/clarity-forms/index.js',
  '@clarity-js/i18n': 'packages/clarity-i18n/index.js',
  '@clarity-js/testing': 'packages/clarity-testing/index.js',
  '@clarity-js/ssr': 'packages/clarity-ssr/index.js',
  '@clarity-js/ai': 'packages/clarity-ai/index.js',
  '@clarity-js/secure': 'packages/clarity-secure/index.js',
  '@clarity-js/engine': 'packages/clarity-engine/src/index.js',
  '@clarity-js/backend': 'packages/clarity-backend/index.js',
  '@clarity-js/backend/wizudb': 'packages/clarity-backend/wizudb.js',
  '@clarity-js/backend/aipl': 'packages/clarity-backend/aipl.js',
}
export async function resolve(specifier, context, next) {
  if (PACKAGES[specifier]) return { url: ROOT + PACKAGES[specifier], shortCircuit: true }
  const eng = /^@clarity-js\/engine\/(view|node|editor)$/.exec(specifier)
  if (eng) return { url: ROOT + 'packages/clarity-engine/src/' + eng[1] + '.js', shortCircuit: true }
  const pkg = /^@clarity-js\/(forms|i18n|testing|ssr|ai|secure)\/(.+)$/.exec(specifier)
  if (pkg) return { url: ROOT + 'packages/clarity-' + pkg[1] + '/' + pkg[2] + (pkg[2].endsWith('.js') ? '' : '.js'), shortCircuit: true }
  if (specifier === '@ozsarman/clarityjs') return { url: ROOT + 'src/index.js', shortCircuit: true }
  const sub = /^@ozsarman\/clarityjs\/(.+)$/.exec(specifier)
  if (sub) return { url: ROOT + 'src/' + ({ test: 'clarity-test', vite: 'vite-plugin' }[sub[1]] ?? sub[1]) + '.js', shortCircuit: true }
  return next(specifier, context)
}
