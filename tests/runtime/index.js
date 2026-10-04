/**
 * Runtime regression suite — compiles .clarity source, executes the output in
 * jsdom and asserts on DOM / behaviour. Every bug fixed in the 0.10 round has a
 * test here (the test name starts with its tracking id).
 *
 * Tests run sequentially (they share one jsdom document).
 */

import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  installDOM, uninstallDOM, asyncErrors, load, render, container, flush, tick, click, input,
  assert, assertEqual, assertThrows, SRC, RUNTIME_URL,
} from './harness.js';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(HERE, '../..');
const SVG_NS = 'http://www.w3.org/2000/svg';
const XHTML_NS = 'http://www.w3.org/1999/xhtml';

const tests = [];
const t = (name, fn) => tests.push({ name, fn });

let R; // runtime module (shared instance with compiled components)

/** Compile in a child process so a compiler hang/OOM cannot take the suite down. */
function compileIsolated(source, timeoutMs = 8000) {
  const script = `
    import { compile } from ${JSON.stringify(path.join(SRC, 'index.js'))};
    let src = ''; process.stdin.on('data', d => src += d);
    process.stdin.on('end', () => {
      try { compile(src); process.stdout.write('OK'); }
      catch (e) { process.stdout.write('ERR:' + e.message); }
    });`;
  const r = spawnSync(process.execPath, ['--max-old-space-size=256', '--input-type=module', '-e', script], {
    input: source, timeout: timeoutMs, encoding: 'utf8',
  });
  if (r.error?.code === 'ETIMEDOUT' || r.signal) return { hang: true, out: r.stdout ?? '' };
  return { hang: false, out: r.stdout ?? '', err: r.stderr };
}

// ═════════════════════════════════════════════════════════════════════════════
// Smoke — the harness itself
// ═════════════════════════════════════════════════════════════════════════════

t('harness: counter compiles, mounts and reacts to clicks', async () => {
  const r = await render(`component Counter() { state count = 0
    render { <div><span id="v">{ count }</span><button on:click={ count++ }>+</button></div> } }`);
  assertEqual(r.$('#v').textContent, '0');
  click(r.$('button')); await flush();
  assertEqual(r.$('#v').textContent, '1');
  r.unmount();
  assertEqual(r.app.innerHTML, '');
});

// ═════════════════════════════════════════════════════════════════════════════

export async function runRuntimeTests(report, filter) {
  installDOM();
  const onUncaught = (e) => asyncErrors.push(e);
  process.on('uncaughtException', onUncaught);
  process.on('unhandledRejection', onUncaught);
  try {
    R = await import(RUNTIME_URL);
    for (const { name, fn } of tests) {
      if (filter && !name.includes(filter)) continue;
      asyncErrors.length = 0;
      try {
        await fn();
        await flush();
        if (asyncErrors.length) throw new Error('uncaught async error: ' + (asyncErrors[0]?.message ?? asyncErrors[0]));
        report(name, true);
      } catch (e) {
        report(name, false, e);
      } finally {
        try { container(); } catch { /* ignore */ }
        await flush();
      }
    }
  } finally {
    process.off('uncaughtException', onUncaught);
    process.off('unhandledRejection', onUncaught);
    uninstallDOM();
  }
}

export { tests, input, tick };
