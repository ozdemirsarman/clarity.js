/**
 * Clarity.js — the type check, in a thread of its own (Node only) (1.4)
 *
 * An editor asks about types after every pause in typing, and the first answer for a project may
 * take seconds. Asked here, the editor stays free to answer everything else meanwhile.
 * Started by `startTypeCheck()` (src/ts-check.js); it is not used by itself.
 *
 * Author: Özdemir Şarman
 */

import { parentPort } from 'node:worker_threads';
import { createRequire } from 'node:module';
import { createTypeCheck } from './ts-check.js';

const checks = new Map();          // a project and the TypeScript it is read with → its type check, kept warm
const load = createRequire(typeof __filename === 'string' ? __filename : import.meta.url);        // (packed into one CommonJS file by an editor's extension, there is no import.meta)

parentPort.on('message', ({ id, tsconfig, typescriptPath, run }) => {
  try {
    const key = `${tsconfig}\0${typescriptPath}`;
    if (!checks.has(key)) checks.set(key, createTypeCheck({ tsconfig, typescript: load(typescriptPath) }));
    parentPort.postMessage({ id, result: checks.get(key).check(run) });
  } catch (e) {
    parentPort.postMessage({ id, error: String(e?.message ?? e) });
  }
});
