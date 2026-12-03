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
  // your own server (and hosts that give SSH, such as Hostinger's): rsync over ssh, with the keys ssh already has
  rsync: { name: 'A server over SSH (rsync)', need: ['host', 'path'], aliases: ['ssh', 'hostinger', 'server'], docs: 'https://rsync.samba.org', note: 'uses your ssh keys; --delete makes the folder match', args: (o) => ['rsync', '-az', '--delete', `${o.dir.replace(/\/$/, '')}/`, `${o.host}:${o.path}`] },
  'gitlab-pages': { name: 'GitLab Pages', docs: 'https://docs.gitlab.com/user/project/pages/', note: 'writes a pages job into .gitlab-ci.yml if there is none, then pushes the branch', prepare: 'gitlabPages', args: (o) => ['git', 'push', o.remote ?? 'origin', 'HEAD'] },
  fly: { name: 'Fly.io', noDir: true, keyEnv: 'FLY_API_TOKEN', docs: 'https://fly.io/docs/flyctl/deploy/', note: 'needs flyctl and a fly.toml', args: (o) => ['flyctl', 'deploy', '--remote-only', ...(o.app ? ['--app', o.app] : [])] },
  railway: { name: 'Railway', noDir: true, keyEnv: 'RAILWAY_TOKEN', docs: 'https://docs.railway.com/guides/cli', args: (o) => ['npx', '--yes', '@railway/cli', 'up', '--detach', ...(o.service ? ['--service', o.service] : [])] },
  render: { name: 'Render (deploy hook)', noDir: true, keyEnv: 'RENDER_DEPLOY_HOOK', docs: 'https://render.com/docs/deploy-hooks', note: 'the key is the service\'s deploy hook address; Render builds from your repository', hook: true, args: () => ['POST', '<deploy hook>'] },
  digitalocean: { name: 'DigitalOcean App Platform', noDir: true, keyEnv: 'DIGITALOCEAN_ACCESS_TOKEN', need: ['app'], docs: 'https://docs.digitalocean.com/reference/doctl/reference/apps/create-deployment/', note: 'needs doctl', args: (o) => ['doctl', 'apps', 'create-deployment', o.app, '--wait'] },
  firebase: { name: 'Firebase Hosting', noDir: true, docs: 'https://firebase.google.com/docs/hosting', note: 'signed in with `npx firebase-tools login` first; needs firebase.json', args: (o) => ['npx', '--yes', 'firebase-tools', 'deploy', '--only', 'hosting', ...(o.project ? ['--project', o.project] : [])] },
  poki: { name: 'Poki', docs: 'https://www.npmjs.com/package/@poki/cli', note: 'you sign in once yourself: npx @poki/cli auth login; and once: npx @poki/cli init --game <id> --build-dir dist', args: (o) => ['npx', '--yes', '@poki/cli', 'versions', 'upload', '--build-dir', o.dir, '--wait'] },
  steam: { name: 'Steam (steamcmd)', noDir: true, need: ['user', 'vdf'], docs: 'https://partner.steamgames.com/doc/sdk/uploading', note: 'needs steamcmd and an app_build .vdf; Steam Guard asks you in its own window', args: (o) => ['steamcmd', '+login', o.user, '+run_app_build', o.vdf, '+quit'] },
  'google-play': { name: 'Google Play (fastlane supply)', noDir: true, need: ['aab', 'package', 'jsonKey'], docs: 'https://docs.fastlane.tools/actions/supply/', note: 'needs fastlane and a service-account JSON key', args: (o) => ['fastlane', 'supply', '--aab', o.aab, '--package_name', o.package, '--track', o.track ?? 'internal', '--json_key', o.jsonKey] },
  'app-store': { name: 'App Store Connect (TestFlight)', noDir: true, need: ['ipa', 'apiKey', 'issuer'], docs: 'https://developer.apple.com/help/app-store-connect/manage-builds/upload-builds', note: 'macOS with Xcode; the .p8 key in ~/.appstoreconnect/private_keys', args: (o) => ['xcrun', 'altool', '--upload-app', '-f', o.ipa, '-t', o.platform ?? 'ios', '--apiKey', o.apiKey, '--apiIssuer', o.issuer] },
  'meta-horizon': { name: 'Meta Horizon Store (Quest)', noDir: true, keyEnv: 'META_APP_SECRET', need: ['appId', 'apk'], docs: 'https://developers.meta.com/horizon/resources/publish-reference-platform-command-line-utility/', note: 'needs ovr-platform-util; its secret goes on its command line, as the tool requires', secretArg: '--app-secret', args: (o) => ['ovr-platform-util', 'upload-quest-build', '--app-id', o.appId, '--apk', o.apk, '--channel', o.channel ?? 'ALPHA'] },
};
const ALIASES = Object.fromEntries(Object.entries(TARGETS).flatMap(([k, t]) => (t.aliases ?? []).map((a) => [a, k])));
export const targetOf = (name) => (TARGETS[name] ? name : ALIASES[name] ?? name);

