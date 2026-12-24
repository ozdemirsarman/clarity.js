// Node hooks for running a scene's own modules outside a browser: the packages are the repository's sources,
// and a picture imported as a module is only its name. For a scene that is played (trace-play.mjs) CLARITY_PLAY says
// more: which packages stand in (`stand`: the audio that writes down what it is asked, the frame loop the trace
// drives) and, for a component lifted out of its .clarity file into another folder, the folder its own imports are
// in (`dirs`: the lifted file's URL → its source folder's URL); and `made`, the scene's own files (URL → the name the
// export calls the file by): in those, every function of the file's top level that ends by handing back an object
// ({root, update, dispose}: a function that makes things) also tells the play what it made and what it holds
// (globalThis.__clarityMade: the object, and a way to read every name of the function's own). That is how the play
// writes down what the per-frame code holds on to without the code that built it being carried (trace-play.mjs).
import { createRequire } from 'node:module';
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

const names = (p, out) => { if (!p) return; if (p.type === 'Identifier') out.push(p.name); else if (p.type === 'AssignmentPattern') names(p.left, out); else if (p.type === 'ArrayPattern') p.elements.forEach((e) => names(e, out)); else if (p.type === 'ObjectPattern') p.properties.forEach((q) => names(q.value ?? q.argument, out)); else if (p.type === 'RestElement') names(p.argument, out); };
/** The file's text with each making function's `return {…}` telling the play: the object, and the function's own names. */
export function tellMade(source, file) {
  const acorn = createRequire((process.env.CLARITY_REPO || '/home/claude/clarity-dev') + '/')('acorn');
  const ast = acorn.parse(source, { ecmaVersion: 'latest', sourceType: 'module' });
  const edits = [];
  for (const top of ast.body) {
    const d = top.type === 'ExportNamedDeclaration' ? top.declaration : top;
    const fns = d?.type === 'FunctionDeclaration' ? [[d.id.name, d]] : d?.type === 'VariableDeclaration' ? d.declarations.filter((v) => v.id.type === 'Identifier' && /^(ArrowFunctionExpression|FunctionExpression)$/.test(v.init?.type ?? '')).map((v) => [v.id.name, v.init]) : [];
    for (const [name, f] of fns) {
      if (f.body.type !== 'BlockStatement' || f.async || f.generator) continue;
      const last = f.body.body.at(-1);
      if (last?.type !== 'ReturnStatement' || last.argument?.type !== 'ObjectExpression') continue;
      const own = []; f.params.forEach((q) => names(q, own));
      for (const st of f.body.body) if (st.type === 'VariableDeclaration') st.declarations.forEach((v) => names(v.id, own));
      const held = [...new Set(own)].filter((x) => x !== 'arguments');
      edits.push([last.argument.start, `globalThis.__clarityMade(${JSON.stringify(file)},${JSON.stringify(name)},(`], [last.argument.end, `),()=>({${held.map((x) => `${JSON.stringify(x)}:${x}`).join(',')}}))`]);
    }
  }
  for (const [at, text] of edits.sort((a, b) => b[0] - a[0])) source = source.slice(0, at) + text + source.slice(at);
  return source;
}
export async function load(url, context, next) {
  const r = await next(url, context);
  const file = PLAY?.made?.[url];
  if (!file || r.format !== 'module' || r.source == null) return r;
  return { ...r, source: tellMade(r.source.toString(), file) };
}
