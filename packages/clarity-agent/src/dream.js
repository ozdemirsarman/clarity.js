// @clarity-js/agent — Dream Engine: a sentence becomes a design the agent can build. For an app, a site or a game:
//
//   1 listen     what kind of thing it is, what it is like, what it must have
//   2 ask        at most three questions whose answers change the result ("you decide" is an answer)
//   3 originate  three original concepts: what is taken from a reference is its kind and its mechanics, never its
//                names, characters, art or music
//   4 design     the chosen one in full: screens, data, roles and API for an app; pages and content for a site;
//                the loop, controls, levels and progression for a game; the first minutes; the store text
//   5 style      one style guide for everything that is made, with the base of every prompt
//   6 assets     each asset with its kind, size, prompt and the connector that can make it
//
// It writes dream.md, style.json and assets.yaml. The model is the user's own (providers.js).

import fs from 'node:fs';
import path from 'node:path';
import { inside } from './tools.js';

export const MODES = ['app', 'site', 'game'];

/** Without a model: app, site or game, from the words. */
export function guessMode(idea) {
  const s = String(idea).toLowerCase();
  if (/\b(game|oyun|level|seviye|player|oyuncu|shoot|platformer|puzzle|bulmaca|rpg|arcade|boss|racing|yarış)/.test(s)) return 'game';
  if (/\b(site|website|landing|portfolio|portfolyo|blog|homepage|ana sayfa|tanıtım sayfası)/.test(s)) return 'site';
  return 'app';
}

/** The first JSON object in a model's answer (fenced or not). */
export function readJSON(text) {
  const s = String(text ?? '');
  const fenced = /```(?:json)?\s*\n([\s\S]*?)```/.exec(s);
  for (const cand of [fenced?.[1], s]) {
    if (!cand) continue;
    const i = cand.indexOf('{'); if (i < 0) continue;
    let depth = 0, inStr = false, esc = false;
    for (let j = i; j < cand.length; j++) {
      const ch = cand[j];
      if (inStr) { if (esc) esc = false; else if (ch === '\\') esc = true; else if (ch === '"') inStr = false; continue; }
      if (ch === '"') inStr = true; else if (ch === '{') depth++; else if (ch === '}' && --depth === 0) { try { return JSON.parse(cand.slice(i, j + 1)); } catch { break; } }
    }
  }
  throw new Error('The model did not answer with JSON.');
}

const RULES = `Rules: everything you propose is original. When the idea names an existing game, app, film or brand, take only its kind and its mechanics; never its names, characters, logos, art, music or text. No real brands in names or content. Write for the people who will use it, in plain words. Answer with one JSON object and nothing else.`;

async function ask(provider, model, system, prompt, { signal, schemaHint, maxTokens = 6000 } = {}) {
  const messages = [{ role: 'user', content: `${prompt}\n\nThe JSON has this shape:\n${schemaHint}` }];
  const usage = { input: 0, output: 0 };
  for (let attempt = 0; attempt < 2; attempt++) {
    const r = await provider.chat({ model, system, messages, maxTokens, signal, json: true, temperature: 0.8 });
    usage.input += r.usage?.input ?? 0; usage.output += r.usage?.output ?? 0;
    try { return { data: readJSON(r.text), usage }; } catch (e) {
      messages.push({ role: 'assistant', content: r.text }, { role: 'user', content: `That was not one JSON object (${e.message}). Answer again with only the JSON.` });
    }
  }
  throw new Error('Dream Engine: the model did not give a design it could read, twice. Try another model.');
}

const SYSTEM = `You are Dream Engine, the design partner inside Clarity Agent. You turn a one-sentence idea into a design that can be built with Clarity.js (a front-end language for web apps, sites and games, with a game engine) and a back end. You think like a senior product designer and, for games, like a game designer. ${RULES}`;

