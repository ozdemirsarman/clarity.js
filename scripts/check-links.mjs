#!/usr/bin/env node
/**
 * Every link of the site (website/): does it lead somewhere?
 *
 *   node scripts/check-links.mjs              the site's own links: a page, a file, an anchor
 *   node scripts/check-links.mjs --external   also fetch every outside address (needs the network)
 *   node scripts/check-links.mjs --list       print the outside addresses, one per line
 *
 * A link is read from the source: to="…" and href="…" in the pages and components, the
 * addresses in src/*.js, and the demo pages the lists in src/demos.js name. An address built
 * in the page from a list ("/demos/" + id + ".html") is checked through that list.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = path.join(ROOT, 'website');
const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]));
const rel = (f) => path.relative(ROOT, f).replace(/\\/g, '/');

/** The routes the pages folder makes: '/docs/api' → its file. */
function routes() {
  const out = new Map();
  for (const file of walk(path.join(SITE, 'pages')).filter((f) => f.endsWith('.clarity'))) {
    const name = path.relative(path.join(SITE, 'pages'), file).replace(/\\/g, '/').replace(/\.clarity$/, '');
    if (name === 'not-found') continue;
    out.set('/' + name.replace(/(^|\/)index$/, '').replace(/\/$/, ''), file);
  }
  return out;
}

export async function checkLinks({ external = false } = {}) {
  const problems = [];
  const pages = routes();
  const outside = new Map();       // url → [files]
  const sources = [...walk(path.join(SITE, 'pages')), ...walk(path.join(SITE, 'components')), ...walk(path.join(SITE, 'src'))].filter((f) => /\.(clarity|js)$/.test(f));
  sources.push(path.join(SITE, 'index.html'));
  let inside = 0;

  const idsOf = (file) => new Set([...fs.readFileSync(file, 'utf8').matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]));
  const see = (link, file) => {
    if (/^(mailto:|tel:|data:)/.test(link)) return;
    if (/^https?:\/\//.test(link)) {
      if (link.startsWith('https://clarity-js.com')) return see(link.slice('https://clarity-js.com'.length) || '/', file);
      outside.set(link, [...(outside.get(link) ?? []), rel(file)]);
      return;
    }
    inside++;
    const [pathPart, hash] = link.split('#');
    if (!pathPart) {                                             // "#skill": an anchor on this page
      if (hash && !idsOf(file).has(hash)) problems.push(`${rel(file)}: "#${hash}" is not an id on this page`);
      return;
    }
    const clean = pathPart.replace(/\?.*$/, '').replace(/\/$/, '') || '/';
    const page = pages.get(clean === '/' ? '/' : clean) ?? (clean === '/' ? pages.get('') : null);
    if (page) { if (hash && !idsOf(page).has(hash)) problems.push(`${rel(file)}: "${link}": no id "${hash}" on that page`); return; }
    if (fs.existsSync(path.join(SITE, 'public', clean)) || fs.existsSync(path.join(SITE, clean))) return;
    problems.push(`${rel(file)}: "${link}" leads to no page and no file`);
  };

  for (const file of sources) {
    const text = fs.readFileSync(file, 'utf8');
    // (the code samples are samples: only the outside addresses in them are followed)
    const sample = file.endsWith('snippets.js');
    for (const m of sample ? [] : text.matchAll(/\b(to|href|src|content)=(?:"([^"{}]+)"|\{\s*"([^"]+)"\s*\})/g)) {
      const link = m[2] ?? m[3];
      if (/&lt;[^&]{0,40}$/.test(text.slice(Math.max(0, m.index - 40), m.index))) continue;    // markup shown as text
      if (m[1] === 'content' ? /^(\/|https?:\/\/)/.test(link) : /^(\/|#|https?:\/\/)/.test(link)) see(link, file);
    }
    for (const m of text.matchAll(/['"`\s](https?:\/\/[\w-]+\.[^'"`\s)<]+)/g)) if (!/w3\.org|localhost|mysite\.com|example\.com|api\.mysite/.test(m[1])) see(m[1].replace(/[.,;:]+$/, ''), file);
  }
  // the demo pages the lists name
  const { DEMOS, APPS } = await import(pathToFileURL(path.join(SITE, 'src/demos.js')).href);
  for (const d of [...DEMOS, ...APPS]) see(`/demos/${d.id}.html`, path.join(SITE, 'src/demos.js'));
  // the sitemap names pages that are there
  for (const m of fs.readFileSync(path.join(SITE, 'public/sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)) see(m[1], path.join(SITE, 'public/sitemap.xml'));

  if (external) {
    // what an assistant is told to read must reach it as text (a .md some servers send as binary data)
    for (const file of ['/clarity-skill.txt', '/llms.txt']) {
      try {
        const res = await fetch('https://clarity-js.com' + file);
        const type = res.headers.get('content-type') ?? '';
        if (res.status !== 200 || !type.startsWith('text/')) problems.push(`https://clarity-js.com${file} is served as ${res.status} ${type || 'no type'}: an assistant cannot read it`);
      } catch (e) { problems.push(`https://clarity-js.com${file} could not be reached: ${e.message}`); }
    }
    for (const [url, files] of outside) {
      try {
        let res = await fetch(url, { method: 'HEAD', redirect: 'follow', headers: { 'user-agent': 'clarity-link-check' } });
        if (res.status === 405 || res.status === 403 || res.status === 404) res = await fetch(url, { redirect: 'follow', headers: { 'user-agent': 'Mozilla/5.0 clarity-link-check' } });
        if (res.status === 401 || res.status === 403) continue;      // it answered, and will not talk to a script (npm does this): a person gets the page
        if (res.status >= 400) problems.push(`${url} answers ${res.status} (in ${[...new Set(files)].join(', ')})`);
      } catch (e) { problems.push(`${url} could not be reached: ${e.message} (in ${[...new Set(files)].join(', ')})`); }
    }
  }
  return { problems, inside, pages: pages.size, outside: [...outside.keys()].sort() };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { problems, inside, pages, outside } = await checkLinks({ external: process.argv.includes('--external') });
  if (process.argv.includes('--list')) { console.log(outside.join('\n')); process.exit(0); }
  for (const p of problems) console.error('✗ ' + p);
  console.log(`${problems.length ? '✗' : '✓'} ${pages} pages: ${inside} links inside the site, ${outside.length} addresses outside it${process.argv.includes('--external') ? ' (fetched)' : ' (not fetched: --external)'}` + (problems.length ? `; ${problems.length} problem(s)` : ''));
  process.exit(problems.length ? 1 : 0);
}
