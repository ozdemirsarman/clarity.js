/**
 * 0.15 — a door for agents: the MCP server (src/mcp.js) and the page's side of it (src/agent.js).
 *
 * The server is run for real: its protocol half is fed messages, and its bridge half listens on
 * a port of this machine, where a stand-in page connects the way a browser would.
 */

import http from 'node:http';
import path from 'node:path';
import { PassThrough } from 'node:stream';
import { pathToFileURL } from 'node:url';
import { load, container, flush, assert, assertEqual, SRC, RUNTIME_URL } from './harness.js';

const M = await import(pathToFileURL(path.join(SRC, 'mcp.js')).href);
const K = 'io.modelcontextprotocol/';
const modern = (extra = {}) => ({ _meta: { [K + 'protocolVersion']: '2026-07-28', [K + 'clientCapabilities']: {}, [K + 'clientInfo']: { name: 'test', version: '1' } }, ...extra });

// a page, as the server sees one: it opens the event stream and answers what it is asked
function fakePage(port, answer, { origin = 'http://localhost:5173', id = 'p1', host } = {}) {
  return new Promise((ready, refused) => {
    const req = http.get({ host: '127.0.0.1', port, path: `/events?page=${id}&title=Spark%20game&url=http%3A%2F%2Flocalhost%3A5173%2F`, headers: { origin, ...(host ? { host } : {}) } }, (res) => {
      if (res.statusCode !== 200) { let body = ''; res.on('data', (c) => { body += c; }); res.on('end', () => refused(Object.assign(new Error(body), { status: res.statusCode }))); return; }
      let buf = '';
      res.on('data', (chunk) => {
        buf += chunk;
        for (let i; (i = buf.indexOf('\n\n')) >= 0;) {
          const block = buf.slice(0, i); buf = buf.slice(i + 2);
          const line = block.split('\n').find((l) => l.startsWith('data: '));
          if (!line) continue;
          const msg = JSON.parse(line.slice(6));
          Promise.resolve().then(() => answer(msg)).then((value) => ({ id: msg.id, ok: true, value }), (e) => ({ id: msg.id, ok: false, error: e.message })).then((body) => {
            if (body.value === undefined && body.ok) return;       // the page chose to say nothing (a tab asleep)
            const post = http.request({ host: '127.0.0.1', port, path: '/result', method: 'POST', headers: { origin, 'content-type': 'text/plain' } }); post.on('error', () => {}); post.end(JSON.stringify({ page: id, ...body }));
          });
        }
      });
      ready({ cors: res.headers['access-control-allow-origin'], type: res.headers['content-type'], close: () => req.destroy() });
    });
    req.on('error', refused);
  });
}

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

