// @clarity-js/agent — the user's keys stay on the user's computer. A key is read from, in order: the
// environment (ANTHROPIC_API_KEY …), the system's keychain (macOS `security`, Linux `secret-tool` when it is
// there), and last a file only its owner can read (~/.config/clarity/keys.json, mode 600). A key is never
// printed: list() shows its last four characters.

import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';

const SERVICE = 'clarity-agent';
export const configDir = (env = process.env) => env.CLARITY_CONFIG_DIR ?? path.join(env.XDG_CONFIG_HOME ?? path.join(os.homedir(), '.config'), 'clarity');
export const mask = (k) => (k ? `…${String(k).slice(-4)}` : '');

function keychain(env) {
  if (env.CLARITY_KEYS === 'file') return null;
  if (process.platform === 'darwin') return {
    get: (id) => { const r = spawnSync('security', ['find-generic-password', '-s', SERVICE, '-a', id, '-w'], { encoding: 'utf8' }); return r.status === 0 ? r.stdout.trim() : null; },
    set: (id, v) => spawnSync('security', ['add-generic-password', '-U', '-s', SERVICE, '-a', id, '-w', v]).status === 0,
    remove: (id) => spawnSync('security', ['delete-generic-password', '-s', SERVICE, '-a', id]).status === 0,
  };
  if (process.platform === 'linux' && spawnSync('sh', ['-c', 'command -v secret-tool']).status === 0) return {
    get: (id) => { const r = spawnSync('secret-tool', ['lookup', 'service', SERVICE, 'account', id], { encoding: 'utf8' }); return r.status === 0 && r.stdout ? r.stdout.trim() : null; },
    set: (id, v) => spawnSync('secret-tool', ['store', '--label', `Clarity Agent: ${id}`, 'service', SERVICE, 'account', id], { input: v }).status === 0,
    remove: (id) => spawnSync('secret-tool', ['clear', 'service', SERVICE, 'account', id]).status === 0,
  };
  return null;
}

/** The key store. `envName(id)` says which environment variable holds a key (the provider's or the connector's). */
export function keyStore({ env = process.env, envName = () => null } = {}) {
  const file = path.join(configDir(env), 'keys.json');
  const read = () => { try { return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { return {}; } };
  const write = (o) => { fs.mkdirSync(path.dirname(file), { recursive: true, mode: 0o700 }); fs.writeFileSync(file, JSON.stringify(o, null, 2), { mode: 0o600 }); fs.chmodSync(file, 0o600); };
  const kc = keychain(env);
  return {
    get(id) {
      const name = [envName(id)].flat().find((n) => n && env[n]);   // a service may be known by more than one name
      if (name) return env[name];
      const k = kc?.get(id); if (k) return k;
      return read()[id] ?? null;
    },
    where(id) { const name = [envName(id)].flat().find((n) => n && env[n]); if (name) return `$${name}`; if (kc?.get(id)) return 'keychain'; return read()[id] ? file : null; },
    set(id, value) { if (!value) throw new Error('No key given.'); if (kc?.set(id, value)) return 'keychain'; write({ ...read(), [id]: value }); return file; },
    remove(id) { kc?.remove(id); const o = read(); if (id in o) { delete o[id]; write(o); } },
    list(ids) { return ids.map((id) => { const k = this.get(id); return { id, set: !!k, masked: mask(k), where: k ? this.where(id) : null }; }); },
  };
}
