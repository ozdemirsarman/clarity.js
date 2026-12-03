/**
 * Draco files, written here: a small encoder for the tests (tests/runtime/draco.js). It lays a
 * mesh out bit by bit as the Draco bitstream specification says an encoder does: the walk over
 * the triangles (Edgebreaker, its letters told the standard way or by valence, with the holes
 * and splits a surface with more than one edge has), the arithmetic coder, and for every
 * attribute the distance of each number from a guess. It works forwards over the mesh it is
 * given, in its own numbering; the decoder works backwards over what it reads, in another.
 * So nothing here calls the decoder, and the two agree only if both follow the format.
 */

const next = (c) => (c % 3 === 2 ? c - 2 : c + 1), prev = (c) => (c % 3 ? c - 1 : c + 2);
const least = (list) => list.reduce((a, b) => (b < a ? b : a), Infinity), most = (list) => list.reduce((a, b) => (b > a ? b : a), -Infinity);
/** The floor and the span an encoder keeps a list of vectors by: the least of each number, and the widest spread of any. */
export function bounds(values) { const comps = values[0].length, min = Array.from({ length: comps }, (_, k) => least(values.map((v) => v[k]))); return { min, range: most(min.map((m, k) => most(values.map((v) => v[k])) - m)) || 1 }; }

// ── bytes, bits, and the arithmetic coder, written ───────────────────────────────────────
export function writer() {
  const out = [];
  const w = {
    u8(v) { out.push(v & 255); }, i8(v) { out.push(v & 255); },
    u32(v) { out.push(v & 255, (v >>> 8) & 255, (v >>> 16) & 255, (v >>> 24) & 255); },
    f32(v) { const b = new Uint8Array(new Float32Array([v]).buffer); out.push(...b); },
    varint(v) { while (v >= 128) { out.push((v % 128) | 128); v = Math.floor(v / 128); } out.push(v); },
    bytes(b) { for (const x of b) out.push(x); },
    bits(list) { let byte = 0, n = 0; for (const [v, size] of list) for (let k = 0; k < size; k++) { byte |= ((v >>> k) & 1) << n; if (++n === 8) { out.push(byte); byte = 0; n = 0; } } if (n) out.push(byte); },
    done() { return Uint8Array.from(out); },
  };
  return w;
}
const tail = (out, state, sizes) => { if (state < 1 << 6) out.push(state); else if (state < 1 << 14) out.push(state & 255, (1 << 6) | (state >> 8)); else if (state < 1 << 22) out.push(state & 255, (state >> 8) & 255, (2 << 6) | (state >> 16)); else if (sizes > 3) out.push(state & 255, (state >> 8) & 255, (state >> 16) & 255, (3 << 6) | (state >>> 24)); else throw new Error('fixture: coder state too large'); };
// yes-or-no answers
export function putCoin(w, answers) {
  const zeros = answers.filter((b) => !b).length, raw = Math.floor((zeros / (answers.length || 1)) * 256 + 0.5), zero = Math.max(1, Math.min(255, raw)), p = 256 - zero, out = [];
  let state = 4096;
  for (let i = answers.length - 1; i >= 0; i--) {
    const share = answers[i] ? p : zero;
    if (state >= 16 * 256 * share) { out.push(state % 256); state = Math.floor(state / 256); }
    state = Math.floor(state / share) * 256 + (state % share) + (answers[i] ? 0 : p);
  }
  tail(out, state - 4096, 3);
  w.u8(zero); w.varint(out.length); w.bytes(out);
}
// a table of how likely each symbol is, then the symbols
function putCoded(w, syms, count, precisionBits) {
  const precision = 1 << precisionBits, base = precision * 4, seen = new Array(count).fill(0);
  for (const s of syms) seen[s]++;
  const total = syms.length || 1, prob = seen.map((n) => (n ? Math.max(1, Math.floor((n * precision) / total)) : 0));
  let sum = prob.reduce((a, b) => a + b, 0), big = prob.indexOf(most(prob));
  if (count && sum !== precision) { prob[big] += precision - sum; if (prob[big] < 1) throw new Error('fixture: too many symbols for the table'); }
  w.varint(count);
  for (let i = 0; i < count; i++) {
    if (!prob[i]) { let run = 0; while (run < 63 && i + run + 1 < count && !prob[i + run + 1]) run++; w.u8((run << 2) | 3); i += run; continue; }
    const p = prob[i], extra = p < 1 << 6 ? 0 : p < 1 << 14 ? 1 : 2;
    w.u8(((p & 63) << 2) | extra); for (let j = 0; j < extra; j++) w.u8((p >>> (6 + 8 * j)) & 255);
  }
  const start = []; let at = 0; for (const p of prob) { start.push(at); at += p; }
  const out = []; let state = base;
  for (let i = syms.length - 1; i >= 0; i--) {
    const p = prob[syms[i]], limit = (base / precision) * 256 * p;
    while (state >= limit) { out.push(state % 256); state = Math.floor(state / 256); }
    state = Math.floor(state / p) * precision + (state % p) + start[syms[i]];
  }
  tail(out, state - base, 4);
  w.varint(out.length); w.bytes(out);
}
const bitsFor = (v) => (v ? 32 - Math.clz32(v) : 1);
export function putSymbols(w, values, components, tagged) {
  if (tagged) {
    const tags = [], bits = [];
    for (let i = 0; i < values.length; i += components) { let size = 1; for (let j = 0; j < components; j++) size = Math.max(size, bitsFor(values[i + j])); tags.push(size); for (let j = 0; j < components; j++) bits.push([values[i + j], size]); }
    w.u8(0); putCoded(w, tags, 33, 12); w.bits(bits);
    return;
  }
  const count = values.length ? most(values) + 1 : 0, size = Math.min(18, Math.max(1, bitsFor(count)));
  w.u8(1); w.u8(size); putCoded(w, values, count, Math.min(20, Math.max(12, (3 * size) >> 1)));
}