t('MCP1: the server speaks the revision that has no handshake (each request says its version; server/discover says what is spoken) and the ones that begin with initialize, each in its own way', async () => {
  const s = M.createMcpServer({ port: 0 });
  // today's revision: discovery
  const d = await s.handle({ jsonrpc: '2.0', id: 'd1', method: 'server/discover', params: modern() });
  assertEqual(d.id + ' ' + d.result.resultType + ' ' + d.result.supportedVersions.join() + ' ' + d.result.cacheScope + ' ' + (d.result.ttlMs > 0), 'd1 complete 2026-07-28,2025-11-25,2025-06-18,2025-03-26,2024-11-05 public true');
  assertEqual(JSON.stringify(d.result.capabilities) + ' ' + d.result._meta[K + 'serverInfo'].name, '{"tools":{}} clarity', 'it offers tools, and says who it is in every result');
  assert(/clarity_games/.test(d.result.instructions), 'and tells a model where to begin');
  // tools: listed in a fixed order, each with a schema that takes nothing unnamed
  const list = await s.handle({ jsonrpc: '2.0', id: 2, method: 'tools/list', params: modern() }), again = await s.handle({ jsonrpc: '2.0', id: 3, method: 'tools/list', params: modern() });
  assertEqual(list.result.tools.map((x) => x.name).join(), 'clarity_games,clarity_read,clarity_act,clarity_clock,clarity_wait,clarity_view,clarity_check,clarity_routes,clarity_logs,clarity_screenshot');
  assertEqual(JSON.stringify(list.result.tools), JSON.stringify(again.result.tools), 'the same list each time, so a client may keep it');
  assert(list.result.resultType === 'complete' && list.result.ttlMs > 0 && list.result.cacheScope === 'public');
  for (const tool of list.result.tools) assert(/^[A-Za-z0-9_.-]{1,128}$/.test(tool.name) && tool.description.length > 40 && tool.inputSchema.type === 'object' && tool.inputSchema.additionalProperties === false && tool.inputSchema.required.every((k) => k in tool.inputSchema.properties), tool.name + ' is well described');
  assert(list.result.tools.find((x) => x.name === 'clarity_act').annotations === undefined && list.result.tools.find((x) => x.name === 'clarity_read').annotations.readOnlyHint === true, 'what only looks says so');
  // a version it does not speak: told which it does
  const old = await s.handle({ jsonrpc: '2.0', id: 4, method: 'tools/list', params: { _meta: { [K + 'protocolVersion']: '1999-01-01', [K + 'clientCapabilities']: {} } } });
  assertEqual(old.error.code + ' ' + old.error.data.requested + ' ' + old.error.data.supported[0], '-32022 1999-01-01 2026-07-28');
  // what is not there
  assertEqual((await s.handle({ jsonrpc: '2.0', id: 5, method: 'resources/list', params: modern() })).error.code, -32601, 'a method it does not have');
  assertEqual((await s.handle({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: modern({ name: 'clarity_fly', arguments: {} }) })).error.code, -32602, 'a tool it does not have is a mistake in the request');
  assertEqual((await s.handle({ jsonrpc: '2.0', id: 7, method: 'tools/call', params: modern({ name: 'clarity_read', arguments: 'x' }) })).error.code, -32602);
  assertEqual((await s.handle({ id: 8, method: 'tools/list' })).error.code, -32600, 'not JSON-RPC 2.0');
  assertEqual(await s.handle({ jsonrpc: '2.0', method: 'notifications/cancelled', params: { requestId: 2 } }), null, 'a notification gets no answer');
  // no page yet: a tool says so in words a model can act on, not as a failure of the protocol
  const none = await s.handle({ jsonrpc: '2.0', id: 9, method: 'tools/call', params: modern({ name: 'clarity_games', arguments: {} }) });
  assert(none.result.isError === true && none.result.resultType === 'complete' && /No page is connected.*\?agent/.test(none.result.content[0].text), JSON.stringify(none.result));

  // the earlier revisions: a handshake first
  const hello = await s.handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'older', version: '1' } } });
  assertEqual(hello.result.protocolVersion + ' ' + JSON.stringify(hello.result.capabilities) + ' ' + hello.result.serverInfo.name + ' ' + ('resultType' in hello.result), '2025-06-18 {"tools":{}} clarity false', 'the version asked for, when it is one it speaks');
  assertEqual((await s.handle({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2030-01-01', capabilities: {} } })).result.protocolVersion, '2025-11-25', 'otherwise the newest of the older ones');
  assertEqual(await s.handle({ jsonrpc: '2.0', method: 'notifications/initialized' }), null);
  assertEqual(JSON.stringify((await s.handle({ jsonrpc: '2.0', id: 2, method: 'ping' })).result), '{}');
  const plain = await s.handle({ jsonrpc: '2.0', id: 3, method: 'tools/list' });
  assert(plain.result.tools.length === 10 && !('resultType' in plain.result) && !('_meta' in plain.result), 'answered as those revisions expect: no fields they do not know');

  // over a pair of streams: one message a line, nothing else written, and it ends when the input does
  const input = new PassThrough(), output = new PassThrough(), out = [];
  output.on('data', (c) => out.push(String(c)));
  const ended = s.serveStdio(input, output);
  input.write(JSON.stringify({ jsonrpc: '2.0', id: 'a', method: 'server/discover', params: modern() }) + '\n\n');
  input.write('{ this is not json\n');
  input.write(JSON.stringify([{ jsonrpc: '2.0', id: 1, method: 'ping' }]) + '\n');
  input.write(JSON.stringify({ jsonrpc: '2.0', method: 'notifications/initialized' }) + '\n');
  input.end(JSON.stringify({ jsonrpc: '2.0', id: 'b', method: 'ping' }) + '\n');
  await ended; await flush();
  const lines = out.join('').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  assertEqual(out.join('').endsWith('\n') + ' ' + lines.length, 'true 4', 'four answers for four requests (the notification and the empty line got none), each on its own line');
  assertEqual(lines.map((l) => l.id + ':' + (l.error ? l.error.code : 'ok')).sort().join(), 'a:ok,b:ok,null:-32600,null:-32700');
});

t('MCP2: a page connects to the bridge and the tools reach it: what it lists, reads and does comes back to the agent; a page from elsewhere is turned away; a page that is silent or gone is said to be', async () => {
  const said = [], s = M.createMcpServer({ port: 0, allow: ['https://my-game.example'], log: (m) => said.push(m) });
  const port = await s.listen();
  const call = (name, args = {}, id = 1) => s.handle({ jsonrpc: '2.0', id, method: 'tools/call', params: modern({ name, arguments: args }) }).then((r) => r.result);
  const asked = [];
  let state = { score: 0, status: 'ready' };
  const page = await fakePage(port, (msg) => {
    asked.push(msg.op + ' ' + JSON.stringify(msg.args));
    if (msg.op === 'games') return { title: 'Spark game', url: 'http://localhost:5173/', components: [{ component: 'Game', readable: ['status', 'score'], actions: ['start()', 'steer(x, z)'] }], clock: { paused: false, elapsed: 1 } };
    if (msg.op === 'read') return msg.args.keys ? Object.fromEntries(msg.args.keys.map((k) => [k, state[k]])) : state;
    if (msg.op === 'act') { if (msg.args.action === 'cheat') throw new Error("[Clarity AI] Unknown action 'cheat' on Game. Declared: start, steer"); state = { score: 0, status: 'playing' }; return { result: null, state }; }
    if (msg.op === 'clock') return { paused: true, elapsed: 1 + (msg.args.frames || 0) / 60 };
    if (msg.op === 'wait') return { met: true, value: 3, waited: 120 };
    if (msg.op === 'view') return { page: { title: 'Spark game', url: 'x', controls: [{ role: 'button', name: 'Start' }] }, scenes: [{ size: [800, 600], things: [{ name: 'player' }] }], text: 'Page "Spark game"\n- button "Start"\n\nA view 800 × 600 …\n- player: mesh' };
    if (msg.op === 'screenshot') return { mimeType: 'image/jpeg', data: '/9j/4AAQ' };
    return undefined;
  });
  try {
    assertEqual(page.cors + ' ' + page.type + ' ' + s.pages.size, 'http://localhost:5173 text/event-stream 1', 'a page on this computer is let in');
    assert(said.some((m) => /a page connected: Spark game/.test(m)));
    const games = await call('clarity_games');
    assert(!games.isError && games.structuredContent.pages[0].components[0].actions.join() === 'start(),steer(x, z)' && games.structuredContent.pages[0].page === 'p1' && JSON.parse(games.content[0].text)[0].title === 'Spark game', 'what can be played, with what each action takes: ' + games.content[0].text);
    assertEqual(JSON.stringify((await call('clarity_read', { component: 'Game', keys: ['score'] })).structuredContent), '{"score":0}');
    const acted = await call('clarity_act', { component: 'Game', action: 'start', args: [] });
    assertEqual(JSON.stringify(acted.structuredContent), '{"result":null,"state":{"score":0,"status":"playing"}}', 'an action answers with everything readable as it is afterwards');
    assertEqual(JSON.stringify((await call('clarity_clock', { do: 'step', frames: 30 })).structuredContent), '{"paused":true,"elapsed":1.5}');
    assertEqual((await call('clarity_wait', { component: 'Game', key: 'score', is: '>=', value: 3 })).structuredContent.met, true);
    const view = await call('clarity_view');
    assert(view.content[0].text.includes('- button "Start"') && view.content[0].text.includes('- player: mesh') && view.structuredContent.scenes[0].things[0].name === 'player', 'the page in words, and as data');
    const shot = await call('clarity_screenshot');
    assertEqual(JSON.stringify(shot.content), '[{"type":"image","data":"/9j/4AAQ","mimeType":"image/jpeg"}]', 'a picture is given as a picture');
    assertEqual(asked.join(' | '), 'games {} | read {"component":"Game","keys":["score"]} | act {"component":"Game","action":"start","args":[]} | clock {"do":"step","frames":30} | wait {"component":"Game","key":"score","is":">=","value":3} | view {} | screenshot {}', 'each tool is one question to the page; which page is not passed on');
    // what the page refuses comes back as words for the model, with the tool call still a success of the protocol
    const no = await call('clarity_act', { component: 'Game', action: 'cheat' });
    assert(no.isError === true && /Unknown action 'cheat'.*Declared: start, steer/.test(no.content[0].text), no.content[0].text);
    const lost = await call('clarity_read', { component: 'Game', page: 'nobody' });
    assert(lost.isError && /No page "nobody" is connected. Connected: p1/.test(lost.content[0].text));
    // through the older handshake the same tools work, and results carry nothing those revisions do not know
    const older = await s.handle({ jsonrpc: '2.0', id: 5, method: 'tools/call', params: { name: 'clarity_read', arguments: { component: 'Game' } } });
    assert(older.result.structuredContent.status === 'playing' && !('resultType' in older.result));

    // who may connect: this computer, and origins that were named; nobody else, and not under another name
    const named = await fakePage(port, () => undefined, { origin: 'https://my-game.example', id: 'p2' });
    assertEqual(named.cors + ' ' + s.pages.size, 'https://my-game.example 2');
    let turned = null; try { await fakePage(port, () => undefined, { origin: 'https://evil.example', id: 'p3' }); } catch (e) { turned = e; }
    assert(turned && turned.status === 403 && /--allow/.test(turned.message) && s.pages.size === 2, 'a page from somewhere else is turned away');
    turned = null; try { await fakePage(port, () => undefined, { id: 'p4', host: 'evil.example' }); } catch (e) { turned = e; }
    assert(turned && turned.status === 403, 'and so is one that reached this server under another name');
    // the page that connected last is the one meant when none is named; when it leaves, the one before it
    const quiet = await s.handle({ jsonrpc: '2.0', id: 6, method: 'tools/call', params: modern({ name: 'clarity_read', arguments: { component: 'Game' } }) });
    void quiet;
    named.close(); await new Promise((r) => setTimeout(r, 30));
    assertEqual(s.pages.size + ' ' + (await call('clarity_read', { component: 'Game' })).structuredContent.status, '1 playing');
    // a page that never answers: the agent is told, with a reason that helps
    const slow = s.ask('p1', 'sleep', {}, 60); let late = ''; try { await slow; } catch (e) { late = e.message; }
    assert(/did not answer "sleep" in 0.06 s.*background/.test(late), late);
    // a page that goes away while it is being waited for
    const pending = s.ask('p1', 'sleep', {}, 5000).catch((e) => e.message);
    page.close();
    assert(/went away/.test(await pending), 'a page that leaves ends what was waiting on it');
    await new Promise((r) => setTimeout(r, 30));
    assertEqual(s.pages.size, 0);
    assert((await call('clarity_games')).isError);
  } finally { page.close(); await s.close(); }
});

t('MCP3: --make gives an agent that builds with Clarity the reference by topic, a validator that says where and what, a server render of a file with its imports (server components waited for), and a look at a page of this machine; a file outside the project and a page elsewhere are refused', async () => {
  const fs = await import('node:fs');
  const root = path.join(SRC, '../tests/packages/fixtures/tea-shop');
  const s = M.createMcpServer({ make: true, root, port: 0 });
  const call = async (name, args) => (await s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result;
  try {
    const names = (await s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result.tools.map((x) => x.name);
    for (const n of ['clarity_docs', 'clarity_validate', 'clarity_run', 'clarity_look']) assert(names.includes(n), n);
    assert(!(await M.createMcpServer({ port: 0 }).handle({ jsonrpc: '2.0', id: 1, method: 'tools/list' })).result.tools.some((x) => x.name === 'clarity_run'), 'only with --make');
    let r = await call('clarity_docs', { topic: '<defer> fallback', limit: 1 });
    assert(/Partial prerendering/.test(r.structuredContent.sections[0].title) && /slot="fallback"/.test(r.content[0].text), r.content[0].text.slice(0, 200));
    r = await call('clarity_docs', {});
    assert(r.structuredContent.index.length > 50, 'no topic: the list of sections');
    r = await call('clarity_validate', { source: 'component A() {\n  render { <p>{ x </p> }\n}' });
    assertEqual(r.isError, true);
    assertEqual(r.structuredContent.problems[0].line, 2);
    r = await call('clarity_validate', { source: 'component A() {\n  state n = 0\n  render { <p onclick="go()">{ m }</p> }\n}', filename: 'A.clarity' });
    assertEqual(r.structuredContent.problems.map((p) => `${p.line} ${p.rule}`).join(), '2 no-unused-state,3 no-undef,3 csp/inline-handler');
    r = await call('clarity_validate', { file: 'src/Basket.clarity' });
    assertEqual(r.isError, false); assertEqual(r.structuredContent.problems.length, 0);
    r = await call('clarity_run', { file: 'src/Shop.clarity' });
    assertEqual(r.isError, false, r.content[0].text);
    assert(r.structuredContent.html.includes('<p>guest: 0 items</p>') && r.structuredContent.passes === 2, r.structuredContent.html);
    assertEqual(Object.values(r.structuredContent.islands)[0].p.n, 0, 'the island and its props');
    // the file as it is now: an edit shows in the next run
    const tmp = fs.mkdtempSync(path.join(root, '..', '.run-'));
    fs.writeFileSync(path.join(tmp, 'Hi.clarity'), 'component Hi(name = "you") { render { <b>hi { name }</b> } }');
    try {
      r = await call('clarity_run', { file: path.relative(root, path.join(tmp, 'Hi.clarity')) });
      assertEqual(r.isError, true, 'outside the project');
      const s2 = M.createMcpServer({ make: true, root: tmp, port: 0 });
      const call2 = async (name, args) => (await s2.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })).result;
      r = await call2('clarity_run', { file: 'Hi.clarity', props: { name: 'Ada' } });
      assertEqual(r.structuredContent.html, '<b>hi Ada</b>');
      fs.writeFileSync(path.join(tmp, 'Hi.clarity'), 'component Hi(name = "you") { render { <i>hello { name }</i> } }');
      r = await call2('clarity_run', { file: 'Hi.clarity', props: { name: 'Ada' } });
      assertEqual(r.structuredContent.html, '<i>hello Ada</i>', 'the edit is seen');
      r = await call2('clarity_run', { source: 'component B() {\n  state c = 2\n  ai:readable = [c]\n  render { <b>{ c * 2 }</b> }\n}' });
      assertEqual(r.structuredContent.html, '<b>4</b>'); assertEqual(JSON.stringify(r.structuredContent.state), '{"B":{"c":2}}');
      r = await call2('clarity_run', { source: 'component C() {\n  render { <p>{ nope.x }</p> }\n}' });
      assertEqual(r.isError, true); assert(/nope is not defined/.test(r.content[0].text), r.content[0].text);
      await s2.close();
    } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
    r = await call('clarity_look', { url: 'https://example.com/' });
    assertEqual(r.isError, true); assert(/only this machine/.test(r.content[0].text));
  } finally { await s.close(); }
});

t('AG1: the page\'s side: an agent is told what each component lets it read and do, reads it, acts through it, holds and steps the clock, and waits; what a contract does not allow is refused in words that say what is allowed', async () => {
  const A = await import(pathToFileURL(path.join(SRC, 'agent.js')).href), GL = await import(pathToFileURL(path.join(SRC, 'game-loop.js')).href), R = await import(RUNTIME_URL);
  GL._resetClock(); GL.clock.pause();
  const { mod } = await load(`
    import { frame } from ${JSON.stringify(pathToFileURL(path.join(SRC, 'game-loop.js')).href)}
    component Game() {
      state status = "ready"
      state score = 0
      state secret = "hidden"
      state x = 0
      ai:readable = [status, score, x]
      ai:actionable = [start, steer]
      let dir = 0
      action start() { status = "playing"; score = 0 }
      action steer(dx, dz = 0) { dir = dx; return "steering" }
      action reset() { score = -1 }
      onMount { frame((dt) => { if (status === "playing") { x = x + dir * dt * 60; if (x >= 3) score = score + 1 } }) }
      render { <div><h1>{ "Spark game" }</h1><p>{ "Score " + score }</p><button on:click={ start() }>{ "Start" }</button></div> }
    }`);
  const app = container(), unmount = R.mount(mod.default, app);
  await flush();
  try {
    const page = A.agentCommands();
    const games = page.games();
    assertEqual(JSON.stringify(games.components.filter((c) => c.component === 'Game')), '[{"component":"Game","readable":["status","score","x"],"actions":["start()","steer(dx, dz = 0)"]}]', 'what may be read, what may be done and what each action takes: nothing else is named');
    assert(games.components.every((c) => c.readable.length || c.actions.length), 'a component whose contract offers nothing is not listed');
    assertEqual(JSON.stringify(page.read({ component: 'Game' })) + ' ' + JSON.stringify(page.read({ component: 'Game', keys: ['score'] })), '{"status":"ready","score":0,"x":0} {"score":0}');
    const began = await page.act({ component: 'Game', action: 'start' });
    assertEqual(JSON.stringify(began), '{"result":null,"state":{"status":"playing","score":0,"x":0}}');
    assertEqual((await page.act({ component: 'Game', action: 'steer', args: [1] })).result, 'steering');
    // time is in the agent's hands
    assertEqual(JSON.stringify(page.clock({ do: 'status' })), '{"paused":true,"elapsed":0}');
    const after = page.clock({ do: 'step', frames: 3 });
    assert(after.paused && Math.abs(after.elapsed - 0.05) < 1e-9, 'three frames: ' + JSON.stringify(after));
    assertEqual(JSON.stringify(page.read({ component: 'Game' })), '{"status":"playing","score":1,"x":3}', 'three steps to the right, and the point that comes with them');
    assertEqual(page.clock({ do: 'resume' }).paused + ' ' + page.clock({ do: 'pause' }).paused, 'false true');
    // waiting: met at once, or given up on
    assertEqual(JSON.stringify(await page.wait({ component: 'Game', key: 'score', is: '>=', value: 1 })).replace(/"waited":\d+/, '"waited":0'), '{"met":true,"value":1,"waited":0}');
    const gave = await page.wait({ component: 'Game', key: 'score', is: '>', value: 5, timeout: 120 });
    assert(gave.met === false && gave.value === 1 && gave.waited >= 100, JSON.stringify(gave));
    // what the contract does not allow
    const refused = async (fn) => { try { await fn(); return ''; } catch (e) { return e.message; } };
    assert(/reset/.test(await refused(() => page.act({ component: 'Game', action: 'reset' }))) && page.read({ component: 'Game' }).score === 1, 'an action that is not on the list is not run');
    assert(/secret/.test(await refused(() => page.read({ component: 'Game', keys: ['secret'] }))), 'what is not readable is not read');
    assert(/No component called "Shop" has an ai: contract.*Game/.test(await refused(() => page.read({ component: 'Shop' }))));
    assert(/"is" must be one of/.test(await refused(() => page.wait({ component: 'Game', key: 'score', is: '~', value: 1 }))));
    assert(/no canvas/.test(await refused(() => page.screenshot())), 'a page with no canvas has no picture to give');
    // what is on the page, in words; a scene's own description is added when one is given
    const view = A.agentCommands({ view: () => ({ size: [8, 6], camera: {}, things: [{ name: 'player' }], text: 'A view 8 × 6\n- player: mesh' }) }).view();
    assert(view.text.includes('- heading 1 "Spark game"') && view.text.includes('- button "Start"') && view.text.includes('Score 1') && view.text.endsWith('- player: mesh') && view.scenes[0].things[0].name === 'player', view.text);
  } finally { unmount(); GL._resetClock(); }
});

t('AG2: describePage lists what a person could use or would be told, with values and states, and leaves out what is not shown; connectAgent does nothing until the address asks, then answers the server over the page\'s own connection', async () => {
  const A = await import(pathToFileURL(path.join(SRC, 'agent.js')).href);
  const app = container();
  app.innerHTML = `
    <h2>Settings</h2>
    <label for="nm">Name</label><input id="nm" value="Ada">
    <input type="checkbox" aria-label="Sound" checked>
    <input type="range" aria-label="Volume" value="7">
    <input type="password" aria-label="Password" value="hunter2">
    <button aria-pressed="true">Mute</button> <button disabled>Save</button>
    <a href="/help">Help</a>
    <img alt="A map of the island" src="m.png"><img src="deco.png">
    <div role="slider" aria-label="Zoom" aria-valuenow="3" tabindex="0"></div>
    <div hidden><button>Secret</button></div><div style="display:none"><button>Gone</button></div><div aria-hidden="true"><button>Decoration</button></div>
    <div aria-live="polite">Saved</div>
    <p>Free text here.</p>`;
  const d = A.describePage(app);
  assertEqual(d.controls.map((c) => c.role + ':' + c.name + (c.value !== undefined ? '=' + c.value : '') + (c.state ? '(' + c.state + ')' : '') + (c.level ? '#' + c.level : '')).join(' | '),
    'heading:Settings#2 | textbox:Name=Ada | checkbox:Sound(checked) | slider:Volume=7 | textbox:Password | button:Mute(pressed) | button:Save(disabled) | link:Help | img:A map of the island | slider:Zoom=3',
    'roles, names, values and states; a password\'s value is not told; a picture with no words and everything hidden are left out');
  assert(d.lines.includes('- checkbox "Sound" (checked)') && d.lines.includes('Last announced: Saved') && d.lines.includes('Free text here.') && !/Secret|Gone|Decoration|hunter2/.test(d.lines), d.lines);
  app.innerHTML = '';
  // connecting: only when asked
  const had = { ES: globalThis.EventSource, fetch: globalThis.fetch }, made = [], posted = [];
  globalThis.EventSource = class { constructor(url) { this.url = url; made.push(this); } close() { this.closed = true; } };
  globalThis.fetch = async (url, init) => { posted.push([url, init.method, init.headers['content-type'], JSON.parse(init.body)]); return { ok: true }; };
  try {
    assertEqual(A.connectAgent().connected + ' ' + made.length, 'false 0', 'the address does not ask: nothing is opened');
    window.history.replaceState(null, '', '/play?level=2&agent=7400');
    const link = A.connectAgent();
    assertEqual(made.length, 1);
    assert(/^http:\/\/127\.0\.0\.1:7400\/events\?page=\w+&title=/.test(made[0].url) && made[0].url.includes(encodeURIComponent('agent=7400')), 'this computer only, on the port the address names: ' + made[0].url);
    made[0].onopen(); assertEqual(link.connected, true);
    await made[0].onmessage({ data: JSON.stringify({ id: 4, op: 'games', args: {} }) }); await flush();
    await made[0].onmessage({ data: JSON.stringify({ id: 5, op: 'fly', args: {} }) }); await flush();
    assertEqual(posted.length, 2);
    assert(posted[0][0] === 'http://127.0.0.1:7400/result' && posted[0][1] === 'POST' && posted[0][2] === 'text/plain' && posted[0][3].id === 4 && posted[0][3].ok === true && Array.isArray(posted[0][3].value.components), 'the answer goes back with its number');
    assert(posted[1][3].ok === false && /does not know "fly"/.test(posted[1][3].error), 'what the page does not know is said, not thrown');
    link.stop(); assert(made[0].closed && !link.connected);
    window.history.replaceState(null, '', '/play');
    A.connectAgent({ when: 'always', port: 7001 }); assert(made[1].url.startsWith('http://127.0.0.1:7001/events'), 'always: without being asked');
  } finally { globalThis.EventSource = had.ES; globalThis.fetch = had.fetch; window.history.replaceState(null, '', '/'); }
});

t('MCP3: tools for working on the project: clarity_check says what does not compile and what the linter finds, with file and line; clarity_routes lists the pages folder as the app serves it; neither needs a page', async () => {
  const fs = await import('node:fs'), os = await import('node:os');
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'clarity-mcp-'));
  const put = (rel, text) => { fs.mkdirSync(path.dirname(path.join(root, rel)), { recursive: true }); fs.writeFileSync(path.join(root, rel), text); };
  put('package.json', '{"name":"shop"}');
  put('src/Fine.clarity', 'component Fine() {\n  state n = 0\n  render { <button on:click={ n++ }>{ n }</button> }\n}\n');
  put('src/Broken.clarity', 'component Broken() {\n  state n = 0\n  render { <p>{ n </p> }\n}\n');
  put('src/pages/index.clarity', 'component Home() {\n  render { <h1>Home</h1> }\n}\n');
  put('src/pages/blog/[slug].clarity', 'component Post(params) {\n  render { <h1>{ params.slug }</h1> }\n}\n');
  put('src/pages/docs/[...rest].clarity', 'component Docs() {\n  render { <h1>Docs</h1> }\n}\n');
  put('src/pages/not-found.clarity', 'component NotFound() {\n  render { <h1>Lost</h1> }\n}\n');
  put('node_modules/x/Skip.clarity', 'component {');
  const s = M.createMcpServer({ port: 0, root });
  const call = (name, args = {}) => s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: modern({ name, arguments: args }) }).then((r) => r.result);
  try {
    const check = await call('clarity_check');
    const sc = check.structuredContent;
    assertEqual(sc.files + ' ' + sc.errors, '6 1', 'six components (node_modules left out), one does not compile');
    assertEqual(sc.problems[0].file + ':' + sc.problems[0].line + ' ' + sc.problems[0].severity + ' ' + sc.problems[0].rule, 'src/Broken.clarity:3 error syntax');
    assert(/^1 error, \d+ warnings? in 6 component files/.test(check.content[0].text) && check.content[0].text.includes('src/Broken.clarity:3:'), check.content[0].text);
    assert(!check.isError, 'what it found is the answer, not a failure of the tool');
    const one = (await call('clarity_check', { path: 'src/Fine.clarity' })).structuredContent;
    assertEqual(one.files + ' ' + one.errors, '1 0');
    const nowhere = await call('clarity_check', { path: 'lib' });
    assert(nowhere.isError && /There is no lib/.test(nowhere.content[0].text));
    const routes = await call('clarity_routes');
    assertEqual(routes.structuredContent.dir, 'src/pages', 'found under src/');
    assertEqual(routes.structuredContent.routes.map((r) => `${r.pattern} ${r.file} ${r.params.join('+')}`).join(' | '), '/blog/:slug src/pages/blog/[slug].clarity slug | / src/pages/index.clarity  | /docs/* src/pages/docs/[...rest].clarity ', 'the most specific first');
    assertEqual(JSON.stringify(routes.structuredContent.special), '{"not-found.clarity":"not-found"}');
    assert(routes.content[0].text.startsWith('3 routes in src/pages/') && routes.content[0].text.includes('not-found: src/pages/not-found.clarity'), routes.content[0].text);
    assert((await call('clarity_routes', { dir: 'app' })).isError, 'a folder that is not there is said');
  } finally { await s.close(); fs.rmSync(root, { recursive: true }); }
});

