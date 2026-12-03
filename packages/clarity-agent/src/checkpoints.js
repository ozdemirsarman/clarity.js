// @clarity-js/agent — checkpoints: what a step changed, and the way back.
//
// A tool that is about to write a file says so first (ctx.touch(path)); what the file held then is kept. When the
// step ends, what it held is compared with what it holds now: that is the step's checkpoint — the files made,
// changed or removed, each with its diff. undo(id) puts every file back as it was before that step, undoing the
// steps after it too (they were built on it). A file somebody else changed since is not overwritten unless asked.
//
// What a command does (npm install, a formatter) is not kept: nobody can know beforehand which files it will
// change. Those files are listed with the step ("others"), so it is seen that they changed; they are not undone.
//
//   const cps = createCheckpoints({ root })
//   const step = cps.begin('write src/a.js'); step.touch(file); …write…; const cp = step.end()
//   cps.undo(cp.id) → { done, restored, conflicts, skipped }

import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { lineDiff } from './diff.js';

const SKIP = new Set(['node_modules', '.git', 'dist', '.clarity', '.next', 'build', '.cache']);
const hash = (buf) => (buf == null ? null : crypto.createHash('sha1').update(buf).digest('hex'));
const read = (abs) => { try { return fs.statSync(abs).isFile() ? fs.readFileSync(abs) : null; } catch { return null; } };
const asText = (buf) => (buf == null ? null : buf.toString('utf8'));

// every file of the project with its size and time, for seeing what a command touched (null: too many to look at)
function stats(root, most = 8000) {
  const out = new Map(), walk = (dir) => {
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      if (SKIP.has(e.name)) continue;
      const p = path.join(dir, e.name);
      if (e.isDirectory()) { walk(p); if (out.size > most) return; }
      else if (e.isFile()) { const st = fs.statSync(p); out.set(path.relative(root, p).split(path.sep).join('/'), `${st.size}:${st.mtimeMs}`); if (out.size > most) return; }
    }
  };
  try { walk(root); } catch { return null; }
  return out.size > most ? null : out;
}

/**
 * @param options  root · dir (where what files held is kept: .clarity/agent/checkpoints/<time> in the project) ·
 *   most (5 MB: a larger file's old content is not kept, and it is not undone)
 * → { begin(label, { watch }), list(), get(id), before(id, path), undo(id, { force }), clear() }
 */
