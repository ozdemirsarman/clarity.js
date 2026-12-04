// @clarity-js/engine — game.json checked against the schema, with the place of each mistake (its path and, when
// the text is given, its line) and what to write instead. No dependency: the rules are the schema's, by hand.

import { ART_ROLES, checkArt } from './art.js';

export const KITS = ['puzzle-grid', 'platformer', 'top-down', 'shmup', 'racing', 'card-board', 'explore-3d', 'physics-toy', 'blank'];
export const STYLES = ['paper-marbling', 'pixel', 'neon-night', 'ink-sketch', 'toy-plastic', 'pastel', 'flat', 'low-poly-diorama'];
const num = (v) => typeof v === 'number' && Number.isFinite(v);
const pair = (v) => Array.isArray(v) && v.length === 2 && v.every(num);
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
        for (const [k, hi] of [['radius', 0.5], ['glow', 1], ['gloss', 1], ['outline', 1], ['shade', 1]]) if (look[k] != null && !(num(look[k]) && look[k] >= 0 && look[k] <= hi)) err(`look.${k}`, `${k} is 0 to ${hi}`);
        if (look.pattern != null && !['marble', 'hatch', 'bevel'].includes(look.pattern)) err('look.pattern', `no pattern "${look.pattern}"`, 'marble, hatch, bevel or null');
        for (const k of ['background', 'ink']) if (look[k] != null && !HEX.test(look[k])) err(`look.${k}`, `"${look[k]}" is not a colour`, 'write it as #rrggbb');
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
      if (!Array.isArray(game.levels) || !game.levels.length) err('levels', 'levels is a list with at least one level', LEVEL_EXAMPLE[game.kit] ?? LEVEL_EXAMPLE['puzzle-grid']);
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
          if (game.kit === 'top-down') {
            mapCheck(lv.map, `${p}.map`, { need: { '@': 1, X: 1 }, chars: '#.@XESkLho ', err, kind: 'top-down' });
            const all = (lv.map ?? []).join(''), keys = all.split('k').length - 1, doors = all.split('L').length - 1;
            if (doors > keys) err(`${p}.map`, `${doors} locked doors and ${keys} keys: a key for every door`);
            if (lv.gems != null && lv.gems > all.split('o').length - 1) err(`${p}.gems`, `the way out wants ${lv.gems} gems and the map has ${all.split('o').length - 1}`);
          }
          if (game.kit === 'shmup') {
            if (lv.length != null && !(num(lv.length) && lv.length >= 5)) err(`${p}.length`, 'length is seconds, at least 5', '"length": 30');
            if (lv.waves != null) {
              if (!Array.isArray(lv.waves)) err(`${p}.waves`, 'waves is a list', '"waves": [{ "t": 2, "kind": "line", "n": 5 }]');
              else lv.waves.forEach((w, k) => {
                if (!w || !num(w.t)) err(`${p}.waves[${k}]`, 'a wave has t: when it comes, in seconds', '{ "t": 2, "kind": "line", "n": 5 }');
                else if (w.kind != null && !['line', 'vee', 'sine', 'dive', 'column'].includes(w.kind)) err(`${p}.waves[${k}].kind`, `no wave "${w.kind}"`, 'line, vee, sine, dive or column');
              });
            }
            if (lv.boss != null && !(lv.boss && num(lv.boss.hp) && lv.boss.hp > 0)) err(`${p}.boss`, 'a boss has hp, more than 0', '"boss": { "hp": 60, "pattern": "ring" }');
            if (lv.boss?.pattern != null && !['ring', 'spiral', 'fan'].includes(lv.boss.pattern)) err(`${p}.boss.pattern`, `no pattern "${lv.boss.pattern}"`, 'ring, spiral or fan');
          }
          if (game.kit === 'racing') {
            if (lv.track != null && !(Array.isArray(lv.track) && lv.track.length >= 4 && lv.track.every(pair))) err(`${p}.track`, 'the track is four or more points [x, y]', '"track": [[0, -40], [38, -12], [24, 34], [-26, 30]]');
            if (lv.width != null && !(num(lv.width) && lv.width >= 3 && lv.width <= 30)) err(`${p}.width`, 'width is 3 to 30');
            if (lv.laps != null && !(Number.isInteger(lv.laps) && lv.laps >= 1 && lv.laps <= 9)) err(`${p}.laps`, 'laps is 1 to 9');
            if (lv.rivals != null && !(Number.isInteger(lv.rivals) && lv.rivals >= 0 && lv.rivals <= 7)) err(`${p}.rivals`, 'rivals is 0 to 7');
            if (lv.rivalPace != null && !(num(lv.rivalPace) && lv.rivalPace >= 0.3 && lv.rivalPace <= 1.1)) err(`${p}.rivalPace`, 'rivalPace is 0.3 to 1.1: a share of the fastest the bends allow');
            if (lv.place != null && !(Number.isInteger(lv.place) && lv.place >= 1 && lv.place <= (lv.rivals ?? 3) + 1)) err(`${p}.place`, `place is 1 to ${(lv.rivals ?? 3) + 1}: where to finish (or better)`);
          }
          if (game.kit === 'card-board') {
            const goal = lv.goal ?? 'shed';
            if (!['shed', 'line'].includes(goal)) err(`${p}.goal`, `goal is shed or line (got "${goal}")`);
            if (goal === 'line') {
              const ok = lv.size == null || (Array.isArray(lv.size) && lv.size.length === 2 && lv.size.every((v) => Number.isInteger(v) && v >= 4 && v <= 10));
              if (!ok) err(`${p}.size`, 'size is [columns, rows], each 4 to 10', '"size": [7, 6]');
              if (lv.inRow != null && !(Number.isInteger(lv.inRow) && lv.inRow >= 3 && lv.inRow <= 6)) err(`${p}.inRow`, 'inRow is 3 to 6');
              if (lv.rival != null && !(Number.isInteger(lv.rival) && lv.rival >= 0 && lv.rival <= 5)) err(`${p}.rival`, 'rival is how many moves it looks ahead: 0 to 5');
            } else {
              for (const [k, lo, hi] of [['colors', 2, 6], ['ranks', 3, 12], ['hand', 2, 12], ['rivals', 1, 3], ['rival', 0, 2], ['wilds', 0, 8], ['extra', -3, 4]]) if (lv[k] != null && !(Number.isInteger(lv[k]) && lv[k] >= lo && lv[k] <= hi)) err(`${p}.${k}`, `${k} is ${lo} to ${hi}`);
            }
          }
          if (game.kit === 'explore-3d') {
            const size = lv.size ?? [20, 20];
            if (!(Array.isArray(size) && size.length === 2 && size.every((v) => Number.isInteger(v) && v >= 8 && v <= 96))) err(`${p}.size`, 'size is [columns, rows], each 8 to 96', '"size": [32, 32]');
            else {
              if (lv.heights != null && (typeof lv.heights !== 'string' || lv.heights.length !== size[0] * size[1] || /[^a-z~]/.test(lv.heights))) err(`${p}.heights`, `heights is one character a cell (${size[0] * size[1]} of them), a to z or ~ for water`);
              const inside = (o) => o && num(o.x) && num(o.y) && o.x >= 0 && o.y >= 0 && o.x < size[0] && o.y < size[1];
              if (!Array.isArray(lv.things) || !lv.things.some((t) => t?.kind === 'item')) err(`${p}.things`, 'the world needs at least one thing to find', '"things": [{ "kind": "item", "x": 12, "y": 9 }]');
              else lv.things.forEach((t, k) => { if (!['item', 'npc', 'tree', 'rock'].includes(t?.kind)) err(`${p}.things[${k}].kind`, `no kind "${t?.kind}"`, 'item, npc, tree or rock'); else if (!inside(t)) err(`${p}.things[${k}]`, 'x and y inside the world'); });
              for (const k of ['goal', 'start']) if (lv[k] != null && !inside(lv[k])) err(`${p}.${k}`, `${k} is { x, y } inside the world`);
            }
          }
          if (game.kit === 'physics-toy') {
            const goal = lv.goal ?? 'topple';
            if (!['topple', 'stack'].includes(goal)) err(`${p}.goal`, `goal is topple or stack (got "${goal}")`);
            const quad = (v, n) => Array.isArray(v) && v.length === n && v.every(num);
            if (goal === 'topple') {
              if (lv.blocks != null && !(Array.isArray(lv.blocks) && lv.blocks.every((b) => quad(b, 4)))) err(`${p}.blocks`, 'blocks are [x, y, width, height], each', '"blocks": [[10, 0.5, 0.4, 1]]');
              if (lv.targets != null && !(Array.isArray(lv.targets) && lv.targets.length && lv.targets.every((b) => quad(b, 3)))) err(`${p}.targets`, 'targets are [x, y, size], at least one', '"targets": [[10, 1.6, 0.5]]');
              if (lv.shots != null && !(Number.isInteger(lv.shots) && lv.shots >= 1 && lv.shots <= 12)) err(`${p}.shots`, 'shots is 1 to 12');
            } else {
              if (lv.pieces != null && !(Array.isArray(lv.pieces) && lv.pieces.length && lv.pieces.every((b) => quad(b, 2)))) err(`${p}.pieces`, 'pieces are [width, height], at least one', '"pieces": [[2, 0.5], [1.5, 0.5]]');
              if (lv.height != null && !(num(lv.height) && lv.height > 0)) err(`${p}.height`, 'height is how high the stack must stand, more than 0');
            }
          }
          if (game.kit === 'platformer') {
            mapCheck(lv.map, `${p}.map`, { need: { '@': 1, D: 1 }, chars: '#-@oE^DC .', err, kind: 'platformer' });
            if (lv.coins != null) { const total = (lv.map ?? []).join('').split('o').length - 1; if (lv.coins > total) err(`${p}.coins`, `the door wants ${lv.coins} coins and the map has ${total}`); }
            if (lv.time != null && !(lv.time > 0)) err(`${p}.time`, 'time is seconds, more than 0');
          }
        });
      }
    }
    const sound = game.sound;
    if (sound != null) {
      if (typeof sound !== 'object' || Array.isArray(sound)) err('sound', 'sound is an object: { music, sfx, volume }', '"sound": { "music": "calm", "sfx": true }');
      else {
        if (sound.music != null && !['calm', 'tense', 'playful', 'none'].includes(sound.music)) err('sound.music', `no music "${sound.music}"`, 'calm, tense, playful or none');
        if (sound.sfx != null && typeof sound.sfx !== 'boolean') err('sound.sfx', 'sfx is true or false');
        if (sound.volume != null && !(num(sound.volume) && sound.volume >= 0 && sound.volume <= 1)) err('sound.volume', 'volume is 0 to 1');
      }
    }
    const checks = game.checks;
    if (checks != null) {
      if (checks.bots != null && (!Array.isArray(checks.bots) || checks.bots.some((b) => !['random', 'greedy', 'planner'].includes(b)))) err('checks.bots', 'bots are random, greedy and planner');
      if (checks.finish != null && parseFinish(checks.finish) == null) err('checks.finish', `finish is a share the planner must finish, as ">= 0.7" (got ${JSON.stringify(checks.finish)})`);
    }
    // art: pictures in place of the kit's shapes (art.js)
    if (game.art != null) {
      if (!ART_ROLES[game.kit] && KITS.includes(game.kit)) warn('art', `the ${game.kit} kit draws its own shapes: art is read by ${Object.keys(ART_ROLES).join(', ')}`);
      else for (const [path, message, fix] of checkArt(game.art, game.kit)) err(path, message, fix);
    }
    for (const k of Object.keys(game)) if (!['engine', 'title', 'pitch', 'kit', 'look', 'feel', 'rules', 'settings', 'levels', 'sound', 'text', 'checks', 'splash', 'credits', 'art'].includes(k)) warn(k, `"${k}" is not a field of game.json; it is kept and not read`);
    const words = `${game.title ?? ''} ${game.pitch ?? ''}`.toLowerCase();
    if (/\b(mario|zelda|pok[eé]mon|pikachu|sonic|tetris|pac-?man|minecraft|fortnite|angry birds|candy crush)\b/.test(words)) warn('pitch', 'it names a game or a character of someone else: make your own (its style can inspire, its characters, names and art cannot be used)');
  }
  if (text) { const places = jsonPlaces(text); for (const e of [...errors, ...warnings]) { const at = places.get(e.path) ?? places.get(e.path.replace(/\.[^.[]+$|\[\d+\]$/, '')); if (at != null) e.line = lineOf(text, at); } }
  return { ok: errors.length === 0, errors, warnings, game: errors.length ? null : game };
}

const LEVEL_EXAMPLE = {
  'puzzle-grid': '"levels": [{ "id": "l1", "goal": "match", "size": [7, 7], "moves": 20, "target": 600 }]',
  platformer: '"levels": [{ "id": "l1", "map": ["@     D", "#######"] }]',
  'top-down': '"levels": [{ "id": "l1", "map": ["#######", "#@...X#", "#######"] }]',
  shmup: '"levels": [{ "id": "l1", "length": 30, "waves": [{ "t": 2, "kind": "line", "n": 5 }], "boss": { "hp": 40 } }]',
  racing: '"levels": [{ "id": "l1", "track": [[0, -40], [38, -12], [24, 34], [-26, 30]], "laps": 2 }]',
  'card-board': '"levels": [{ "id": "l1", "goal": "shed", "hand": 6, "rival": 1 }]',
  'explore-3d': '"levels": [{ "id": "l1", "size": [20, 20], "things": [{ "kind": "item", "x": 15, "y": 15 }] }]',
  'physics-toy': '"levels": [{ "id": "l1", "goal": "topple", "targets": [[10, 1.6, 0.5]], "shots": 3 }]',
};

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
