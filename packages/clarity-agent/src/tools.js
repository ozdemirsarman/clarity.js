// @clarity-js/agent — what the agent can do, and what it must ask first. Each tool says how risky it is:
//
//   read     reads the project                       never asked
//   run      runs the project's own code (a render)  asked, unless the user allowed edits
//   write    changes a file in the project           asked, unless the user allowed edits
//   exec     runs a command                          asked, unless the command was allowed
//   spend    costs money (a paid generation)         asked with its price, always
//   publish  goes out of this computer (deploy, post) asked, always
//
// Nothing reads or writes outside the project's folder: a path that leaves it, by .. or a link, is refused.

import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';

const WINDOWS = process.platform === 'win32';
import { lineDiff } from './diff.js';

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
const str = (description) => ({ type: 'string', description });

/** A path inside root, or an error. Links are followed and must land inside too. */
export function inside(root, given = '.') {
  const base = fs.realpathSync(root), full = path.resolve(base, String(given));
  let real = full;
  try { real = fs.realpathSync(full); } catch { // not there yet: its nearest existing parent decides
    let p = path.dirname(full); while (!fs.existsSync(p) && p !== path.dirname(p)) p = path.dirname(p);
    real = path.join(fs.realpathSync(p), path.relative(p, full));
  }
  if (real !== base && !real.startsWith(base + path.sep)) throw new Error(`${given} is outside the project (${base}); the agent works only inside it.`);
  return real;
}
const rel = (root, p) => (path.relative(fs.realpathSync(root), p) || '.').split(path.sep).join('/');      // src/App.clarity, on Windows too: it is read by a model, and written into code
// files the agent should not read without asking: secrets
const SECRET = /(^|[\\/])(\.env(\..*)?|id_[rd]sa.*|.*\.pem|keys\.json|\.npmrc|\.netrc)$/i;
const SKIP = new Set(['node_modules', '.git', 'dist', '.clarity', '.next', 'build', '.cache']);

function walk(dir, depth, out, root, limit = 2000) {
  if (out.length >= limit) return;
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    if (SKIP.has(e.name)) continue;
    const p = path.join(dir, e.name);
    out.push(rel(root, p) + (e.isDirectory() ? '/' : ''));
    if (out.length >= limit) return;
    if (e.isDirectory() && depth > 1) walk(p, depth - 1, out, root, limit);
  }
}
const globRe = (g) => new RegExp('^' + g.split('**').map((s) => s.split('*').map((t) => t.replace(/[.+^${}()|[\]\\?]/g, '\\$&')).join('[^/]*')).join('.*') + '$');

