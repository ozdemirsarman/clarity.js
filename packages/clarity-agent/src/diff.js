// @clarity-js/agent — what changed in a file, line by line, as a unified diff. No dependency: the longest run of
// lines the two have in common is found by the textbook table, after the lines they share at both ends are set
// aside (an edit to a long file is usually a few lines in the middle).

const split = (text) => {
  if (text == null || text === '') return [];
  const lines = String(text).split('\n');
  if (lines[lines.length - 1] === '') lines.pop(); else lines.push('\\ No newline at end of file');
  return lines;
};
const isBinary = (text) => typeof text === 'string' && text.includes('\u0000');

/**
 * The difference between two texts (null: the file is not there).
 * @param options  path (for the header) · context (3 lines round a change) · most (400: lines of diff kept)
 * → { text, added, removed, hunks, binary }
 */
export function lineDiff(before, after, { path = 'file', context = 3, most = 400 } = {}) {
  if (isBinary(before) || isBinary(after)) return { text: `Binary file ${path} ${before == null ? 'made' : after == null ? 'removed' : 'changed'}`, added: 0, removed: 0, hunks: 0, binary: true };
  const a = split(before), b = split(after);
  let head = 0; while (head < a.length && head < b.length && a[head] === b[head]) head++;
  let tail = 0; while (tail < a.length - head && tail < b.length - head && a[a.length - 1 - tail] === b[b.length - 1 - tail]) tail++;
  const A = a.slice(head, a.length - tail), B = b.slice(head, b.length - tail), ops = [];           // ops: [' ' | '-' | '+', line]
  if (A.length * B.length > 6e6 || A.length > 65000 || B.length > 65000) { for (const l of A) ops.push(['-', l]); for (const l of B) ops.push(['+', l]); }
  else {
    const w = B.length + 1, t = new Uint16Array((A.length + 1) * w);
    for (let i = A.length - 1; i >= 0; i--) for (let j = B.length - 1; j >= 0; j--) t[i * w + j] = A[i] === B[j] ? t[(i + 1) * w + j + 1] + 1 : Math.max(t[(i + 1) * w + j], t[i * w + j + 1]);
    let i = 0, j = 0;
    while (i < A.length && j < B.length) {
      if (A[i] === B[j]) { ops.push([' ', A[i]]); i++; j++; }
      else if (t[(i + 1) * w + j] >= t[i * w + j + 1]) ops.push(['-', A[i++]]);
      else ops.push(['+', B[j++]]);
    }
    while (i < A.length) ops.push(['-', A[i++]]);
    while (j < B.length) ops.push(['+', B[j++]]);
  }
  const added = ops.filter((o) => o[0] === '+').length, removed = ops.filter((o) => o[0] === '-').length;
  if (!added && !removed) return { text: '', added: 0, removed: 0, hunks: 0, binary: false };
  // the whole file as one run of ops (the shared ends as context), cut into hunks with `context` lines round each change
  const all = [...a.slice(0, head).map((l) => [' ', l]), ...ops, ...a.slice(a.length - tail).map((l) => [' ', l])];
  const out = [`--- ${before == null ? '/dev/null' : 'a/' + path}`, `+++ ${after == null ? '/dev/null' : 'b/' + path}`];
  let hunks = 0, k = 0, la = 1, lb = 1;                      // la, lb: the line numbers the next op has in each file
  while (k < all.length) {
    if (all[k][0] === ' ') { k++; la++; lb++; continue; }
    // a hunk: from `context` lines before this change to `context` lines after the last change that is within 2 × context of the one before
    let start = Math.max(0, k - context), end = k, quiet = 0;
    for (let m = k; m < all.length; m++) { if (all[m][0] === ' ') { if (++quiet > context * 2) break; } else { quiet = 0; end = m; } }
    end = Math.min(all.length - 1, end + context);
    const sa = la - (k - start), sb = lb - (k - start), part = all.slice(start, end + 1);
    const na = part.filter((o) => o[0] !== '+').length, nb = part.filter((o) => o[0] !== '-').length;
    out.push(`@@ -${na ? sa : sa - 1}${na === 1 ? '' : ',' + na} +${nb ? sb : sb - 1}${nb === 1 ? '' : ',' + nb} @@`);
    for (const [s, l] of part) out.push(l.startsWith('\\ No newline') ? l : s + l);
    hunks++;
    for (let m = k; m <= end; m++) { if (all[m][0] !== '+') la++; if (all[m][0] !== '-') lb++; }
    k = end + 1;
  }
  const text = out.length > most ? out.slice(0, most).join('\n') + `\n… ${out.length - most} more lines` : out.join('\n');
  return { text, added, removed, hunks, binary: false };
}
