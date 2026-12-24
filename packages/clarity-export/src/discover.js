/**
 * What a scene is, read from the scene itself (stage 2 of `clarity export godot`). What the pilot's run.sh knew about
 * Afterglow Skate by hand is found here from the source: which of its files are code and what each is called in
 * Godot, what to keep of each, the scene's name, title and colour, and its sound. The page's parts and states are
 * found by trying the page in Node (tools/discover-page.mjs), and which files are carried at all by asking js2gd
 * (godot.js: a file the kept code never reaches is not carried). Each thing found says where it came from.
 */
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { readThrough } from './wrapper.js';

export const pascal = (s) => String(s).replace(/(?:^|[^A-Za-z0-9]+)([A-Za-z0-9])/g, (_, c) => c.toUpperCase());
const own = (s) => s.startsWith('./') || s.startsWith('../');
const ASSET = /\.(webp|png|jpe?g|gif|svg|avif|mp3|ogg|wav|m4a|css|json|glsl|txt|woff2?)(\?.*)?$/i;
const AUDIO = '@clarity-js/audio';
const exists = (p) => { try { fs.accessSync(p); return true; } catch { return false; } };

/** The literal attributes of the first <Tag …> in a text (an attribute worked out with {…} is not a literal). */
export function tagAttributes(text, tag) {
  const at = text.search(new RegExp(`<${tag}[\\s>/]`));
  if (at < 0) return null;
  const attrs = {};
  let i = at + tag.length + 1, depth = 0, q = null, start = i;
  for (; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; continue; }
    if (c === '{') depth++; else if (c === '}') depth--;
    else if (c === '>' && depth === 0) break;
  }
  const head = text.slice(start, i);
  for (const m of head.matchAll(/([\w:-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) {
    const before = head.slice(0, m.index);
    if ((before.match(/\{/g)?.length ?? 0) === (before.match(/\}/g)?.length ?? 0)) attrs[m[1]] = m[3] ?? m[4];
  }
  return attrs;
}

/**
 * Read a scene: its folder (with Experience.clarity, the page) and every file the page reaches by import.
 * Returns what was found, with `from` (where each came from) and `notes`.
 */
export function discoverScene(sceneDir, { repo, page = 'Experience.clarity' } = {}) {
  const acorn = createRequire(repo + '/')('acorn');
  const from = {}, notes = [];
  const entry = path.join(sceneDir, page);
  if (!exists(entry)) throw new Error(`${sceneDir} has no ${page}: say the scene's folder`);
  // a page that only hands on to one component is read as that component, given what the page gives it (wrapper.js)
  const seen = readThrough(entry, { repo });
  const read = (f) => (f === entry && seen?.text ? seen.text : fs.readFileSync(f, 'utf8'));
  const relOf = (f) => path.relative(sceneDir, f).split(path.sep).join('/');
  if (seen?.why) notes.push(`${seen.why}: it is read as it stands`);
  for (const t of seen?.through ?? []) notes.push(`the page only draws <${t.tag}>: it is carried as ${relOf(t.file)}, given what the page gives it${t.given.length ? ` (${t.given.join(', ')})` : ''}`);

  // ── what reaches what ──
  const importsOf = (file) => {
    const text = read(file);
    let code = text;
    if (file.endsWith('.clarity')) { const head = /\bcomponent\s+\w+\s*\(/.exec(text); code = text.slice(0, head ? head.index : text.length).split('\n').filter((l) => /^\s*import[\s{'"]/.test(l)).join('\n'); }
    const ast = acorn.parse(code, { ecmaVersion: 'latest', sourceType: 'module' });
    // what it imports, and what it only hands on from another file (export {…} from, export * from): that reaches the file too
    return ast.body.filter((n) => n.type === 'ImportDeclaration' || ((n.type === 'ExportNamedDeclaration' || n.type === 'ExportAllDeclaration') && n.source)).map((n) => ({ source: n.source.value,
      names: n.type === 'ExportAllDeclaration' ? ['*'] : n.specifiers.map((s) => s.type === 'ImportDefaultSpecifier' ? 'default' : s.type === 'ImportNamespaceSpecifier' ? '*' : (s.imported ?? s.local).name) }));
  };
  const files = new Map();
  const visit = (file, kind) => {
    if (files.has(file)) return files.get(file);
    const node = { file, rel: path.relative(sceneDir, file).split(path.sep).join('/'), kind, imports: [], packages: [] };
    files.set(file, node);
    for (const im of importsOf(file)) {
      if (!own(im.source)) { node.packages.push(im.source); continue; }
      if (ASSET.test(im.source)) { node.packages.push(im.source); continue; }
      const abs = path.resolve(path.dirname(file), im.source);
      if (!exists(abs)) { notes.push(`${node.rel} imports ${im.source}, which is not there`); continue; }
      node.imports.push({ source: im.source, file: abs, names: im.names });
      visit(abs, abs.endsWith('.clarity') ? 'component' : 'module');
    }
    return node;
  };
  const top = visit(entry, 'page');
  if (seen?.text) { top.text = seen.text; top.through = seen.through.map((t) => ({ tag: t.tag, rel: relOf(t.file) })); }

  // ── names: the scene's folder, then each file's own ──
  const name = path.basename(sceneDir);
  const prefix = pascal(name);
  from.name = 'the scene\'s folder';
  for (const n of files.values()) {
    if (n.kind === 'module') n.plain = n.imports.length === 0 && n.packages.length === 0;   // stands alone: a script of functions
    if (n.kind !== 'module') {
      const text = read(n.file), head = /\bcomponent\s+(\w+)\s*\(([^)]*)\)/.exec(text);
      n.component = head?.[1] ?? path.basename(n.file, '.clarity');
      n.params = head?.[2].split(',').map((p) => p.trim()).filter(Boolean) ?? [];
      n.scene = tagAttributes(text, 'Scene');
    }
    const base = n.kind === 'page' ? 'Page' : pascal(path.basename(n.file).replace(/\.(clarity|m?js)$/, ''));
    n.class = n.plain ? null : prefix + base;
    n.out = (n.kind === 'page' ? 'page' : path.basename(n.file).replace(/\.(clarity|m?js)$/, '').toLowerCase()) + '_auto.gd';
  }
  // two files with one name (a sky.js here and one in another scene's folder): the other folder's name goes in front
  for (const n of files.values()) {
    const twins = [...files.values()].filter((m) => m !== n && m.out === n.out);
    if (!twins.length || path.dirname(n.file) === sceneDir) continue;
    const folder = path.basename(path.dirname(n.file));
    n.out = folder.toLowerCase() + '_' + n.out;
    if (n.class) n.class = prefix + pascal(folder) + n.class.slice(prefix.length);
    notes.push(`${n.rel} and ${twins[0].rel} have one name: ${n.rel} is ${n.class ?? n.out}`);
  }
  for (const n of files.values()) if (n.plain) n.res = `res://${name}/game/${n.out}`;

  // ── the scene: <Scene background=… label=…> in the component that draws it ──
  const drawn = [...files.values()].find((n) => n.scene);
  // the title: the page's own heading where it is written out (<h1>Breakwater<br/><em>Run</em></h1>), because a
  // <Scene label> says what the picture shows to someone who cannot see it and is often a sentence; where the two
  // agree, or the page has no heading that is only words, the label
  const label = drawn?.scene?.label ?? null, background = drawn?.scene?.background ?? null;
  const heading = [...read(entry).matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/g)].map((m) => m[1]).filter((inner) => !inner.includes('{'))
    .map((inner) => inner.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim()).find(Boolean) ?? null;
  const title = heading ?? label;
  from.title = heading && heading !== label ? `<h1> in ${top.rel}` : label ? `<Scene label> in ${drawn.rel}` : 'no <Scene label>: the folder\'s name';
  from.background = background ? `<Scene background> in ${drawn.rel}` : 'no <Scene background>: black';
  if (!drawn) notes.push('no <Scene> in the files the page reaches: nothing for the dump to draw');

  // ── the lens: <Scene effects={lens}> with lens = createLens({ … }) of plain numbers and words ──
  let lens = null;
  if (drawn) {
    const text = read(drawn.file), held = /<Scene\b[^>]*?\beffects=\{\s*([A-Za-z_$][\w$]*)\s*\}/.exec(text)?.[1];
    const made = held && new RegExp(`\\b${held.replace(/\$/g, '\\$')}\\s*=\\s*createLens\\(`).exec(text);
    if (/<Scene\b[^>]*?\beffects=/.test(text) && !made) notes.push(`${drawn.rel}: the <Scene> has effects that are not a createLens({…}) held in a name: they are not carried`);
    if (made) {
      try {
        const arg = acorn.parseExpressionAt(text, made.index + made[0].length - 1, { ecmaVersion: 'latest' });      // the call's ( … )
        const o = arg.type === 'ObjectExpression' ? arg : arg.expressions?.[0] ?? arg;
        lens = { exposure: 1, bloom: 0.5, threshold: 1, tone: 'hill' };
        if (o?.type === 'ObjectExpression') for (const p of o.properties) { if (p.type !== 'Property' || p.value.type !== 'Literal') { if (p.key?.name === 'passes') notes.push(`${drawn.rel}: the lens has passes of its own: they are not carried`); continue; } lens[p.key.name ?? p.key.value] = p.value.value; }
        const dpr = /<Scene\b[^>]*?\bdpr=\{\s*([\d.]+)\s*\}/.exec(text)?.[1];      // how the glow counts pixels: it reaches a number of halvings
        if (dpr) lens.dpr = Number(dpr);
        from.lens = `createLens({…}) in ${drawn.rel}`;
      } catch { notes.push(`${drawn.rel}: createLens(…) could not be read: the lens is not carried`); }
    }
  }

  // ── the sound: a file of the scene's own that uses @clarity-js/audio, made by the function the page calls ──
  let sound = null;
  const heard = [...files.values()].filter((n) => n.kind === 'module' && n.packages.includes(AUDIO));
  if (heard.length) {
    const s = heard[0];
    const maker = [...files.values()].flatMap((n) => n.imports.filter((i) => i.file === s.file).flatMap((i) => i.names)).find((x) => x !== '*' && x !== 'default');
    // the clips are the ones the sound code makes while the scene is played (godot.js, the play trace)
    if (maker) { sound = { file: s.file, maker }; from.sound = `${s.rel} (it uses ${AUDIO}), ${maker}() as the page calls it; its clips are made as the scene is played`; }
    else notes.push(`${s.rel} makes sound, but nothing calls it: its clips are not written`);
  }

  return { scene: sceneDir, name, prefix, title: title ?? prefix, titled: title != null, background: background ?? '#000000', page: pascal(title ?? name),
    top, files, sound, lens, from, notes };
}

/**
 * What to keep of a function another file calls (createRider): the keys of the object it gives back, but a promise
 * (ready: the pictures it waits for, which the exporter carried as data; nothing in Godot waits for them) is left
 * out. Returns { keep: ['root', 'update', 'dispose'], left: ['ready'] }, or keep ['*'] when it gives back no object.
 */
export function keepOf(file, fn, { repo }) {
  const acorn = createRequire(repo + '/')('acorn');
  const ast = acorn.parse(fs.readFileSync(file, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  let f = null;
  for (const top of ast.body) {
    const d = top.type === 'ExportNamedDeclaration' ? top.declaration : top;
    if (d?.type === 'FunctionDeclaration' && d.id?.name === fn) f = d;
    if (d?.type === 'VariableDeclaration') for (const v of d.declarations) if (v.id.name === fn && /Function/.test(v.init?.type ?? '')) f = v.init;
  }
  if (!f || f.body.type !== 'BlockStatement') return { keep: ['*'], left: [] };
  const returns = [], decl = new Map();
  const walk = (n, nested) => {
    if (!n || typeof n.type !== 'string') return;
    if (nested && /Function/.test(n.type)) return;
    if (n.type === 'ReturnStatement') returns.push(n.argument);
    if (n.type === 'VariableDeclarator' && n.id.type === 'Identifier') decl.set(n.id.name, n.init);
    for (const k of Object.keys(n)) { const v = n[k]; if (Array.isArray(v)) v.forEach((c) => walk(c, true)); else if (v && typeof v.type === 'string') walk(v, true); }
  };
  for (const st of f.body.body) walk(st, false);
  const promise = (e, seen = new Set()) => {
    if (!e) return false;
    if (e.type === 'Identifier') return !seen.has(e.name) && decl.has(e.name) && promise(decl.get(e.name), new Set([...seen, e.name]));
    if (e.type === 'NewExpression') return e.callee.name === 'Promise';
    if (e.type !== 'CallExpression') return false;
    const c = e.callee;
    if (c.type === 'MemberExpression') return ['then', 'catch', 'finally'].includes(c.property.name) || c.object.name === 'Promise';
    return false;
  };
  const objects = returns.filter((r) => r?.type === 'ObjectExpression');
  if (!objects.length) return { keep: ['*'], left: [] };
  const keep = [], left = [];
  for (const o of objects) for (const p of o.properties) {
    if (p.type !== 'Property') { keep.push('*'); continue; }
    const k = p.key.name ?? String(p.key.value);
    const list = !p.method && promise(p.value) ? left : keep;
    if (!list.includes(k)) list.push(k);
  }
  return { keep: keep.includes('*') ? ['*'] : keep, left };
}

/** The names a component gives back (mount, cleanup, props, created, scene), read from the script component-of lifted. */
export function returnedOf(liftedFile, component, { repo }) {
  const acorn = createRequire(repo + '/')('acorn');
  const ast = acorn.parse(fs.readFileSync(liftedFile, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module' });
  const f = ast.body.find((n) => n.type === 'ExportNamedDeclaration' && n.declaration?.id?.name === component)?.declaration;
  const r = f?.body.body.filter((s) => s.type === 'ReturnStatement').at(-1)?.argument;
  return r?.type === 'ObjectExpression' ? r.properties.map((p) => p.key.name ?? String(p.key.value)) : ['*'];
}