const DESIGN_SHAPES = {
  app: `{"title": "", "pitch": "one sentence", "audience": "", "roles": [{"name": "", "can": ""}], "screens": [{"name": "", "purpose": "", "parts": ["…"]}], "data": [{"entity": "", "fields": [{"name": "", "type": "string|number|boolean|date|ref:<Entity>|list"}]}], "flows": [{"name": "", "steps": ["…"]}], "api": [{"method": "GET|POST|PUT|DELETE", "path": "/api/…", "purpose": "", "auth": "public|user|admin"}], "integrations": ["payments, email …, only if needed"], "firstMinutes": ["what a new user does in the first minutes"], "storeText": "the text for the app's page"}`,
  site: `{"title": "", "pitch": "", "audience": "", "pages": [{"path": "/", "purpose": "", "sections": ["…"]}], "tone": "", "seo": {"title": "", "description": "", "keywords": ["…"]}, "forms": [{"name": "", "fields": ["…"]}], "firstMinutes": ["what a visitor does first"], "storeText": "a short description for sharing"}`,
  game: `{"title": "", "pitch": "", "audience": "", "genre": "", "loop": "the core loop in one or two sentences", "controls": ["…"], "levels": [{"name": "", "idea": ""}], "obstacles": ["enemies, hazards …"], "progression": "", "difficulty": "how it rises", "session": "how long a session is", "firstMinutes": ["the first ten minutes, step by step"], "storeText": "the store page text"}`,
};
const STYLE_SHAPE = `{"look": "the visual language in a sentence", "palette": [{"name": "", "hex": "#rrggbb"}], "type": {"heading": "a font family", "body": "a font family"}, "light": "", "lines": "", "mood": "", "promptBase": "the words every image prompt starts with, so everything looks alike", "negative": "what no image may have", "sound": "for games and media: the sound and music in a sentence"}`;
const ASSET_SHAPE = `{"assets": [{"name": "kebab-case", "kind": "image|sprite|texture|vector|video|model3d|voice|sfx|music", "use": "where it is used", "aspect": "1:1|16:9|9:16|4:3|3:4", "seconds": 0, "prompt": "the prompt, after the style's promptBase"}]}`;

/**
 * Dream: idea → { mode, analysis, answers, concepts, chosen, design, style, assets, files, usage }.
 *   provider, model          the user's model
 *   mode                     'app' | 'site' | 'game' (the model reads it from the idea when not given)
 *   answer(questions)        → { id: answer }; without it every question is "you decide"
 *   choose(concepts)         → the index of the chosen one; without it the first
 *   root, write              where to write dream.md, style.json, assets.yaml (and whether to)
 *   quote(asset) → usd|null  the price of each asset (the connectors'), for the total
 *   on(step)                 'listen' | 'ask' | 'originate' | 'design' | 'style' | 'assets' | 'write', as each starts
 */
