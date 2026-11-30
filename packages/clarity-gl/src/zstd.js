// @clarity-js/gl — Zstandard, opened: what a KTX2 picture's levels are squeezed with.
//
//   const bytes = unzstd(compressed)               // Uint8Array → Uint8Array
//
// A decoder of the package's own, written from the format's description (RFC 8878): frames
// one after another, skippable frames, raw, run-length and compressed blocks; literals plain,
// run-length, Huffman-coded in one stream or four, or with the tree of the block before;
// sequences with predefined, run-length, described and repeated tables; repeated offsets.
// Not here: dictionaries (a frame that names one is refused), and the checksum at a frame's
// end is passed over, not checked.

const fail = (what) => { throw new Error(`[clarity/gl] unzstd: ${what}`); };

// codes → lengths: where each code's lengths begin, and how many more bits say which
const LL_BASE = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18, 20, 22, 24, 28, 32, 40, 48, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536];
const LL_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
const ML_BASE = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34, 35, 37, 39, 41, 43, 47, 51, 59, 67, 83, 99, 131, 259, 515, 1027, 2051, 4099, 8195, 16387, 32771, 65539];
const ML_BITS = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16];
// how often each code comes when a block does not say (out of 64, 64 and 32; -1: less than once)
const LL_USUAL = [4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1, 2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 1, 1, 1, 1, -1, -1, -1, -1];
const ML_USUAL = [1, 4, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1, -1, -1];
const OF_USUAL = [1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1];

// n bits of a run of bytes, beginning at bit `at` counted from the run's first byte, low bit first; bits outside the run are 0
function bitsOf(d, from, to, at, n) {
  let v = 0, shift = 1;
  while (n > 0) {
    const i = from + (at >> 3), bit = at & 7, take = Math.min(8 - bit, n), b = at >= 0 && i < to ? d[i] : 0;
    v += ((b >> bit) & ((1 << take) - 1)) * shift;
    shift *= 1 << take; at += take; n -= take;
  }
  return v;
}
// a run of bytes read from its end backwards: its last byte's highest set bit marks where the bits end
function backwards(d, from, to) {
  if (to <= from || !d[to - 1]) fail('a stream of bits that does not end as it must');
  const r = { at: (to - from) * 8 - Math.clz32(d[to - 1]) + 23, read: (n) => { r.at -= n; return n ? bitsOf(d, from, to, r.at, n) : 0; }, peek: (n) => bitsOf(d, from, to, r.at - n, n) };
  return r;
}

// how often each symbol comes, as a block writes it (read forwards) → { counts, log, next: the byte after it }
function distribution(d, at, end, most, mostLog) {
  let bit = 0;
  const take = (n) => { const v = bitsOf(d, at, end, bit, n); bit += n; return v; }, log = take(4) + 5, counts = [];
  if (log > mostLog) fail('a table finer than the format allows');
  let left = 1 << log;
  while (left > 0) {
    if (counts.length > most) fail('a table of more symbols than there are');
    const bits = 32 - Math.clz32(left + 1), few = (1 << bits) - 1 - (left + 1);
    let v = bitsOf(d, at, end, bit, bits - 1);
    if (v < few) bit += bits - 1;
    else { v = take(bits); if (v >= 1 << (bits - 1)) v -= few; }
    const p = v - 1;
    left -= p < 0 ? 1 : p; counts.push(p);
    if (p === 0) for (let r = 3; r === 3;) { r = take(2); for (let k = 0; k < r; k++) counts.push(0); }
  }
  if (left < 0 || counts.length > most + 1) fail('a table that does not add up');
  return { counts, log, next: at + ((bit + 7) >> 3) };
}
// from how often each symbol comes to the table a decoder walks: for each state its symbol, how many bits to read, and what to add to them
function table(counts, log) {
  const size = 1 << log, symbol = new Uint8Array(size), bits = new Uint8Array(size), base = new Uint16Array(size), seen = new Uint16Array(counts.length);
  let high = size - 1, pos = 0;
  for (let s = 0; s < counts.length; s++) if (counts[s] < 0) { symbol[high--] = s; seen[s] = 1; }
  const step = (size >> 1) + (size >> 3) + 3;
  for (let s = 0; s < counts.length; s++) {
    if (counts[s] <= 0) continue;
    seen[s] = counts[s];
    for (let i = 0; i < counts[s]; i++) { symbol[pos] = s; do pos = (pos + step) & (size - 1); while (pos > high); }
  }
  if (pos !== 0) fail('a table that does not fill itself');
  for (let u = 0; u < size; u++) { const x = seen[symbol[u]]++; bits[u] = log - (31 - Math.clz32(x)); base[u] = (x << bits[u]) - size; }
  return { log, symbol, bits, base };
}
const always = (s) => ({ log: 0, symbol: Uint8Array.of(s), bits: new Uint8Array(1), base: new Uint16Array(1) });
let usual = null;

