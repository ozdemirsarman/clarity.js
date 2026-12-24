/**
 * The game's own Godot files (stage 3 of `clarity export godot`), made from templates (godot/templates/) with what
 * was found in the scene; none of them is written by hand:
 *   <name>_game.gd   the host: the page, the components in it and the scene they hold, tied together and started;
 *                    and a check for a machine nobody sits at (--shot, --at, --run, --state) that steps the page on a
 *                    clock of its own, so a picture of the game at a moment is the same every time
 *   <name>_pad.gd    a gamepad said to the page as the keys and clicks it knows (the page has no gamepad of its own)
 *   game.tscn        the game: the host, and the scene the exporter made under it
 * The gamepad is suggested by the keys the page listens for (tools/discover-page.mjs tried every one): the stick and
 * the d-pad hold the arrows, A is Space (or Enter), Start is what pauses. What the source cannot say (that X is a
 * kickflip) is written in the scene's clarity.export.json as `pad`, button by button over the suggestion; the report
 * lists the page's keys no button reaches.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const TEMPLATES = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../godot/templates');
/** The buttons a pad mapping may name, and Godot's name of each. */
export const BUTTONS = { A: 'JOY_BUTTON_A', B: 'JOY_BUTTON_B', X: 'JOY_BUTTON_X', Y: 'JOY_BUTTON_Y',
  LB: 'JOY_BUTTON_LEFT_SHOULDER', RB: 'JOY_BUTTON_RIGHT_SHOULDER', Start: 'JOY_BUTTON_START', Select: 'JOY_BUTTON_BACK' };
const ARROWS = ['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'];
const RESERVED = new Set(['and', 'as', 'assert', 'await', 'break', 'breakpoint', 'class', 'class_name', 'const', 'continue',
  'elif', 'else', 'enum', 'extends', 'for', 'func', 'if', 'in', 'is', 'match', 'not', 'or', 'pass', 'preload', 'return',
  'self', 'signal', 'static', 'super', 'var', 'void', 'when', 'while', 'yield', 'PI', 'TAU', 'INF', 'NAN']);
const gd = (s) => JSON.stringify(String(s));
const safe = (n) => (RESERVED.has(n) ? n + '_' : n);
const partOf = (selector) => /^\[data-part="([^"]+)"\]$/.exec(selector)?.[1] ?? selector;
const keyOf = (k) => (k === 'Space' ? ' ' : k);
const said = (v) => (v.startsWith('click ') ? `a click on ${v.slice(6)}` : v === ' ' ? 'Space' : v);
export const hostFiles = (name) => ({ game: `${name}_game.gd`, pad: `${name}_pad.gd`, scene: 'game.tscn' });

/** A way into a state as discover-page writes it ("click [data-part=…]", "key f") → [how, what] as the host takes it. */
export function wayOf(go) {
  return go.startsWith('click ') ? ['click', partOf(go.slice(6))] : ['key', keyOf(go.slice(4))];
}

/** The gamepad the page's own keys suggest. */
export function suggestPad(pageFound) {
  const keys = pageFound?.tried?.keys ?? [], pad = {};
  if (keys.includes(' ')) pad.A = ' ';
  else if (keys.includes('Enter')) pad.A = 'Enter';
  const pause = pageFound?.pause;
  if (pause?.key) pad.Start = keyOf(pause.key);
  else if (pause?.sel) pad.Start = 'click ' + partOf(pause.sel);
  const stick = ARROWS.map((a) => (keys.includes(a) ? a : ''));
  while (stick.length > 2 && !stick.at(-1)) stick.pop();
  if (stick.some(Boolean)) pad.stick = stick;
  return pad;
}

/**
 * The gamepad: the suggestion, then the file's `pad` button by button (null or "" takes a button away). Says where each
 * came from, which of its keys or clicks the page does not know, and which of the page's keys no button reaches.
 */
