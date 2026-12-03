// @clarity-js/engine — game.json checked against the schema, with the place of each mistake (its path and, when
// the text is given, its line) and what to write instead. No dependency: the rules are the schema's, by hand.

export const KITS = ['puzzle-grid', 'platformer', 'blank'];
export const STYLES = ['paper-marbling', 'pixel', 'neon-night', 'ink-sketch', 'toy-plastic', 'pastel', 'flat'];
const GOALS = ['match', 'push', 'lights', 'slide'];
const HEX = /^#[0-9a-fA-F]{6}$/;

/** Where each value starts in the JSON text, by its path ('levels[0].moves'): for line numbers. */
export function jsonPlaces(text) {
  const places = new Map();
  let i = 0;
  const ws = () => { while (i < text.length && /\s/.test(text[i])) i++; };
  const str = () => { const s = i; i++; while (i < text.length && text[i] !== '"') { if (text[i] === '\\') i++; i++; } i++; return JSON.parse(text.slice(s, i)); };
  const value = (path) => {
    ws(); places.set(path, i);
    const c = text[i];
    if (c === '{') {
      i++; ws();
      if (text[i] === '}') { i++; return; }
      for (;;) { ws(); const k = str(); ws(); i++; value(path ? `${path}.${k}` : k); ws(); if (text[i] === ',') { i++; continue; } i++; return; }
    }
    if (c === '[') {
      i++; ws();
      if (text[i] === ']') { i++; return; }
      for (let n = 0; ; n++) { value(`${path}[${n}]`); ws(); if (text[i] === ',') { i++; continue; } i++; return; }
    }
    if (c === '"') { str(); return; }
    while (i < text.length && !/[\s,\]}]/.test(text[i])) i++;
  };
  try { value(''); } catch { /* a broken text: JSON.parse has said where */ }
  return places;
}

const lineOf = (text, at) => (at == null ? null : text.slice(0, at).split('\n').length);

/**
 * @param {object|string} input  the game (or its text: then mistakes have lines)
 * @returns {{ ok: boolean, errors: Array<{ path: string, message: string, fix?: string, line?: number }>, warnings: Array<…>, game: object|null }}
 */