// the tree the literals are coded with: its weights, plain or themselves squeezed → { most, symbol, bits }, and the byte after it
function tree(d, at, end) {
  const head = d[at++], w = [];
  if (head >= 128) {
    const n = head - 127;
    for (let i = 0; i < n; i++) w.push(i & 1 ? d[at + (i >> 1)] & 15 : d[at + (i >> 1)] >> 4);
    at += (n + 1) >> 1;
  } else {
    const { counts, log, next } = distribution(d, at, at + head, 255, 6), t = table(counts, log), r = backwards(d, next, at + head);
    let a = r.read(log), b = r.read(log);
    for (;;) {
      w.push(t.symbol[a]); a = t.base[a] + r.read(t.bits[a]);
      if (r.at < 0) { w.push(t.symbol[b]); break; }
      w.push(t.symbol[b]); b = t.base[b] + r.read(t.bits[b]);
      if (r.at < 0) { w.push(t.symbol[a]); break; }
      if (w.length > 255) fail('a tree of more than 255 weights');
    }
    at += head;
  }
  if (at > end) fail('a tree that runs past its block');
  // the last symbol's weight is what fills the tree up to a power of two
  let sum = 0; for (const x of w) if (x) sum += 1 << (x - 1);
  if (!sum) fail('a tree with nothing in it');
  const most = 32 - Math.clz32(sum), rest = (1 << most) - sum;
  if (rest & (rest - 1) || most > 11) fail('a tree that cannot be completed');
  w.push(32 - Math.clz32(rest));
  const symbol = new Uint8Array(1 << most), bits = new Uint8Array(1 << most);
  let i = 0;
  for (let weight = 1; weight <= most; weight++) for (let s = 0; s < w.length; s++) if (w[s] === weight) { const n = 1 << (weight - 1); symbol.fill(s, i, i + n); bits.fill(most + 1 - weight, i, i + n); i += n; }
  return { at, tree: { most, symbol, bits } };
}
// one run of coded literals, read from its end: `count` of them into out at `to`
function coded(d, from, end, t, out, to, count) {
  const r = backwards(d, from, end);
  for (let i = 0; i < count; i++) { const k = r.peek(t.most); out[to + i] = t.symbol[k]; r.at -= t.bits[k]; }
  if (r.at !== 0) fail('literals that do not end where their stream does');
}

/**
 * Open Zstandard: the compressed bytes → what they held. Frames one after another are opened
 * in turn, skippable frames passed over. size: how many bytes come out, if you know (a frame
 * need not say). It throws on what is not Zstandard, is cut short, or names a dictionary.
 */