export async function dream({ idea, provider, model, mode, answer, choose, root = process.cwd(), dir = '.', write = true, quote, signal, on = () => {} }) {
  if (!String(idea ?? '').trim()) throw new Error('Say the idea: one sentence.');
  const usage = { input: 0, output: 0 }, add = (u) => { usage.input += u?.input ?? 0; usage.output += u?.output ?? 0; };
  on('listen');
  const a = await ask(provider, model, SYSTEM, `The idea: "${idea}"${mode ? `\nIt is a ${mode}.` : ''}\n\nWork out what it is. Then the questions whose answers would change the design most: at most three, each with three or four short options. Leave out any question the idea already answers.`, { signal, schemaHint: `{"mode": "app|site|game", "title": "a working title", "summary": "", "references": ["what it is like, if the idea says"], "musts": ["what it must have"], "questions": [{"id": "q1", "question": "", "options": ["…"]}]}` });
  add(a.usage);
  const analysis = a.data, kind = MODES.includes(mode) ? mode : MODES.includes(analysis.mode) ? analysis.mode : guessMode(idea);
  const questions = (analysis.questions ?? []).slice(0, 3);
  on('ask');
  const answers = questions.length && answer ? (await answer(questions)) ?? {} : {};
  const said = questions.map((q) => `- ${q.question} → ${answers[q.id] ?? 'you decide'}`).join('\n');
  on('originate');
  const c = await ask(provider, model, SYSTEM, `The idea: "${idea}" (a ${kind}).\nWhat we know: ${analysis.summary ?? ''}\nMust have: ${(analysis.musts ?? []).join('; ') || '—'}\nAnswers:\n${said || '- none'}\n\nPropose three different, original concepts for it. Each has a name, a hook (why someone would choose it), a look, and its core (${kind === 'game' ? 'the core loop' : kind === 'site' ? 'what the visitor gets' : 'the main flow'}).`, { signal, schemaHint: `{"concepts": [{"name": "", "hook": "", "look": "", "core": "", "why": "what makes it different"}]}` });
  add(c.usage);
  const concepts = (c.data.concepts ?? []).slice(0, 3);
  if (!concepts.length) throw new Error('Dream Engine: no concepts came back.');
  const pick = Math.max(0, Math.min(concepts.length - 1, (choose ? await choose(concepts) : 0) ?? 0)), chosen = concepts[pick];
  on('design');
  const d = await ask(provider, model, SYSTEM, `Design this ${kind} in full, ready to build.\nThe idea: "${idea}"\nThe concept: ${JSON.stringify(chosen)}\nAnswers:\n${said || '- none'}\n${kind === 'app' ? 'Keep the first version small: the screens, data and API a first release needs.' : kind === 'game' ? 'Keep the first version small: three to six levels, one mechanic done well.' : 'Keep it to the pages a first version needs.'}`, { signal, schemaHint: DESIGN_SHAPES[kind], maxTokens: 8000 });
  add(d.usage);
  on('style');
  const s = await ask(provider, model, SYSTEM, `The style guide for "${d.data.title ?? chosen.name}" (${kind}), so every picture, model and sound made for it looks and sounds as one. The concept's look: ${chosen.look}.`, { signal, schemaHint: STYLE_SHAPE });
  add(s.usage);
  on('assets');
  const as = await ask(provider, model, SYSTEM, `The assets "${d.data.title ?? chosen.name}" needs for its first version (${kind}). The design: ${JSON.stringify(d.data).slice(0, 6000)}\nThe style: ${JSON.stringify(s.data)}\n${kind === 'game' ? 'Characters, enemies, tiles, backgrounds, UI, effects, music and sound effects; sprite sheets as one asset each.' : 'A logo and icons (kind vector, as SVG), illustrations, hero images, and any sound; no stock photos of real people.'} Keep it to what the first version needs.`, { signal, schemaHint: ASSET_SHAPE });
  add(as.usage);
  const assets = (as.data.assets ?? []).map((x) => ({ ...x, prompt: x.prompt ?? '', status: 'todo' }));
  for (const x of assets) { try { x.usd = quote ? await quote(x) : null; } catch { x.usd = null; } }
  const result = { mode: kind, idea, analysis, answers, concepts, chosen, design: d.data, style: s.data, assets, usage, files: [] };
  if (write) {
    on('write');
    const out = inside(root, dir);
    fs.mkdirSync(out, { recursive: true });
    fs.writeFileSync(path.join(out, 'dream.md'), dreamMarkdown(result));
    fs.writeFileSync(path.join(out, 'style.json'), JSON.stringify(s.data, null, 2) + '\n');
    fs.writeFileSync(path.join(out, 'assets.yaml'), assetsYaml(assets));
    result.files = ['dream.md', 'style.json', 'assets.yaml'].map((f) => path.relative(fs.realpathSync(root), path.join(out, f)).split(path.sep).join('/'));
  }
  return result;
}

