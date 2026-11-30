// Written by scripts/gen-types.mjs from src/gpu-check.js. Do not edit: edit the source and run the script.
/**
 * The command's arguments → options for gpuCheck(). Throws with a sentence when one is wrong.
 * @param {string[]} argv
 * @returns {GpuCheckOptions & { json?: boolean }}
 */
export function gpuCheckOptions(argv: string[]): GpuCheckOptions & {
    json?: boolean;
};
/**
 * A line of a shader as it was written → the file and the line it came from, when that is sure.
 * `sources` is what the dev server knows of the page's shaders: [{ file, parts: [[text, firstLine], …] }]
 * (a .glsl file is one part; a text marked with a glsl comment in a module is one part for every piece between ${ … }).
 * Sure means: the line lies inside a part that is in the shader word for word, exactly once, and no other part claims it.
 * @param {string} shader   @param {number} line   @param {Array<{ file: string, parts: Array<[string, number]> }>} sources
 * @returns {{ file: string, line: number } | null}
 */
export function shaderOrigin(shader: string, line: number, sources: Array<{
    file: string;
    parts: Array<[string, number]>;
}>): {
    file: string;
    line: number;
} | null;
/**
 * What the page's renderer reported → what a person needs: the backend, the stage, what the
 * compiler said, the place in the developer's file when that is sure and otherwise the line of
 * the text the GPU was given, said to be that; and a few lines around it.
 * @param {object} d   what the renderer reported   @param {Array<{ file: string, parts: Array<[string, number]> }>} [sources]
 * @returns {GpuCheckShaderError}
 */
export function describeShaderError(d: object, sources?: Array<{
    file: string;
    parts: Array<[string, number]>;
}>): GpuCheckShaderError;
/**
 * Draw the scene at `url` with each backend, at the same moment, and compare the pictures.
 * @param {GpuCheckOptions} options   what the command takes, by the same names
 * @returns {Promise<GpuCheckReport>} the report (what --json prints and report.json holds); `exit` is the command's exit code
 */
export function gpuCheck(options?: GpuCheckOptions): Promise<GpuCheckReport>;
/**
 * The report, for a person: a few lines, one of them the verdict.
 * @param {GpuCheckReport} report
 * @param {{ color?: boolean, cwd?: string }} [options]   color: with terminal colours; cwd: files are named from here
 * @returns {string}
 */
export function formatGpuCheck(report: GpuCheckReport, { color, cwd }?: {
    color?: boolean;
    cwd?: string;
}): string;
/**
 * @typedef {object} GpuCheckOptions
 * @property {string} url                       the page: what `npm run dev` (or any server) serves
 * @property {string} [scene]                   which scene, when the page has several: its name, or a CSS selector
 * @property {number} [frame]                   the picture after this many steps (default 0; with a tape: all of it)
 * @property {string | object} [replay]         a tape: the file it is saved in, or the tape itself
 * @property {number} [dt]                      the length of a step when there is no tape (default 1/60)
 * @property {number} [warmup]                  pictures drawn before the first step, with time standing still (default 3)
 * @property {number} [seed]                    the seed of the run (default 1; 0 leaves Math.random alone)
 * @property {string} [quality]                 a level for the scene's quality dial
 * @property {{ width: number, height: number }} [viewport]   the page's size in CSS pixels (default 1280 × 720)
 * @property {number} [dpr]                     real pixels for each of them (default 1)
 * @property {number} [threshold]               how far a colour channel (0 … 255) may be off before a pixel counts as different (default 8)
 * @property {number} [tolerance]               the share of pixels (0 … 1) that may be different (default 0.002)
 * @property {Array<'webgl2' | 'webgpu'>} [backends]   default both; one: draw and look for refused shaders, compare nothing
 * @property {string} [out]                     a folder for webgl2.png, webgpu.png, diff.png and report.json
 * @property {number} [timeout]                 seconds the page may take to be ready (default 30)
 * @property {string} [browser]                 the Chrome, Chromium or Edge to use
 * @property {boolean} [software]               draw on the CPU: a machine with no GPU
 * @property {boolean} [headed]                 show the browser's window
 * @property {string[]} [browserArgs]           more flags for the browser
 * @property {(text: string) => void} [onProgress]   told when many steps will take a while
 *
 * @typedef {object} GpuCheckShaderError        a shader or a pipeline the GPU refused
 * @property {'webgl2' | 'webgpu'} backend
 * @property {'vertex' | 'fragment' | 'compute' | 'link' | 'pipeline'} stage
 * @property {'compile' | 'translate' | 'link' | 'pipeline'} phase
 * @property {string} material                  the material, by its name or by the meshes it is on
 * @property {string[]} meshes
 * @property {string} message                   what the compiler said
 * @property {string | null} file               the developer's file, when the place is sure
 * @property {number | null} line               the line of it
 * @property {boolean} statement                the line is where the statement begins (the GPU spoke of the WGSL made from it)
 * @property {{ language: 'GLSL' | 'WGSL', line: number, what: string } | null} generated   when no file is known: the line of the text the GPU got, said to be that
 * @property {Array<{ line: number, text: string, here: boolean }>} excerpt
 *
 * @typedef {object} GpuCheckRun                one backend's turn
 * @property {'webgl2' | 'webgpu'} requested    the backend that was asked for
 * @property {'webgl2' | 'webgpu' | null} actual   the backend the scene drew with
 * @property {'pass' | 'shader-error' | 'unavailable' | 'fallback' | 'scene' | 'not-ready' | 'replay' | 'error'} status
 * @property {string} message
 * @property {string} device                    the GPU as the browser names it
 * @property {{ width: number, height: number } | null} size   the picture's size in real pixels
 * @property {string | null} picture            the file it was written to (with `out`)
 * @property {GpuCheckShaderError[]} diagnostics
 * @property {string[]} notes
 * @property {string[]} console                 errors the page logged
 *
 * @typedef {object} GpuCheckReport             what --json prints and report.json holds
 * @property {string} clarity                   the version of Clarity that ran the check
 * @property {string} url
 * @property {'pass' | 'different' | 'shader-error' | 'unavailable' | 'fallback' | 'scene' | 'not-ready' | 'replay' | 'error'} result
 * @property {number} exit                      the command's exit code: 0 … 8, in that order
 * @property {string} message                   the verdict, in a sentence
 * @property {{ name: string, label: string, of: number } | null} scene   the scene that was looked at, and how many the page has
 * @property {{ index: number, source: string, seconds: number, dt: number | null } | null} frame
 * @property {{ width: number, height: number, dpr: number }} viewport
 * @property {string | null} quality
 * @property {number} seed
 * @property {number} warmup
 * @property {number} threshold
 * @property {number} tolerance
 * @property {{ file: string | null, kind: 'page' | 'sim', frames: number, seed: number | string | null } | null} replay
 * @property {GpuCheckRun[]} backends
 * @property {{ pass: boolean, pixels: number, different: number, ratio: number, max: number, sizes: string[] } | null} compare
 *           different: pixels off by more than `threshold` (−1: the sizes differ); ratio: their share; max: the largest difference in any channel
 * @property {{ dir: string, report: string, webgl2?: string, webgpu?: string, diff?: string } | null} files
 * @property {{ path: string, version: string, software: boolean } | null} browser
 * @property {number} seconds                   how long the check took
 */