/** The file tools, the search, and the command. */
export const CORE_TOOLS = [
  { name: 'list_files', risk: 'read', description: 'List the files and folders of the project (or a folder of it), as paths from its root. node_modules, .git and build folders are left out.', inputSchema: obj({ path: str('A folder of the project (its root).'), depth: { type: 'integer', minimum: 1, maximum: 8, description: 'How deep (3).' } }),
    run({ path: p = '.', depth = 3 }, { root }) { const out = []; walk(inside(root, p), depth, out, root); return { text: out.join('\n') || '(empty)', data: { files: out } }; } },
  { name: 'read_file', risk: 'read', description: 'Read a text file of the project, with line numbers. For a long file give offset and limit (lines).', inputSchema: obj({ path: str('The file, from the project\'s root.'), offset: { type: 'integer', minimum: 1 }, limit: { type: 'integer', minimum: 1, maximum: 4000 } }, ['path']),
    async run({ path: p, offset = 1, limit = 1200 }, ctx) {
      const f = inside(ctx.root, p);
      if (SECRET.test(f) && !(await ctx.ask?.({ tool: 'read_file', summary: `read ${rel(ctx.root, f)}, which may hold secrets` }))) return { text: 'Not read: the user did not allow reading a file that may hold secrets.', error: true };
      const lines = fs.readFileSync(f, 'utf8').split('\n'), part = lines.slice(offset - 1, offset - 1 + limit);
      return { text: part.map((l, i) => `${String(offset + i).padStart(5)}  ${l}`).join('\n') + (offset - 1 + limit < lines.length ? `\n… ${lines.length - (offset - 1 + limit)} more lines (offset ${offset + limit})` : '') };
    } },
  { name: 'write_file', risk: 'write', description: 'Write a whole file (made if it is not there; its folders too). For a small change to a file that is there, use edit_file.', inputSchema: obj({ path: str('The file, from the project\'s root.'), content: str('Everything the file holds.') }, ['path', 'content']),
    summary: ({ path: p, content }) => `write ${p} (${String(content ?? '').split('\n').length} lines)`,
    // what it would change, for the question that is asked first
    preview({ path: p, content }, { root }) { const f = inside(root, p), was = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : null; return { path: rel(root, f), ...lineDiff(was, String(content ?? ''), { path: rel(root, f) }) }; },
    run({ path: p, content }, { root, touch }) { const f = inside(root, p), had = fs.existsSync(f); touch?.(f); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, content); return { text: `${had ? 'Wrote' : 'Made'} ${rel(root, f)} (${content.split('\n').length} lines).`, data: { path: rel(root, f), made: !had } }; } },
  { name: 'edit_file', risk: 'write', description: 'Change part of a file: replace old (which must be found exactly once, unless all is true) with new.', inputSchema: obj({ path: str('The file.'), old: str('The text there now, exactly.'), new: str('What to put instead.'), all: { type: 'boolean', description: 'Replace every place it is found.' } }, ['path', 'old', 'new']),
    summary: ({ path: p }) => `edit ${p}`,
    preview({ path: p, old, new: neu, all = false }, { root }) {
      const f = inside(root, p), text = fs.readFileSync(f, 'utf8'), n = text.split(old).length - 1;
      if (n === 0 || (n > 1 && !all)) return null;
      return { path: rel(root, f), ...lineDiff(text, all ? text.split(old).join(neu) : text.replace(old, () => neu), { path: rel(root, f) }) };
    },
    run({ path: p, old, new: neu, all = false }, { root, touch }) {
      const f = inside(root, p), text = fs.readFileSync(f, 'utf8'), n = text.split(old).length - 1;
      if (n === 0) return { text: `Not changed: that text is not in ${p}. Read the file and quote it exactly.`, error: true };
      if (n > 1 && !all) return { text: `Not changed: that text is in ${p} ${n} times. Quote more around it, or set all.`, error: true };
      touch?.(f);
      fs.writeFileSync(f, all ? text.split(old).join(neu) : text.replace(old, () => neu));
      return { text: `Changed ${p} (${all ? n : 1} place${(all ? n : 1) === 1 ? '' : 's'}).` };
    } },
  { name: 'search', risk: 'read', description: 'Find text in the project\'s files (a regular expression): each line with its file and number.', inputSchema: obj({ pattern: str('A regular expression.'), path: str('A folder or file to look in (the whole project).'), glob: str('Only files whose path matches, as *.clarity or src/**/*.js.'), limit: { type: 'integer', minimum: 1, maximum: 500 } }, ['pattern']),
    run({ pattern, path: p = '.', glob, limit = 100 }, { root }) {
      const re = new RegExp(pattern, 'i'), g = glob ? globRe(glob) : null, out = [], start = inside(root, p);
      const visit = (f) => {
        if (out.length >= limit) return;
        const st = fs.statSync(f);
        if (st.isDirectory()) { for (const e of fs.readdirSync(f)) if (!SKIP.has(e)) visit(path.join(f, e)); return; }
        const r = rel(root, f);
        if (g && !g.test(r) && !g.test(path.basename(r))) return;
        if (st.size > 2e6 || SECRET.test(f)) return;
        const text = fs.readFileSync(f, 'utf8'); if (text.includes('\u0000')) return;
        text.split('\n').forEach((l, i) => { if (out.length < limit && re.test(l)) out.push(`${r}:${i + 1}: ${l.trim().slice(0, 200)}`); });
      };
      visit(start);
      return { text: out.join('\n') || 'Nothing found.', data: { matches: out.length } };
    } },
  { name: 'run_command', risk: 'exec', description: `Run a shell command in the project's folder (npm test, npx clarity check, git status …): its output and exit code. The shell is ${WINDOWS ? 'cmd.exe (Windows)' : 'sh'}. It is asked first unless the user allowed it.`, inputSchema: obj({ command: str('The command.'), timeout: { type: 'integer', minimum: 1, maximum: 1800, description: 'Seconds (120).' } }, ['command']),
    summary: ({ command }) => `run: ${command}`,
    run({ command, timeout = 120 }, { root, signal }) {
      return new Promise((resolve) => {
        // (cmd is given the line as it is written: Node's own quoting of an argument is not the quoting cmd reads)
        const child = WINDOWS ? spawn('cmd', ['/d', '/s', '/c', `"${command}"`], { cwd: fs.realpathSync(root), env: { ...process.env, CI: '1', FORCE_COLOR: '0' }, windowsVerbatimArguments: true, windowsHide: true })
          : spawn('sh', ['-c', command], { cwd: fs.realpathSync(root), env: { ...process.env, CI: '1', FORCE_COLOR: '0' } });
        let out = ''; const add = (d) => { out += d; if (out.length > 200000) out = out.slice(-200000); };
        child.stdout.on('data', add); child.stderr.on('data', add);
        // (on Windows ending cmd leaves what it started running: the whole tree is ended)
        const end = () => { if (WINDOWS && child.pid) spawn('taskkill', ['/pid', String(child.pid), '/t', '/f'], { windowsHide: true, stdio: 'ignore' }).on('error', () => child.kill()); else child.kill('SIGTERM'); };
        const t = setTimeout(end, timeout * 1000), stop = end;
        signal?.addEventListener?.('abort', stop, { once: true });
        child.on('close', (code, sig) => { clearTimeout(t); signal?.removeEventListener?.('abort', stop); out = out.replace(/\r\n/g, '\n'); const tail = out.length > 20000 ? '…\n' + out.slice(-20000) : out; resolve({ text: `${tail.trimEnd()}\n[exit ${code ?? sig}]`, error: code !== 0, data: { code } }); });
        child.on('error', (e) => { clearTimeout(t); resolve({ text: e.message, error: true }); });
      });
    } },
];

