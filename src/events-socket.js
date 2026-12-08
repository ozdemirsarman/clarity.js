/**
 * Clarity.js: the event line over WebSocket, on Node.
 *
 * Node's HTTP server hands an upgrade to whoever listens for it, with the raw socket. This file is the
 * WebSocket protocol (RFC 6455) for that socket, written here so the line needs no package: the
 * handshake, frames in and out, ping and pong, the closing handshake. What arrives is given to the line,
 * which asks of every event what it asks of one that came by POST: the same gate, the same log.
 *
 *   import http from 'node:http';
 *   import { attachEventSocket } from '@ozsarman/clarityjs/events-socket';
 *   import { eventLine } from '@ozsarman/clarityjs/events-server';
 *
 *   const server = http.createServer(handler).listen(3000);
 *   attachEventSocket(server, eventLine());         // pages that can, talk to the line over a WebSocket
 *
 * On Deno and on Cloudflare the line upgrades by itself, in its own fetch(); nothing to attach.
 *
 * The protocol is kept strict: frames from a browser must be masked; no extension is agreed, so the
 * reserved bits must be zero; control frames are short and whole; a message is text, valid UTF-8, and
 * no larger than the line allows. A frame that breaks a rule closes the connection with the code the
 * RFC gives for it.
 *
 * Author: Özdemir Şarman
 */

import { createHash } from 'node:crypto';

const GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11';
const OP = { cont: 0x0, text: 0x1, binary: 0x2, close: 0x8, ping: 0x9, pong: 0xa };
export const CLOSE = Object.freeze({ normal: 1000, going: 1001, protocol: 1002, data: 1003, invalid: 1007, policy: 1008, size: 1009, error: 1011 });

/** The Sec-WebSocket-Accept a server answers a Sec-WebSocket-Key with. */
export function acceptKey(key) {
  return createHash('sha1').update(key + GUID).digest('base64');
}

/** One frame from the server: unmasked, FIN set. */
export function encodeFrame(opcode, payload = Buffer.alloc(0)) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const n = data.length;
  const head = n < 126 ? Buffer.alloc(2) : n < 65536 ? Buffer.alloc(4) : Buffer.alloc(10);
  head[0] = 0x80 | opcode;
  if (n < 126) head[1] = n;
  else if (n < 65536) { head[1] = 126; head.writeUInt16BE(n, 2); }
  else { head[1] = 127; head.writeBigUInt64BE(BigInt(n), 2); }
  return Buffer.concat([head, data]);
}

/** A close frame: the code, then a reason of at most 123 bytes. */
export function closeFrame(code = CLOSE.normal, reason = '') {
  const r = Buffer.from(String(reason)).subarray(0, 123);
  const p = Buffer.alloc(2 + r.length);
  p.writeUInt16BE(code, 0);
  r.copy(p, 2);
  return encodeFrame(OP.close, p);
}

/** A masked frame, as a browser sends one — for tests. */
export function clientFrame(opcode, payload = Buffer.alloc(0), { fin = true, mask = true, rsv = 0 } = {}) {
  const data = Buffer.isBuffer(payload) ? payload : Buffer.from(payload);
  const n = data.length;
  const extra = n < 126 ? 0 : n < 65536 ? 2 : 8;
  const head = Buffer.alloc(2 + extra + (mask ? 4 : 0));
  head[0] = (fin ? 0x80 : 0) | (rsv << 4) | opcode;
  head[1] = (mask ? 0x80 : 0) | (n < 126 ? n : n < 65536 ? 126 : 127);
  if (extra === 2) head.writeUInt16BE(n, 2);
  if (extra === 8) head.writeBigUInt64BE(BigInt(n), 2);
  if (!mask) return Buffer.concat([head, data]);
  const key = Buffer.from([0x12, 0x34, 0x56, 0x78]);
  key.copy(head, 2 + extra);
  const body = Buffer.alloc(n);
  for (let i = 0; i < n; i++) body[i] = data[i] ^ key[i & 3];
  return Buffer.concat([head, body]);
}