export function createCheckpoints({ root = process.cwd(), dir = null, most = 5e6, now = () => Date.now() } = {}) {
  root = fs.realpathSync(root);
  const store = dir ?? path.join(root, '.clarity', 'agent', 'checkpoints', new Date(now()).toISOString().replace(/[:.]/g, '-'));
  const all = []; let n = 0;
  // where a path really is (through links, as far as it exists): a project reached by a link (macOS's /var, a linked
  // folder) is the same project
  const realOf = (abs) => { let p = path.resolve(abs); const tail = []; for (;;) { try { return path.join(fs.realpathSync(p), ...tail); } catch { tail.unshift(path.basename(p)); const up = path.dirname(p); if (up === p) return path.resolve(abs); p = up; } } };
  const relOf = (abs) => path.relative(root, realOf(abs)).split(path.sep).join('/');
  const kept = (id, i) => path.join(store, String(id), String(i));
  return {
    root,
    /** A step that may change files. watch: also see which other files changed meanwhile (a command). */
    begin(label = '', { watch = false } = {}) {
      const was = new Map(), seen = watch ? stats(root) : null;
      return {
        /** Called before a file is written, made or removed. */
        touch(abs) {
          const rel = relOf(abs);
          if (was.has(rel) || rel.startsWith('..')) return;
          let buf = null, had = false, keep = true;
          try { const st = fs.statSync(abs); had = st.isFile(); if (had) { if (st.size > most) keep = false; else buf = fs.readFileSync(abs); } } catch { /* not there */ }
          was.set(rel, { had, buf, keep });
        },
        /** The step is over. → its checkpoint { id, label, at, files: [{ path, status, added, removed, diff, kept }], others } or null when nothing changed. */
        end() {
          const files = [], keep = [];
          for (const [rel, w] of was) {
            const abs = path.join(root, rel), after = read(abs);
            if (w.had && after && w.keep && w.buf.equals(after)) continue;
            if (!w.had && !after) continue;
            const status = !w.had ? 'made' : !after ? 'removed' : 'changed';
            const d = w.keep ? lineDiff(asText(w.buf), asText(after), { path: rel }) : { text: `${rel} is too large to keep: it will not be undone`, added: 0, removed: 0 };
            files.push({ path: rel, status, added: d.added, removed: d.removed, diff: d.text, kept: w.keep, had: w.had, after: hash(after) });
            keep.push(w);
          }
          let others = [];
          if (seen) { const nowSeen = stats(root); if (nowSeen) { for (const [p, v] of nowSeen) if (seen.get(p) !== v && !was.has(p)) others.push(p); for (const p of seen.keys()) if (!nowSeen.has(p) && !was.has(p)) others.push(p); others.sort(); } }
          if (!files.length) return others.length ? { id: null, label, at: now(), files: [], others } : null;
          const id = ++n;
          fs.mkdirSync(path.join(store, String(id)), { recursive: true });
          keep.forEach((w, i) => { if (w.had && w.keep) fs.writeFileSync(kept(id, i), w.buf); });
          const cp = { id, label, at: now(), files, others, undone: false };
          all.push(cp);
          return cp;
        },
      };
    },
    list: () => all.filter((c) => !c.undone).map((c) => ({ ...c, files: c.files.map((f) => ({ ...f })) })),
    get: (id) => all.find((c) => c.id === id) ?? null,
    /** What a file held before a step (a Buffer; null: it was not there, or was not kept). */
    before(id, rel) {
      const cp = all.find((c) => c.id === id), i = cp ? cp.files.findIndex((f) => f.path === rel) : -1;
      if (i < 0 || !cp.files[i].had || !cp.files[i].kept) return null;
      try { return fs.readFileSync(kept(id, i)); } catch { return null; }
    },
    /**
     * Put the files back as they were before step `id`: that step and every later one are undone, the latest first.
     * A file changed by somebody else since the agent last wrote it is a conflict: nothing is undone unless `force`.
     * → { done, restored: [paths], conflicts: [paths], skipped: [paths too large to have been kept], ids }
     */
    undo(id, { force = false } = {}) {
      const todo = all.filter((c) => c.id >= id && !c.undone).reverse();
      if (!todo.length) return { done: false, restored: [], conflicts: [], skipped: [], ids: [] };
      // what the agent last left in each file, against what is there now
      const last = new Map(); for (const c of [...todo].reverse()) for (const f of c.files) last.set(f.path, f.after);
      const conflicts = [...last].filter(([rel, h]) => hash(read(path.join(root, rel))) !== h).map(([rel]) => rel).sort();
      if (conflicts.length && !force) return { done: false, restored: [], conflicts, skipped: [], ids: [] };
      const restored = new Set(), skipped = new Set();
      for (const c of todo) {
        c.files.forEach((f, i) => {
          const abs = path.join(root, f.path);
          if (!f.kept) { skipped.add(f.path); return; }
          if (!f.had) fs.rmSync(abs, { force: true });
          else { fs.mkdirSync(path.dirname(abs), { recursive: true }); fs.writeFileSync(abs, fs.readFileSync(kept(c.id, i))); }
          restored.add(f.path);
        });
        c.undone = true;
      }
      return { done: true, restored: [...restored].sort(), conflicts, skipped: [...skipped].sort(), ids: todo.map((c) => c.id) };
    },
    clear() { all.length = 0; try { fs.rmSync(store, { recursive: true, force: true }); } catch { /* nothing kept */ } },
  };
}
