/**
 * The `clarity export …` command: Clarity's CLI hands its arguments here (src/cli.js in the core package finds this
 * package in the project, or beside it in Clarity's repository).
 *   clarity export godot <scene folder> [options]   a Godot project (godot.js); Unity and Unreal later, by the same door
 */
import { exportGodot, GODOT_USAGE } from './godot.js';

export const USAGE = `Usage:
  clarity export godot <scene folder> [options]   A Clarity scene as a Godot project, held to its JavaScript

${GODOT_USAGE}`;

const VALUED = new Set(['config', 'out', 'work', 'steps', 'godot', 'chrome', 'name', 'bundle']);

/** Options from arguments: --name value, --flag, and the positionals. */
export function parseArgs(args) {
  const o = { _: [] };
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (!a.startsWith('--')) { o._.push(a); continue; }
    const k = a.slice(2);
    if (VALUED.has(k)) { o[k] = args[++i]; if (o[k] === undefined) throw new Error(`--${k} needs a value`); }
    else o[k.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = true;
  }
  return o;
}

/** `clarity export …`: returns the exit code. */
export async function main(args, { log = console.log, err = console.error } = {}) {
  const [target, ...rest] = args;
  if (!target || target === 'help' || target === '--help' || target === '-h') { log(USAGE); return target ? 0 : 1; }
  if (target === 'unity' || target === 'unreal') { err(`clarity export ${target} comes after Godot; it is not written yet.`); return 1; }
  if (target !== 'godot') { err(`No export target ${target}.\n\n${USAGE}`); return 1; }
  let o;
  try { o = parseArgs(rest); } catch (e) { err(e.message); return 1; }
  if (o.help) { log(GODOT_USAGE); return 0; }
  try {
    const r = exportGodot({ scene: o._[0], config: o.config, out: o.out, work: o.work, godot: o.godot, chrome: o.chrome, name: o.name, bundle: o.bundle, discover: o.discover,
      steps: o.steps ? o.steps.split(',').map((s) => s.trim()).filter(Boolean) : undefined, noCheck: o.noCheck, compare: o.compare,
      log: o.json ? undefined : (m) => err(m) });
    if (o.json) { const { report, ...data } = r; log(JSON.stringify(data, null, 2)); }
    else log(r.report);
    return r.ok ? 0 : 1;
  } catch (e) {
    if (o.json) log(JSON.stringify({ ok: false, error: e.message }, null, 2));
    else err(e.message);
    return 1;
  }
}
