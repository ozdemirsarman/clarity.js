// A playground link carries its code: deflated, then base64url, after #code=.
const b64 = (bytes) => btoa(String.fromCharCode(...bytes)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const unb64 = (s) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));
async function pipe(bytes, stream) { return new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(stream)).arrayBuffer()); }
export async function pack(text) {
  const raw = new TextEncoder().encode(text);
  if (typeof CompressionStream === 'undefined') return 'p' + b64(raw);
  return 'z' + b64(await pipe(raw, new CompressionStream('deflate-raw')));
}
export async function unpack(s) {
  if (!s) return null;
  try {
    if (s[0] === 'p') return new TextDecoder().decode(unb64(s.slice(1)));
    if (s[0] === 'z') return new TextDecoder().decode(await pipe(unb64(s.slice(1)), new DecompressionStream('deflate-raw')));
  } catch {}
  return null;
}
