// Written by scripts/gen-types.mjs from src/golden.js. Do not edit: edit the source and run the script.
/**
 * Compare two frames.
 * @returns {{ pass: boolean, different: number, ratio: number, max: number, message: string, diff?: object }}
 *   different: pixels off by more than `threshold`; max: the largest difference in any channel;
 *   diff (when asked for): a frame that shows them, red on a faded copy of the first.
 */
export function compareFrames(a: any, b: any, { threshold, tolerance, diff }?: {
    threshold?: number;
    tolerance?: number;
    diff?: boolean;
}): {
    pass: boolean;
    different: number;
    ratio: number;
    max: number;
    message: string;
    diff?: object;
};
/** A frame → the bytes of a PNG file (Node). */
export function encodePNG(frame: any): Promise<any>;
/** The bytes of a PNG file → a frame (Node). Reads 8-bit RGB and RGBA that are not interlaced: what encodePNG and most tools write. */
export function decodePNG(file: any): Promise<{
    width: number;
    height: number;
    data: Uint8Array<ArrayBuffer>;
}>;
/**
 * Compare a frame with the picture kept in `file` (Node).
 * No file yet, or `update` (CLARITY_UPDATE_GOLDEN=1): the frame is written there and it passes.
 * When they differ, `file` minus .png, plus .actual.png and .diff.png, are written beside it.
 * @returns {Promise<{ pass, created?, different, ratio, max, message, actual?, diff? }>}
 */
export function matchGolden(file: any, frame: any, { threshold, tolerance, update }?: {
    threshold?: number;
    tolerance?: number;
    update?: any;
}): Promise<{
    pass: any;
    created?: any;
    different: any;
    ratio: any;
    max: any;
    message: any;
    actual?: any;
    diff?: any;
}>;
