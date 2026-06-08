/**
 * Bundle-size measurement: minimal counter app per framework.
 * Bundles each apps/<fw>.js with esbuild (--bundle --minify, production),
 * then reports minified + gzipped bytes. Lower is better.
 *
 * Note on fairness:
 *  • Clarity benefits from tree-shaking — a counter pulls only signal/effect/h/mount,
 *    not the full 13 KB runtime. The full runtime number is reported separately.
 *  • Solid is measured via its `solid-js/h` runtime (no compiler step here);
 *    idiomatic compiled Solid is typically a little smaller.
 *  • React is the standard react + react-dom/client pair.
 */
import { build } from 'esbuild';
import { gzipSync } from 'node:zlib';

const apps = ['clarity', 'solid', 'react'];
const kb = (n) => (n / 1024).toFixed(1);

console.log('\nMinimal counter app — esbuild --bundle --minify (production)\n');
console.log(['framework', 'min (KB)', 'gzip (KB)'].join('\t'));

for (const fw of apps) {
  const res = await build({
    entryPoints: [`apps/${fw}.js`],
    bundle: true, minify: true, format: 'esm', write: false,
    define: { 'process.env.NODE_ENV': '"production"' },
  });
  const code = res.outputFiles[0].contents;
  const min = code.length;
  const gz = gzipSync(Buffer.from(code), { level: 9 }).length;
  console.log([fw, kb(min), kb(gz)].join('\t'));
}

// Full Clarity runtime (all features, no tree-shaking) for reference.
const full = await build({
  stdin: { contents: `export * from '@ozsarman/clarityjs/runtime';`, resolveDir: '.' },
  bundle: true, minify: true, format: 'esm', write: false,
});
const fc = full.outputFiles[0].contents;
console.log(`\nClarity full runtime (all features): ${kb(fc.length)} KB min, ${kb(gzipSync(Buffer.from(fc), { level: 9 }).length)} KB gzip`);
