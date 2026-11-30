// Written by scripts/gen-types.mjs from src/ts-shadow.js. Do not edit: edit the source and run the script.
/**
 * @typedef {object} Shadow
 * @property {string} code         the stand-in: TypeScript
 * @property {object} ast          the component file's tree
 * @property {(start: number, length?: number) => { start: number, end: number } | null} sourceAt
 *   where a place in the stand-in is in the `.clarity` text; null when it is in text made up here
 */
/**
 * The stand-in for a `.clarity` file.
 *
 * @param {string} source
 * @param {{ typescript: object }} options   `typescript`: the module (the file is read as TypeScript)
 * @returns {Shadow}
 * @throws the parser's error when the file does not parse
 */
export function shadowOf(source: string, options?: {
    typescript: object;
}): Shadow;
/** What TypeScript says about a stand-in that is about the stand-in, not the component: unused names. */
export const NOT_ABOUT_THE_COMPONENT: Set<number>;
export type Shadow = {
    /**
     * the stand-in: TypeScript
     */
    code: string;
    /**
     * the component file's tree
     */
    ast: object;
    /**
     *   where a place in the stand-in is in the `.clarity` text; null when it is in text made up here
     */
    sourceAt: (start: number, length?: number) => {
        start: number;
        end: number;
    } | null;
};
