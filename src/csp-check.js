/**
 * Clarity.js — `clarity check --csp` (1.15)
 *
 * What in a project a strict Content-Security-Policy with Trusted Types would refuse:
 *
 *   Content-Security-Policy: default-src 'self'; script-src 'self' 'nonce-…'; style-src 'self' 'nonce-…';
 *     object-src 'none'; base-uri 'self'; require-trusted-types-for 'script'; trusted-types clarity
 *
 * The runtime itself writes no HTML strings and no style attributes (styles go through the CSSOM, component
 * styles are constructed style sheets or a <style> with the page's nonce), so what is found is the
 * project's own: an HTML string given to innerHTML, code made from a string, an inline handler or script, a
 * style attribute the server sends before the page is hydrated.
 */

import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join, relative, extname } from 'node:path';
import { Parser } from './parser.js';

/** The policy a Clarity app can be served with. `{NONCE}`: a new random value per response. */
export const RECOMMENDED_POLICY =
  "default-src 'self'; script-src 'self' 'nonce-{NONCE}'; style-src 'self' 'nonce-{NONCE}'; img-src 'self' data: blob:; " +
  "font-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'self'; " +
  "require-trusted-types-for 'script'; trusted-types clarity";

const SKIP_DIRS = new Set(['node_modules', '.git', 'dist', 'build', 'out', '.vercel', '.netlify', 'coverage', '.vite']);
const CODE = new Set(['.js', '.mjs', '.cjs', '.ts', '.mts', '.jsx', '.tsx', '.clarity']);