export function unzstd(data, { size = 0 } = {}) {
  const d = data instanceof Uint8Array ? data : ArrayBuffer.isView(data) ? new Uint8Array(data.buffer, data.byteOffset, data.byteLength) : new Uint8Array(data);
  usual ||= { ll: table(LL_USUAL, 6), of: table(OF_USUAL, 5), ml: table(ML_USUAL, 6) };
  let out = new Uint8Array(Math.max(size, 64)), n = 0, at = 0, frames = 0;
  const room = (more) => { if (n + more > out.length) { const bigger = new Uint8Array(Math.max(out.length * 2, n + more)); bigger.set(out.subarray(0, n)); out = bigger; } };
  const u32 = (i) => (d[i] | d[i + 1] << 8 | d[i + 2] << 16 | d[i + 3] << 24) >>> 0;
  while (at < d.length) {
    if (at + 4 > d.length) fail('it ends inside a frame\'s first bytes');
    const magic = u32(at);
    if ((magic & 0xfffffff0) >>> 0 === 0x184d2a50) { if (at + 8 > d.length) fail('it ends inside a frame to skip'); at += 8 + u32(at + 4); if (at > d.length) fail('it ends inside a frame to skip'); continue; }
    if (magic !== 0xfd2fb528) fail(frames ? 'bytes after its last frame that are no frame' : 'this is not Zstandard');
    frames++;
    const flags = d[at + 4], single = flags & 32, known = flags >> 6, start = n;
    if (flags & 8) fail('a frame of a kind kept for later');
    at += 5 + (single ? 0 : 1);
    const dict = [0, 1, 2, 4][flags & 3]; let id = 0;
    for (let k = 0; k < dict; k++) id += d[at + k] * 2 ** (8 * k);
    if (id) fail(`it needs dictionary ${id}, and dictionaries are not read`);
    at += dict;
    const wide = known ? [0, 2, 4, 8][known] : single ? 1 : 0; let content = -1;
    if (wide) { content = 0; for (let k = 0; k < wide; k++) content += d[at + k] * 2 ** (8 * k); if (wide === 2) content += 256; at += wide; }
    if (at > d.length) fail('it ends inside a frame\'s header');
    if (content >= 0) room(content);
    // what a frame carries from one block to the next
    let huff = null, ll = null, of = null, ml = null; const rep = [1, 4, 8];
    for (let last = false; !last;) {
      if (at + 3 > d.length) fail('it ends before its last block');
      const h = d[at] | d[at + 1] << 8 | d[at + 2] << 16, kind = (h >> 1) & 3, len = h >> 3;
      last = !!(h & 1); at += 3;
      if (kind === 3) fail('a block of a kind kept for later');
      if (at + (kind === 1 ? 1 : len) > d.length) fail('it ends inside a block');
      if (kind === 0) { room(len); out.set(d.subarray(at, at + len), n); n += len; at += len; continue; }
      if (kind === 1) { room(len); out.fill(d[at], n, n + len); n += len; at += 1; continue; }
      const end = at + len;
      // ── the literals ──
      const b0 = d[at], lk = b0 & 3, sf = (b0 >> 2) & 3; let regen, comp = 0, streams = 1, lit, p = at;
      if (lk < 2) {
        if (sf === 1) { regen = (b0 >> 4) + (d[p + 1] << 4); p += 2; } else if (sf === 3) { regen = (b0 >> 4) + (d[p + 1] << 4) + (d[p + 2] << 12); p += 3; } else { regen = b0 >> 3; p += 1; }
        if (lk === 0) { if (p + regen > end) fail('literals that run past their block'); lit = d.subarray(p, p + regen); p += regen; }
        else { lit = new Uint8Array(regen).fill(d[p]); p += 1; }
      } else {
        const head = d[p] + d[p + 1] * 256 + d[p + 2] * 65536 + (d[p + 3] || 0) * 16777216 + (d[p + 4] || 0) * 4294967296;
        if (sf < 2) { regen = Math.floor(head / 16) % 1024; comp = Math.floor(head / 16384) % 1024; p += 3; streams = sf ? 4 : 1; }
        else if (sf === 2) { regen = Math.floor(head / 16) % 16384; comp = Math.floor(head / 262144) % 16384; p += 4; streams = 4; }
        else { regen = Math.floor(head / 16) % 262144; comp = Math.floor(head / 4194304) % 262144; p += 5; streams = 4; }
        const stop = p + comp;
        if (stop > end) fail('literals that run past their block');
        if (lk === 2) { const t = tree(d, p, stop); huff = t.tree; p = t.at; } else if (!huff) fail('literals coded with the tree of a block before, and there was none');
        lit = new Uint8Array(regen);
        if (streams === 1) coded(d, p, stop, huff, lit, 0, regen);
        else {
          const each = (regen + 3) >> 2, s1 = d[p] | d[p + 1] << 8, s2 = d[p + 2] | d[p + 3] << 8, s3 = d[p + 4] | d[p + 5] << 8, a = p + 6;
          if (a + s1 + s2 + s3 >= stop || each * 3 > regen) fail('four streams of literals that do not fit their block');
          coded(d, a, a + s1, huff, lit, 0, each); coded(d, a + s1, a + s1 + s2, huff, lit, each, each);
          coded(d, a + s1 + s2, a + s1 + s2 + s3, huff, lit, each * 2, each); coded(d, a + s1 + s2 + s3, stop, huff, lit, each * 3, regen - each * 3);
        }
        p = stop;
      }
      // ── the sequences: so many literals, then so many bytes again from so far back ──
      if (p >= end) fail('a block with no word of its sequences');
      let count = d[p++];
      if (count >= 128) { if (count < 255) count = ((count - 128) << 8) + d[p++]; else { count = d[p] + (d[p + 1] << 8) + 0x7f00; p += 2; } }
      let used = 0;
      if (count) {
        const modes = d[p++];
        if (modes & 3) fail('sequences of a kind kept for later');
        const pick = (mode, before, usualTable, most, mostLog) => {
          if (mode === 0) return usualTable;
          if (mode === 1) { if (d[p] > most) fail('a code that is not one'); return always(d[p++]); }
          if (mode === 2) { const t = distribution(d, p, end, most, mostLog); p = t.next; return table(t.counts, t.log); }
          return before || fail('sequences coded with the table of a block before, and there was none');
        };
        ll = pick(modes >> 6, ll, usual.ll, 35, 9); of = pick((modes >> 4) & 3, of, usual.of, 31, 8); ml = pick((modes >> 2) & 3, ml, usual.ml, 52, 9);
        if (p > end) fail('tables that run past their block');
        const r = backwards(d, p, end);
        let a = r.read(ll.log), b = r.read(of.log), c = r.read(ml.log);
        for (let i = 0; i < count; i++) {
          const oc = of.symbol[b], mc = ml.symbol[c], lc = ll.symbol[a];
          const far = 2 ** oc + r.read(oc), again = ML_BASE[mc] + r.read(ML_BITS[mc]), plain = LL_BASE[lc] + r.read(LL_BITS[lc]);
          if (i < count - 1) { a = ll.base[a] + r.read(ll.bits[a]); c = ml.base[c] + r.read(ml.bits[c]); b = of.base[b] + r.read(of.bits[b]); }
          if (r.at < 0) fail('sequences that run out of bits');
          let back;
          if (far > 3) { back = far - 3; rep[2] = rep[1]; rep[1] = rep[0]; rep[0] = back; }
          else {
            const which = far - 1 + (plain ? 0 : 1);
            if (which === 0) back = rep[0];
            else { back = which === 3 ? rep[0] - 1 : rep[which]; if (which > 1) rep[2] = rep[1]; rep[1] = rep[0]; rep[0] = back; }
          }
          if (used + plain > lit.length) fail('sequences that ask for more literals than there are');
          room(plain + again);
          out.set(lit.subarray(used, used + plain), n); n += plain; used += plain;
          if (back < 1 || back > n - start) fail('a copy from before the frame began');
          if (back >= again) out.copyWithin(n, n - back, n - back + again); else for (let k = 0; k < again; k++) out[n + k] = out[n + k - back];
          n += again;
        }
        if (r.at !== 0) fail('sequences that do not end where their block does');
      }
      room(lit.length - used); out.set(lit.subarray(used), n); n += lit.length - used;
      at = end;
    }
    if (flags & 4) at += 4;
    if (content >= 0 && n - start !== content) fail(`a frame that says it holds ${content} bytes and holds ${n - start}`);
  }
  if (!frames) fail('this is not Zstandard');
  return out.subarray(0, n);
}