export const GPU_CHECK_EXIT: {
    pass: number;
    different: number;
    'shader-error': number;
    unavailable: number;
    fallback: number;
    scene: number;
    'not-ready': number;
    replay: number;
    error: number;
};
export const GPU_CHECK_USAGE: "Usage: clarity gpu-check <url> [options]\n\n  The scene on that page, drawn with WebGL2 and with WebGPU at the same moment, and the two pictures compared.\n\n  --scene <name>        which scene, when the page has several: <Scene name=\"\u2026\">, or a CSS selector\n  --frame <n>           the picture after n steps of the clock (default 0: as the scene starts);\n                        with --replay: after the first n frames of the tape (default: all of it)\n  --replay <tape.json>  a recording to play first: from recordPage() or recordSim()\n  --dt <seconds>        the length of a step when there is no tape (default 1/60)\n  --warmup <n>          pictures drawn before the first step, with time standing still (default 3)\n  --seed <n>            the seed of the run: given to the page's setup(), and Math.random() starts from it (default 1; 0 leaves Math.random alone)\n  --quality <level>     set the scene's quality dial to this level (default: where the page put it; it never steps by itself during a check)\n  --viewport <WxH>      the size of the page in CSS pixels (default 1280x720)\n  --dpr <n>             real pixels for each of them (default 1)\n  --threshold <0-255>   how far a colour channel may be off before a pixel counts as different (default 8)\n  --tolerance <0-1>     the share of pixels that may be different (default 0.002: 0.2 %)\n  --backends <list>     webgl2,webgpu (default), or one of them: draw, look for refused shaders, compare nothing\n  --out <dir>           write webgl2.png, webgpu.png, diff.png and report.json there\n  --json                print the report as JSON and nothing else\n  --timeout <seconds>   how long the page may take to be ready (default 30)\n  --browser <path>      the Chrome, Chromium or Edge to use (default: the one installed; or CLARITY_CHROME)\n  --software            draw on the CPU: for a machine with no GPU (a CI runner)\n  --headed              show the browser's window\n\n  Exit code: 0 pass \u00B7 1 different \u00B7 2 shader-error \u00B7 3 unavailable \u00B7 4 fallback \u00B7 5 scene \u00B7 6 not-ready \u00B7 7 replay \u00B7 8 error";
export type GpuCheckOptions = {
    /**
     * the page: what `npm run dev` (or any server) serves
     */
    url: string;
    /**
     * which scene, when the page has several: its name, or a CSS selector
     */
    scene?: string;
    /**
     * the picture after this many steps (default 0; with a tape: all of it)
     */
    frame?: number;
    /**
     * a tape: the file it is saved in, or the tape itself
     */
    replay?: string | object;
    /**
     * the length of a step when there is no tape (default 1/60)
     */
    dt?: number;
    /**
     * pictures drawn before the first step, with time standing still (default 3)
     */
    warmup?: number;
    /**
     * the seed of the run (default 1; 0 leaves Math.random alone)
     */
    seed?: number;
    /**
     * a level for the scene's quality dial
     */
    quality?: string;
    /**
     * the page's size in CSS pixels (default 1280 × 720)
     */
    viewport?: {
        width: number;
        height: number;
    };
    /**
     * real pixels for each of them (default 1)
     */
    dpr?: number;
    /**
     * how far a colour channel (0 … 255) may be off before a pixel counts as different (default 8)
     */
    threshold?: number;
    /**
     * the share of pixels (0 … 1) that may be different (default 0.002)
     */
    tolerance?: number;
    /**
     * default both; one: draw and look for refused shaders, compare nothing
     */
    backends?: Array<"webgl2" | "webgpu">;
    /**
     * a folder for webgl2.png, webgpu.png, diff.png and report.json
     */
    out?: string;
    /**
     * seconds the page may take to be ready (default 30)
     */
    timeout?: number;
    /**
     * the Chrome, Chromium or Edge to use
     */
    browser?: string;
    /**
     * draw on the CPU: a machine with no GPU
     */
    software?: boolean;
    /**
     * show the browser's window
     */
    headed?: boolean;
    /**
     * more flags for the browser
     */
    browserArgs?: string[];
    /**
     * told when many steps will take a while
     */
    onProgress?: (text: string) => void;
};
/**
 * a shader or a pipeline the GPU refused
 */