/**
 * Read frames from a stream of bytes. Calls `on.message(text)`, `on.ping(buf)`, `on.pong(buf)`,
 * `on.close(code, reason)` and, when a rule is broken, `on.fail(code, why)` (after which it reads nothing more).
 * @param {{ maxMessage: number }} limits
 */
export function createFrameReader({ maxMessage }, on) {
  let buf = Buffer.alloc(0);
  let parts = [];
  let partsSize = 0;
  let inMessage = false;
  let dead = false;
  const utf8 = new TextDecoder('utf-8', { fatal: true });
  const fail = (code, why) => { dead = true; buf = Buffer.alloc(0); parts = []; on.fail(code, why); };

  function frame() {
    if (buf.length < 2) return false;
    const b0 = buf[0], b1 = buf[1];
    const fin = (b0 & 0x80) !== 0;
    const rsv = b0 & 0x70;
    const opcode = b0 & 0x0f;
    const masked = (b1 & 0x80) !== 0;
    let len = b1 & 0x7f;
    let at = 2;
    if (len === 126) { if (buf.length < 4) return false; len = buf.readUInt16BE(2); at = 4; }
    else if (len === 127) {
      if (buf.length < 10) return false;
      const big = buf.readBigUInt64BE(2);
      if (big > BigInt(maxMessage)) { fail(CLOSE.size, 'too large'); return false; }
      len = Number(big); at = 10;
    }
    if (rsv) { fail(CLOSE.protocol, 'reserved bits'); return false; }
    if (!masked) { fail(CLOSE.protocol, 'a frame from a browser must be masked'); return false; }
    const control = opcode >= 0x8;
    if (control && (!fin || len > 125)) { fail(CLOSE.protocol, 'a control frame is short and whole'); return false; }
    if (![OP.cont, OP.text, OP.binary, OP.close, OP.ping, OP.pong].includes(opcode)) { fail(CLOSE.protocol, 'unknown opcode'); return false; }
    if (!control && partsSize + len > maxMessage) { fail(CLOSE.size, 'too large'); return false; }
    if (buf.length < at + 4 + len) return false;
    const key = buf.subarray(at, at + 4);
    const payload = Buffer.alloc(len);
    for (let i = 0; i < len; i++) payload[i] = buf[at + 4 + i] ^ key[i & 3];
    buf = buf.subarray(at + 4 + len);

    if (opcode === OP.ping) { on.ping(payload); return true; }
    if (opcode === OP.pong) { on.pong(payload); return true; }
    if (opcode === OP.close) {
      if (len === 1) { fail(CLOSE.protocol, 'a close frame of one byte'); return false; }
      const code = len >= 2 ? payload.readUInt16BE(0) : CLOSE.normal;
      let reason = '';
      try { reason = utf8.decode(payload.subarray(2)); } catch { fail(CLOSE.invalid, 'close reason is not UTF-8'); return false; }
      dead = true;
      on.close(code, reason);
      return false;
    }
    if (opcode === OP.binary) { fail(CLOSE.data, 'the line takes text'); return false; }
    if (opcode === OP.text) { if (inMessage) { fail(CLOSE.protocol, 'a new message before the last ended'); return false; } inMessage = true; }
    else if (!inMessage) { fail(CLOSE.protocol, 'a continuation with nothing to continue'); return false; }
    parts.push(payload);
    partsSize += len;
    if (fin) {
      const whole = parts.length === 1 ? parts[0] : Buffer.concat(parts);
      parts = []; partsSize = 0; inMessage = false;
      let text;
      try { text = utf8.decode(whole); } catch { fail(CLOSE.invalid, 'not UTF-8'); return false; }
      on.message(text);
    }
    return true;
  }

  return {
    push(chunk) {
      if (dead) return;
      buf = buf.length ? Buffer.concat([buf, chunk]) : chunk;
      while (!dead && frame());
      if (!dead && buf.length > maxMessage + 1024) fail(CLOSE.size, 'too much at once');
    },
  };
}

