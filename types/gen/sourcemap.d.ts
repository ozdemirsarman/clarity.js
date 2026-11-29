// Written by scripts/gen-types.mjs from src/sourcemap.js. Do not edit: edit the source and run the script.
/**
 * Process code that contains "//@ SM:N" marker lines.
 *
 * The codegen embeds these markers right before lines that trace to source line N.
 * This function:
 *   1. Strips all SM markers from the code
 *   2. Uses them to build a V3 source map (line-level precision)
 *   3. Optionally inlines the source map as a data URL
 *
 * Returns: { code, map } where map is the V3 source map object.
 */
export function processSourceMarkers(annotatedCode: any, options?: {}): {
    code: string;
    map: {
        version: number;
        file: any;
        sourceRoot: string;
        sources: any[];
        sourcesContent: any[];
        mappings: string;
    };
};
/**
 * Write a .map sidecar file for a given JS file.
 * Usage: writeMapFile('/path/to/out.js', map)
 */
export function buildMapComment(mapFilename: any): string;
