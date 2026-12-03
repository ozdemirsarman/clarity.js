// @clarity-js/agent — the agent reached from where a team talks: Slack, Discord, Telegram, Linear.
//
//   clarity keys set telegram-bot                  (or slack-bot + slack-signing, discord-bot, linear + linear-webhook)
//   clarity agent chat allow telegram 123456789    who may talk to it: nobody, until somebody is named
//   clarity agent chat                             stay and answer (--port 8787, --host 127.0.0.1, --mode ask)
//
// A message from somebody on the list is a task; the thread, channel or issue it came in is one conversation
// (a session, as the window and the editor's panel have). What the agent says comes back there; what it must ask
// comes as a question with Allow and Don't allow (buttons where the service has them, a reply of "allow" or
// "deny" where it has none).
//
// What keeps it the owner's: every request is checked against the service's own signature before a byte of it
// is read as a message (Slack: HMAC over the timestamp and body; Discord: Ed25519; Linear: HMAC over the body),
// and a stale one is refused; a person not on the list is told their id and nothing else happens; an answer to
// a question counts only from somebody on the list. Telegram needs no address open to the internet (the agent
// asks Telegram for messages). The others send to an address: the server listens on this computer alone unless
// told otherwise, and a tunnel or a reverse proxy the owner sets up brings their requests to it.

import crypto from 'node:crypto';
import http from 'node:http';
import { createSession } from './session.js';

/** The keys the services need, and the environment variable each may come from. */
export const CHAT_KEYS = { 'slack-bot': 'SLACK_BOT_TOKEN', 'slack-signing': 'SLACK_SIGNING_SECRET', 'discord-bot': 'DISCORD_BOT_TOKEN', 'telegram-bot': 'TELEGRAM_BOT_TOKEN', linear: 'LINEAR_API_KEY', 'linear-webhook': 'LINEAR_WEBHOOK_SECRET' };
export const CHAT_PLATFORMS = ['slack', 'discord', 'telegram', 'linear'];