// ── guesses, and the distance from one to the truth ────────────────────────────────────────
const zigzag = (v) => (v >= 0 ? v * 2 : (-(v + 1)) * 2 + 1);
// the square a unit vector is unfolded to
function square(bits) {
  const full = (1 << bits) - 1, max = full - 1, centre = max >> 1;
  const invert = (p) => {
    const ss = p[0] >= 0 && p[1] >= 0 ? 1 : p[0] <= 0 && p[1] <= 0 ? -1 : p[0] > 0 ? 1 : -1, st = p[0] >= 0 && p[1] >= 0 ? 1 : p[0] <= 0 && p[1] <= 0 ? -1 : p[1] > 0 ? 1 : -1;
    let s = 2 * p[0] - ss * centre, t = 2 * p[1] - st * centre;
    [s, t] = ss * st >= 0 ? [-t, -s] : [t, s];
    return [Math.trunc((s + ss * centre) / 2), Math.trunc((t + st * centre) / 2)];
  };
  const turn = ([a, b], n) => (n === 1 ? [b, -a] : n === 2 ? [-a, -b] : n === 3 ? [-b, a] : [a, b]);
  return {
    full, max, centre,
    distance(truth, guess) {
      let o = [truth[0] - centre, truth[1] - centre], g = [guess[0] - centre, guess[1] - centre];
      if (Math.abs(g[0]) + Math.abs(g[1]) > centre) { o = invert(o); g = invert(g); }
      if (!((g[0] === 0 && g[1] === 0) || (g[0] < 0 && g[1] <= 0))) { const n = g[0] === 0 ? (g[1] > 0 ? 3 : 1) : g[0] > 0 ? (g[1] >= 0 ? 2 : 1) : g[1] <= 0 ? 0 : 3; o = turn(o, n); g = turn(g, n); }
      return [o[0] - g[0], o[1] - g[1]].map((x) => (x < 0 ? x + full : x));
    },
    place(x, y, z) {
      let s, t;
      if (x >= 0) { s = y + centre; t = z + centre; } else { s = y < 0 ? Math.abs(z) : max - Math.abs(z); t = z < 0 ? Math.abs(y) : max - Math.abs(y); }
      if ((s === 0 && t === 0) || (s === 0 && t === max) || (s === max && t === 0)) return [max, max];
      if (s === 0 && t > centre) t = centre - (t - centre); else if (s === max && t < centre) t = centre + (centre - t); else if (t === max && s < centre) s = centre + (centre - s); else if (t === 0 && s > centre) s = centre - (s - centre);
      return [s, t];
    },
  };
}
/** The unit vector a place on the square stands for, by the specification's own case-by-case account of it. */
export function normalOf(s, t, bits) {
  const max = (1 << bits) - 2; let a = s / max, b = t / max, sign = 1;
  const spt = a + b, smt = a - b;
  if (!(spt >= 0.5 && spt <= 1.5 && smt >= -0.5 && smt <= 0.5)) { sign = -1; const [is, it] = [a, b]; if (spt <= 0.5) { a = 0.5 - it; b = 0.5 - is; } else if (spt >= 1.5) { a = 1.5 - it; b = 1.5 - is; } else if (smt <= -0.5) { a = it - 0.5; b = is + 0.5; } else { a = it + 0.5; b = is - 0.5; } }
  const y = 2 * a - 1, z = 2 * b - 1, x = Math.min(Math.min(2 * (a + b) - 1, 3 - 2 * (a + b)), Math.min(2 * (a - b) + 1, 1 - 2 * (a - b))) * sign, len = Math.hypot(x, y, z);
  return len < 1e-3 ? [0, 0, 0] : [x / len, y / len, z / len];
}

