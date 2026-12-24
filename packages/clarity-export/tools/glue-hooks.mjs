// Node hooks for running a scene's own modules outside a browser: the packages are the repository's sources,
// and a picture imported as a module is only its name. For a scene that is played (trace-play.mjs) CLARITY_PLAY says
// more: which packages stand in (`stand`: the audio that writes down what it is asked, the frame loop the trace
// drives) and, for a component lifted out of its .clarity file into another folder, the folder its own imports are
// in (`dirs`: the lifted file's URL → its source folder's URL).
const ROOT = 'file://' + (process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/';
const MAP = { '@clarity-js/audio': 'packages/clarity-audio/src/index.js', '@clarity-js/gl': 'packages/clarity-gl/src/index.js' };
const PLAY = process.env.CLARITY_PLAY ? JSON.parse(process.env.CLARITY_PLAY) : null;
export async function resolve(specifier, context, next) {
  if (PLAY?.stand?.[specifier]) return { url: PLAY.stand[specifier], shortCircuit: true };
  if (MAP[specifier]) return { url: ROOT + MAP[specifier], shortCircuit: true };
  const sub = /^@ozsarman\/clarityjs\/(.+)$/.exec(specifier);
  if (sub) return { url: ROOT + 'src/' + sub[1] + '.js', shortCircuit: true };
  if (/\.(webp|png|jpe?g)(\?.*)?$/.test(specifier)) return { url: 'data:text/javascript,export default ' + JSON.stringify(specifier), shortCircuit: true };
  const dir = PLAY?.dirs?.[context.parentURL];
  if (dir && /^\.\.?\//.test(specifier)) return { url: new URL(specifier, dir).href, shortCircuit: true };
  return next(specifier, context);
}