export function padOf(pageFound, given, table) {
  const suggested = suggestPad(pageFound), pad = { ...suggested }, from = {};
  for (const k of Object.keys(suggested)) from[k] = 'suggested';
  for (const [k, v] of Object.entries(given ?? {})) {
    if (k.startsWith('$')) continue;
    if (k !== 'stick' && !BUTTONS[k]) throw new Error(`pad: there is no button ${k} (${Object.keys(BUTTONS).join(', ')}, stick)`);
    if (v === null || v === '') { delete pad[k]; from[k] = 'taken away'; continue; }
    if (k === 'stick' ? !Array.isArray(v) || v.length < 2 || v.length > 4 : typeof v !== 'string') throw new Error(`pad: ${k} is ${k === 'stick' ? 'the arrows [left, right, up, down]' : 'a key or "click <part>"'}`);
    pad[k] = k === 'stick' ? v.map((x) => keyOf(x ?? '')) : keyOf(v);
    if (JSON.stringify(pad[k]) !== JSON.stringify(suggested[k])) from[k] = 'file';   // the file saying what was suggested changes nothing
  }
  const keys = pageFound?.tried?.keys ?? [];
  const clicks = new Set((table?.events ?? []).filter((e) => e.event === 'click').map((e) => e.part));
  const unknown = [], reached = new Set();
  for (const [k, v] of Object.entries(pad)) for (const x of k === 'stick' ? v : [v]) {
    if (!x) continue;
    if (x.startsWith('click ')) { if (!clicks.has(x.slice(6))) unknown.push(`${k}: ${x} (no part of that name takes a click)`); }
    else if (!keys.includes(x)) unknown.push(`${k}: ${said(x)} (the page does not listen for it)`);
    else reached.add(x);
  }
  return { pad, from, suggested, unknown, unbound: keys.filter((k) => !reached.has(k)) };
}

/** One line per button, as the files' own comments say it. */
export function padLines(pad) {
  const buttons = Object.keys(BUTTONS).filter((b) => pad[b]).map((b) => `${b}: ${said(pad[b])}`);
  const stick = (pad.stick ?? []).filter(Boolean);
  return [...buttons, ...(stick.length ? [`the stick and the d-pad: ${stick.join(' ')}`] : [])];
}

const fill = (template, values) => {
  let text = fs.readFileSync(path.join(TEMPLATES, template), 'utf8');
  for (const [k, v] of Object.entries(values)) text = text.replaceAll(`__${k}__`, v);
  const left = /__[A-Z_]+__/.exec(text);
  if (left) throw new Error(`${template}: ${left[0]} was not filled`);
  return text;
};
const comment = (lines) => lines.map((l) => `##   ${l}`).join('\n');

/**
 * The host, its gamepad and the game's scene for one exported scene.
 *   name, title, node      the scene's name (its folder), its title, the game's node (the title in PascalCase)
 *   top                    the page as discover.js found it ({ rel, class, component })
 *   components             the scene's components ({ component, class, rel })
 *   kept                   component → what its function gives back (it holds the scene if that has created and scene)
 *   table                  the page's bindings (page-bindings.json): its children, its events
 *   pageFound              what trying the page found (page-found.json): its states, its keys, its pause
 *   code                   what js2gd carried ({ file, out, why }), for the files' own comments
 *   sound                  whether the scene has sound (the clips are under res://<name>/sound/)
 *   pad, padFile           the file's pad mapping and the file's name
 * Returns { files: { name: text }, holder, pad } and throws when the page is one it cannot host yet.
 */