/**
 * A mesh → the bytes of a Draco file.
 *   mesh.faces        [[a, b, c], …] over points
 *   mesh.attributes   [{ type, id, kind, values, … }]: `values` a list a point
 *       kind 'quantized'  floats, kept as whole numbers of `bits` bits        kind 'integer'  whole numbers (dataType 1–6)
 *       kind 'normal'     places on the square of `bits` bits, [s, t]         kind 'plain'    numbers as they are (dataType)
 *       guess: -2 none, 0 the one before, 1 across an edge, 4 across several, 5 texture coordinates, 6 normals
 *       perCorner: an attribute that changes across edges where positions do not (a seam); packed: false → plain bytes; tagged
 *   how.walk          'sequential', 'standard' or 'valence'; how.notes, how.packedFaces, how.byDegree
 *   how.cloud         a cloud of points told in order (mesh.faces is not looked at); how.minor: the version's second number (2)
 * → { bytes, used }: `used` counts each letter of the walk, the splits, and the seams
 */
export function encodeDraco(mesh, how = {}) {
  const w = writer(), eb = how.walk !== 'sequential' && how.walk !== undefined, nPoints = mesh.attributes[0].values.length, used = { C: 0, S: 0, L: 0, R: 0, E: 0, splits: 0, seams: 0, interior: 0, edge: 0, creases: 0, turns: 0, flips: 0, wide: 0 };
  w.bytes([68, 82, 65, 67, 79, 2, how.minor ?? 2, how.cloud ? 0 : 1, how.tree ? 1 : eb ? 1 : 0]); w.u8(0); w.u8(how.notes ? 0x80 : 0);
  if (how.notes) { w.varint(1); w.varint(0); w.varint(1); w.u8(4); w.bytes([110, 97, 109, 101]); w.varint(3); w.bytes([1, 2, 3]); w.varint(0); w.varint(1); w.u8(2); w.bytes([98, 121]); w.varint(2); w.bytes([1, 2]); w.varint(1); w.u8(1); w.bytes([120]); w.varint(0); w.varint(0); }
  const ints = (a) => a.kind === 'quantized' ? (() => { const { min, range } = bounds(a.values), top = (1 << a.bits) - 1; a.min = min; a.range = range; return a.values.map((v) => v.map((x, k) => Math.floor(((x - min[k]) / range) * top + 0.5))); })() : a.values.map((v) => (Array.isArray(v) ? v : [v]));
  const groups = [];
  let table = null, order = null, corners = null;
  if (!eb && how.cloud) {
    // a cloud of points told in order: how many, and then what they carry
    w.u32(nPoints);
    groups.push({ atts: mesh.attributes, entries: Array.from({ length: nPoints }, (_, p) => p), point: (e) => e });
  } else if (!eb) {
    w.varint(mesh.faces.length); w.varint(nPoints);
    const flat = mesh.faces.flat();
    if (how.packedFaces) { w.u8(0); let last = 0; putSymbols(w, flat.map((v) => { const d = v - last; last = v; return d < 0 ? (-d) * 2 + 1 : d * 2; }), 1, false); }
    else { w.u8(1); if (nPoints < 256) w.bytes(flat); else if (nPoints < 65536) for (const v of flat) { w.u8(v); w.u8(v >> 8); } else if (nPoints < 1 << 21) for (const v of flat) w.varint(v); else for (const v of flat) w.u32(v); }
    groups.push({ atts: mesh.attributes, entries: Array.from({ length: nPoints }, (_, p) => p), point: (e) => e });
  } else {
    // points that share a position are one point of the surface
    const P = ints(mesh.attributes[0]), ids = new Map(), posOf = [], first = [];
    for (let p = 0; p < nPoints; p++) { const k = P[p].join(); if (!ids.has(k)) { ids.set(k, first.length); first.push(p); } posOf.push(ids.get(k)); }
    const nf = mesh.faces.length, nc = nf * 3, cv = new Int32Array(nc), cp = new Int32Array(nc), opp = new Int32Array(nc).fill(-1), edges = new Map();
    mesh.faces.forEach((f, i) => f.forEach((p, k) => { cp[i * 3 + k] = p; cv[i * 3 + k] = posOf[p]; }));
    for (let c = 0; c < nc; c++) { const a = cv[next(c)], b = cv[prev(c)], other = edges.get(`${b},${a}`); if (other !== undefined) { opp[c] = other; opp[other] = c; } else edges.set(`${a},${b}`, c); }
    const nv = first.length, R = (c) => opp[next(c)], L = (c) => opp[prev(c)];
    // the holes: each edge of the surface belongs to one loop of them
    const holeOf = new Int32Array(nv).fill(-1), from = new Map(); let holes = 0;
    for (let c = 0; c < nc; c++) if (opp[c] < 0) from.set(cv[next(c)], cv[prev(c)]);
    for (const [a] of from) { if (holeOf[a] >= 0) continue; for (let x = a; holeOf[x] < 0; x = from.get(x)) holeOf[x] = holes; holes++; }
    const seenF = new Uint8Array(nf), seenV = new Uint8Array(nv), seenH = new Uint8Array(holes), letters = [], at = [], began = [], inits = [], splitAt = new Int32Array(nf).fill(-1), events = [];
    const markHole = (v) => { seenH[holeOf[v]] = 1; for (let x = from.get(v); x !== v; x = from.get(x)) seenV[x] = 1; };
    const fdone = (c) => c < 0 || seenF[(c / 3) | 0] === 1;
    const event = (src, edge, c) => { if (c >= 0 && splitAt[(c / 3) | 0] >= 0) { events.push({ source: src, split: splitAt[(c / 3) | 0], edge }); used.splits++; } };
    // valence: how many edges meet at each point of what is still to be told
    const val = how.walk === 'valence' ? Array.from({ length: nv }, () => 0) : null, vOf = val ? Array.from(cv) : null, kept = [[], [], [], [], [], []];
    if (val) { for (let c = 0; c < nc; c++) val[cv[c]]++; for (let c = 0; c < nc; c++) if (opp[c] < 0) val[cv[next(c)]]++; }
    let before = -1;
    const tell = (letter, c) => {
      used[letter]++; letters.push(letter);
      if (!val) return;
      const n = next(c), p = prev(c), active = val[vOf[n]];
      if (letter === 'C' || letter === 'S') {
        val[vOf[n]]--; val[vOf[p]]--;
        if (letter === 'S') {
          let lefts = 0; for (let a = opp[p]; a >= 0 && !seenF[(a / 3) | 0]; a = opp[next(a)]) lefts++;
          val[vOf[c]] = lefts + 1;
          const fresh = val.length; let rights = 0;
          for (let a = opp[n]; a >= 0 && !seenF[(a / 3) | 0]; a = opp[prev(a)]) { rights++; vOf[next(a)] = fresh; }
          val.push(rights + 1);
        }
      } else if (letter === 'R') { val[vOf[c]]--; val[vOf[n]]--; val[vOf[p]] -= 2; }
      else if (letter === 'L') { val[vOf[c]]--; val[vOf[n]] -= 2; val[vOf[p]]--; }
      else { val[vOf[c]] -= 2; val[vOf[n]] -= 2; val[vOf[p]] -= 2; }
      if (before >= 0) kept[Math.min(7, Math.max(2, active)) - 2].push(before);
      before = 'CSLRE'.indexOf(letter);
    };
    const from1 = (start) => {
      const stack = [start];
      while (stack.length) {
        let c = stack[stack.length - 1];
        if (fdone(c)) { stack.pop(); continue; }
        for (;;) {
          const f = (c / 3) | 0, x = cv[c], id = letters.length;
          seenF[f] = 1; at.push(c);
          if (!seenV[x]) { seenV[x] = 1; if (holeOf[x] < 0) { tell('C', c); c = R(c); continue; } }
          const rc = R(c), lc = L(c);
          if (fdone(rc)) {
            event(id, 1, rc);
            if (fdone(lc)) { event(id, 0, lc); tell('E', c); stack.pop(); break; }
            tell('R', c); c = lc;
          } else if (fdone(lc)) { event(id, 0, lc); tell('L', c); c = rc; }
          else {
            tell('S', c);
            if (holeOf[x] >= 0 && !seenH[holeOf[x]]) markHole(x);
            splitAt[f] = id; stack[stack.length - 1] = lc; stack.push(rc); break;
          }
        }
      }
    };
    for (let c0 = 0; c0 < nc; c0++) {
      if (seenF[(c0 / 3) | 0]) continue;
      // a walk begins inside the surface, or at its edge
      let start = -1, inside = true;
      for (let k = 0, c = c0 - (c0 % 3); k < 3 && inside; k++, c = next(c)) {
        if (opp[c] < 0) { start = c; inside = false; }
        else if (holeOf[cv[c]] >= 0) { let r = c; for (let a = c; a >= 0; a = opp[prev(a)] < 0 ? -1 : prev(opp[prev(a)])) r = a; start = prev(r); inside = false; }
      }
      began.push(inside ? 1 : 0);
      if (inside) {
        const c = c0 - (c0 % 3); used.interior++;
        seenV[cv[c]] = seenV[cv[next(c)]] = seenV[cv[prev(c)]] = 1; seenF[(c / 3) | 0] = 1; inits.push(next(c));
        const o = opp[next(c)]; if (!fdone(o)) from1(o);
      } else { used.edge++; const v = cv[next(start)]; seenV[v] = 1; markHole(v); from1(start); }
    }
    order = at.slice().reverse().concat(inits);
    // seams: an edge across which a per-corner attribute changes
    const cut = mesh.attributes.filter((a) => a.perCorner);
    cut.forEach((a) => { a.seam = new Uint8Array(nc); const V = ints(a).map((v) => v.join()); for (let c = 0; c < nc; c++) { const o = opp[c]; a.seam[c] = o < 0 || V[cp[next(c)]] !== V[cp[prev(o)]] || V[cp[prev(c)]] !== V[cp[next(o)]] ? 1 : 0; } });
    w.u8(val ? 2 : 0); w.varint(nv); w.varint(nf); w.u8(cut.length); w.varint(letters.length); w.varint(used.S);
    w.varint(events.length);
    for (let i = 0, last = 0; i < events.length; i++) { w.varint(events[i].source - last); w.varint(events[i].source - events[i].split); last = events[i].source; }
    if (events.length) w.bits(events.map((e) => [e.edge, 1]));
    const code = { C: [0, 1], S: [1, 3], L: [3, 3], R: [5, 3], E: [7, 3] };
    if (!val) { const sw = writer(); sw.bits(letters.slice().reverse().map((l) => code[l])); const b = sw.done(); w.varint(b.length); w.bytes(b); }
    putCoin(w, began);
    const done = new Uint8Array(nf), told = cut.map(() => []);
    for (const c of order) { const f = (c / 3) | 0; done[f] = 1; for (const k of [c, next(c), prev(c)]) { if (opp[k] < 0 || done[(opp[k] / 3) | 0]) continue; cut.forEach((a, i) => { told[i].push(a.seam[k]); used.seams += a.seam[k]; }); } }
    for (const t of told) putCoin(w, t);
    if (val) for (const k of kept) { w.varint(k.length); if (k.length) putSymbols(w, k, 1, false); }
    // the order each group's numbers are told in: a walk from each face, in the order the decoder will make them
    const sequence = (o, vert, byDegree) => {
      const sf = new Uint8Array(nf), sv = new Map(), seq = [], r = (c) => o[next(c)], l = (c) => o[prev(c)], dn = (c) => c < 0 || sf[(c / 3) | 0] === 1;
      const see = (c) => { sv.set(vert[c], seq.length); seq.push(c); };
      const open = new Set(); for (let c = 0; c < nc; c++) if (o[c] < 0) { open.add(vert[next(c)]); open.add(vert[prev(c)]); }
      const degree = new Map(), stacks = [[], [], []]; let best = 0;
      const weigh = (c) => { if (sv.has(vert[c])) return 0; const d = (degree.get(vert[c]) || 0) + 1; degree.set(vert[c], d); return d > 1 ? 1 : 2; };
      for (let c of order) {
        if (sf[(c / 3) | 0]) continue;
        for (const k of byDegree ? [next(c), prev(c), c] : [next(c), prev(c)]) if (!sv.has(vert[k])) see(k);
        if (byDegree) {
          stacks[0].push(c); best = 0;
          for (;;) {
            c = -1; for (let i = best; i < 3; i++) if (stacks[i].length) { best = i; c = stacks[i].pop(); break; }
            if (c < 0) break;
            if (sf[(c / 3) | 0]) continue;
            for (;;) {
              sf[(c / 3) | 0] = 1; if (!sv.has(vert[c])) see(c);
              const rc = r(c), lc = l(c), rd = dn(rc);
              if (!dn(lc)) { const p = weigh(lc); if (rd && p <= best) { c = lc; continue; } stacks[p].push(lc); if (p < best) best = p; }
              if (!rd) { const p = weigh(rc); if (p <= best) { c = rc; continue; } stacks[p].push(rc); if (p < best) best = p; }
              break;
            }
          }
          continue;
        }
        const stack = [c];
        while (stack.length) {
          c = stack[stack.length - 1];
          if (dn(c)) { stack.pop(); continue; }
          for (;;) {
            sf[(c / 3) | 0] = 1;
            if (!sv.has(vert[c])) { see(c); if (!open.has(vert[c])) { c = r(c); continue; } }
            const rc = r(c), lc = l(c);
            if (dn(rc)) { if (dn(lc)) { stack.pop(); break; } c = lc; } else if (dn(lc)) c = rc; else { stack[stack.length - 1] = lc; stack.push(rc); break; }
          }
        }
      }
      return { seq, entryOf: (c) => sv.get(vert[c]) };
    };
    table = { cv, opp }; corners = cp;
    const shared = mesh.attributes.filter((a) => !a.perCorner), s0 = sequence(opp, cv, how.byDegree);
    groups.push({ atts: shared, entries: s0.seq.map((c) => cp[c]), o: opp, seq: s0.seq, entryOf: s0.entryOf, head: [255, 0, how.byDegree ? 1 : 0] });
    cut.forEach((a, i) => {
      // the attribute's own surface: cut along its seams, a point of it wherever a fan of faces is unbroken
      const ao = opp.map((o, c) => (a.seam[c] ? -1 : o)), av = new Int32Array(nc).fill(-1); let n = 0;
      for (let c = 0; c < nc; c++) { if (av[c] >= 0) continue; const id = n++; av[c] = id; for (let k = ao[next(c)]; k >= 0 && av[next(k)] < 0; k = ao[next(next(k))]) av[next(k)] = id; for (let k = ao[prev(c)]; k >= 0 && av[prev(k)] < 0; k = ao[prev(prev(k))]) av[prev(k)] = id; }
      const s = sequence(ao, av, false);
      groups.push({ atts: [a], entries: s.seq.map((c) => cp[c]), o: ao, seq: s.seq, entryOf: s.entryOf, head: [i, 1, 0] });
    });
    // where a group's entry keeps its position
    const posInts = P, e0 = s0;
    for (const g of groups) g.pos = (c) => posInts[cp[c]];
    void e0;
  }
  w.u8(groups.length);
  if (eb) for (const g of groups) w.bytes(g.head);
  const KIND = { plain: 0, integer: 1, quantized: 2, normal: 3 };
  for (const g of groups) { w.varint(g.atts.length); for (const a of g.atts) { w.u8(a.type); w.u8(a.dataType ?? 9); w.u8(a.kind === 'normal' ? 3 : Array.isArray(a.values[0]) ? a.values[0].length : 1); w.u8(a.normalized ? 1 : 0); w.varint(a.id); } for (const a of g.atts) w.u8(KIND[a.kind]); }
  for (const g of groups) {
    const n = g.entries.length;
    for (const a of g.atts) {
      const V = ints(a), truth = g.entries.map((p) => V[p]), comps = truth[0].length;
      if (a.kind === 'plain') { const A = [null, Int8Array, Uint8Array, Int16Array, Uint16Array, Int32Array, Uint32Array, null, null, Float32Array][a.dataType ?? 9]; w.bytes(new Uint8Array(new A(truth.flat()).buffer)); continue; }
      const guess = a.guess ?? 0, sq = a.kind === 'normal' ? square(a.bits) : null;
      w.i8(guess);
      if (guess !== -2) w.i8(sq ? 3 : 1);
      // the numbers told: each as its distance from the guess, which is made only from entries told before it
      const lo = least(truth.flat()), hi = most(truth.flat()), span = 1 + hi - lo, maxD = (span >> 1) - (span % 2 ? 0 : 1), minD = -(span >> 1);
      const far = (t, g2) => t.map((x, k) => { let d = x - Math.min(hi, Math.max(lo, g2[k])); if (d < minD) d += span; else if (d > maxD) d -= span; return zigzag(d); });
      const o = g.o, entry = g.entryOf, seq = g.seq, told = [], creases = [[], [], [], []], turns = [], flips = [];
      const across = (e, c) => { const oc = o[c]; if (oc < 0) return null; const x = entry(oc), y = entry(next(oc)), z = entry(prev(oc)); if (x >= e || y >= e || z >= e) return null; return truth[y].map((v, k) => v + truth[z][k] - truth[x][k]); };
      const swing = (c, leftwards) => { const k = o[leftwards ? next(c) : prev(c)]; return k < 0 ? -1 : leftwards ? next(k) : prev(k); };
      for (let e = 0; e < n; e++) {
        let g2 = e ? truth[e - 1] : new Array(comps).fill(0);
        const c = eb ? seq[e] : -1;
        if (eb && guess === 1 && e) g2 = across(e, c) || g2;
        if (eb && guess === 4 && e) {
          const found = [];
          for (let k = c, first = true; k >= 0;) { const p = across(e, k); if (p && found.push(p) === 4) break; k = swing(k, first); if (k === c) break; if (k < 0 && first) { first = false; k = swing(c, false); } }
          const keep = found.filter(() => { const crease = creases[found.length - 1].length % 3 === 2 ? 1 : 0; creases[found.length - 1].push(crease); used.creases += crease; return !crease; });
          if (keep.length) g2 = keep[0].map((_, k) => Math.trunc(keep.reduce((s, p) => s + p[k], 0) / keep.length));
        }
        if (eb && guess === 5) {
          const ne = entry(next(c)), pe = entry(prev(c)); let known = null;
          if (ne < e && pe < e) {
            const N = truth[ne].map(BigInt), Q = truth[pe].map(BigInt);
            if (N[0] === Q[0] && N[1] === Q[1]) known = truth[pe];
            else {
              const w64 = (x) => BigInt.asIntN(64, x), T = g.pos(c).map(BigInt), A = g.pos(next(c)).map(BigInt), B = g.pos(prev(c)).map(BigInt), pn = B.map((x, k) => x - A[k]), len = pn.reduce((s, x) => s + x * x, 0n);
              if (len) {
                const dot = pn.reduce((s, x, k) => s + x * (T[k] - A[k]), 0n), duv = [Q[0] - N[0], Q[1] - N[1]], xuv = duv.map((d, k) => w64(N[k] * len + dot * d)), X = T.map((x, k) => x - (A[k] + w64(dot * pn[k]) / len));
                const sq2 = BigInt.asUintN(64, w64(X.reduce((s, x) => s + x * x, 0n)) * len); let root = BigInt(Math.floor(Math.sqrt(Number(sq2)))); while (root * root > sq2) root--; while ((root + 1n) * (root + 1n) <= sq2) root++;
                if (sq2 > BigInt(Number.MAX_SAFE_INTEGER)) used.wide++;
                const cuv = [w64(duv[1] * root), w64(-duv[0] * root)], both = [1, 0].map((side) => xuv.map((x, k) => Number(BigInt.asIntN(32, w64(side ? x + cuv[k] : x - cuv[k]) / len))));
                const miss = both.map((p) => Math.abs(p[0] - truth[e][0]) + Math.abs(p[1] - truth[e][1])), side = miss[0] <= miss[1] ? 1 : 0;
                turns[e] = side; known = both[side ? 0 : 1]; used.turns++;
              }
            }
          }
          g2 = known || (ne < e ? truth[ne] : e ? truth[e - 1] : [0, 0]);
        }
        if (sq) {
          if (eb && guess === 6) {
            // the normals of the faces round the point, added up
            let x = 0, y = 0, z = 0; const C = g.pos(c);
            for (let k = c, leftwards = true; k >= 0;) {
              const A = g.pos(next(k)), B = g.pos(prev(k)), a = A.map((v, i) => v - C[i]), b = B.map((v, i) => v - C[i]);
              x += a[1] * b[2] - a[2] * b[1]; y += a[2] * b[0] - a[0] * b[2]; z += a[0] * b[1] - a[1] * b[0];
              if (!leftwards) k = swing(k, false); else { k = swing(k, true); if (k < 0) { k = swing(c, false); leftwards = false; } else if (k === c) k = -1; }
            }
            let sum = Math.abs(x) + Math.abs(y) + Math.abs(z);
            if (sum > 1 << 29) { const q = Math.trunc(sum / (1 << 29)); x = Math.trunc(x / q); y = Math.trunc(y / q); z = Math.trunc(z / q); sum = Math.abs(x) + Math.abs(y) + Math.abs(z); }
            if (!sum) x = sq.centre; else { x = Math.trunc((x * sq.centre) / sum); y = Math.trunc((y * sq.centre) / sum); z = (z >= 0 ? 1 : -1) * (sq.centre - Math.abs(x) - Math.abs(y)); }
            const ways = [sq.place(x, y, z), sq.place(-x, -y, -z)].map((p) => sq.distance(truth[e], p)), size = (d) => d.reduce((s, v) => s + Math.min(v, sq.full - v), 0), flip = size(ways[1]) < size(ways[0]) ? 1 : 0;
            flips.push(flip); used.flips += flip; told.push(...ways[flip]);
          } else told.push(...(guess === -2 ? truth[e].map(zigzag) : sq.distance(truth[e], g2)));
        } else told.push(...(guess === -2 ? truth[e].map(zigzag) : far(truth[e], g2)));
      }
      if (a.packed === false) { w.u8(0); const size = a.bytes || 4; w.u8(size); for (const v of told) for (let k = 0; k < size; k++) w.u8(v >>> (8 * k)); }
      else { w.u8(1); putSymbols(w, told, comps, !!a.tagged); }
      if (guess === -2) continue;
      if (eb && guess === 4) for (const flags of creases) { w.varint(flags.length); if (flags.length) putCoin(w, flags); }
      if (eb && guess === 5) { const list = []; for (let e = n - 1; e >= 0; e--) if (turns[e] !== undefined) list.push(turns[e]); w.u32(list.length); let last = 1; putCoin(w, list.map((t) => { const same = t === last ? 1 : 0; last = t; return same; })); }
      if (sq) { w.u32(sq.full); w.u32(sq.centre); } else { w.u32(lo); w.u32(hi); }
      if (eb && guess === 6) putCoin(w, flips);
    }
    for (const a of g.atts) {
      if (a.kind === 'normal') w.u8(a.bits);
      else if (a.kind === 'quantized') { for (const m of a.min) w.f32(m); w.f32(a.range); w.u8(a.bits); }
    }
  }
  void table; void corners;
  return { bytes: w.done(), used };
}