export function validateGame(input) {
  const errors = [], warnings = [];
  let game = input, text = null;
  if (typeof input === 'string') {
    text = input;
    try { game = JSON.parse(input); } catch (e) {
      const m = /position (\d+)/.exec(e.message), l = /line (\d+)/.exec(e.message);
      return { ok: false, errors: [{ path: '', message: 'game.json is not JSON: ' + e.message, line: l ? Number(l[1]) : m ? lineOf(text, Number(m[1])) : null, fix: 'a missing comma or quote, or a comma before } or ]' }], warnings, game: null };
    }
  }
  const err = (path, message, fix) => errors.push({ path, message, ...(fix ? { fix } : {}) });
  const warn = (path, message, fix) => warnings.push({ path, message, ...(fix ? { fix } : {}) });
  if (!game || typeof game !== 'object' || Array.isArray(game)) err('', 'game.json holds one object', '{ "engine": 1, "title": "…", "kit": "puzzle-grid", "rules": "rules.js" }');
  else {
    if (game.engine !== 1) err('engine', `engine must be 1 (got ${JSON.stringify(game.engine)})`, '"engine": 1');
    if (typeof game.title !== 'string' || !game.title.trim()) err('title', 'title is missing', '"title": "Ink Tide"');
    else if (game.title.length > 60) err('title', `title is ${game.title.length} characters; at most 60`);
    if (!KITS.includes(game.kit)) err('kit', `kit must be one of ${KITS.join(', ')} (got ${JSON.stringify(game.kit)})`, '"kit": "platformer"');
    if (typeof game.rules !== 'string' || !/\.m?js$/.test(game.rules)) err('rules', 'rules names the rules file', '"rules": "rules.js"');
    if (game.pitch != null && typeof game.pitch !== 'string') err('pitch', 'pitch is a sentence');
    const look = game.look;
    if (look != null) {
      if (typeof look !== 'object') err('look', 'look is an object: { style, palette }');
      else {
        if (look.style != null && !STYLES.includes(look.style)) err('look.style', `no style "${look.style}"`, `one of ${STYLES.join(', ')}`);
        if (look.palette != null) {
          if (!Array.isArray(look.palette) || look.palette.length < 2 || look.palette.length > 8) err('look.palette', 'palette is 2 to 8 colours');
          else look.palette.forEach((c, i) => { if (!HEX.test(c)) err(`look.palette[${i}]`, `"${c}" is not a colour`, 'write it as #rrggbb'); });
        }
      }
    }
    const feel = game.feel;
    if (feel?.pace != null && !['calm', 'steady', 'fast'].includes(feel.pace)) err('feel.pace', `pace is calm, steady or fast (got "${feel.pace}")`);
    if (game.settings != null && (typeof game.settings !== 'object' || Array.isArray(game.settings))) err('settings', 'settings is an object of numbers');
    else for (const [k, v] of Object.entries(game.settings ?? {})) if (typeof v !== 'number' || !Number.isFinite(v)) err(`settings.${k}`, `${k} must be a number`);
    if (game.kit !== 'blank') {
      if (!Array.isArray(game.levels) || !game.levels.length) err('levels', 'levels is a list with at least one level', game.kit === 'platformer' ? '"levels": [{ "id": "l1", "map": ["@     D", "#######"] }]' : '"levels": [{ "id": "l1", "goal": "match", "size": [7, 7], "moves": 20, "target": 600 }]');
      else {
        const ids = new Set();
        game.levels.forEach((lv, n) => {
          const p = `levels[${n}]`;
          if (!lv || typeof lv !== 'object') { err(p, 'a level is an object'); return; }
          if (lv.id != null) { if (ids.has(lv.id)) err(`${p}.id`, `two levels are called "${lv.id}"`); ids.add(lv.id); }
          if (lv.moves != null && (!Number.isInteger(lv.moves) || lv.moves < 1)) err(`${p}.moves`, `moves cannot be ${JSON.stringify(lv.moves)}; at least 1`, '"moves": 12');
          if (game.kit === 'puzzle-grid') {
            const goal = lv.goal ?? 'match';
            if (!GOALS.includes(goal)) err(`${p}.goal`, `goal is one of ${GOALS.join(', ')} (got "${goal}")`);
            if (goal === 'push') { if (lv.map != null) mapCheck(lv.map, `${p}.map`, { need: { '@': 1 }, chars: '#.$*@+ ', err, kind: 'push' }); }
            else if (lv.size != null) {
              const ok = Array.isArray(lv.size) && lv.size.length === 2 && lv.size.every((v) => Number.isInteger(v) && v >= 2 && v <= 12);
              if (!ok) err(`${p}.size`, 'size is [columns, rows], each 2 to 12', '"size": [6, 6]');
              if (ok && goal === 'match' && (lv.size[0] < 4 || lv.size[1] < 4)) err(`${p}.size`, 'a match board is at least 4 × 4');
            }
            if (goal === 'match' && lv.target != null && (!(lv.target > 0))) err(`${p}.target`, 'target is the points to reach, more than 0');
            if (goal === 'match' && lv.colors != null && !(Number.isInteger(lv.colors) && lv.colors >= 3 && lv.colors <= 8)) err(`${p}.colors`, 'colors is 3 to 8');
          }
          if (game.kit === 'platformer') {
            mapCheck(lv.map, `${p}.map`, { need: { '@': 1, D: 1 }, chars: '#-@oE^DC .', err, kind: 'platformer' });
            if (lv.coins != null) { const total = (lv.map ?? []).join('').split('o').length - 1; if (lv.coins > total) err(`${p}.coins`, `the door wants ${lv.coins} coins and the map has ${total}`); }
            if (lv.time != null && !(lv.time > 0)) err(`${p}.time`, 'time is seconds, more than 0');
          }
        });
      }
    }
    const checks = game.checks;
    if (checks != null) {
      if (checks.bots != null && (!Array.isArray(checks.bots) || checks.bots.some((b) => !['random', 'greedy', 'planner'].includes(b)))) err('checks.bots', 'bots are random, greedy and planner');
      if (checks.finish != null && parseFinish(checks.finish) == null) err('checks.finish', `finish is a share the planner must finish, as ">= 0.7" (got ${JSON.stringify(checks.finish)})`);
    }
    for (const k of Object.keys(game)) if (!['engine', 'title', 'pitch', 'kit', 'look', 'feel', 'rules', 'settings', 'levels', 'sound', 'text', 'checks', 'splash', 'credits'].includes(k)) warn(k, `"${k}" is not a field of game.json; it is kept and not read`);
    const words = `${game.title ?? ''} ${game.pitch ?? ''}`.toLowerCase();
    if (/\b(mario|zelda|pok[eé]mon|pikachu|sonic|tetris|pac-?man|minecraft|fortnite|angry birds|candy crush)\b/.test(words)) warn('pitch', 'it names a game or a character of someone else: make your own (its style can inspire, its characters, names and art cannot be used)');
  }
  if (text) { const places = jsonPlaces(text); for (const e of [...errors, ...warnings]) { const at = places.get(e.path) ?? places.get(e.path.replace(/\.[^.[]+$|\[\d+\]$/, '')); if (at != null) e.line = lineOf(text, at); } }
  return { ok: errors.length === 0, errors, warnings, game: errors.length ? null : game };
}

function mapCheck(map, path, { need, chars, err, kind }) {
  if (!Array.isArray(map) || !map.length || map.some((r) => typeof r !== 'string')) { err(path, `a ${kind} level has a map: one string a row`); return; }
  const all = map.join('');
  for (const [c, n] of Object.entries(need)) { const k = all.split(c).length - 1 + (c === '@' ? all.split('+').length - 1 : 0); if (k !== n) err(path, `the map has ${k} "${c}"; it needs ${n}`); }
  map.forEach((row, y) => { for (const c of row) if (!chars.includes(c)) { err(`${path}[${y}]`, `"${c}" means nothing in a ${kind} map`, `use ${[...chars].filter((x) => x !== ' ').join(' ')} and spaces`); break; } });
  if (kind === 'push') { const boxes = (all.match(/[$*]/g) ?? []).length, marks = (all.match(/[.*+]/g) ?? []).length; if (!boxes) err(path, 'the map has no crate ($)'); if (marks < boxes) err(path, `${boxes} crates and ${marks} marks: a mark for every crate`); }
}

/** ">= 0.7" | 0.7 → 0.7 */
export function parseFinish(v) {
  if (typeof v === 'number') return v >= 0 && v <= 1 ? v : null;
  const m = /^\s*>=?\s*(0(?:\.\d+)?|1(?:\.0+)?)\s*$/.exec(String(v));
  return m ? Number(m[1]) : null;
}
