// Packs the extension into one file: node build.mjs [outfile]
// (the language, the linter and the compiler of this repository go in with it; `vscode` stays outside).
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const { build } = createRequire(path.join(HERE, '../../package.json'))('esbuild');

export async function pack(outfile = path.join(HERE, 'dist/extension.js'), { minify = true } = {}) {
  const common = { bundle: true, format: 'cjs', platform: 'node', target: 'node18', external: ['vscode'], minify, legalComments: 'none', logLevel: 'warning',
    logOverride: { 'empty-import-meta': 'silent', 'direct-eval': 'silent' } };      // (in parts of the runtime the extension never runs)
  await build({ ...common, entryPoints: [path.join(HERE, 'src/extension.js')], outfile });
  // the type check runs in a thread, and a thread is a file: packed beside the extension
  await build({ ...common, entryPoints: [path.join(HERE, '../../src/ts-check-worker.js')], outfile: path.join(path.dirname(outfile), 'typecheck-worker.js') });
  // acorn (the parser Clarity.js reads JavaScript with) is packed in: its licence goes with it
  const { readFileSync, writeFileSync } = await import('node:fs');
  const acorn = path.dirname(createRequire(path.join(HERE, '../../package.json')).resolve('acorn/package.json'));
  writeFileSync(path.join(path.dirname(outfile), 'THIRD-PARTY-NOTICES.txt'), `This extension contains acorn ${JSON.parse(readFileSync(path.join(acorn, 'package.json'), 'utf8')).version} (https://github.com/acornjs/acorn), under this licence:\n\n${readFileSync(path.join(acorn, 'LICENSE'), 'utf8')}`);
  return outfile;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const out = await pack(process.argv[2] ? path.resolve(process.argv[2]) : undefined);
  const { statSync } = await import('node:fs');
  console.log(`${path.relative(process.cwd(), out)}  ${(statSync(out).size / 1024).toFixed(0)} KB`);
}