t('MCP4 and AG2: the page keeps its log from connectAgent() on (console, uncaught errors, rejected promises, the build errors its overlay is shown) and clarity_logs reads it, by level and from where the agent left off', async () => {
  const A = await import(pathToFileURL(path.join(SRC, 'agent.js')).href), O = await import(pathToFileURL(path.join(SRC, 'error-overlay.js')).href);
  const quiet = { log: console.log, warn: console.warn, error: console.error, info: console.info, debug: console.debug };
  for (const k of Object.keys(quiet)) console[k] = () => {};          // what the page writes is not this test's output
  const log = A.keepLogs({ most: 5 });
  try {
    console.log('ready', { items: 2 });
    console.warn('slow frame');
    window.dispatchEvent(new window.ErrorEvent('error', { message: 'boom', filename: 'http://localhost:5173/src/main.js', lineno: 4, colno: 9 }));
    O._overlayShowError({ type: 'compiler', message: 'Unexpected token', file: '/app/src/Cart.clarity', line: 12, col: 3 });
    const all = log.read();
    assertEqual(all.entries.map((e) => `${e.seq} ${e.level} ${e.text}${e.at ? ' @' + e.at : ''}`).join(' | '), '1 log ready {"items":2} | 2 warn slow frame | 3 error boom @http://localhost:5173/src/main.js:4:9 | 4 error Build error: Unexpected token @/app/src/Cart.clarity:12:3');
    assertEqual(log.read({ level: 'warn' }).entries.map((e) => e.seq).join(), '2,3,4', 'this level and the ones above it');
    assertEqual(log.read({ since: 3 }).entries.map((e) => e.seq).join() + ' ' + log.read({ since: 3 }).next, '4 4', 'only what is new');
    for (let i = 0; i < 4; i++) console.info('tick', i);
    const kept = log.read();
    assertEqual(kept.entries.map((e) => e.seq).join() + ' ' + kept.dropped, '4,5,6,7,8 3', 'the newest are kept, and how many were let go is said');
    assertEqual(A.agentCommands({ logs: log }).logs({ limit: 2 }).entries.map((e) => e.seq).join(), '7,8');
    let none = ''; try { A.agentCommands().logs({}); } catch (e) { none = e.message; } assert(/connectAgent/.test(none));
  } finally { log.stop(); for (const k of Object.keys(quiet)) console[k] = quiet[k]; }
  assertEqual(console.log, quiet.log, 'stop() gives the console back');

  const s = M.createMcpServer({ port: 0 });
  const port = await s.listen();
  const page = await fakePage(port, (msg) => (msg.op === 'logs' ? { entries: msg.args.since ? [] : [{ seq: 1, level: 'error', text: 'Build error: Unexpected token', at: 'src/Cart.clarity:12:3' }], next: 1, dropped: 0 } : undefined));
  try {
    const call = (args) => s.handle({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: modern({ name: 'clarity_logs', arguments: args }) }).then((r) => r.result);
    const r = await call({ level: 'error' });
    assertEqual(r.content[0].text, '#1 error Build error: Unexpected token  (src/Cart.clarity:12:3)');
    assertEqual(r.structuredContent.next, 1);
    assertEqual((await call({ since: 1 })).content[0].text, 'Nothing written since then.');
  } finally { page.close(); await s.close(); }
});

