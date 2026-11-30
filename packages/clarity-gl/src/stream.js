// @clarity-js/gl — virtual geometry fetched piece by piece.
//
//   const file = packClusters(buildClusters(rock))              // once, in a build step: one file (a Uint8Array), the coarsest first
//   const data = await loadClusters('/models/rock.clusters')    // in the page: the coarsest clusters now, the rest as the eye needs them
//   <VirtualMesh data={ data } />                                as before
//
// buildClusters() gives a mesh as clusters with coarser clusters over them, all in memory.
// packClusters() lays them out in a file in pages: first the clusters that stand for the whole
// mesh, then, level by level, the finer ones, a few neighbouring groups to a page, each page
// with the corners that first appear in it. loadClusters() fetches the head and the first page
// (two small requests) and gives data that can be drawn at once, coarsely. From then on the
// mesh asks for the pages the eye needs, by byte range, a few at a time: where the eye comes
// near, finer clusters arrive and take the place of the coarse ones. Nothing is drawn that is
// not there, and the surface is whole at every moment: a coarse cluster stands in until all
// the finer ones that replace it together have come.
//
// What it is not: pages are fetched over the network as they are needed, but the GPU's list
// of corners is as large as the whole mesh from the start (empty where nothing has come), and
// what has come is kept: nothing is given back when the eye moves away.

import { CLUSTER } from './clusters.js';

const MAGIC = 0x56524c43;                                // 'CLRV'
const fail = (who, what) => { throw new Error(`[clarity/gl] ${who}: ${what}`); };

/**
 * A mesh made by buildClusters() → the bytes of a file that loadClusters() reads piece by piece.
 * page (48 KB): about how large a piece is; smaller pieces follow the eye more closely and cost more requests.
 */
