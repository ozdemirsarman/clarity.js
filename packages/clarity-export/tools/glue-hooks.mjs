// Node hooks for running a scene's own modules outside a browser: the packages are the repository's sources,
// and a picture imported as a module is only its name.
const ROOT = 'file://' + (process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/';
const MAP = { '@clarity-js/audio': 'packages/clarity-audio/src/index.js', '@clarity-js/gl': 'packages/clarity-gl/src/index.js' };
export async function resolve(specifier, context, next) {
  if (MAP[specifier]) return { url: ROOT + MAP[specifier], shortCircuit: true };
  const sub = /^@ozsarman\/clarityjs\/(.+)$/.exec(specifier);
  if (sub) return { url: ROOT + 'src/' + sub[1] + '.js', shortCircuit: true };
  if (/\.(webp|png|jpe?g)(\?.*)?$/.test(specifier)) return { url: 'data:text/javascript,export default ' + JSON.stringify(specifier), shortCircuit: true };
  return next(specifier, context);
}
