// @clarity-js/agent — ship: put a built site, app or game where people can open it. Each target is the host's own
// command-line tool, run with the user's key from the key store (in its environment, never on the command line):
//
//   const s = shipper({ root, keys })
//   s.plan({ target: 'netlify', dir: 'dist' })   // → { command: 'npx …', env: ['NETLIFY_AUTH_TOKEN'], … }
//   await s.ship({ target: 'netlify', dir: 'dist' })
//
// Publishing leaves the computer, so the agent's tool for it has risk 'publish': it is always asked.

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { inside } from './tools.js';

/** Where a build can go. `args(o)` is the command; `keyEnv` is what its tool reads; `need` what it must be told. */
export const TARGETS = {
  netlify: { name: 'Netlify', keyEnv: 'NETLIFY_AUTH_TOKEN', docs: 'https://docs.netlify.com/cli/get-started/', args: (o) => ['npx', '--yes', 'netlify-cli', 'deploy', '--prod', `--dir=${o.dir}`, ...(o.site ? [`--site=${o.site}`] : [])] },
  cloudflare: { name: 'Cloudflare Pages', keyEnv: 'CLOUDFLARE_API_TOKEN', extraEnv: ['CLOUDFLARE_ACCOUNT_ID'], need: ['project'], docs: 'https://developers.cloudflare.com/pages/', args: (o) => ['npx', '--yes', 'wrangler', 'pages', 'deploy', o.dir, `--project-name=${o.project}`, ...(o.branch ? [`--branch=${o.branch}`] : [])] },
  vercel: { name: 'Vercel', docs: 'https://vercel.com/docs/cli', note: 'signed in with `npx vercel login` first', args: (o) => ['npx', '--yes', 'vercel', 'deploy', o.dir, '--prod', '--yes'] },
  'github-pages': { name: 'GitHub Pages', docs: 'https://github.com/tschaub/gh-pages', note: 'pushes the folder to the gh-pages branch of this repository\'s origin', args: (o) => ['npx', '--yes', 'gh-pages', '-d', o.dir, ...(o.branch ? ['-b', o.branch] : [])] },
  surge: { name: 'Surge', keyEnv: 'SURGE_TOKEN', extraEnv: ['SURGE_LOGIN'], need: ['domain'], docs: 'https://surge.sh/help/', args: (o) => ['npx', '--yes', 'surge', o.dir, o.domain] },
  itch: { name: 'itch.io (butler)', keyEnv: 'BUTLER_API_KEY', need: ['game'], docs: 'https://itch.io/docs/butler/', note: 'needs butler installed', args: (o) => ['butler', 'push', o.dir, `${o.game}:${o.channel ?? 'html5'}`] },
};

/** The shipper for a project. keys: the key store; config: { target: { site, project, game, … } } from agent.json. */
export function shipper({ root = process.cwd(), keys, config = {}, env = process.env, spawnImpl = spawn } = {}) {
  const keyFor = (target) => { const t = TARGETS[target]; return t.keyEnv ? env[t.keyEnv] ?? keys?.get(target) ?? null : null; };
  return {
    targets: TARGETS,
    /** What would run, and what it is missing: → { target, name, dir, argv, command, env: [names], missing: [..] } */
    plan({ target, dir, ...more }) {
      const t = TARGETS[target];
      if (!t) throw new Error(`No target "${target}". Targets: ${Object.keys(TARGETS).join(', ')}.`);
      const o = { ...(config[target] ?? {}), ...more };
      o.dir = dir ?? o.dir ?? (['dist', 'build', 'out', 'public'].find((d) => fs.existsSync(path.join(root, d))) ?? '.');
      inside(root, o.dir);   // the folder must be the project's
      if (!fs.existsSync(path.join(root, o.dir))) throw new Error(`There is no ${o.dir} folder to ship. Build first (npm run build), or say which folder.`);
      const missing = (t.need ?? []).filter((k) => !o[k]).map((k) => `${k} (say it, or set ship.${target}.${k} in .clarity/agent.json)`);
      const argv = t.args({ ...Object.fromEntries((t.need ?? []).map((k) => [k, `<${k}>`])), ...o });   // what is missing shows as <game>
      return { target, name: t.name, dir: o.dir, argv, command: argv.join(' '), env: [t.keyEnv, ...(t.extraEnv ?? [])].filter(Boolean), keySet: !t.keyEnv || !!keyFor(target), missing, note: t.note ?? null, docs: t.docs };
    },
    /** Run it; → { ok, code, url, output } (the last of what it printed, and the first https address in it). */
    ship(args, { signal, onOutput } = {}) {
      const p = this.plan(args);
      if (p.missing.length) return Promise.reject(new Error(`${p.name} needs: ${p.missing.join('; ')}.`));
      const t = TARGETS[p.target], key = keyFor(p.target), childEnv = { ...env, ...(key ? { [t.keyEnv]: key } : {}) };
      // what is not secret (an account id) can sit in agent.json: ship.cloudflare.env.CLOUDFLARE_ACCOUNT_ID
      for (const name of t.extraEnv ?? []) { const v = env[name] ?? config[p.target]?.env?.[name]; if (v) childEnv[name] = v; }
      return new Promise((resolve, reject) => {
        let output = '';
        const child = spawnImpl(p.argv[0], p.argv.slice(1), { cwd: root, env: childEnv, signal, stdio: ['ignore', 'pipe', 'pipe'] });
        const take = (d) => { const s = String(d); output = (output + s).slice(-20000); onOutput?.(s); };
        child.stdout?.on('data', take); child.stderr?.on('data', take);
        child.on('error', (e) => reject(new Error(e.code === 'ENOENT' ? `${p.argv[0]} is not installed (${p.docs}).` : e.message)));
        child.on('close', (code) => {
          const urls = [...output.matchAll(/https:\/\/[^\s'")\]]+/g)].map((m) => m[0]).filter((u) => !/docs\.|\/help|github\.com\/tschaub/.test(u));
          resolve({ ok: code === 0, code, url: urls.at(-1) ?? null, output: output.slice(-4000), target: p.target, dir: p.dir });
        });
      });
    },
  };
}

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
/** ship, for the agent: always asked, since it publishes. */
export function shipTool(s) {
  return {
    name: 'ship', risk: 'publish',
    description: `Publish a built folder (dist by default) to a host: ${Object.entries(TARGETS).map(([k, t]) => `${k} (${t.name})`).join(', ')}. Build it first. The user is always asked.`,
    inputSchema: obj({
      target: { type: 'string', enum: Object.keys(TARGETS) }, dir: { type: 'string', description: 'The folder to publish, from the project\'s root.' },
      site: { type: 'string', description: 'Netlify: the site id.' }, project: { type: 'string', description: 'Cloudflare Pages: the project name.' },
      domain: { type: 'string', description: 'Surge: the domain.' }, game: { type: 'string', description: 'itch.io: user/game.' }, channel: { type: 'string', description: 'itch.io: the channel (html5, windows, mac, linux).' },
    }, ['target']),
    summary: (a) => { try { return `publish with ${s.plan(a).command}`; } catch { return `publish to ${a.target}`; } },
    async run(args, { signal }) {
      const r = await s.ship(args, { signal });
      return { text: r.ok ? `Published to ${TARGETS[r.target].name}${r.url ? `: ${r.url}` : ''}.` : `${TARGETS[r.target].name} stopped with code ${r.code}:\n${r.output}`, error: !r.ok, data: r };
    },
  };
}