/**
 * When to ask. mode: 'ask' (writes and commands are asked), 'edits' (writes allowed, commands asked), 'auto'
 * (writes and the allowed commands run; spend and publish are still asked). allow: command prefixes that run
 * without asking ('npm test', 'npx clarity check'). Money and anything that leaves the computer are always asked.
 */
export function policy({ mode = 'ask', allow = [] } = {}) {
  const allowed = new Set(allow), safe = ['git status', 'git diff', 'git log', 'ls', 'npx clarity check', 'npx clarity lint', 'npm test', 'npm run test', 'node --check'];
  return {
    mode,
    allowCommand(prefix) { allowed.add(prefix); },
    decide(tool, args) {
      if (tool.risk === 'read') return 'allow';
      if (tool.risk === 'spend' || tool.risk === 'publish') return 'ask';
      if (tool.risk === 'write' || tool.risk === 'run') return mode === 'ask' ? 'ask' : 'allow';
      if (tool.risk === 'exec') {
        const c = String(args?.command ?? '').trim();
        if (/[;&|`$<>]/.test(c.replace(/2>&1/g, ''))) return 'ask';      // chains and redirections are always looked at
        if ([...allowed, ...(mode === 'ask' ? [] : safe)].some((p) => c === p || c.startsWith(p + ' '))) return 'allow';
        return 'ask';
      }
      return 'ask';
    },
  };
}
