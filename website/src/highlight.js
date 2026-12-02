// A small painter for the code samples: enough of Clarity's language (and the JavaScript
// around it) to tell a keyword from a string from a comment. It makes spans and sets their
// text; a sample never passes through innerHTML.

const KEYS = new Set(['component', 'state', 'computed', 'deferred', 'action', 'effect', 'render', 'style', 'onMount', 'onCleanup', 'beforeMount', 'async', 'await', 'ref', 'const', 'let', 'function', 'return', 'import', 'from', 'export', 'default', 'if', 'else', 'new', 'on']);
const RULES = /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|("(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'|`(?:[^`\\]|\\.)*`)|(\bai:(?:readable|actionable|forbidden)\b)|(<\/?[A-Za-z][\w.-]*|\/?>)|(\b\d+(?:\.\d+)?\b)|([A-Za-z_$][\w$]*)/g;
const KINDS = [null, 'tok-com', 'tok-str', 'tok-ai', 'tok-tag', 'tok-num', null];

/** code → [{ t: text, c: class or null }] */
export function highlight(code) {
  const out = [];
  const push = (t, c = null) => { if (!t) return; const last = out[out.length - 1]; if (last && last.c === c) last.t += t; else out.push({ t, c }); };
  let at = 0;
  RULES.lastIndex = 0;
  for (let m = RULES.exec(code); m; m = RULES.exec(code)) {
    push(code.slice(at, m.index));
    at = m.index + m[0].length;
    let kind = KINDS[m.findIndex((g, i) => i > 0 && g !== undefined)];
    if (m[1] && code[m.index - 1] === ':') kind = null;                 // the // of https://, not a comment
    if (m[6]) kind = KEYS.has(m[6]) && code[at] !== ':' && code[m.index - 1] !== '.' ? 'tok-key' : null;
    push(m[0], kind);
  }
  push(code.slice(at));
  return out;
}

/** Fill an element with a painted sample. */
export function paint(el, code) {
  if (!el) return;
  el.textContent = '';
  for (const part of highlight(String(code ?? ''))) {
    if (!part.c) { el.appendChild(document.createTextNode(part.t)); continue; }
    const span = document.createElement('span');
    span.className = part.c;
    span.textContent = part.t;
    el.appendChild(span);
  }
}
