// Written by scripts/gen-types.mjs from src/clarity-bundle.js. Do not edit: edit the source and run the script.
/**
 * Compile all .clarity files found in a directory tree.
 * Returns a Map of { outputPath → compiledCode }.
 *
 * @param {string}  dir       Root directory to scan
 * @param {object}  opts      Compile options (runtimePath, sourceMap)
 * @returns {{ compiled: Map<string,string>, errors: {file,message}[] }}
 */
export function compileDir(dir: string, opts?: object): {
    compiled: Map<string, string>;
    errors: {
        file: any;
        message: any;
    }[];
};
/**
 * Write all compiled files to disk (replaces .clarity → .js in-place).
 */
export function writeCompiled(compiled: any): void;
/**
 * Bundle an entry-point file with esbuild.
 * esbuild is an optional peer dep — gracefully falls back if absent.
 *
 * @param {object} opts
 * @param {string}   opts.entry      Entry-point JS file (after clarity compile)
 * @param {string}   opts.outfile    Output bundle path (default: dist/bundle.js)
 * @param {boolean}  opts.minify     Minify output (default: false)
 * @param {boolean}  opts.sourcemap  Emit source map (default: false)
 * @param {string}   opts.target     JS target (default: 'es2020')
 * @param {string[]} opts.external   External package names (default: [])
 * @returns {Promise<{ok: boolean, outfile: string, fallback?: boolean}>}
 */
export function bundleWithEsbuild(opts?: {
    entry: string;
    outfile: string;
    minify: boolean;
    sourcemap: boolean;
    target: string;
    external: string[];
}): Promise<{
    ok: boolean;
    outfile: string;
    fallback?: boolean;
}>;
/**
 * Zero-dependency fallback bundler.
 * Resolves local ES module imports recursively and concatenates into one file.
 * Does NOT tree-shake or minify — suitable for development or small projects.
 * @param {{ entry?: string, outfile?: string, sourcemap?: boolean }} [options]
 */
export function bundleFallback({ entry, outfile, sourcemap }?: {
    entry?: string;
    outfile?: string;
    sourcemap?: boolean;
}): Promise<{
    ok: boolean;
    outfile: string;
    fallback: boolean;
}>;
/**
 * Full build pipeline:
 *   1. Compile all .clarity files in the project directory
 *   2. Write compiled .js files
 *   3. Bundle the entry-point with esbuild (or fallback)
 *   4. Optionally watch for changes and rebuild
 *
 * @param {object} opts
 * @param {string}   opts.entry       Entry-point .js file (e.g. './examples/demo/main.js')
 * @param {string}   opts.projectDir  Directory containing .clarity sources (default: cwd)
 * @param {string}   opts.outfile     Bundle output path (default: 'dist/bundle.js')
 * @param {boolean}  opts.minify      Minify (default: false in dev, true in prod)
 * @param {boolean}  opts.sourcemap   Emit source map (default: true)
 * @param {boolean}  opts.watch       Re-bundle on file changes (default: false)
 * @param {string}   opts.mode        'development' | 'production' (default: 'development')
 * @returns {Promise<{ ok: boolean, outfile: string, errors: [] }>}
 */
export function bundle(opts?: {
    entry: string;
    projectDir: string;
    outfile: string;
    minify: boolean;
    sourcemap: boolean;
    watch: boolean;
    mode: string;
}): Promise<{
    ok: boolean;
    outfile: string;
    errors: [];
}>;
