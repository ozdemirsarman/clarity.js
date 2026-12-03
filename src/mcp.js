/**
 * Clarity.js — an MCP server: any agent that speaks the Model Context Protocol can read and play
 * a Clarity page.
 *
 *   $ npx clarity mcp                                   # the server, on stdio (an MCP client starts it)
 *   $ npx clarity mcp --open http://localhost:5173      # and open the page for the agent
 *   $ npx clarity mcp --make                            # and the tools for building with Clarity (mcp-make.js)
 *
 *   // in the page
 *   import { connectAgent } from '@ozsarman/clarityjs/agent'
 *   connectAgent()
 *
 * Two halves. Towards the agent it speaks MCP over stdio. Towards the page it is a small server
 * on 127.0.0.1 that the page connects to: the agent's requests go to the page, the page's answers
 * come back. Nothing here knows any game: the tools are made of what the page's `ai:` contracts
 * allow, and the page refuses whatever they do not.
 *
 * The protocol: MCP revision 2026-07-28 (no handshake: each request says which version it speaks;
 * `server/discover` says which this server does), and the revisions before it, which begin with
 * `initialize`. Both are answered, each in its own way.
 *
 * Node only. No dependencies.
 *
 * Author: Özdemir Şarman
 */

import http from 'node:http';
import { createInterface } from 'node:readline';
import { VERSION } from './version.js';
import { checkProject, listRoutes } from './dev-tools.js';
import { MAKE_TOOLS } from './mcp-make.js';