export function packClusters(data, { page = 48 * 1024 } = {}) {
  const c = data.clusters, whole = new Uint32Array(c.buffer, c.byteOffset, c.length), n = data.count, colours = !!data.color;
  const key = (o, e) => `${c[o]},${c[o + 1]},${c[o + 2]},${c[o + 3]},${c[e]}`;
  // every cluster's group (the clusters made together, which share one question) and the group it was made coarser into
  const mine = [], parent = [], byMine = new Map(), born = new Map();
  for (let i = 0; i < n; i++) { const o = i * CLUSTER; mine.push(key(o, o + 12)); parent.push(c[o + 13] >= 1e29 ? null : key(o + 4, o + 13)); if (!byMine.has(mine[i])) { byMine.set(mine[i], i); born.set(mine[i], []); } born.get(mine[i]).push(i); }
  // how many steps below the coarsest each cluster is
  const depth = new Int32Array(n).fill(-1);
  const deep = (i) => { if (depth[i] >= 0) return depth[i]; const p = parent[i] === null ? -1 : byMine.get(parent[i]); return (depth[i] = p === undefined || p < 0 ? 0 : deep(p) + 1); };
  let deepest = 0;
  for (let i = 0; i < n; i++) deepest = Math.max(deepest, deep(i));
  // the order in the file: the coarsest first; below them, level by level, the groups in the order of the clusters they refine
  const order = [], place = new Int32Array(n), pages = [], pageOf = new Int32Array(n);
  const bytesOf = (i) => whole[i * CLUSTER + 15] * 4 * (colours ? 4.6 : 3.4);           // its triangles, and about the corners that come with them
  for (let i = 0; i < n; i++) if (depth[i] === 0) { place[i] = order.length; pageOf[i] = 0; order.push(i); }
  pages.push({ first: 0, count: order.length });
  for (let d = 1; d <= deepest; d++) {
    const groups = new Map();
    for (let i = 0; i < n; i++) if (depth[i] === d) { let g = groups.get(parent[i]); if (!g) groups.set(parent[i], g = { members: [], at: place[byMine.get(parent[i])] }); g.members.push(i); }
    let open = null, size = 0;
    for (const g of [...groups.values()].sort((a, b) => a.at - b.at)) {
      if (!open || size >= page) { open = { first: order.length, count: 0 }; pages.push(open); size = 0; }
      for (const i of g.members) { place[i] = order.length; pageOf[i] = pages.length - 1; order.push(i); open.count++; size += bytesOf(i); }
    }
  }
  // corners in the order they first appear; triangles in the order of their clusters
  const V = data.position.length / 3, as = new Int32Array(V).fill(-1), from = [], indices = new Uint32Array(data.indices.length), table = new Float32Array(n * CLUSTER), tableWhole = new Uint32Array(table.buffer), child = new Int32Array(n).fill(-1);
  let at = 0;
  order.forEach((i, k) => {
    const o = i * CLUSTER, first = whole[o + 14], count = whole[o + 15];
    table.set(c.subarray(o, o + 14), k * CLUSTER); tableWhole[k * CLUSTER + 14] = at; tableWhole[k * CLUSTER + 15] = count;
    for (let j = 0; j < count; j++) { const v = data.indices[first + j]; if (as[v] < 0) { as[v] = from.length; from.push(v); } indices[at + j] = as[v]; }
    at += count;
  });
  // the page that holds the clusters a cluster is refined into, and the pages a page needs before it: those of every cluster its own
  // refine. (The clusters made coarser together are put into groups anew on the next level, so they may lie in several pages: the
  // finer ones may only take their place when all of them are here to give it up, or one would be drawn over what stands in for another.)
  const firstChild = new Map();
  order.forEach((i, k) => { if (parent[i] !== null && !firstChild.has(parent[i])) firstChild.set(parent[i], pageOf[i]); });
  order.forEach((i, k) => { const p = firstChild.get(mine[i]); if (p !== undefined) child[k] = p; });
  const needs = pages.map(() => new Set());
  order.forEach((i) => { if (parent[i] !== null) for (const j of born.get(parent[i]) || []) if (pageOf[j] !== pageOf[i]) needs[pageOf[i]].add(pageOf[j]); });
  let v0 = 0, i0 = 0;
  for (const p of pages) {
    p.firstVertex = v0; p.firstIndex = i0;
    let top = v0;
    for (let k = p.first; k < p.first + p.count; k++) { const f = tableWhole[k * CLUSTER + 14], m = tableWhole[k * CLUSTER + 15]; for (let j = f; j < f + m; j++) if (indices[j] >= top) top = indices[j] + 1; i0 = f + m; }
    p.vertices = top - v0; p.indices = i0 - p.firstIndex; v0 = top;
    p.bytes = p.vertices * (colours ? 36 : 24) + p.indices * 4;
  }
  const levels = data.levels || [], list = needs.map((s) => [...s].sort((a, b) => a - b)), needCount = list.reduce((sum, l) => sum + l.length, 0);
  const head = 44 + levels.length * 8 + n * CLUSTER * 4 + n * 4 + pages.length * 40 + needCount * 4;
  let total = head; for (const p of pages) { p.at = total; total += p.bytes; }
  const out = new Uint8Array(total), view = new DataView(out.buffer);
  [MAGIC, 1, head, head + pages[0].bytes, n, from.length, indices.length, pages.length, colours ? 1 : 0, data.triangles, levels.length].forEach((v, k) => view.setUint32(k * 4, v, true));
  let o = 44;
  for (const l of levels) { view.setUint32(o, l.clusters, true); view.setUint32(o + 4, l.triangles, true); o += 8; }
  out.set(new Uint8Array(table.buffer), o); o += n * CLUSTER * 4;
  out.set(new Uint8Array(child.buffer), o); o += n * 4;
  let need = 0;
  for (let k = 0; k < pages.length; k++) { const p = pages[k]; [p.at, p.bytes, p.first, p.count, p.firstVertex, p.vertices, p.firstIndex, p.indices, need, list[k].length].forEach((v, j) => view.setUint32(o + j * 4, v, true)); o += 40; need += list[k].length; }
  for (const l of list) for (const v of l) { view.setUint32(o, v, true); o += 4; }
  for (const p of pages) {
    const f = new Float32Array(p.vertices * (colours ? 9 : 6));
    for (let k = 0; k < p.vertices; k++) { const v = from[p.firstVertex + k]; for (let j = 0; j < 3; j++) { f[k * 3 + j] = data.position[v * 3 + j]; f[p.vertices * 3 + k * 3 + j] = data.normal[v * 3 + j]; if (colours) f[p.vertices * 6 + k * 3 + j] = data.color[v * 3 + j]; } }
    out.set(new Uint8Array(f.buffer), p.at);
    out.set(new Uint8Array(indices.buffer, p.firstIndex * 4, p.indices * 4), p.at + f.byteLength);
  }
  return out;
}

/**
 * A mesh packed by packClusters(), for <VirtualMesh data> and createVirtual(): the coarsest of it now, the rest as the
 * eye needs it. source: a URL (fetched by byte range; a server that sends the whole file instead is taken at its word),
 * or the file's bytes. Options: fetch (your own way to get the file), parallel (4: pages on their way at once),
 * onPage({ page, pages, bytes, total }) (a page has come).
 * → data as buildClusters() gives, and `data.stream`: { pages, loaded (how many have come), bytes, total, whole()
 *   (fetch all that is left; a promise), idle (true when nothing is on its way) }.
 */
