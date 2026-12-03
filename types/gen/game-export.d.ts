// Written by scripts/gen-types.mjs from src/game-export.js. Do not edit: edit the source and run the script.
export function crc32(buf: any): number;
/** A zip of { name: Buffer } (deflated; paths with forward slashes). */
export function zip(files: any): any;
/** Read a zip back: { name: Buffer } (stored and deflated entries). */
export function unzip(buf: any): {};
/** A PNG of width × height from a function (x, y) → [r, g, b, a]. */
export function png(width: any, height: any, pixel: any): any;
/** The game's icon: a rounded tile of its palette with three marks, as a PNG of `size`. */
export function gameIcon(game: any, size?: number, look?: any): any;
/** Build the game's folder once: → { dir (a temporary folder with index.html and its files), by } */
export function buildGame(root: any, { log }?: {
    log?: () => void;
}): Promise<{
    dir: any;
    by: string;
}>;
/** One file: every script and style of the page put inside it, its pictures as data. */
export function inline(files: any): any;
/**
 * Export a game folder for a target. → { target, out, files: [{ name, bytes }], by }
 * @param {{ dir?: string, target: string, out?: string, look?: object, log?: (s: string) => void }} options
 */
export function exportGame({ dir, target, out, look, log }?: {
    dir?: string;
    target: string;
    out?: string;
    look?: object;
    log?: (s: string) => void;
}): Promise<{
    target: string;
    out: any;
    by: string;
    files: {
        name: string;
        bytes: any;
    }[];
}>;
export const TARGETS: string[];
