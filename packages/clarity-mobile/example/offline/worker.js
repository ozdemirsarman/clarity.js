// The worker's side of task.js: a small WASM and a file of data beside it, read once, kept. It says where it is
// (start, read, compile) as it goes, and what it could not read by name. A classic worker: it runs as it is, from the
// app's own files, on every web view Capacitor supports.
'use strict';
const FILES = { wasm: 'sum.wasm', model: 'model.bin' };
let ready = null;
const now = () => performance.now(), ms = (from) => Math.round(now() - from);

// The bytes of one of the app's own files. A native shell can answer a missing file with its index.html and 200, so the
// first bytes are looked at too, not only the status.
async function read(name, starts) {
  let r;
  try { r = await fetch(new URL(name, self.location.href), { credentials: 'omit' }); } catch { throw new Error(name + ' could not be read'); }
  if (!r.ok) throw new Error(name + ' could not be read (' + r.status + ')');
  const bytes = new Uint8Array(await r.arrayBuffer());
  if (!starts.every((b, i) => bytes[i] === b)) throw new Error(name + ' is not the file it should be');
  return bytes;
}

async function start() {
  const times = {};
  postMessage({ phase: 'read' });
  let t = now();
  const [wasm, model] = await Promise.all([read(FILES.wasm, [0x00, 0x61, 0x73, 0x6d]), read(FILES.model, [0x4d, 0x4f, 0x44, 0x31])]);
  times.read = ms(t);
  postMessage({ phase: 'compile' });
  t = now();
  const { instance } = await WebAssembly.instantiate(wasm, {});      // from the bytes: no MIME type to depend on
  const memory = instance.exports.memory, pages = Math.ceil(model.length / 65536) + 1 - memory.buffer.byteLength / 65536;
  if (pages > 0) memory.grow(pages);
  new Uint8Array(memory.buffer).set(model, 0);
  times.compile = ms(t);
  return { sum: instance.exports.sum, length: model.length, times };
}

self.onmessage = async ({ data: m }) => {
  if (m.start) {
    try { ready = await start(); postMessage({ ready: true, times: ready.times }); } catch (e) { postMessage({ fault: String(e && e.message || e) }); }
    return;
  }
  const t = now();
  try { postMessage({ id: m.id, value: (ready.sum(0, ready.length) + m.input) >>> 0, ms: ms(t) }); } catch { postMessage({ id: m.id, error: true, ms: ms(t) }); }
};