const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };
const hmac = (secret, text) => crypto.createHmac('sha256', secret).update(text).digest('hex');
const chunks = (text, most) => { const out = []; let s = String(text); while (s.length > most) { let at = s.lastIndexOf('\n', most); if (at < most / 2) at = most; out.push(s.slice(0, at)); s = s.slice(at).replace(/^\n/, ''); } if (s) out.push(s); return out; };
const fence = (text, lines = 30) => { const all = String(text).split('\n'); return '```\n' + all.slice(0, lines).join('\n').replace(/```/g, "'''") + (all.length > lines ? `\n… ${all.length - lines} more lines` : '') + '\n```'; };

// ── what the services sign ──
/** Slack: v0=HMAC-SHA256(signing secret, "v0:<timestamp>:<body>"), no older than five minutes. */
export function verifySlack({ secret, timestamp, signature, body, now = Date.now() }) {
  if (!secret || !timestamp || !signature || Math.abs(now / 1000 - Number(timestamp)) > 300) return false;
  return same('v0=' + hmac(secret, `v0:${timestamp}:${body}`), signature);
}
/** Discord: Ed25519 over the timestamp followed by the body, checked with the application's public key (hex). */
export function verifyDiscord({ publicKey, timestamp, signature, body }) {
  try {
    if (!/^[0-9a-f]{64}$/i.test(publicKey ?? '') || !/^[0-9a-f]{128}$/i.test(signature ?? '') || !timestamp) return false;
    const key = crypto.createPublicKey({ key: Buffer.concat([Buffer.from('302a300506032b6570032100', 'hex'), Buffer.from(publicKey, 'hex')]), format: 'der', type: 'spki' });
    return crypto.verify(null, Buffer.from(timestamp + body), key, Buffer.from(signature, 'hex'));
  } catch { return false; }
}
/** Linear: HMAC-SHA256(webhook secret, body) as hex; the body's webhookTimestamp no more than a minute old. */
export function verifyLinear({ secret, signature, body, now = Date.now() }) {
  if (!secret || !signature || !same(hmac(secret, body), signature)) return false;
  try { return Math.abs(now - Number(JSON.parse(body).webhookTimestamp)) <= 60000; } catch { return false; }
}

// ── what a session shows, as a message of a chat ──
function messageOf(item) {
  if (item.kind === 'text') return { text: item.text };
  if (item.kind === 'ask' && item.answer === null) return { text: `May I: ${item.summary}${item.usd != null ? ` (about $${Number(item.usd).toFixed(2)})` : ''}${item.diff ? '\n' + fence(item.diff) : ''}`, ask: item.id };
  if (item.kind === 'tool' && item.done && item.changes?.length) return { text: item.changes.map((f) => `± ${f.path} +${f.added} −${f.removed}`).join('\n') };
  if (item.kind === 'tool' && item.done && item.error) return { text: `${item.summary} failed: ${String(item.output).split('\n')[0].slice(0, 200)}` };
  if (item.kind === 'error') return { text: `It failed: ${item.text}` };
  if (item.kind === 'undone') return { text: `Put back as before: ${item.files.join(', ')}` };
  if (item.kind === 'undo-blocked') return { text: `Not undone: ${item.conflicts.join(', ')} changed since. Say "undo anyway" to lose that.` };
  if (item.kind === 'done') return { text: item.stopped ? 'Stopped.' : item.unfinished ? 'The steps ran out. Say "go on" to continue.' : `Done in ${item.steps} step${item.steps === 1 ? '' : 's'}.` };
  return null;
}

/**
 * The hub: conversations by where they are held, and who may hold them.
 * @param options  root · adapters: { slack, discord, telegram, linear } (as the makers below give them) ·
 *   allow: { slack: [user ids], … } · mode ('ask') · make, options (as createSession) · most (8 conversations at once)
 * → { hear({ platform, chat, user, text }), answer({ platform, chat, user, ask, value }), http(method, path, headers, body), sessions, close() }
 */
export function createHub({ root = process.cwd(), adapters = {}, allow = {}, mode = 'ask', make = null, options = {}, most = 8, log = () => {} } = {}) {
  const sessions = new Map(), told = new Set();
  const may = (platform, user) => (allow[platform] ?? []).map(String).includes(String(user));
  const send = (platform, chat, message) => Promise.resolve(adapters[platform].send(chat, message)).catch((e) => log(`${platform}: could not send (${e.message})`));
  function sessionOf(platform, chat) {
    const key = `${platform}:${chat}`;
    let s = sessions.get(key);
    if (s) return s;
    if (sessions.size >= most) { const idle = [...sessions].find(([, v]) => !v.session.busy); if (!idle) return null; idle[1].session.dispose(); sessions.delete(idle[0]); }
    const shown = new Set(), waiting = [];
    const post = (m) => {
      if (m.type === 'status' && m.problem && !shown.has('p:' + m.problem)) { shown.add('p:' + m.problem); send(platform, chat, { text: m.problem }); }
      if (m.type !== 'item') return;
      const item = m.item, out = messageOf(item), mark = item.id + ':' + (item.kind === 'tool' ? 'done' : item.kind === 'ask' ? String(item.answer) : '');
      if (item.kind === 'ask') { const at = waiting.indexOf(item.id); if (item.answer === null && at < 0) waiting.push(item.id); else if (item.answer !== null && at >= 0) waiting.splice(at, 1); }
      if (!out || shown.has(mark)) return;
      shown.add(mark); send(platform, chat, out);
    };
    s = { session: createSession({ root, post, make, mode, options }), waiting, platform, chat };
    sessions.set(key, s);
    return s;
  }
  const hub = {
    sessions,
    /** Somebody said something. */
    async hear({ platform, chat, user, text }) {
      text = String(text ?? '').trim();
      if (!text || !adapters[platform]) return 'ignored';
      if (!may(platform, user)) {
        if (!told.has(`${platform}:${user}`)) { told.add(`${platform}:${user}`); await send(platform, chat, { text: `You are not on this agent's list. Its owner can add you: clarity agent chat allow ${platform} ${user}` }); }
        return 'refused';
      }
      const s = sessionOf(platform, chat);
      if (!s) { await send(platform, chat, { text: 'The agent is busy in as many conversations as it holds at once. Try again when one ends.' }); return 'busy'; }
      const word = text.toLowerCase();
      if (/^(allow|yes|evet)$/.test(word) || /^(deny|no|hayır)$/.test(word)) { if (!s.waiting.length) return 'ignored'; await s.session.handle({ type: 'answer', id: s.waiting[0], value: /^(allow|yes|evet)$/.test(word) }); return 'answered'; }
      if (word === 'stop') { await s.session.handle({ type: 'stop' }); return 'stopped'; }
      if (word === 'new') { await s.session.handle({ type: 'new' }); await send(platform, chat, { text: 'A new conversation.' }); return 'new'; }
      if (word === 'undo' || word === 'undo anyway') { const last = s.session.checkpoints.list().at(-1); if (!last) { await send(platform, chat, { text: 'Nothing to undo.' }); return 'ignored'; } await s.session.handle({ type: 'undo', id: last.id, force: word === 'undo anyway' }); return 'undone'; }
      if (s.session.busy) { await send(platform, chat, { text: 'Still working on the last thing. Say "stop" to end it.' }); return 'busy'; }
      s.session.handle({ type: 'send', text }).catch((e) => log(`${platform}: ${e.message}`));
      return 'sent';
    },
    /** Somebody pressed Allow or Don't allow. Only somebody on the list is heard. */
    async answer({ platform, chat, user, ask, value }) {
      const s = sessions.get(`${platform}:${chat}`);
      if (!s || !may(platform, user) || !s.waiting.includes(ask)) return false;
      await s.session.handle({ type: 'answer', id: ask, value: !!value });
      return true;
    },
    /** A request from a service. → { status, type, body } */
    async http(method, path, headers, body) {
      for (const a of Object.values(adapters)) { const route = a.routes?.[`${method} ${path}`]; if (route) return route({ headers, body, hub }); }
      return { status: 404, type: 'text/plain', body: 'Not here.' };
    },
    async close() { for (const a of Object.values(adapters)) await a.stop?.(); for (const s of sessions.values()) await s.session.dispose(); sessions.clear(); },
  };
  return hub;
}

const json = (o, status = 200) => ({ status, type: 'application/json', body: JSON.stringify(o) });
const no = (status = 401) => ({ status, type: 'text/plain', body: 'No.' });
const call = async (fetchImpl, url, init, name) => { const r = await fetchImpl(url, init); if (!r.ok) throw new Error(`${name} answered ${r.status}`); return r.json().catch(() => ({})); };

/** Slack: the Events API and interactivity, answered in the thread. */
export function slack({ token, signingSecret, fetchImpl = fetch, now = () => Date.now() }) {
  const seen = new Set();
  const checked = (headers, body) => verifySlack({ secret: signingSecret, timestamp: headers['x-slack-request-timestamp'], signature: headers['x-slack-signature'], body, now: now() });
  return {
    id: 'slack',
    async send(chat, { text, ask }) {
      const [channel, thread_ts] = chat.split('|');
      for (const part of chunks(text, 2900)) {
        const blocks = ask ? [{ type: 'section', text: { type: 'mrkdwn', text: part } }, { type: 'actions', elements: [{ type: 'button', style: 'primary', text: { type: 'plain_text', text: 'Allow' }, action_id: 'clarity_allow', value: `${ask}:1` }, { type: 'button', style: 'danger', text: { type: 'plain_text', text: "Don't allow" }, action_id: 'clarity_deny', value: `${ask}:0` }] }] : undefined;
        const r = await call(fetchImpl, 'https://slack.com/api/chat.postMessage', { method: 'POST', headers: { authorization: `Bearer ${token}`, 'content-type': 'application/json; charset=utf-8' }, body: JSON.stringify({ channel, thread_ts, text: part, ...(blocks ? { blocks } : {}) }) }, 'Slack');
        if (r.ok === false) throw new Error(`Slack: ${r.error}`);
      }
    },
    routes: {
      'POST /slack/events': async ({ headers, body, hub }) => {
        if (!checked(headers, body)) return no();
        const p = JSON.parse(body);
        if (p.type === 'url_verification') return json({ challenge: p.challenge });
        const e = p.event ?? {};
        // a mention in a channel, or a direct message; not the bot's own, not an edit; a retry of one already heard is dropped
        if (p.type === 'event_callback' && (e.type === 'app_mention' || (e.type === 'message' && e.channel_type === 'im')) && !e.bot_id && !e.subtype && !seen.has(p.event_id)) {
          seen.add(p.event_id); if (seen.size > 2000) seen.delete(seen.values().next().value);
          hub.hear({ platform: 'slack', chat: `${e.channel}|${e.thread_ts ?? e.ts}`, user: e.user, text: String(e.text ?? '').replace(/^\s*<@[A-Z0-9]+>\s*/, '') });
        }
        return { status: 200, type: 'text/plain', body: '' };
      },
      'POST /slack/actions': async ({ headers, body, hub }) => {
        if (!checked(headers, body)) return no();
        const p = JSON.parse(new URLSearchParams(body).get('payload') ?? '{}'), action = p.actions?.[0];
        if (p.type === 'block_actions' && /^clarity_(allow|deny)$/.test(action?.action_id ?? '')) { const [ask, v] = String(action.value).split(':'); hub.answer({ platform: 'slack', chat: `${p.channel?.id}|${p.message?.thread_ts ?? p.message?.ts}`, user: p.user?.id, ask, value: v === '1' }); }
        return { status: 200, type: 'text/plain', body: '' };
      },
    },
  };
}

/** Discord: the /clarity command and its buttons, by the interactions endpoint; the rest is said in the channel. */
export function discord({ token, publicKey, appId, fetchImpl = fetch }) {
  const api = (path, body, method = 'POST') => call(fetchImpl, `https://discord.com/api/v10${path}`, { method, headers: { authorization: `Bot ${token}`, 'content-type': 'application/json' }, body: JSON.stringify(body) }, 'Discord');
  return {
    id: 'discord',
    /** Tell Discord of the command (once): /clarity task:<what to do>. */
    register: () => api(`/applications/${appId}/commands`, [{ name: 'clarity', description: 'Ask Clarity Agent to do something in the project', options: [{ type: 3, name: 'task', description: 'What to do (or: stop, new, undo, allow, deny)', required: true }] }], 'PUT'),
    async send(chat, { text, ask }) {
      const parts = chunks(text, 1900);
      for (const [i, part] of parts.entries()) await api(`/channels/${chat}/messages`, { content: part, allowed_mentions: { parse: [] }, ...(ask && i === parts.length - 1 ? { components: [{ type: 1, components: [{ type: 2, style: 3, label: 'Allow', custom_id: `clarity:${ask}:1` }, { type: 2, style: 4, label: "Don't allow", custom_id: `clarity:${ask}:0` }] }] } : {}) });
    },
    routes: {
      'POST /discord/interactions': async ({ headers, body, hub }) => {
        if (!verifyDiscord({ publicKey, timestamp: headers['x-signature-timestamp'], signature: headers['x-signature-ed25519'], body })) return no();
        const p = JSON.parse(body), user = p.member?.user?.id ?? p.user?.id;
        if (p.type === 1) return json({ type: 1 });                                           // Discord checks the address: PING → PONG
        if (p.type === 2 && p.data?.name === 'clarity') {
          const text = String(p.data.options?.find((o) => o.name === 'task')?.value ?? '');
          const heard = await hub.hear({ platform: 'discord', chat: p.channel_id, user, text });
          return json({ type: 4, data: { content: heard === 'refused' ? 'You are not on this agent\'s list.' : `> ${text.slice(0, 300)}`, allowed_mentions: { parse: [] }, ...(heard === 'refused' ? { flags: 64 } : {}) } });
        }
        if (p.type === 3 && /^clarity:/.test(p.data?.custom_id ?? '')) {
          const [, ask, v] = p.data.custom_id.split(':'), ok = await hub.answer({ platform: 'discord', chat: p.channel_id, user, ask, value: v === '1' });
          return ok ? json({ type: 7, data: { content: `${p.message?.content ?? ''}\n${v === '1' ? 'Allowed' : 'Not allowed'}.`.slice(0, 1990), components: [] } }) : json({ type: 4, data: { content: 'That is not yours to answer, or it was answered already.', flags: 64 } });
        }
        return json({ type: 4, data: { content: 'Not understood.', flags: 64 } });
      },
    },
  };
}

/** Telegram: the bot asks for its messages (long polling), so no address has to be open to the internet. */
export function telegram({ token, fetchImpl = fetch, wait = 25, log = () => {} }) {
  const api = (method, body, signal) => call(fetchImpl, `https://api.telegram.org/bot${token}/${method}`, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal }, 'Telegram');
  let stop = null, running = null;
  return {
    id: 'telegram',
    async send(chat, { text, ask }) {
      const parts = chunks(text, 4000);
      for (const [i, part] of parts.entries()) await api('sendMessage', { chat_id: chat, text: part, ...(ask && i === parts.length - 1 ? { reply_markup: { inline_keyboard: [[{ text: 'Allow', callback_data: `clarity:${ask}:1` }, { text: "Don't allow", callback_data: `clarity:${ask}:0` }]] } } : {}) });
    },
    /** One round: the updates since `offset`, each given to the hub. → the next offset */
    async poll(hub, offset = 0, signal) {
      const r = await api('getUpdates', { offset, timeout: wait, allowed_updates: ['message', 'callback_query'] }, signal);
      for (const u of r.result ?? []) {
        offset = Math.max(offset, u.update_id + 1);
        if (u.message?.text) hub.hear({ platform: 'telegram', chat: String(u.message.chat.id), user: String(u.message.from?.id), text: u.message.text.replace(/^\/(clarity|start)(@\w+)?\s*/, '') });
        else if (u.callback_query && /^clarity:/.test(u.callback_query.data ?? '')) {
          const [, ask, v] = u.callback_query.data.split(':'), ok = await hub.answer({ platform: 'telegram', chat: String(u.callback_query.message?.chat.id), user: String(u.callback_query.from?.id), ask, value: v === '1' });
          await api('answerCallbackQuery', { callback_query_id: u.callback_query.id, text: ok ? (v === '1' ? 'Allowed' : 'Not allowed') : 'Not yours to answer' }).catch(() => {});
        }
      }
      return offset;
    },
    start(hub) {
      stop = new AbortController();
      running = (async () => { let offset = 0; while (!stop.signal.aborted) { try { offset = await this.poll(hub, offset, stop.signal); } catch (e) { if (stop.signal.aborted) break; log(`telegram: ${e.message}`); await new Promise((r) => setTimeout(r, 5000)); } } })();
    },
    async stop() { stop?.abort(); await running?.catch(() => {}); },
  };
}

/** Linear: a comment on an issue that starts with @clarity (or /clarity) is a task; the agent answers in comments. */
export function linear({ key, webhookSecret, fetchImpl = fetch, now = () => Date.now() }) {
  const mine = new Set();                                    // comments the agent wrote: not heard as tasks
  return {
    id: 'linear',
    async send(chat, { text, ask }) {
      const body = ask ? `${text}\n\nReply \`allow\` or \`deny\`.` : text;
      const r = await call(fetchImpl, 'https://api.linear.app/graphql', { method: 'POST', headers: { authorization: key, 'content-type': 'application/json' }, body: JSON.stringify({ query: 'mutation($issueId: String!, $body: String!) { commentCreate(input: { issueId: $issueId, body: $body }) { success comment { id } } }', variables: { issueId: chat, body } }) }, 'Linear');
      if (r.errors?.length) throw new Error(`Linear: ${r.errors[0].message}`);
      const id = r.data?.commentCreate?.comment?.id; if (id) { mine.add(id); if (mine.size > 2000) mine.delete(mine.values().next().value); }
    },
    routes: {
      'POST /linear/webhook': async ({ headers, body, hub }) => {
        if (!verifyLinear({ secret: webhookSecret, signature: headers['linear-signature'], body, now: now() })) return no();
        const p = JSON.parse(body), d = p.data ?? {};
        if (p.type === 'Comment' && p.action === 'create' && d.issueId && !mine.has(d.id)) {
          const said = String(d.body ?? '').trim(), task = /^[@/]clarity\b[\s:,]*/i.test(said) ? said.replace(/^[@/]clarity\b[\s:,]*/i, '') : /^(allow|deny|stop|undo|undo anyway)$/i.test(said) ? said : null;
          if (task) hub.hear({ platform: 'linear', chat: d.issueId, user: d.userId ?? d.user?.id, text: task });
        }
        return { status: 200, type: 'text/plain', body: '' };
      },
    },
  };
}

/** The adapters there are keys for. keys: the key store · config: the project's "chat" settings ({ discord: { appId, publicKey } }) */
export function chatAdapters({ keys, config = {}, fetchImpl = fetch, log = () => {} }) {
  const out = {}, k = (id) => keys.get(id);
  if (k('slack-bot') && k('slack-signing')) out.slack = slack({ token: k('slack-bot'), signingSecret: k('slack-signing'), fetchImpl });
  if (k('discord-bot') && config.discord?.publicKey) out.discord = discord({ token: k('discord-bot'), publicKey: config.discord.publicKey, appId: config.discord.appId, fetchImpl });
  if (k('telegram-bot')) out.telegram = telegram({ token: k('telegram-bot'), fetchImpl, log });
  if (k('linear') && k('linear-webhook')) out.linear = linear({ key: k('linear'), webhookSecret: k('linear-webhook'), fetchImpl });
  return out;
}

/**
 * Stay and answer. → { hub, port, url, close() }
 * @param options  as createHub, and port (8787), host ('127.0.0.1': this computer alone)
 */
export async function serveChat({ port = 8787, host = '127.0.0.1', ...rest } = {}) {
  const hub = createHub(rest), needsServer = Object.values(rest.adapters ?? {}).some((a) => a.routes);
  let server = null;
  if (needsServer) {
    server = http.createServer(async (req, res) => {
      try {
        let body = ''; for await (const chunk of req) { body += chunk; if (body.length > 2e6) { res.writeHead(413).end(); return; } }
        const r = await hub.http(req.method, new URL(req.url, 'http://x').pathname, req.headers, body);
        res.writeHead(r.status, { 'content-type': r.type, 'cache-control': 'no-store' }); res.end(r.body);
      } catch { try { res.writeHead(400).end(); } catch { /* answered already */ } }
    });
    await new Promise((done, fail) => { server.once('error', fail); server.listen(port, host, done); });
  }
  for (const a of Object.values(rest.adapters ?? {})) a.start?.(hub);
  return { hub, port: server?.address().port ?? null, url: server ? `http://${host}:${server.address().port}` : null, async close() { await hub.close(); if (server) await new Promise((done) => { server.closeAllConnections?.(); server.close(() => done()); }); } };
}
