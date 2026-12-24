// Makes sum.wasm and model.bin (both made up): node make-files.mjs <folder> [size of model.bin in bytes, default 65536]
import fs from 'node:fs'; import path from 'node:path';
const dir = process.argv[2] ?? '.', size = Number(process.argv[3] ?? 65536);
const str = (s) => [s.length, ...Buffer.from(s)], section = (id, body) => [id, ...leb(body.length), ...body];
const leb = (n) => { const out = []; do { let b = n & 0x7f; n >>>= 7; if (n) b |= 0x80; out.push(b); } while (n); return out; };
// (func (export "sum") (param $at i32) (param $n i32) (result i32) — adds up $n bytes of memory from $at)
const body = [1, 1, 0x7f, 0x02, 0x40, 0x20, 1, 0x45, 0x0d, 0, 0x03, 0x40, 0x20, 2, 0x20, 0, 0x2d, 0, 0, 0x6a, 0x21, 2, 0x20, 0, 0x41, 1, 0x6a, 0x21, 0, 0x20, 1, 0x41, 1, 0x6b, 0x22, 1, 0x0d, 0, 0x0b, 0x0b, 0x20, 2, 0x0b];
const wasm = Uint8Array.from([0, 0x61, 0x73, 0x6d, 1, 0, 0, 0, ...section(1, [1, 0x60, 2, 0x7f, 0x7f, 1, 0x7f]), ...section(3, [1, 0]), ...section(5, [1, 0, 1]),
  ...section(7, [2, ...str('memory'), 2, 0, ...str('sum'), 0, 0]), ...section(10, [1, ...leb(body.length), ...body])]);
const model = new Uint8Array(size); let x = 20261224;
for (let i = 0; i < size; i++) { x = (Math.imul(x, 1103515245) + 12345) >>> 0; model[i] = x >>> 16; }
model.set([0x4d, 0x4f, 0x44, 0x31]);                                  // "MOD1": the worker looks for it
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, 'sum.wasm'), wasm); fs.writeFileSync(path.join(dir, 'model.bin'), model);
console.log(`${path.join(dir, 'sum.wasm')} ${wasm.length} bytes, model.bin ${size} bytes, sum ${model.reduce((n, b) => (n + b) >>> 0, 0)}`);