function refuse(socket, status, text) {
  try {
    socket.end(`HTTP/1.1 ${status} ${text}\r\nConnection: close\r\nContent-Type: application/json\r\nContent-Length: ${Buffer.byteLength(JSON.stringify({ error: text.toLowerCase().replace(/ /g, '_') }))}\r\n\r\n${JSON.stringify({ error: text.toLowerCase().replace(/ /g, '_') })}`);
  } catch { /* gone */ }
  socket.destroy();
}

/** A Web Request with the upgrade's headers, for the line's checks (origin, cookie, address). */
function requestOf(req) {
  const host = req.headers.host ?? 'localhost';
  const proto = req.socket.encrypted ? 'https' : 'http';
  const headers = new Headers();
  for (const [k, v] of Object.entries(req.headers)) if (v !== undefined) headers.set(k, Array.isArray(v) ? v.join(', ') : String(v));
  return new Request(`${proto}://${host}${req.url}`, { method: 'GET', headers });
}

/**
 * Let pages reach a line over a WebSocket on a Node HTTP (or HTTPS) server. Upgrades to other paths are
 * left to whoever else listens for them.
 * @param {import('node:http').Server} server
 * @param {import('./events-server.js').EventLine} line
 * @returns {() => void} stops taking upgrades
 */
export function attachEventSocket(server, line) {
  if (!line || typeof line.acceptSocket !== 'function') throw new TypeError('[events] attachEventSocket(server, line) takes the line: eventLine() or createEventLine()');
  const path = line.socketPath();
  line.socketsHeld(true);

  async function onUpgrade(req, socket, head) {
    const url = new URL(req.url, 'http://x');
    if (!url.pathname.endsWith(path)) return;                       // not ours: another listener's
    socket.on('error', () => socket.destroy());
    const key = req.headers['sec-websocket-key'];
    if (req.method !== 'GET' || String(req.headers.upgrade).toLowerCase() !== 'websocket' || req.headers['sec-websocket-version'] !== '13'
      || typeof key !== 'string' || Buffer.from(key, 'base64').length !== 16) return refuse(socket, 400, 'Bad Request');
    let accepted;
    try { accepted = await line.acceptSocket(requestOf(req), { req, socket }); } catch { return refuse(socket, 500, 'Failed'); }
    if (!accepted.ok) return refuse(socket, accepted.status, accepted.status === 401 ? 'Hello First' : accepted.status === 429 ? 'Too Fast' : accepted.status === 503 ? 'Busy' : 'Forbidden');
    if (socket.destroyed) return;
    socket.write(`HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ${acceptKey(key)}\r\n\r\n`);
    socket.setNoDelay(true);

    let open = true;
    let waitingPong = 0;
    const close = (code = CLOSE.normal, reason = '') => {
      if (!open) return;
      open = false;
      try { socket.write(closeFrame(code, reason)); } catch { /* gone */ }
      socket.end();
      setTimeout(() => socket.destroy(), 1000).unref?.();
      handlers.closed();
    };
    const handlers = accepted.open({
      send(text) { if (open) socket.write(encodeFrame(OP.text, Buffer.from(text))); },
      close,
      ping() {
        if (!open) return;
        if (waitingPong >= 2) { open = false; socket.destroy(); handlers.closed(); return; }   // two beats without an answer: it is gone
        waitingPong++;
        socket.write(encodeFrame(OP.ping));
      },
      get buffered() { return socket.writableLength; },
    });
    const reader = createFrameReader({ maxMessage: accepted.maxMessage }, {
      message: (text) => handlers.message(text),
      ping: (p) => { if (open) socket.write(encodeFrame(OP.pong, p)); },
      pong: () => { waitingPong = 0; },
      close: (code) => close(code >= 1000 && code < 5000 && ![1004, 1005, 1006, 1015].includes(code) ? CLOSE.normal : CLOSE.protocol),
      fail: (code, why) => close(code, why),
    });
    socket.on('data', (chunk) => reader.push(chunk));
    socket.on('close', () => { if (open) { open = false; handlers.closed(); } });
    if (head && head.length) reader.push(head);
  }

  server.on('upgrade', onUpgrade);
  return () => { server.off('upgrade', onUpgrade); line.socketsHeld(false); };
}