// GitLab Pages publishes what a job named "pages" leaves in public/: the job builds the project in CI
export const GITLAB_PAGES_JOB = (dir) => `pages:
  stage: deploy
  image: node:22
  script:
    - npm ci
    - npm run build
    - rm -rf public && cp -r ${dir} public
  artifacts:
    paths:
      - public
  rules:
    - if: $CI_COMMIT_BRANCH == $CI_DEFAULT_BRANCH
`;

/** The shipper for a project. keys: the key store; config: { target: { site, project, game, … } } from agent.json. */
export function shipper({ root = process.cwd(), keys, config = {}, env = process.env, spawnImpl = spawn, fetchImpl = globalThis.fetch } = {}) {
  const keyFor = (target) => { const t = TARGETS[target]; return t.keyEnv ? env[t.keyEnv] ?? keys?.get(target) ?? null : null; };
  return {
    targets: TARGETS,
    /** What would run, and what it is missing: → { target, name, dir, argv, command, env: [names], missing: [..] } */
    plan({ target: asked, dir, ...more }) {
      const target = targetOf(asked), t = TARGETS[target];
      if (!t) throw new Error(`No target "${asked}". Targets: ${Object.keys(TARGETS).join(', ')}.`);
      const o = { ...(config[target] ?? {}), ...more };
      o.dir = dir ?? o.dir ?? (['dist', 'build', 'out', 'public'].find((d) => fs.existsSync(path.join(root, d))) ?? '.');
      inside(root, o.dir);   // the folder must be the project's
      if (!t.noDir && !fs.existsSync(path.join(root, o.dir))) throw new Error(`There is no ${o.dir} folder to ship. Build first (npm run build), or say which folder.`);
      const missing = (t.need ?? []).filter((k) => !o[k]).map((k) => `${k} (say it, or set ship.${target}.${k} in .clarity/agent.json)`);
      const argv = t.args({ ...Object.fromEntries((t.need ?? []).map((k) => [k, `<${k}>`])), ...o });   // what is missing shows as <game>
      return { target, name: t.name, dir: o.dir, argv, command: argv.join(' '), env: [t.keyEnv, ...(t.extraEnv ?? [])].filter(Boolean), keySet: !t.keyEnv || !!keyFor(target), missing, note: t.note ?? null, docs: t.docs };
    },
    /** Run it; → { ok, code, url, output } (the last of what it printed, and the first https address in it). */
    async ship(args, { signal, onOutput } = {}) {
      const p = this.plan(args);
      if (p.missing.length) throw new Error(`${p.name} needs: ${p.missing.join('; ')}.`);
      const t = TARGETS[p.target], key = keyFor(p.target);
      if (t.hook) {   // a deploy hook: one POST to the address kept as its key
        if (!key) throw new Error(`${p.name} needs its deploy hook: clarity keys set ${p.target}`);
        const res = await fetchImpl(key, { method: 'POST', signal });
        const text = await res.text().catch(() => '');
        return { ok: res.ok, code: res.status, url: null, output: text.slice(0, 2000), target: p.target, dir: p.dir };
      }
      if (t.prepare === 'gitlabPages') {
        const ci = path.join(root, '.gitlab-ci.yml');
        if (!fs.existsSync(ci)) { fs.writeFileSync(ci, GITLAB_PAGES_JOB(p.dir)); onOutput?.('Wrote .gitlab-ci.yml with a pages job. Commit it, then ship again.\n'); return { ok: false, code: null, url: null, output: 'Wrote .gitlab-ci.yml with a pages job: commit it, then ship again.', target: p.target, dir: p.dir, wrote: '.gitlab-ci.yml' }; }
        if (!/^pages\s*:/m.test(fs.readFileSync(ci, 'utf8'))) throw new Error('.gitlab-ci.yml has no pages job: add one (see GITLAB_PAGES_JOB), or publish with another target.');
      }
      if (t.secretArg) { if (!key) throw new Error(`${p.name} needs its secret: clarity keys set ${p.target}`); p.argv.push(t.secretArg, key); }
      const childEnv = { ...env, ...(key && !t.secretArg ? { [t.keyEnv]: key } : {}) };
      // what is not secret (an account id) can sit in agent.json: ship.cloudflare.env.CLOUDFLARE_ACCOUNT_ID
      for (const name of t.extraEnv ?? []) { const v = env[name] ?? config[p.target]?.env?.[name]; if (v) childEnv[name] = v; }
      return await new Promise((resolve, reject) => {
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
      host: { type: 'string', description: 'rsync: user@host.' }, path: { type: 'string', description: 'rsync: the folder on the server.' }, app: { type: 'string', description: 'Fly.io or DigitalOcean: the app.' },
      user: { type: 'string', description: 'Steam: the build account.' }, vdf: { type: 'string', description: 'Steam: the app_build .vdf.' }, aab: { type: 'string' }, package: { type: 'string' }, jsonKey: { type: 'string' },
      ipa: { type: 'string' }, apiKey: { type: 'string', description: 'App Store Connect: the API key id.' }, issuer: { type: 'string' }, appId: { type: 'string' }, apk: { type: 'string' }, service: { type: 'string' },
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