// ── the files ────────────────────────────────────────────────────────────────────────────────
const list = (xs, f = (x) => x) => (xs ?? []).map((x) => `- ${f(x)}`).join('\n');
export function dreamMarkdown({ mode, idea, concepts, chosen, design: d, style: s, assets, answers, analysis }) {
  const total = assets.reduce((t, x) => t + (x.usd ?? 0), 0), unpriced = assets.filter((x) => x.usd == null).length;
  const parts = [
    `# ${d.title ?? chosen.name}`, '', `> ${d.pitch ?? chosen.hook}`, '', `A ${mode} from the idea: "${idea}"`, '',
    '## The concept', '', `**${chosen.name}** — ${chosen.hook}`, '', `Look: ${chosen.look}`, '', `Core: ${chosen.core}`, '',
    ...(concepts.length > 1 ? ['The other concepts:', '', list(concepts.filter((x) => x !== chosen), (x) => `**${x.name}**: ${x.hook}`), ''] : []),
    ...((analysis.questions ?? []).length ? ['Answers:', '', list(analysis.questions, (q) => `${q.question} — ${answers[q.id] ?? 'you decide'}`), ''] : []),
  ];
  if (mode === 'app') parts.push('## Who uses it', '', d.audience ?? '', '', list(d.roles, (r) => `**${r.name}**: ${r.can}`), '', '## Screens', '', list(d.screens, (x) => `**${x.name}** — ${x.purpose}${x.parts?.length ? ` (${x.parts.join(', ')})` : ''}`), '', '## Data', '', list(d.data, (e) => `**${e.entity}**: ${(e.fields ?? []).map((f) => `${f.name} (${f.type})`).join(', ')}`), '', '## Flows', '', ...(d.flows ?? []).flatMap((f) => [`**${f.name}**`, '', ...(f.steps ?? []).map((st, i) => `${i + 1}. ${st}`), '']), '## API', '', '| Method | Path | What | Who |', '| --- | --- | --- | --- |', ...(d.api ?? []).map((x) => `| ${x.method} | \`${x.path}\` | ${x.purpose} | ${x.auth} |`), '', ...(d.integrations?.length ? ['## Integrations', '', list(d.integrations), ''] : []));
  if (mode === 'site') parts.push('## Pages', '', list(d.pages, (p) => `\`${p.path}\` — ${p.purpose}${p.sections?.length ? `: ${p.sections.join(', ')}` : ''}`), '', `Tone: ${d.tone ?? ''}`, '', '## Search', '', `Title: ${d.seo?.title ?? ''}`, '', `Description: ${d.seo?.description ?? ''}`, '', ...(d.forms?.length ? ['## Forms', '', list(d.forms, (f) => `**${f.name}**: ${(f.fields ?? []).join(', ')}`), ''] : []));
  if (mode === 'game') parts.push('## The game', '', `Genre: ${d.genre ?? ''}`, '', `Loop: ${d.loop ?? ''}`, '', `Session: ${d.session ?? ''}`, '', '## Controls', '', list(d.controls), '', '## Levels', '', ...(d.levels ?? []).map((l, i) => `${i + 1}. **${l.name}** — ${l.idea}`), '', '## Obstacles', '', list(d.obstacles), '', '## Progression and difficulty', '', d.progression ?? '', '', d.difficulty ?? '', '');
  parts.push('## The first minutes', '', ...(d.firstMinutes ?? []).map((x, i) => `${i + 1}. ${x}`), '', '## Style', '', s.look ?? '', '', list(s.palette, (p) => `${p.name}: \`${p.hex}\``), '', `Type: ${s.type?.heading ?? ''} for headings, ${s.type?.body ?? ''} for text.`, '', ...(s.sound ? [`Sound: ${s.sound}`, ''] : []), `Every image prompt begins: "${s.promptBase ?? ''}"`, '', '## Assets', '', `${assets.length} assets (assets.yaml)${assets.length ? `; priced ones about $${total.toFixed(2)}${unpriced ? `, ${unpriced} priced by the service when made` : ''}` : ''}.`, '', list(assets, (x) => `${x.name} (${x.kind}) — ${x.use ?? ''}`), '', ...(d.storeText ? ['## Store text', '', d.storeText, ''] : []));
  return parts.join('\n').replace(/\n{3,}/g, '\n\n');
}

const y = (v) => (v == null ? '' : typeof v === 'number' || typeof v === 'boolean' ? String(v) : /^[\w ./:,()'-]*$/.test(String(v)) && !/^(true|false|null|yes|no|\d.*)$/i.test(String(v)) && String(v).trim() === String(v) ? String(v) : JSON.stringify(String(v)));
/** assets.yaml: one entry per asset; its status goes from todo to made as the agent makes it. */
export function assetsYaml(assets) {
  return `# Assets for this project: made with \`clarity gen\` or by the agent, then marked made.\nassets:\n` + assets.map((a) => '  - ' + Object.entries(a).filter(([, v]) => v != null && v !== '' && !(typeof v === 'number' && v === 0 && false)).map(([k, v], i) => `${i ? '    ' : ''}${k}: ${y(v)}`).join('\n')).join('\n') + '\n';
}
/** Read assets.yaml back (the subset assetsYaml writes). */
export function readAssetsYaml(text) {
  const out = []; let cur = null;
  for (const line of String(text).split('\n')) {
    const m = /^\s*(-\s+)?([\w]+):\s*(.*)$/.exec(line);
    if (!m || m[2] === 'assets') continue;
    if (m[1]) { cur = {}; out.push(cur); }
    if (!cur) continue;
    let v = m[3].trim();
    if (v.startsWith('"')) { try { v = JSON.parse(v); } catch { /* keep */ } } else if (/^-?\d+(\.\d+)?$/.test(v)) v = Number(v); else if (v === 'true' || v === 'false') v = v === 'true';
    cur[m[2]] = v;
  }
  return out;
}
