// Written by scripts/gen-types.mjs from src/analyze.js. Do not edit: edit the source and run the script.
/**
 * Analyse a Vite/Rollup dist directory.
 *
 * @param {object} opts
 * @param {string}  opts.distDir  - Path to the dist folder (default: 'dist')
 * @param {string}  [opts.outDir] - Where to write the HTML report (default: distDir)
 * @param {string}  [opts.outFile]- Report filename (default: 'clarity-analyze.html')
 * @param {boolean} [opts.open]   - Open in browser after generation (default: false)
 * @param {boolean} [opts.json]   - Also write a .json report
 * @param {boolean} [opts.verbose]
 * @returns {Promise<BundleReport>}
 */
export function analyzeBundle({ distDir, outDir, outFile, open, json, verbose, }?: {
    distDir: string;
    outDir?: string;
    outFile?: string;
    open?: boolean;
    json?: boolean;
    verbose?: boolean;
}): Promise<BundleReport>;
export type BundleReport = {
    total: number;
    files: FileEntry[];
    tree: object;
    chunks: ChunkGroup[];
};
/**
 * One file of a bundle: its path and what it weighs.
 */
export type FileEntry = Record<string, any>;
/**
 * The files that travel together.
 */
export type ChunkGroup = Record<string, any>;