// [pattern, rule, severity, message]
const JS_RULES = [
  [/\.(innerHTML|outerHTML)\s*(\+?=)(?!=)/g, 'html-sink', 'error', (m) => `\`${m[1]} ${m[2]}\` takes an HTML string: Trusted Types refuse it. Build the nodes (createElement, textContent, append), or empty an element with replaceChildren().`],
  [/\.insertAdjacentHTML\s*\(/g, 'html-sink', 'error', () => '`insertAdjacentHTML()` takes an HTML string: Trusted Types refuse it. Build the nodes and insert them.'],
  [/\bdocument\.write(ln)?\s*\(/g, 'html-sink', 'error', () => '`document.write()` takes an HTML string: Trusted Types refuse it.'],
  [/\.setHTMLUnsafe\s*\(|\bparseHTMLUnsafe\s*\(/g, 'html-sink', 'error', () => 'an unsafe HTML parse: Trusted Types refuse it without a policy.'],
  [/\.srcdoc\s*=(?!=)/g, 'html-sink', 'error', () => '`srcdoc` takes an HTML string: Trusted Types refuse it.'],
  [/(?<![\w$.])eval\s*\(/g, 'eval', 'error', () => '`eval()` runs a string as code: a CSP without \'unsafe-eval\' refuses it.'],
  [/\bnew\s+Function\s*\(/g, 'eval', 'error', () => '`new Function()` makes code from a string: a CSP without \'unsafe-eval\' refuses it.'],
  [/\b(setTimeout|setInterval)\s*\(\s*['"`]/g, 'eval', 'error', (m) => `\`${m[1]}\` with a string runs it as code: pass a function.`],
  [/\.setAttribute\s*\(\s*['"]style['"]/g, 'style-attr', 'error', () => '`setAttribute(\'style\', …)` is an inline style: a `style-src` without \'unsafe-inline\' refuses it. Use `el.style.cssText = …` or `el.style.setProperty()` (the CSSOM).'],
  [/\.setAttribute\s*\(\s*['"]on[a-z]+['"]/g, 'inline-handler', 'error', () => 'an `on…` attribute is inline script: a CSP refuses it. Use addEventListener (or on:click in markup).'],
  [/createElement\s*\(\s*['"]style['"]\s*\)/g, 'style-element', 'warning', () => 'a <style> made in the page needs the page\'s nonce under a strict CSP (or use a constructed style sheet: new CSSStyleSheet() + adoptedStyleSheets).'],
  [/createElement\s*\(\s*['"]script['"]\s*\)/g, 'script-element', 'warning', () => 'a <script> made in the page needs the page\'s nonce (and a script URL under Trusted Types).'],
  [/['"`]javascript:/gi, 'javascript-url', 'error', () => 'a `javascript:` URL is inline script: a CSP refuses it.'],
];

/** Comments blanked (same length, same lines), so a rule never matches inside one; strings are kept. */
function blankComments(src) {
  let out = '', i = 0;
  const n = src.length;
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') { out += ' '; i++; } continue; }
    if (c === '/' && d === '*') { out += '  '; i += 2; while (i < n && !(src[i] === '*' && src[i + 1] === '/')) { out += src[i] === '\n' ? '\n' : ' '; i++; } out += '  '; i += 2; continue; }
    if (c === '<' && src.startsWith('<!--', i)) { const e = src.indexOf('-->', i); const end = e < 0 ? n : e + 3; out += src.slice(i, end).replace(/[^\n]/g, ' '); i = end; continue; }
    if (c === '"' || c === "'" || c === '`') {
      const q = c; out += c; i++;
      while (i < n && src[i] !== q) { if (src[i] === '\\') { out += src[i] + (src[i + 1] ?? ''); i += 2; continue; } if (src[i] === '\n' && q !== '`') break; out += src[i]; i++; }
      if (i < n) { out += src[i]; i++; }
      continue;
    }
    out += c; i++;
  }
  return out;
}

function lineCol(src, index) {
  let line = 1, last = 0;
  for (let i = 0; i < index; i++) if (src.charCodeAt(i) === 10) { line++; last = i + 1; }
  return { line, col: index - last + 1 };
}

function walkMarkup(node, fn) {
  if (!node || typeof node !== 'object') return;
  if (node.type === 'JSXElement') fn(node);
  for (const k of ['children', 'root', 'body']) {
    const v = node[k];
    if (Array.isArray(v)) for (const c of v) walkMarkup(c, fn); else if (v && typeof v === 'object') walkMarkup(v, fn);
  }
}

/**
 * The findings for one file's text.
 * @param {string} text
 * @param {string} file  its name (the extension says how it is read)
 * @returns {Array<{ file: string, line: number, col: number, rule: string, severity: 'error' | 'warning', message: string }>}
 */
export function checkCSPText(text, file) {
  const out = [];
  const ext = extname(file).toLowerCase();
  const lines = text.split('\n');
  // a line that says `csp-ok` (in a comment) is one that was looked at: a fallback, a policy, a nonce
  const add = (index, rule, severity, message) => { const at = lineCol(text, index); if (!/csp-ok/.test(lines[at.line - 1] ?? '')) out.push({ file, ...at, rule, severity, message }); };
  if (ext === '.html' || ext === '.htm') {
    for (const m of text.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script>/gi)) {
      const attrs = m[1];
      if (/\bsrc\s*=/.test(attrs) || !m[2].trim()) continue;
      if (/type\s*=\s*["']?(application\/(ld\+)?json|text\/template)/i.test(attrs)) continue;
      if (/\bnonce\s*=/.test(attrs)) continue;
      add(m.index, 'inline-script', 'error', 'an inline <script> with no nonce: a CSP refuses it. Move it to a file, or give it the response\'s nonce.');
    }
    for (const m of text.matchAll(/<style\b([^>]*)>/gi)) if (!/\bnonce\s*=/.test(m[1])) add(m.index, 'style-element', 'warning', 'a <style> with no nonce: a `style-src` without \'unsafe-inline\' refuses it. Link a stylesheet, or give it the response\'s nonce.');
    for (const m of text.matchAll(/<[a-z][\w-]*\b[^>]*?\s(on[a-z]+)\s*=/gi)) add(m.index, 'inline-handler', 'error', `\`${m[1]}=\` in HTML is inline script: a CSP refuses it.`);
    for (const m of text.matchAll(/<[a-z][\w-]*\b[^>]*?\sstyle\s*=/gi)) add(m.index, 'style-attr', 'warning', 'a style attribute in HTML: a `style-src` without \'unsafe-inline\' refuses it. Use a class.');
    for (const m of text.matchAll(/(href|src|action)\s*=\s*["']\s*javascript:/gi)) add(m.index, 'javascript-url', 'error', 'a `javascript:` URL is inline script: a CSP refuses it.');
    return out;
  }
  if (!CODE.has(ext)) return out;
  const code = blankComments(text);
  for (const [re, rule, severity, msg] of JS_RULES) for (const m of code.matchAll(re)) add(m.index, rule, severity, msg(m));
  if (ext === '.clarity') {
    let ast = null;
    try { ast = new Parser(text, { filename: file }).parse(); } catch { /* the compiler says what is wrong with it */ }
    if (ast) {
      const at = (node) => {
        const l = node.loc?.line ?? 1, c = node.loc?.col ?? 1;
        return { line: l, col: c };
      };
      for (const comp of ast.components ?? []) {
        const render = comp.body?.find((n) => n.type === 'RenderBlock');
        walkMarkup(render, (el) => {
          for (const a of el.attrs ?? []) {
            if (a.type !== 'Attr') continue;
            const name = String(a.name).replace(/^:/, '');
            const literal = a.value?.type === 'Literal';
            if (/^on[a-z]+$/.test(name) && literal) out.push({ file, ...at(el), rule: 'inline-handler', severity: 'error', message: `\`${name}="…"\` is inline script: a CSP refuses it. Write on:${name.slice(2)}={ … }.` });
            if (name === 'style' && /^[a-z]/.test(el.tag)) out.push({ file, ...at(el), rule: 'style-attr', severity: 'warning', message: `style on <${el.tag}> in ${comp.name}: the browser sets it through the CSSOM (allowed), but the server's HTML has it as an attribute, which a strict \`style-src\` refuses until the page is hydrated. A class keeps the first paint right.` });
          }
        });
      }
    }
  }
  return out;
}

/**
 * Every finding in a folder (node_modules, dist and the like are skipped) or one file.
 * @param {string} target
 * @returns {{ findings: ReturnType<typeof checkCSPText>, files: number, policy: string }}
 */
export function checkCSP(target = '.') {
  const findings = [];
  let files = 0;
  const visit = (p, rel) => {
    let st;
    try { st = statSync(p); } catch { return; }
    if (st.isDirectory()) {
      for (const e of readdirSync(p)) {
        if (SKIP_DIRS.has(e) || e.startsWith('.')) continue;
        visit(join(p, e), rel ? join(rel, e) : e);
      }
      return;
    }
    const ext = extname(p).toLowerCase();
    if (!CODE.has(ext) && ext !== '.html' && ext !== '.htm') return;
    if (/\.(test|spec)\.[mc]?[jt]sx?$|\.d\.ts$/.test(p)) return;
    files++;
    findings.push(...checkCSPText(readFileSync(p, 'utf8'), rel || relative(process.cwd(), p) || p));
  };
  visit(target, statSync(target).isDirectory() ? '' : target);
  findings.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
  return { findings, files, policy: RECOMMENDED_POLICY };
}
