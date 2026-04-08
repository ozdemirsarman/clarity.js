/**
 * Clarity.js Source Map Generator
 *
 * Produces V3 source maps that map generated JS lines back to .clarity source.
 * The codegen embeds "//@ SM:N" marker comments at key points.
 * This module strips those markers and builds the final source map.
 *
 * V3 source map format: https://docs.google.com/document/d/1U1RGAehQwRypUTovF1KRlpiOFze0b-_2gc6fAH0KY0k/
 *
 * Author: Claude (Anthropic)
 */

// ─── VLQ Encoding ─────────────────────────────────────────────────────────────
// Base64 alphabet
const B64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

/**
 * Encode a single signed integer as VLQ.
 * Each digit is 5 bits; the high bit is a "continue" flag.
 * The lowest bit of the first digit encodes the sign.
 */
function vlqEncode(n) {
  // Convert to sign-magnitude VLQ format
  let vlq = n < 0 ? ((-n) << 1) | 1 : (n << 1);
  let out = '';
  do {
    let digit = vlq & 0x1F;          // take 5 bits
    vlq >>>= 5;
    if (vlq > 0) digit |= 0x20;      // set continuation bit
    out += B64[digit];
  } while (vlq > 0);
  return out;
}

/**
 * Encode an array of segments (one generated line's mappings).
 * Each segment is [genCol, srcFileIdx, srcLine, srcCol] (all 0-indexed, relative).
 */
function encodeSegments(segments) {
  let out = '';
  let prevGenCol = 0, prevSrcFile = 0, prevSrcLine = 0, prevSrcCol = 0;

  for (const [genCol, srcFile, srcLine, srcCol] of segments) {
    out += vlqEncode(genCol - prevGenCol);
    out += vlqEncode(srcFile - prevSrcFile);
    out += vlqEncode(srcLine - prevSrcLine);
    out += vlqEncode(srcCol - prevSrcCol);
    prevGenCol = genCol;
    prevSrcFile = srcFile;
    prevSrcLine = srcLine;
    prevSrcCol = srcCol;
  }
  return out;
}

// ─── Source Map Builder ───────────────────────────────────────────────────────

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
export function processSourceMarkers(annotatedCode, options = {}) {
  const {
    filename     = '<anonymous>',  // output .js filename
    sourceFile   = '<source>',     // input .clarity filename
    sourceContent = '',            // input source text (for sourcesContent)
    inline       = true,           // embed map as data URL at bottom of code
  } = options;

  const MARKER_RE = /^\s*\/\/@ SM:(\d+)\s*$/;  // allow indented markers
  const inputLines  = annotatedCode.split('\n');
  const cleanLines  = [];   // output lines (markers removed)
  const lineMappings = [];  // cleanLine index → source line (1-indexed), -1 = no mapping

  let currentSrcLine = -1;  // last seen SM marker value

  for (const line of inputLines) {
    const m = line.match(MARKER_RE);
    if (m) {
      currentSrcLine = parseInt(m[1], 10);
      // Don't emit marker line to output
    } else {
      cleanLines.push(line);
      lineMappings.push(currentSrcLine);
    }
  }

  // ── Build V3 mappings string ────────────────────────────────────────────────
  // For each output line, emit one segment (column 0 mapped to source line).
  // Lines with no mapping emit an empty group.
  const mappingGroups = lineMappings.map((srcLine) => {
    if (srcLine < 0) return '';
    // Segment: [genCol=0, srcFile=0, srcLine (0-indexed), srcCol=0]
    return encodeSegments([[0, 0, srcLine - 1, 0]]);
  });

  const map = {
    version: 3,
    file: filename,
    sourceRoot: '',
    sources: [sourceFile],
    sourcesContent: [sourceContent],
    mappings: mappingGroups.join(';'),
  };

  const cleanCode = cleanLines.join('\n');

  if (inline) {
    const b64 = Buffer.from(JSON.stringify(map)).toString('base64');
    const annotated = cleanCode + `\n//# sourceMappingURL=data:application/json;base64,${b64}`;
    return { code: annotated, map };
  }

  return { code: cleanCode, map };
}

/**
 * Write a .map sidecar file for a given JS file.
 * Usage: writeMapFile('/path/to/out.js', map)
 */
export function buildMapComment(mapFilename) {
  return `//# sourceMappingURL=${mapFilename}`;
}