t('WM1: WebMCP: each ai:actionable action becomes a browser agent tool (described by the comment above it, saying what it may not change), readable state a read-only tool; a call is recorded, a forbidden write refused, and the tools follow the components', async () => {
  const W = await import(pathToFileURL(path.join(SRC, 'webmcp.js')).href), R = await import(RUNTIME_URL);
  const { mod } = await load(`
    component Till(start) {
      state items = []
      state total = start
      state key = "sk-123"
      ai:readable = [items, total]
      ai:forbidden = [key]
      ai:actionable = [addItem, wipe, cheat]
      // Put a product on the bill.
      action addItem(name, price = 1) { items = [...items, name]; total = total + price }
      /** Start a new bill. */
      action wipe() { items = []; total = 0 }
      action cheat() { key = "" }
      render { <p>{ items.length }</p> }
    }`);
  const app = container(), unmount = R.mount(mod.default, app, { start: 0 });
  await flush();
  const registered = new Map(), seen = [];
  const had = { doc: document.modelContext, flag: globalThis.CLARITY_WEBMCP };
  document.modelContext = { registerTool(tool, opts) { registered.set(tool.name, tool); seen.push(tool.name); opts?.signal?.addEventListener('abort', () => registered.delete(tool.name)); return Promise.resolve(); } };
  R.clearAIAuditLog();
  let link = null;
  try {
    link = W.connectWebMCP();
    assertEqual([...registered.keys()].sort().join(), 'till_add_item,till_cheat,till_read,till_wipe', 'one tool an action, one to read');
    const add = registered.get('till_add_item');
    assert(add.description.startsWith('Put a product on the bill.') && /cannot change key/.test(add.description), add.description);
    assertEqual(registered.get('till_wipe').description.split('.')[0], 'Start a new bill', 'a block comment says it too');
    assertEqual(JSON.stringify(add.inputSchema), '{"type":"object","properties":{"name":{"description":"name"},"price":{"description":"Optional (price = 1)."}},"required":["name"],"additionalProperties":false}');
    assertEqual(registered.get('till_read').annotations.readOnlyHint + ' ' + add.annotations.readOnlyHint, 'true false');
    const out = JSON.parse(await add.execute({ name: 'tea', price: 3 }));
    assertEqual(JSON.stringify(out.state), '{"items":["tea"],"total":3}');
    await flush();
    assertEqual(app.querySelector('p').textContent, '1', 'the page changed');
    assertEqual(JSON.parse(await registered.get('till_read').execute({ keys: ['total'] })).total, 3);
    let refused = ''; try { await registered.get('till_cheat').execute({}); } catch (e) { refused = e.message; }
    assert(/^Refused: .*Forbidden.*'key'/.test(refused), refused);
    const log = R.getAIAuditLog().map((e) => `${e.type}${e.via ? '/' + e.via : ''} ${e.action ?? e.field ?? ''}`);
    assertEqual(log.filter((l) => !l.startsWith('read ') && !l.startsWith('snapshot')).join(' | '), 'agent_call/webmcp addItem | act addItem | agent_call/webmcp read | agent_call/webmcp cheat | act cheat | forbidden_write key', 'every call is recorded before it runs, and what followed after it');
    // the component goes: so do its tools; it comes back: so do they
    unmount();
    await new Promise((r) => setTimeout(r, 260));
    assertEqual(registered.size, 0, 'taken back when the component left the page');
    const again = R.mount(mod.default, app, { start: 5 });
    await new Promise((r) => setTimeout(r, 260));
    assertEqual(registered.size, 4);
    again();
    link.stop(); link = null;
    // a page may keep itself out
    globalThis.CLARITY_WEBMCP = false;
    assertEqual(W.autoWebMCP().refused, true);
  } finally { link?.stop(); document.modelContext = had.doc; globalThis.CLARITY_WEBMCP = had.flag; }
  // the pure list, with descriptions given from outside and a consequential action
  const back = R.mount(mod.default, app, { start: 0 });
  await flush();
  try {
    const tools = W.webmcpTools({ describe: { 'Till.wipe': 'Throw the bill away' }, consequential: ['Till.wipe'], prefix: 'shop' });
    const wipe = tools.find((x) => x.name === 'shop_till_wipe');
    assert(wipe && wipe.description.startsWith('Throw the bill away.') && wipe.annotations.consequentialHint === true, JSON.stringify(wipe && wipe.annotations));
  } finally { back(); }
});

export const mcpTests = tests;