/** The revisions spoken without a handshake, and those that begin with `initialize`. Newest first. */
export const MODERN = ['2026-07-28'];
export const LEGACY = ['2025-11-25', '2025-06-18', '2025-03-26', '2024-11-05'];
const K = 'io.modelcontextprotocol/';
const SERVER = { name: 'clarity', title: 'Clarity.js', version: VERSION };
const HOW = 'Tools for reading and playing a Clarity.js page that is open in a browser. Start with clarity_games: it lists the components on the page that have a contract, what may be read from each and what may be done. Then clarity_read and clarity_act. For a game, clarity_clock can hold time and move it on frame by frame, so nothing happens between your moves. clarity_view says what is on the page in words; clarity_screenshot gives a picture of the scene. If no page is connected, ask the person to open theirs with ?agent added to its address. To work on the project itself: clarity_check after every change you make (what does not compile, what is almost surely a mistake, and the types, each with file and line), clarity_routes for the pages and their addresses, and clarity_logs for what the page wrote to its console, its uncaught errors and the build errors the dev server showed it.';

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const PAGE = { type: 'string', description: 'Which page, when more than one is connected (an id from clarity_games). Left out: the one that connected last.' };
const COMPONENT = { type: 'string', description: 'The component, as clarity_games names it.' };
/** The tools, in a fixed order (a client may keep the list). */
export const TOOLS = [
  { name: 'clarity_games', title: 'What can be played', description: 'List the pages that are connected and, for each, the components that have a contract: what may be read from each and what may be done (with what each action takes). Call this first.', inputSchema: obj({}), annotations: { readOnlyHint: true } },
  { name: 'clarity_read', title: 'Read', description: 'Read what a component lets an agent read: all of it, or only some keys. Returns the values as JSON.', inputSchema: obj({ component: COMPONENT, keys: { type: 'array', items: { type: 'string' }, description: 'Only these. Left out: everything readable.' }, page: PAGE }, ['component']), annotations: { readOnlyHint: true } },
  { name: 'clarity_act', title: 'Act', description: 'Do one of the things a component lets an agent do. Returns what the action gave back and everything readable as it is afterwards. In a game that runs by its clock, nothing moves until time does: hold the clock and step it (clarity_clock), or wait (clarity_wait).', inputSchema: obj({ component: COMPONENT, action: { type: 'string', description: 'The action, by name.' }, args: { type: 'array', description: 'What it takes, in order.', items: {} }, page: PAGE }, ['component', 'action']) },
  { name: 'clarity_clock', title: 'Hold or move time', description: 'The clock every Clarity game runs by. "pause" holds it, "resume" lets it run, "step" holds it and moves it on by a number of frames (so a game can be played move by move, and the same moves always give the same game), "status" only looks.', inputSchema: obj({ do: { type: 'string', enum: ['status', 'pause', 'resume', 'step'] }, frames: { type: 'integer', minimum: 1, maximum: 6000, description: 'For "step": how many frames (1).' }, dt: { type: 'number', description: 'For "step": seconds a frame (1/60).' }, page: PAGE }, ['do']) },
  { name: 'clarity_wait', title: 'Wait for something', description: 'Wait, while the game runs, until something readable meets a condition or the time is up. Returns whether it was met and the value at the end.', inputSchema: obj({ component: COMPONENT, key: { type: 'string' }, is: { type: 'string', enum: ['==', '!=', '>', '>=', '<', '<='] }, value: {}, timeout: { type: 'integer', minimum: 0, maximum: 60000, description: 'Milliseconds (5000).' }, page: PAGE }, ['component', 'key', 'value']), annotations: { readOnlyHint: true } },
  { name: 'clarity_view', title: 'What is on the page', description: 'What is on the page, in words: headings, buttons, fields and their values, what was last announced, the text showing, and for a 3D scene every named thing in view with where it is on the screen, how far, and what stands in front of it.', inputSchema: obj({ page: PAGE }), annotations: { readOnlyHint: true } },
  { name: 'clarity_check', title: 'Build errors', description: 'Compile and lint the project\'s components (and check their types where it is TypeScript): every error and warning with its file, line, column, rule and message. Needs no page. Run it after every change you make to a .clarity file.', inputSchema: obj({ path: { type: 'string', description: 'A file or folder, from the project\'s root (default: the whole project).' }, types: { type: 'boolean', description: 'Check the types too, where the project has a tsconfig.json (true).' } }), annotations: { readOnlyHint: true } },
  { name: 'clarity_routes', title: 'Routes', description: 'The routes of the project\'s pages folder, as the app will serve them: each address pattern, the file it comes from and its parameters, the most specific first; and the loading, error and not-found files. Needs no page.', inputSchema: obj({ dir: { type: 'string', description: 'The pages folder, from the project\'s root (default: pages, then src/pages).' } }), annotations: { readOnlyHint: true } },
  { name: 'clarity_logs', title: 'The page\'s log', description: 'What the connected page wrote to its console, its uncaught errors and rejected promises, and the build errors the dev server showed it, oldest first, since it connected. Give since (the last seq you saw) to get only what is new.', inputSchema: obj({ level: { type: 'string', enum: ['error', 'warn', 'info', 'log', 'debug'], description: 'This level and the ones above it (log).' }, since: { type: 'integer', minimum: 0, description: 'Only entries after this seq.' }, limit: { type: 'integer', minimum: 1, maximum: 500, description: 'At most this many, the newest (100).' }, page: PAGE }), annotations: { readOnlyHint: true } },
  { name: 'clarity_screenshot', title: 'A picture of the scene', description: 'A picture of the page\'s scene (its canvas), as a JPEG. For a page with no canvas use clarity_view.', inputSchema: obj({ index: { type: 'integer', minimum: 0, description: 'Which scene, when there are several (0).' }, page: PAGE }), annotations: { readOnlyHint: true } },
];
const OPS = { clarity_games: 'games', clarity_read: 'read', clarity_act: 'act', clarity_clock: 'clock', clarity_wait: 'wait', clarity_view: 'view', clarity_check: 'check', clarity_routes: 'routes', clarity_logs: 'logs', clarity_screenshot: 'screenshot' };
const MAKE_OPS = { clarity_docs: 'docs', clarity_validate: 'validate', clarity_run: 'run', clarity_look: 'look', game_kits: 'game', game_new: 'game', game_validate: 'game', game_play: 'game', game_export: 'game' };
const HOW_MAKE = ' To build with Clarity (this server was started with --make): clarity_docs looks up the language before you write what you are not sure of; clarity_validate after every change (it compiles the component and says what is wrong, where, and what to write instead); clarity_run renders it on the server and gives back its HTML and what it warned; clarity_look opens the dev server\'s page in a headless browser and gives a picture of it and its console errors. To make a game: game_new from one sentence (it writes a folder whose levels bots have finished), then change game.json or rules.js, game_validate, and game_play before you hand it over; game_export packs it (one HTML file, an itch.io zip, an installable page).';