export async function loadClusters(source, { fetch: get = globalThis.fetch, parallel = 4, onPage = null } = {}) {
  let all = typeof source === 'string' ? null : source instanceof Uint8Array ? source : ArrayBuffer.isView(source) ? new Uint8Array(source.buffer, source.byteOffset, source.byteLength) : new Uint8Array(source);
  // bytes from … to …: of the file in memory, or asked of the server (which may send the whole file: then that is kept)
  const read = async (from, to) => {
    if (all) return all.subarray(from, Math.min(to, all.length));
    const res = await get(source, { headers: { Range: `bytes=${from}-${to - 1}` } });
    if (!res.ok) fail('loadClusters', `${source}: ${res.status}`);
    const bytes = new Uint8Array(await res.arrayBuffer());
    if (res.status === 206) return bytes;
    all = bytes;
    return all.subarray(from, Math.min(to, all.length));
  };
  let first = await read(0, 65536);
  if (first.length < 44 || new DataView(first.buffer, first.byteOffset, 44).getUint32(0, true) !== MAGIC) fail('loadClusters', 'this is not a file of clusters (packClusters() makes one)');
  const u = (b, o) => new DataView(b.buffer, b.byteOffset, b.byteLength).getUint32(o, true);
  if (u(first, 4) !== 1) fail('loadClusters', `a file of version ${u(first, 4)}: this reads version 1`);
  const head = u(first, 8), opening = u(first, 12), n = u(first, 16), V = u(first, 20), I = u(first, 24), P = u(first, 28), colours = u(first, 32) === 1, triangles = u(first, 36), L = u(first, 40);
  if (head < 44 + L * 8 + n * CLUSTER * 4 + n * 4 + P * 40 || opening < head) fail('loadClusters', 'the file is cut short, or spoiled');
  if (first.length < opening) { const rest = await read(first.length, opening); if (first.length + rest.length < opening) fail('loadClusters', 'the file is cut short'); const joined = new Uint8Array(opening); joined.set(first); joined.set(rest, first.length); first = joined; }
  const view = new DataView(first.buffer, first.byteOffset, first.byteLength), copy = (o, bytes) => first.slice(o, o + bytes).buffer;
  let o = 44;
  const levels = []; for (let k = 0; k < L; k++) { levels.push({ clusters: view.getUint32(o, true), triangles: view.getUint32(o + 4, true) }); o += 8; }
  const clusters = new Float32Array(copy(o, n * CLUSTER * 4)); o += n * CLUSTER * 4;
  const child = new Int32Array(copy(o, n * 4)); o += n * 4;
  const needs = new Uint32Array(copy(o + P * 40, head - o - P * 40)), pages = [];
  for (let k = 0; k < P; k++, o += 40) {
    const f = (j) => view.getUint32(o + j * 4, true);
    pages.push({ at: f(0), bytes: f(1), first: f(2), count: f(3), firstVertex: f(4), vertices: f(5), firstIndex: f(6), indices: f(7), needs: Array.from(needs.subarray(f(8), f(8) + f(9))), state: 0, body: null, groups: [], refined: [] });
  }
  // what each page is asked by: the questions of the groups its clusters refine (their coarser clusters' own); and which clusters it refines
  for (let k = 0; k < P; k++) {
    const p = pages[k], seen = new Set();
    for (let i = p.first; i < p.first + p.count; i++) { const q = i * CLUSTER, id = `${clusters[q + 4]},${clusters[q + 5]},${clusters[q + 6]},${clusters[q + 7]},${clusters[q + 13]}`; if (clusters[q + 13] < 1e29 && !seen.has(id)) { seen.add(id); p.groups.push(q + 4); } }
  }
  for (let i = 0; i < n; i++) if (child[i] >= 0 && child[i] < P) pages[child[i]].refined.push(i);
  const data = { position: new Float32Array(V * 3), normal: new Float32Array(V * 3), color: colours ? new Float32Array(V * 3) : null, indices: new Uint32Array(I), clusters, count: n, levels, triangles };
  const state = new Uint32Array(n);
  let onWay = 0, version = 0, loaded = 0, bytes = head, lowC = n, highC = 0, lowI = I, highI = 0;
  const total = pages.reduce((sum, p) => sum + p.bytes, head);
  // a page that has come is put in place once all the pages it needs are: its corners and triangles, its clusters marked as here,
  // and the clusters they refine marked as having their finer ones
  const settle = () => {
    for (let again = true; again;) {
      again = false;
      for (let k = 0; k < P; k++) {
        const p = pages[k];
        if (p.state !== 2 || !p.needs.every((d) => pages[d].state === 3)) continue;
        const b = p.body, f = new Float32Array(b.buffer.slice(b.byteOffset, b.byteOffset + p.vertices * (colours ? 36 : 24)));
        data.position.set(f.subarray(0, p.vertices * 3), p.firstVertex * 3); data.normal.set(f.subarray(p.vertices * 3, p.vertices * 6), p.firstVertex * 3);
        if (colours) data.color.set(f.subarray(p.vertices * 6), p.firstVertex * 3);
        data.indices.set(new Uint32Array(b.buffer.slice(b.byteOffset + f.byteLength, b.byteOffset + p.bytes)), p.firstIndex);
        for (let i = p.first; i < p.first + p.count; i++) state[i] |= 1;
        for (const i of p.refined) state[i] |= 2;
        lowC = Math.min(lowC, p.first, ...p.refined); highC = Math.max(highC, p.first + p.count, ...p.refined.map((i) => i + 1));
        lowI = Math.min(lowI, p.firstIndex); highI = Math.max(highI, p.firstIndex + p.indices);
        p.state = 3; p.body = null; loaded++; bytes += p.bytes; version++; again = true;
        if (onPage) onPage({ page: k, pages: P, bytes, total });
      }
    }
  };
  const take = (k, body) => { const p = pages[k]; if (body.length < p.bytes) fail('loadClusters', 'a page of the file is cut short'); p.body = body; p.state = 2; settle(); };
  const waiting = [];
  const fetchPage = (k) => {
    const p = pages[k];
    if (p.state !== 0) return;
    p.state = 1; onWay++;
    read(p.at, p.at + p.bytes).then((body) => take(k, body), (e) => { p.state = 0; p.failed = (p.failed || 0) + 1; console.warn('[clarity-gl] a page of clusters did not come:', e?.message ?? e); }).finally(() => { onWay--; pump(); });
  };
  const pump = () => { while (waiting.length && onWay < parallel) fetchPage(waiting.shift()); if (!waiting.length && !onWay) for (const done of idlers.splice(0)) done(); };
  const idlers = [];
  take(0, first.subarray(head, opening));
  data.stream = {
    state, pages: P, total,
    get version() { return version; },
    get loaded() { return loaded; },
    get bytes() { return bytes; },
    get idle() { return !onWay && !waiting.length; },
    /** What has changed since this was last asked: [first cluster, end, first index, end], or null. (createVirtual() asks.) */
    changed() { if (highC <= lowC && highI <= lowI) return null; const r = [lowC, highC, lowI, highI]; lowC = n; highC = 0; lowI = I; highI = 0; return r; },
    /**
     * Ask for the pages this eye needs (createVirtual() does, before each picture): those whose coarser clusters are here
     * and would show their error. eye: where it is, in the mesh's own space; pixels, scale, near, flat: as cutOf().
     */
    ask(eye, { pixels = 1, scale = 1000, near = 0.01, flat = false } = {}) {
      if (loaded === P) return;
      const seen = (q) => { const e = clusters[q + 9]; return flat ? e * scale : e * scale / Math.max(Math.hypot(clusters[q] - eye[0], clusters[q + 1] - eye[1], clusters[q + 2] - eye[2]) - clusters[q + 3], near); };
      const wanted = [];
      for (let k = 1; k < P; k++) {
        const p = pages[k];
        if (p.state !== 0 || (p.failed || 0) > 3 || !p.needs.every((d) => pages[d].state === 3)) continue;
        let most = 0;
        for (const q of p.groups) { const s = seen(q); if (s > most) most = s; }
        if (most > pixels) wanted.push([most, k]);
      }
      wanted.sort((a, b) => b[0] - a[0]);
      waiting.length = 0;
      for (const [, k] of wanted) waiting.push(k);
      pump();
    },
    /** Fetch all that is left, whatever the eye needs. Resolves when everything has come. */
    async whole() {
      for (;;) {
        let left = 0;
        for (let k = 1; k < P; k++) { const p = pages[k]; if (p.state === 0 && p.needs.every((d) => pages[d].state === 3) && !waiting.includes(k)) waiting.push(k); if (p.state !== 3) left++; }
        if (!left) return data;
        pump();
        await new Promise((done) => idlers.push(done));
        if (pages.some((p) => (p.failed || 0) > 3)) fail('loadClusters', 'a page of the file could not be fetched');
      }
    },
  };
  return data;
}