/** A direction → its place on the square of `bits` bits, as an encoder finds it. */
export function placeOf(v, bits) {
  const sq = square(bits), sum = Math.abs(v[0]) + Math.abs(v[1]) + Math.abs(v[2]) || 1;
  let x = Math.floor((v[0] / sum) * sq.centre + 0.5), y = Math.floor((v[1] / sum) * sq.centre + 0.5), z = sq.centre - Math.abs(x) - Math.abs(y);
  if (z < 0) { y += y > 0 ? z : -z; z = 0; }
  if (v[2] < 0) z = -z;
  return sq.place(x, y, z);
}

// ── meshes to tell ───────────────────────────────────────────────────────────────────────────
/**
 * A sheet of nx by ny squares, each two triangles, bent by `shape(u, v)` → [x, y, z]. wrapU / wrapV: its edges joined
 * (a tube, a ring). Where an edge is joined the texture coordinate jumps, so the points there are two points with one position.
 * → { faces, pos, uv, dir }: lists a point; dir: the direction from the origin, for a normal
 */
export function sheet(nx, ny, shape, { wrapU = false, wrapV = false, skip = null } = {}) {
  const pos = [], uv = [], faces = [], w = nx + 1, at = (i, j) => j * w + i;
  for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) { pos.push(shape(wrapU && i === nx ? 0 : i / nx, wrapV && j === ny ? 0 : j / ny)); uv.push([i / nx, j / ny]); }
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { if (skip && skip(i, j)) continue; if ((i + j) % 2) faces.push([at(i, j), at(i + 1, j), at(i + 1, j + 1)], [at(i, j), at(i + 1, j + 1), at(i, j + 1)]); else faces.push([at(i, j), at(i + 1, j), at(i, j + 1)], [at(i + 1, j), at(i + 1, j + 1), at(i, j + 1)]); }
  return { faces, pos, uv, dir: pos.map((p) => { const l = Math.hypot(...p) || 1; return p.map((x) => x / l); }) };
}
/** Two meshes as one. */
export function both(a, b) {
  const n = a.pos.length;
  return { faces: a.faces.concat(b.faces.map((f) => f.map((p) => p + n))), pos: a.pos.concat(b.pos), uv: a.uv.concat(b.uv), dir: a.dir.concat(b.dir) };
}

