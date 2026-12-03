// Written by scripts/gen-types.mjs from src/game-cli.js. Do not edit: edit the source and run the script.
/** Clarity's own module hooks (one runtime: @ozsarman/clarityjs is this package), registered once per process. */
export function ensureHooks(): void;
/**
 * The engine's node entry and its main entry, for a project folder.
 * @param {string} [root]
 * @returns {Promise<{ node: any, engine: any, from: string }>}
 */
export function loadEngine(root?: string): Promise<{
    node: any;
    engine: any;
    from: string;
}>;
/** A folder or file the agent names, kept inside the project. */
export function inside(root: any, given?: string): any;
/** The kits, as lines. */
export function formatKits(kits: any): string;
/** game.json's mistakes, as lines. */
export function formatValidation(v: any, file?: string): string;
/** Validate a game folder, a game.json file, or the text of one. */
export function validateGameAt({ root, dir, file, text }?: {
    root?: any;
}): Promise<any>;
/** `clarity game …`: returns the exit code. */
export function gameCommand(args: any, { log, err }?: {
    log?: (...data: any[]) => void;
    err?: (...data: any[]) => void;
}): Promise<0 | 1>;
/** Export a game folder (game-export.js) with its look's colours for the icons and the window. */
export function exportFolder({ root, dir, target, out }?: {
    root?: any;
    dir?: string;
}): Promise<{
    target: string;
    out: any;
    by: string;
    files: {
        name: string;
        bytes: any;
    }[];
}>;
export function formatExport(r: any, cwd?: any): string;
/** A game tool's call → { text, data, error } */
export function callGameTool(name: any, args?: {}, root?: any): Promise<{
    text: string;
    data: {
        kits: any;
    };
    error?: undefined;
} | {
    text: any;
    data: any;
    error: boolean;
} | {
    text: string;
    data: {
        out: any;
        target: string;
        by: string;
        files: {
            name: string;
            bytes: any;
        }[];
        kits?: undefined;
    };
    error?: undefined;
}>;
export const GAME_USAGE: "Usage:\n  clarity game kits [--json]                                  What each kit makes, its settings, example pitches\n  clarity game new \"<pitch>\" [--dir folder] [--kit k] [--goal g] [--style s] [--seeds 4] [--force] [--json]\n                                                              A game from one sentence, played by bots and fitted, written as a folder\n  clarity game play [folder] [--seeds 6] [--bots random,greedy,planner] [--json]\n                                                              Bots play every level: finish rate, time, deaths; the checks, with what to change\n  clarity game validate [folder|game.json] [--json]           game.json against its schema: each mistake with its line and what to write\n  clarity game export [folder] --target html|itch|web|pwa|desktop|capacitor|quest [--out dist/<target>] [--json]\n                                                              The game packed for where it goes: one HTML file, an itch.io zip, an installable page, a desktop or phone shell";
export const GAME_TOOLS: ({
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: string;
        properties: any;
        required: any[];
        additionalProperties: boolean;
    };
    annotations: {
        readOnlyHint: boolean;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: string;
        properties: any;
        required: any[];
        additionalProperties: boolean;
    };
    annotations?: undefined;
})[];
