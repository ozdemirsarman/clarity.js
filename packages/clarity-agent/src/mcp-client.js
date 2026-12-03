// @clarity-js/agent — MCP client: any Model Context Protocol server becomes tools for the agent. Many services ship
// one (Layer.ai, Ludo, WaveSpeed, Atlas Cloud, Runware, 3D AI Studio, Meshy, Blender …), so a service with a server
// works here without a connector of its own. In .clarity/agent.json:
//
//   "mcp": {
//     "blender": { "command": "uvx", "args": ["blender-mcp"] },                       // a program on this computer
//     "ludo": { "url": "https://…/mcp", "headers": { "Authorization": "Bearer ${LUDO_API_KEY}" } }   // a remote server
//   }
//
// ${NAME} in headers, env and args is filled from the environment. A tool the server marks read-only is read; every
// other tool is asked first (risk "spend", or the server's own "risk" in the config).

import { spawn } from 'node:child_process';

const PROTOCOL = '2025-06-18';
const fillEnv = (v, env) => (typeof v === 'string' ? v.replace(/\$\{(\w+)\}/g, (_, n) => env[n] ?? '') : v);
const fillAll = (o, env) => (Array.isArray(o) ? o.map((v) => fillEnv(v, env)) : Object.fromEntries(Object.entries(o ?? {}).map(([k, v]) => [k, fillEnv(v, env)])));

/** A connection to one server: stdio (command) or streamable HTTP (url). → { request(method, params), notify, close } */
export function connect(name, cfg, { env = process.env, fetchImpl = globalThis.fetch, spawnImpl = spawn, timeout = 60000 } = {}) {
  let next = 1;
  if (cfg.url) {
    let session = null;
    const post = async (msg) => {
      const res = await fetchImpl(cfg.url, { method: 'POST', headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', 'mcp-protocol-version': PROTOCOL, ...(session ? { 'mcp-session-id': session } : {}), ...fillAll(cfg.headers, env) }, body: JSON.stringify(msg), signal: AbortSignal.timeout(timeout) });
      session = res.headers.get?.('mcp-session-id') ?? session;
      if (msg.id === undefined) return null;
      if (!res.ok) throw new Error(`MCP ${name}: ${res.status} ${(await res.text().catch(() => '')).slice(0, 200)}`);
      const type = res.headers.get?.('content-type') ?? '';
      if (type.includes('text/event-stream')) {
        for (const block of (await res.text()).split(/\r?\n\r?\n/)) {
          const data = block.split(/\r?\n/).filter((l) => l.startsWith('data:')).map((l) => l.slice(5).trim()).join('\n');
          if (!data) continue;
          try { const m = JSON.parse(data); if (m.id === msg.id) return m; } catch { /* a keep-alive */ }
        }
        throw new Error(`MCP ${name}: no answer in the stream`);
      }
      return res.json();
    };
    return {
      async request(method, params) { const m = await post({ jsonrpc: '2.0', id: next++, method, params }); if (m.error) throw new Error(`MCP ${name}: ${m.error.message}`); return m.result; },
      notify: (method, params) => post({ jsonrpc: '2.0', method, params }),
      close: async () => {},
    };
  }
  const child = spawnImpl(fillEnv(cfg.command, env), fillAll(cfg.args ?? [], env), { env: { ...env, ...fillAll(cfg.env, env) }, stdio: ['pipe', 'pipe', 'pipe'] });
  const waiting = new Map();
  let buf = '';
  child.stdout.on('data', (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf('\n')) >= 0) {
      const line = buf.slice(0, i).trim(); buf = buf.slice(i + 1);
      if (!line) continue;
      try { const m = JSON.parse(line); const w = waiting.get(m.id); if (w) { waiting.delete(m.id); m.error ? w.reject(new Error(`MCP ${name}: ${m.error.message}`)) : w.resolve(m.result); } } catch { /* a log line */ }
    }
  });
  child.on('error', (e) => { for (const w of waiting.values()) w.reject(new Error(`MCP ${name}: ${e.code === 'ENOENT' ? `${cfg.command} is not installed` : e.message}`)); waiting.clear(); });
  return {
    request(method, params) {
      const id = next++;
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => { waiting.delete(id); reject(new Error(`MCP ${name}: ${method} took longer than ${timeout / 1000} s`)); }, timeout);
        waiting.set(id, { resolve: (v) => { clearTimeout(timer); resolve(v); }, reject: (e) => { clearTimeout(timer); reject(e); } });
        child.stdin.write(JSON.stringify({ jsonrpc: '2.0', id, method, params }) + '\n');
      });
    },
    notify: async (method, params) => { child.stdin.write(JSON.stringify({ jsonrpc: '2.0', method, params }) + '\n'); },
    close: async () => { child.kill(); },
  };
}

/** Every configured server's tools as agent tools. → { tools, close() } (a server that fails is skipped, with a note). */
export async function mcpTools(servers = {}, opt = {}) {
  const tools = [], conns = [], notes = [];
  for (const [name, cfg] of Object.entries(servers)) {
    try {
      const c = connect(name, cfg, opt);
      await c.request('initialize', { protocolVersion: PROTOCOL, capabilities: {}, clientInfo: { name: 'clarity-agent', version: '0.1.0' } });
      await c.notify('notifications/initialized');
      const listed = (await c.request('tools/list', {}))?.tools ?? [];
      conns.push(c);
      for (const t of listed) {
        tools.push({
          name: `${name}__${t.name}`.replace(/[^A-Za-z0-9_-]/g, '_').slice(0, 64),
          description: `[${name}] ${t.description ?? t.name}`.slice(0, 1024),
          inputSchema: t.inputSchema ?? { type: 'object', properties: {} },
          risk: t.annotations?.readOnlyHint ? 'read' : cfg.risk ?? 'spend',
          summary: (a) => `${name}: ${t.name} ${JSON.stringify(a).slice(0, 160)}`,
          async run(args) {
            const r = await c.request('tools/call', { name: t.name, arguments: args ?? {} });
            const text = (r?.content ?? []).map((x) => (x.type === 'text' ? x.text : x.type === 'resource' ? x.resource?.text ?? x.resource?.uri : `[${x.type}]`)).join('\n');
            const img = (r?.content ?? []).find((x) => x.type === 'image');
            return { text: text || JSON.stringify(r?.structuredContent ?? r ?? {}).slice(0, 4000), error: !!r?.isError, ...(img ? { image: { data: img.data, mimeType: img.mimeType } } : {}) };
          },
        });
      }
    } catch (e) { notes.push(`${name}: ${e.message}`); }
  }
  return { tools, notes, close: () => Promise.all(conns.map((c) => c.close())) };
}
