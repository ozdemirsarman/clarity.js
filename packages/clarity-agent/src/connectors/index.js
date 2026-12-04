// @clarity-js/agent — connectors: one way to ask any service for an asset. The agent says what it wants (an
// image, a sprite, an SVG vector (icons, logos), a 3D model, a video, a voice line, a sound effect, music); the connector is picked (the one
// named, or the first with a key for that kind, local ones first); its price is shown and the limits checked
// before anything is spent; the files are saved into the project and written down with what made them.
//
//   const gen = generator({ root, keys, ledger })
//   await gen.make({ kind: 'model3d', prompt: 'a paper lantern', via: 'tripo' })   // → { files: ['assets/model3d/a-paper-lantern.glb'], usd, connector }

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { ADAPTERS } from './adapters.js';
import { client } from './http.js';
import { inside } from '../tools.js';
import { usd as money } from '../budget.js';

export const KINDS = ['image', 'sprite', 'texture', 'vector', 'video', 'model3d', 'voice', 'sfx', 'music'];
const slug = (s) => String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48) || 'asset';

/**
 * The generator. keys: a key store (keys.js); ledger: budget.js; config: { connectorId: { baseUrl, model, … } };
 * adapters: the connectors (ADAPTERS, and any of one's own).
 */
export function generator({ root = process.cwd(), keys, ledger, config = {}, adapters = ADAPTERS, fetchImpl = globalThis.fetch, onProgress } = {}) {
  const byId = new Map(adapters.map((a) => [a.id, a]));
  // a local connector is ready unless it needs a setting first (Piper: which voice)
  const keyOf = (a) => (a.local ? (!a.needs || a.needs.every((k) => config[a.id]?.[k]) ? 'local' : null) : keys?.get(a.id) ?? null);
  const cacheFile = path.join(root, '.clarity', 'assets-cache.json');
  const readCache = () => { try { return JSON.parse(fs.readFileSync(cacheFile, 'utf8')); } catch { return {}; } };
  return {
    adapters,
    /** Which connectors can make this kind, and whether each has its key. */
    available(kind) { return adapters.filter((a) => !kind || a.kinds.includes(kind)).map((a) => ({ id: a.id, name: a.name, kinds: a.kinds, local: !!a.local, ready: !!keyOf(a) })); },
    /** The connector for a request: the one named, or the first ready one (local first). */
    pick({ kind, via }) {
      if (via) { const a = byId.get(via); if (!a) throw new Error(`No connector "${via}". Connectors: ${[...byId.keys()].join(', ')}.`); if (!a.kinds.includes(kind)) throw new Error(`${a.name} does not make ${kind} (it makes ${a.kinds.join(', ')}).`); return a; }
      const ready = adapters.filter((a) => a.kinds.includes(kind) && keyOf(a) && (!a.local || config[a.id]?.enabled !== false));
      const pick = ready.find((a) => a.local && config[a.id]?.enabled) ?? ready.find((a) => !a.local) ?? ready[0];
      if (!pick) throw new Error(`No connector with a key makes ${kind}. Add one: clarity keys set <${adapters.filter((a) => a.kinds.includes(kind) && !a.local).map((a) => a.id).join('|')}>.`);
      return pick;
    },
    /** The price before: { connector, usd, note, refuse? } */
    quote(req) {
      const a = this.pick(req), e = a.estimate(req, config[a.id] ?? {});
      const over = ledger && e.usd != null ? ledger.check(a.id, e.usd) : null;
      return { connector: a.id, name: a.name, usd: e.usd, note: e.note, ...(over ? { refuse: `Not made: ${a.name} would cost about ${money(e.usd)}, which passes ${over}. Raise the limit (clarity keys limits) or choose a cheaper way.` } : {}) };
    },
    /** Make it: → { files, usd, connector, cached, license } */
    async make(req, { signal, touch } = {}) {
      if (!KINDS.includes(req.kind)) throw new Error(`What kind of asset? One of ${KINDS.join(', ')}.`);
      if (!String(req.prompt ?? '').trim()) throw new Error('Say what to make: a prompt.');
      const a = this.pick(req), cfg = config[a.id] ?? {};
      const hash = crypto.createHash('sha256').update(JSON.stringify([a.id, req.kind, req.prompt, req.negative, req.aspect, req.seconds, req.voice, req.model, req.options ?? null])).digest('hex').slice(0, 16);
      const cache = readCache();
      if (cache[hash] && cache[hash].files.every((f) => fs.existsSync(path.join(root, f)))) return { ...cache[hash], cached: true };
      const r = await a.generate(req, { key: keyOf(a), fetchImpl, signal, onProgress, config: cfg });
      const dir = inside(root, req.out ? path.dirname(req.out) : path.join('assets', req.kind));
      fs.mkdirSync(dir, { recursive: true });
      const name = req.out ? path.basename(req.out).replace(/\.[^.]+$/, '') : slug(req.name ?? req.prompt);
      const files = [];
      const get = client({ name: a.name, fetchImpl, signal });
      for (const [i, f] of r.files.entries()) {
        const bytes = f.bytes ?? (f.url ? await get.bytes(f.url) : null);
        if (!bytes) continue;
        let file = path.join(dir, `${name}${f.preview ? '.preview' : ''}${i && !f.preview ? `-${i + 1}` : ''}.${f.ext ?? 'bin'}`);
        if (!req.out && fs.existsSync(file) && !cache[hash]) file = file.replace(/(\.[^.]+)$/, `-${hash.slice(0, 4)}$1`);
        touch?.(file);
        fs.writeFileSync(file, bytes);
        files.push(path.relative(fs.realpathSync(root), file).split(path.sep).join('/'));       // assets/image/a.png on Windows too: it goes into code
      }
      const spent = r.usd ?? this.quote(req).usd ?? null;
      if (ledger) ledger.record({ connector: a.id, kind: req.kind, usd: spent ?? 0, priced: spent != null, prompt: String(req.prompt).slice(0, 200), files });
      const out = { files, usd: spent, connector: a.id, name: a.name, license: `Made with ${a.name}; its terms of use decide how the output may be used (${a.docs}).`, meta: r.meta ?? {}, at: new Date().toISOString() };
      fs.mkdirSync(path.dirname(cacheFile), { recursive: true });
      fs.writeFileSync(cacheFile, JSON.stringify({ ...readCache(), [hash]: out }, null, 2));
      return { ...out, cached: false };
    },
  };
}

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
/** generate_asset, for the agent: priced and checked first, then asked (money is always asked). */
export function assetTool(gen) {
  return {
    name: 'generate_asset', risk: 'spend',
    description: `Make an asset with a connected service and save it into the project: an image (a hero picture, a product shot, an illustration), a sprite, a texture, an SVG vector (an icon, a logo), a video, a 3D model (glb), a voice line, a sound effect or music. It is priced first and the user is asked. Connectors: ${gen.adapters.map((a) => `${a.id} (${a.kinds.join(', ')})`).join('; ')}. Without via, the first one with a key is used. Follow the project's style.json in the prompt when there is one.`,
    inputSchema: obj({
      kind: { type: 'string', enum: KINDS }, prompt: { type: 'string', description: 'What it is, how it looks or sounds.' },
      via: { type: 'string', description: 'The connector (its id).' }, model: { type: 'string', description: 'A model of that connector, when not its default.' },
      out: { type: 'string', description: 'Where to save it, from the project\'s root (assets/<kind>/<name>.<ext>).' }, name: { type: 'string', description: 'A short file name.' },
      aspect: { type: 'string', description: 'For pictures and video: 1:1, 16:9, 9:16, 4:3, 3:4.' }, seconds: { type: 'number', description: 'For video, sound and music: how long.' },
      voice: { type: 'string', description: 'For a voice line: the voice id.' }, negative: { type: 'string', description: 'What it must not have.' },
    }, ['kind', 'prompt']),
    summary: (a) => `make ${a.kind} "${String(a.prompt).slice(0, 80)}"${a.via ? ` with ${a.via}` : ''}`,
    quote: (args) => gen.quote(args),
    async run(args, { signal, touch }) {
      const r = await gen.make(args, { signal, touch });
      return { text: `${r.cached ? 'Already made (from the cache)' : `Made with ${r.name}`}: ${r.files.join(', ')}${r.usd != null ? ` (${money(r.usd)})` : ''}. ${r.license}`, data: r };
    },
  };
}

export { ADAPTERS };