/**
 * A sheet of coloured squares as a .glb, plain or with its mesh packed by Draco (KHR_draco_mesh_compression): every square
 * its own colour, so the colour is cut along every edge between squares while positions and normals are not.
 * `tinyGLB` is tests/runtime/glb-fixture.js's. → { glb, mesh }: mesh.pos / .dir / .colour a point, mesh.faces
 */
export function squaresModel(tinyGLB, { packed = false, walk = 'valence', nx = 4, ny = 3 } = {}) {
  const bend = (u, v) => [u * 2.4 - 1.2, v * 1.8 - 0.9, 0.25 * Math.sin(u * 3) * Math.cos(v * 2)], pos = [], dir = [], colour = [], faces = [];
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const at = pos.length, rgb = [40 + ((i * 97 + j * 31) % 200), 30 + ((i * 53 + j * 149) % 210), 255 - ((i * 71 + j * 113) % 220), 255];
    for (const [a, b] of [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]]) { const p = bend(a / nx, b / ny), s = placeOf([-0.75 * Math.cos((a / nx) * 3) * Math.cos((b / ny) * 2), 0.5 * Math.sin((a / nx) * 3) * Math.sin((b / ny) * 2), 1], 10); pos.push(p); dir.push(normalOf(s[0], s[1], 10)); colour.push(rgb); }
    faces.push([at, at + 1, at + 2], [at, at + 2, at + 3]);
  }
  const mesh = { pos, dir, colour, faces }, n = pos.length, lo = [0, 1, 2].map((k) => least(pos.map((p) => p[k]))), hi = [0, 1, 2].map((k) => most(pos.map((p) => p[k])));
  const glb = tinyGLB((put) => {
    const model = { scene: 0, scenes: [{ nodes: [0] }], nodes: [{ mesh: 0, name: 'squares' }], materials: [{ pbrMetallicRoughness: { metallicFactor: 0, roughnessFactor: 1 } }] };
    if (!packed) return { ...model, meshes: [{ primitives: [{ material: 0, attributes: { POSITION: put(new Float32Array(pos.flat()), 5126, 'VEC3', { min: lo, max: hi }), NORMAL: put(new Float32Array(dir.flat()), 5126, 'VEC3'), COLOR_0: put(new Uint8Array(colour.flat()), 5121, 'VEC4', { normalized: true }) }, indices: put(new Uint16Array(faces.flat()), 5123, 'SCALAR') }] }] };
    const { bytes } = encodeDraco({ faces, attributes: [
      { type: 0, id: 4, kind: 'quantized', bits: 14, values: pos, guess: 1 },
      { type: 1, id: 0, kind: 'normal', bits: 10, values: dir.map((d) => placeOf(d, 10)), guess: 6 },
      { type: 2, id: 9, kind: 'integer', dataType: 2, normalized: true, values: colour, guess: 1, perCorner: true },
    ] }, { walk });
    // the accessors say what the mesh holds; their own numbers (nothing but noughts here) are not what is drawn
    const view = put(bytes, 5121, 'SCALAR'), blank = (A, type, k, extra) => put(new A(n * k), { Float32Array: 5126, Uint8Array: 5121 }[A.name], type, extra);
    return { ...model, extensionsUsed: ['KHR_draco_mesh_compression'], extensionsRequired: ['KHR_draco_mesh_compression'], meshes: [{ primitives: [{ material: 0, attributes: { POSITION: blank(Float32Array, 'VEC3', 3, { min: lo, max: hi }), NORMAL: blank(Float32Array, 'VEC3', 3), COLOR_0: blank(Uint8Array, 'VEC4', 4, { normalized: true }) }, indices: put(new Uint16Array(faces.length * 3), 5123, 'SCALAR'), extensions: { KHR_draco_mesh_compression: { bufferView: view, attributes: { POSITION: 4, NORMAL: 0, COLOR_0: 9 } } } }] }] };
  });
  return { glb, mesh };
}