export function makeHost({ name, title, node, top, components, kept, table, pageFound, code, sound, pad: given, padFile, made = false }) {
  const holds = (tag) => ['created', 'scene'].every((k) => (kept.get(tag) ?? []).includes(k));
  const holders = table.children.filter((c) => holds(c.tag));
  if (holders.length !== 1) throw new Error(holders.length
    ? `${holders.length} components in the page hold a <Scene> (${holders.map((c) => c.tag).join(', ')}): one only, for now`
    : 'no component in the page holds a <Scene> (gives back created and scene): the host cannot tie the picture to the code yet');
  const holder = holders[0], holderOf = components.find((c) => c.component === holder.tag);
  const makers = table.children.map((c) => {
    const comp = components.find((x) => x.component === c.tag);
    if (!comp) throw new Error(`<${c.tag}> in the page is not one of the scene's own components: it cannot be made in Godot yet`);
    const params = c.params.map(safe).join(', ');
    return `\t\t${gd(c.tag)}: func(${params}): return ${comp.class}.${c.tag}(${params})`;
  }).join(',\n');
  const states = pageFound?.states ?? [];
  const p = padOf(pageFound, given, table);
  const files = hostFiles(name);
  const width = Math.max(...code.map((c) => (c.file === top.rel ? `${c.out}, page-bindings.json` : c.out).length));
  const carried = code.map((c) => `${(c.file === top.rel ? `${c.out}, page-bindings.json` : c.out).padEnd(width)}  ${c.file}, ${c.why}`);
  const suggestedHere = Object.keys(p.pad).filter((k) => p.from[k] === 'suggested'), fromFile = Object.keys(p.pad).filter((k) => p.from[k] === 'file');
  const whence = fromFile.length
    ? `${suggestedHere.length ? `${suggestedHere.join(', ')} as the page's keys suggest, ` : ''}${fromFile.join(', ')} from ${padFile ? path.basename(padFile) : 'the file'}`
    : "as the page's keys suggest";
  const stick = [...(p.pad.stick ?? [])];
  while (stick.length < 4) stick.push('');

  const game = fill('game.gd.in', {
    TITLE: title, NAME: name, PAD: files.pad,
    CARRIED: comment(carried),
    CONTROLS: comment(padLines(p.pad).length ? padLines(p.pad) : ['(no button: the page listens for no key a gamepad could give)']),
    STATE_NAMES: states.map((s) => s.name).join(', ') || 'it has none',
    STATES: states.length ? '\n' + states.map((s) => `\t${gd(s.name)}: [${wayOf(s.go).map(gd).join(', ')}],`).join('\n') + '\n' : '',
    TOP_FILE: top.rel, HOLDER_FILE: holderOf.rel,
    AUDIO: sound ? `\tClarityAudio.dir = ${gd(`res://${name}/sound/`)}\n` : '',
    // what the scene's making functions hold, as the play wrote it down (stage 5): read before anything is made, tied after
    MADE: made ? `\tClarity.load_made(${gd(`res://${name}/game/made.json`)})\n` : '',
    MADE_TIED: made ? `\tprint("clarity: %d things the play wrote down tied to the scene by their place" % Clarity.bind_made(scene))\n` : '',
    TOP: `${top.class}.${top.component}()`,
    MAKERS: makers, HOLDER_PART_GD: gd(holder.part),
  });
  const padText = fill('pad.gd.in', {
    TITLE: title, FROM: whence,
    CONTROLS: comment(padLines(p.pad).length ? padLines(p.pad) : ['(no button)']),
    UNBOUND: p.unbound.map(said).join(', ') || 'none',
    KEYS: Object.keys(BUTTONS).filter((b) => p.pad[b] && !p.pad[b].startsWith('click ')).map((b) => `${BUTTONS[b]}: ${gd(p.pad[b])}`).join(', '),
    CLICKS: Object.keys(BUTTONS).filter((b) => p.pad[b]?.startsWith('click ')).map((b) => `${BUTTONS[b]}: ${gd(p.pad[b].slice(6))}`).join(', '),
    ACROSS: stick.slice(0, 2).map(gd).join(', '), UPDOWN: stick.slice(2, 4).map(gd).join(', '),
  });
  const scene = fill('game.tscn.in', { NAME: name, GAME: files.game, NODE: node });
  return { files: { [files.game]: game, [files.pad]: padText, [files.scene]: scene }, holder: { tag: holder.tag, part: holder.part, file: holderOf.rel }, pad: p };
}