export type GpuCheckShaderError = {
    backend: "webgl2" | "webgpu";
    stage: "vertex" | "fragment" | "compute" | "link" | "pipeline";
    phase: "compile" | "translate" | "link" | "pipeline";
    /**
     * the material, by its name or by the meshes it is on
     */
    material: string;
    meshes: string[];
    /**
     * what the compiler said
     */
    message: string;
    /**
     * the developer's file, when the place is sure
     */
    file: string | null;
    /**
     * the line of it
     */
    line: number | null;
    /**
     * the line is where the statement begins (the GPU spoke of the WGSL made from it)
     */
    statement: boolean;
    /**
     * when no file is known: the line of the text the GPU got, said to be that
     */
    generated: {
        language: "GLSL" | "WGSL";
        line: number;
        what: string;
    } | null;
    excerpt: Array<{
        line: number;
        text: string;
        here: boolean;
    }>;
};
/**
 * one backend's turn
 */
export type GpuCheckRun = {
    /**
     * the backend that was asked for
     */
    requested: "webgl2" | "webgpu";
    /**
     * the backend the scene drew with
     */
    actual: "webgl2" | "webgpu" | null;
    status: "pass" | "shader-error" | "unavailable" | "fallback" | "scene" | "not-ready" | "replay" | "error";
    message: string;
    /**
     * the GPU as the browser names it
     */
    device: string;
    /**
     * the picture's size in real pixels
     */
    size: {
        width: number;
        height: number;
    } | null;
    /**
     * the file it was written to (with `out`)
     */
    picture: string | null;
    diagnostics: GpuCheckShaderError[];
    notes: string[];
    /**
     * errors the page logged
     */
    console: string[];
};
/**
 * what --json prints and report.json holds
 */
export type GpuCheckReport = {
    /**
     * the version of Clarity that ran the check
     */
    clarity: string;
    url: string;
    result: "pass" | "different" | "shader-error" | "unavailable" | "fallback" | "scene" | "not-ready" | "replay" | "error";
    /**
     * the command's exit code: 0 … 8, in that order
     */
    exit: number;
    /**
     * the verdict, in a sentence
     */
    message: string;
    /**
     * the scene that was looked at, and how many the page has
     */
    scene: {
        name: string;
        label: string;
        of: number;
    } | null;
    frame: {
        index: number;
        source: string;
        seconds: number;
        dt: number | null;
    } | null;
    viewport: {
        width: number;
        height: number;
        dpr: number;
    };
    quality: string | null;
    seed: number;
    warmup: number;
    threshold: number;
    tolerance: number;
    replay: {
        file: string | null;
        kind: "page" | "sim";
        frames: number;
        seed: number | string | null;
    } | null;
    backends: GpuCheckRun[];
    /**
     *          different: pixels off by more than `threshold` (−1: the sizes differ); ratio: their share; max: the largest difference in any channel
     */
    compare: {
        pass: boolean;
        pixels: number;
        different: number;
        ratio: number;
        max: number;
        sizes: string[];
    } | null;
    files: {
        dir: string;
        report: string;
        webgl2?: string;
        webgpu?: string;
        diff?: string;
    } | null;
    browser: {
        path: string;
        version: string;
        software: boolean;
    } | null;
    /**
     * how long the check took
     */
    seconds: number;
};
