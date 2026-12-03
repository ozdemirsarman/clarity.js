// @clarity-js/agent — what every connector needs: JSON over HTTP with a key, waiting for a job to finish, and
// fetching the file it made. Errors say which service and what it answered.

export class ConnectorError extends Error {
  constructor(message, { status, connector, body } = {}) { super(message); this.name = 'ConnectorError'; this.status = status; this.connector = connector; this.body = body; }
}

export function client({ name, headers = {}, fetchImpl = globalThis.fetch, signal }) {
  const call = async (method, url, body, extra = {}) => {
    let res;
    // JSON, raw bytes, or a form (multipart: fetch writes its own content-type with the boundary)
    const raw = body instanceof Uint8Array || (typeof FormData !== 'undefined' && body instanceof FormData);
    try { res = await fetchImpl(url, { method, headers: { ...(body !== undefined && !raw ? { 'content-type': 'application/json' } : {}), ...headers, ...extra }, body: body === undefined ? undefined : raw ? body : JSON.stringify(body), signal }); }
    catch (e) { throw new ConnectorError(`${name}: ${e?.cause?.code === 'ECONNREFUSED' ? `nothing is listening at ${new URL(url).origin} (is it running?)` : e.message}`, { connector: name }); }
    const type = res.headers.get?.('content-type') ?? '';
    if (!res.ok) {
      const text = await res.text().catch(() => ''); let j = null; try { j = JSON.parse(text); } catch { /* text */ }
      const why = j?.error?.message ?? j?.detail?.message ?? (typeof j?.detail === 'string' ? j.detail : null) ?? j?.message ?? j?.base_resp?.status_msg ?? text.slice(0, 300);
      throw new ConnectorError(`${name}: ${res.status} ${why}`, { status: res.status, connector: name, body: j ?? text });
    }
    if (/json/.test(type)) return res.json();
    if (/^(audio|image|video|model|application\/octet-stream)/.test(type)) return { bytes: new Uint8Array(await res.arrayBuffer()), type };
    const text = await res.text(); try { return JSON.parse(text); } catch { return text; }
  };
  return { get: (u, h) => call('GET', u, undefined, h), post: (u, b, h) => call('POST', u, b, h), bytes: async (u, h) => { const r = await call('GET', u, undefined, h); return r?.bytes ?? new TextEncoder().encode(typeof r === 'string' ? r : JSON.stringify(r)); } };
}

/** Ask `check` until it returns something (not undefined), every `every` ms, at most `timeout` ms. */
export async function waitFor(check, { every = 3000, timeout = 15 * 60000, signal, sleep = (ms) => new Promise((r) => setTimeout(r, ms)), onProgress } = {}) {
  const t0 = Date.now();
  if (process.env.CLARITY_AGENT_POLL_MS) every = Number(process.env.CLARITY_AGENT_POLL_MS);   // tests wait less
  for (let i = 0; ; i++) {
    if (signal?.aborted) throw new Error('Stopped.');
    const r = await check(i);
    if (r !== undefined) return r;
    if (Date.now() - t0 > timeout) throw new Error(`still not ready after ${Math.round(timeout / 60000)} minutes`);
    onProgress?.(i);
    await sleep(every);
  }
}

export const b64 = (s) => Uint8Array.from(Buffer.from(s, 'base64'));
export const hex = (s) => Uint8Array.from(Buffer.from(s, 'hex'));
/** A form for the services that take multipart/form-data: { a: 1, b: undefined } → FormData with a only. */
export const form = (fields) => { const f = new FormData(); for (const [k, v] of Object.entries(fields)) if (v !== undefined && v !== null) f.append(k, v instanceof Blob ? v : typeof v === 'object' ? JSON.stringify(v) : String(v)); return f; };
export const extOf = (url, fallback) => { const m = /\.([a-z0-9]{2,5})(?:\?|#|$)/i.exec(String(url ?? '')); return (m?.[1] ?? fallback).toLowerCase(); };