const local = (host) => /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(host || '');

/**
 * The server. Options: port (7332; 0: any free one), host ('127.0.0.1'), allow: origins of pages
 * that may connect besides those on this computer (['https://my-game.example']), log: a function
 * for what it has to say (the command line gives it stderr), root: the project's folder, for
 * clarity_check and clarity_routes (the working folder).
 * → { listen(), handle(message), serveStdio(input, output), pages, ask(page, op, args), close() }
 */
export function createMcpServer({ port = 7332, host = '127.0.0.1', allow = [], log = () => {}, root = process.cwd(), make = false } = {}) {
  const pages = new Map(), waiting = new Map();
  root = String(root).replace(/[\\/]+$/, '') || root;
  const tools = make ? [...TOOLS, ...MAKE_TOOLS] : TOOLS, ops = make ? { ...OPS, ...MAKE_OPS } : OPS, how = make ? HOW + HOW_MAKE : HOW;
  let server = null, bound = port, nextId = 1, lastPage = null;

  // ── towards the page ─────────────────────────────────────────────────────────────
  const allowed = (origin) => { if (!origin) return true; try { const u = new URL(origin); return local(u.host) || allow.includes(u.origin); } catch { return false; } };
  function onRequest(req, res) {
    const origin = req.headers.origin, url = new URL(req.url, 'http://x');
    // only pages of this computer (or ones named with --allow) may connect, and only under this server's own name:
    // a page somewhere else cannot reach in, by its own address or by a name made to point here
    if (!local(req.headers.host) || !allowed(origin)) { res.writeHead(403, { 'content-type': 'text/plain' }); res.end('clarity mcp: this page may not connect (start the server with --allow <its origin>)'); return; }
    const cors = origin ? { 'access-control-allow-origin': origin, vary: 'Origin' } : {};
    if (req.method === 'OPTIONS') { res.writeHead(204, { ...cors, 'access-control-allow-methods': 'GET, POST', 'access-control-allow-headers': 'content-type' }); res.end(); return; }
    if (req.method === 'GET' && url.pathname === '/events') {
      const id = url.searchParams.get('page') || String(nextId++);
      res.writeHead(200, { ...cors, 'content-type': 'text/event-stream', 'cache-control': 'no-store', connection: 'keep-alive' });
      res.write(': connected\n\n');
      const page = { id, res, title: url.searchParams.get('title') || '', url: url.searchParams.get('url') || '', origin: origin || '', since: Date.now() };
      pages.set(id, page); lastPage = id;
      log(`a page connected: ${page.title || page.url || id}`);
      const beat = setInterval(() => res.write(': still here\n\n'), 20000);
      req.on('close', () => { clearInterval(beat); if (pages.get(id) === page) pages.delete(id); if (lastPage === id) lastPage = [...pages.keys()].pop() ?? null; for (const [k, w] of waiting) if (w.page === id) { waiting.delete(k); clearTimeout(w.timer); w.no(new Error('The page went away before it answered.')); } log(`a page left: ${page.title || id}`); });
      return;
    }
    if (req.method === 'POST' && url.pathname === '/result') {
      let body = '';
      req.on('data', (c) => { body += c; if (body.length > 32e6) req.destroy(); });
      req.on('end', () => {
        res.writeHead(204, cors); res.end();
        let msg; try { msg = JSON.parse(body); } catch { return; }
        const w = waiting.get(msg.id);
        if (!w || w.page !== msg.page) return;
        waiting.delete(msg.id); clearTimeout(w.timer);
        if (msg.ok) w.ok(msg.value); else w.no(new Error(msg.error || 'The page could not do that.'));
      });
      return;
    }
    res.writeHead(200, { ...cors, 'content-type': 'text/plain' });
    res.end(`clarity mcp ${VERSION}: ${pages.size} page${pages.size === 1 ? '' : 's'} connected\n`);
  }
  /** Ask a page to do something and wait for its answer. */
  function ask(pageId, op, args = {}, timeout = 15000) {
    const page = pages.get(pageId ?? lastPage);
    if (!page) return Promise.reject(new Error(pages.size ? `No page "${pageId}" is connected. Connected: ${[...pages.keys()].join(', ')}` : `No page is connected. Ask the person to open their Clarity page with ?agent${bound === 7332 ? '' : '=' + bound} added to its address (the page must call connectAgent() from '@ozsarman/clarityjs/agent').`));
    const id = nextId++;
    return new Promise((ok, no) => {
      const timer = setTimeout(() => { waiting.delete(id); no(new Error(`The page did not answer "${op}" in ${timeout / 1000} s. Its tab may be in the background, where browsers slow pages down.`)); }, timeout);
      waiting.set(id, { ok, no, timer, page: page.id });
      page.res.write(`data: ${JSON.stringify({ id, op, args })}\n\n`);
    });
  }

  // ── towards the agent ───────────────────────────────────────────────────────────
  const said = (text, more = {}) => ({ content: [{ type: 'text', text }], isError: false, ...more });
  async function call(name, a) {
    const op = ops[name], { page, ...args } = a || {};
    try {
      if (MAKE_OPS[name]) {
        const M = await import('./mcp-make.js');
        if (op === 'docs') {
          const r = M.searchDocs(args.topic, args.limit ?? 3);
          if (!r.sections.length) return said(r.index ? `The reference has ${r.index.length} sections:\n` + r.index.join('\n') : `Nothing in the reference about "${args.topic}". Try other words, or clarity_docs with no topic for the list of sections.`, { structuredContent: r });
          return said(r.sections.map((x) => `## ${x.title}  (${x.file})\n\n${x.text}`).join('\n\n---\n\n'), { structuredContent: r });
        }
        if (op === 'validate') {
          const r = await M.validate(args, root);
          const head = r.ok ? (r.warnings ? `It compiles; ${r.warnings} remark${r.warnings === 1 ? '' : 's'}:` : 'It compiles, and nothing to remark.') : `${r.errors} error${r.errors === 1 ? '' : 's'}${r.warnings ? `, ${r.warnings} remark${r.warnings === 1 ? '' : 's'}` : ''}:`;
          const lines = r.problems.map((p) => `${p.line ?? '?'}:${p.column ?? '?'} ${p.severity} ${p.rule}: ${p.message}`);
          return { ...said([head, ...lines].join('\n'), { structuredContent: r }), isError: !r.ok };
        }
        if (op === 'run') {
          const r = await M.run(args, root);
          if (r.error) return { content: [{ type: 'text', text: [r.error, ...r.console.map((c) => `${c.level}: ${c.text}`)].join('\n') }], structuredContent: r, isError: true };
          const lines = [`Rendered in ${r.ms} ms (${r.passes} pass${r.passes === 1 ? '' : 'es'}).`, '', r.html, ...(Object.keys(r.islands ?? {}).length ? ['', `Islands: ${JSON.stringify(r.islands)}`] : []), ...(Object.keys(r.state ?? {}).length ? ['', `What its contract lets an agent read: ${JSON.stringify(r.state)}`] : []), ...(r.console.length ? ['', 'It said:', ...r.console.map((c) => `${c.level}: ${c.text}`)] : [])];
          return { ...said(lines.join('\n'), { structuredContent: r }), isError: !r.ok };
        }
        if (op === 'game') {
          const G = await import('./game-cli.js');
          const r = await G.callGameTool(name, args, root);
          return { ...said(r.text, { structuredContent: r.data }), isError: !!r.error };
        }
        if (op === 'look') {
          const r = await M.look(args);
          const o = r.outline;
          const text = [`${o.title ? `"${o.title}"` : 'No title'}${o.hydrated ? ', hydrated' : ''}${o.canvases ? `, ${o.canvases} canvas${o.canvases === 1 ? '' : 'es'}` : ''}.`, ...o.headings, ...o.buttons, ...o.fields, r.problems.length ? `\nIts console:\n${r.problems.join('\n')}` : '\nNo errors in its console.'].join('\n');
          return { content: [{ type: 'image', data: r.png, mimeType: 'image/png' }, { type: 'text', text }], structuredContent: { outline: o, problems: r.problems }, isError: false };
        }
      }
      if (op === 'check') {
        const r = await checkProject({ root, path: args.path || '.', types: args.types !== false });
        const head = r.errors || r.warnings ? `${r.errors} error${r.errors === 1 ? '' : 's'}, ${r.warnings} warning${r.warnings === 1 ? '' : 's'} in ${r.files} component file${r.files === 1 ? '' : 's'}` : `No problems in ${r.files} component file${r.files === 1 ? '' : 's'}`;
        const lines = r.problems.map((p) => `${p.file}:${p.line}:${p.column} ${p.severity} ${p.rule}: ${p.message}`);
        const types = r.types.checked ? `Types checked with TypeScript ${r.types.typescript}.` : r.types.why ? `Types not checked: ${r.types.why}.` : '';
        return said([head + (r.more ? ` (the first ${r.problems.length} shown)` : '') + '.', ...lines, types].filter(Boolean).join('\n'), { structuredContent: r });
      }
      if (op === 'routes') {
        const r = listRoutes({ root, dir: args.dir });
        const lines = r.routes.map((x) => `${x.pattern.padEnd(28)} ${x.file}`);
        const special = Object.entries(r.special).map(([f, k]) => `${k}: ${r.dir}/${f}`);
        return said([`${r.routes.length} route${r.routes.length === 1 ? '' : 's'} in ${r.dir}/, the most specific first:`, ...lines, ...special].join('\n'), { structuredContent: r });
      }
      if (op === 'games') {
        if (!pages.size) throw new Error(`No page is connected. Ask the person to open their Clarity page with ?agent${bound === 7332 ? '' : '=' + bound} added to its address (the page must call connectAgent() from '@ozsarman/clarityjs/agent').`);
        const all = [];
        for (const p of pages.values()) { try { all.push({ page: p.id, ...(await ask(p.id, 'games')) }); } catch (e) { all.push({ page: p.id, title: p.title, url: p.url, error: e.message }); } }
        return said(JSON.stringify(all, null, 1), { structuredContent: { pages: all } });
      }
      const timeout = op === 'wait' ? Math.min(60000, Number(args.timeout ?? 5000)) + 5000 : 15000;
      const value = await ask(page, op, args, timeout);
      if (op === 'screenshot') return { content: [{ type: 'image', data: value.data, mimeType: value.mimeType }], isError: false };
      if (op === 'view') return said(value.text, { structuredContent: { page: value.page, scenes: value.scenes } });
      if (op === 'logs') return said(value.entries.length ? value.entries.map((e) => `#${e.seq} ${e.level} ${e.text}${e.at ? '  (' + e.at + ')' : ''}`).join('\n') + (value.dropped ? `\n(${value.dropped} older entries were not kept)` : '') : 'Nothing written since then.', { structuredContent: value });
      return said(JSON.stringify(value, null, 1), { structuredContent: value && typeof value === 'object' && !Array.isArray(value) ? value : { value } });
    } catch (e) {
      // what the page refused, or could not do, is for the model to read and mend: not a failure of the protocol
      return { content: [{ type: 'text', text: e.message }], isError: true };
    }
  }
  const fail = (id, code, message, data) => ({ jsonrpc: '2.0', id: id ?? null, error: { code, message, ...(data === undefined ? {} : { data }) } });
  /**
   * One JSON-RPC message in, its answer out (null for a notification). A request that says its
   * protocol version in `_meta` is answered by revision 2026-07-28; one that begins with
   * `initialize`, or says nothing, by the revisions before it.
   */
  async function handle(msg) {
    if (!msg || typeof msg !== 'object' || msg.jsonrpc !== '2.0' || typeof msg.method !== 'string') return fail(msg && msg.id, -32600, 'Not a JSON-RPC 2.0 request');
    const { id, method, params = {} } = msg;
    if (id === undefined) return null;                    // a notification (initialized, cancelled): nothing to answer
    const meta = params && params._meta, version = meta && meta[K + 'protocolVersion'], modern = typeof version === 'string';
    if (modern && !MODERN.includes(version)) return fail(id, -32022, 'Unsupported protocol version', { supported: [...MODERN, ...LEGACY], requested: version });
    const done = (result, cache) => ({ jsonrpc: '2.0', id, result: modern ? { resultType: 'complete', ...result, ...(cache ? { ttlMs: cache, cacheScope: 'public' } : {}), _meta: { [K + 'serverInfo']: SERVER } } : result });
    switch (method) {
      case 'server/discover': return done({ supportedVersions: [...MODERN, ...LEGACY], capabilities: { tools: {} }, instructions: how }, 3600000);
      case 'initialize': {
        const asked = params.protocolVersion, speak = LEGACY.includes(asked) ? asked : LEGACY[0];
        return { jsonrpc: '2.0', id, result: { protocolVersion: speak, capabilities: { tools: {} }, serverInfo: SERVER, instructions: how } };
      }
      case 'ping': return done({});
      case 'tools/list': return done({ tools }, 3600000);
      case 'tools/call': {
        if (!params || typeof params.name !== 'string' || !ops[params.name]) return fail(id, -32602, `Unknown tool: ${params && params.name}`);
        if (params.arguments != null && typeof params.arguments !== 'object') return fail(id, -32602, 'arguments must be an object');
        return done(await call(params.name, params.arguments || {}));
      }
      default: return fail(id, -32601, `Method not found: ${method}`);
    }
  }

  const api = {
    pages, ask, handle,
    get port() { return bound; },
    /** Start listening for pages. → the port. */
    listen() {
      return new Promise((ok, no) => {
        server = http.createServer(onRequest);
        server.once('error', no);
        server.listen(port, host, () => { bound = server.address().port; ok(bound); });
      });
    },
    /**
     * Speak MCP over a pair of streams (stdin and stdout, unless others are given): one message a
     * line. It ends when the input does. Nothing but messages is written to the output.
     */
    serveStdio(input = process.stdin, output = process.stdout) {
      const lines = createInterface({ input, crlfDelay: Infinity });
      const write = (m) => { if (m) output.write(JSON.stringify(m) + '\n'); };
      lines.on('line', (line) => {
        if (!line.trim()) return;
        let msg; try { msg = JSON.parse(line); } catch { write(fail(null, -32700, 'Parse error')); return; }
        if (Array.isArray(msg)) { write(fail(null, -32600, 'Batches are not part of MCP')); return; }
        handle(msg).then(write, (e) => write(fail(msg && msg.id, -32603, String(e && e.message ? e.message : e))));
      });
      return new Promise((ended) => lines.on('close', ended));
    },
    async close() {
      for (const w of waiting.values()) clearTimeout(w.timer); waiting.clear(); for (const p of pages.values()) p.res.end(); pages.clear();
      if (make) await (await import('./mcp-make.js')).closeMake();
      return new Promise((ok) => (server ? server.close(() => ok()) : ok()));
    },
  };
  return api;
}
