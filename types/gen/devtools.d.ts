// Written by scripts/gen-types.mjs from src/devtools.js. Do not edit: edit the source and run the script.
export function _devRegisterComponent(name: any, element: any): number;
export function _devUnregisterComponent(id: any): void;
export function _devRegisterSignal(label: any, sig: any): number;
/**
 * Called by runtime when a signal is updated externally (without effect tracking).
 * Optional — enriches update frequency counts shown in the Perf tab.
 */
export function _devRecordSignalUpdate(signalId: any): void;
/**
 * Record a component render.
 *
 * @param {number} componentId
 * @param {number} [durationMs] - render duration from performance.now() delta (optional)
 */
export function _devRecordRender(componentId: number, durationMs?: number): void;
/**
 * Convenience helpers for wrapping a render call with performance timing.
 * Usage in runtime.js:
 *   const t0 = _devRenderStart();
 *   // ...render...
 *   _devRenderEnd(componentId, t0);
 */
export function _devRenderStart(): number;
export function _devRenderEnd(componentId: any, t0: any): void;
/**
 * Clear all performance timing data (does not reset render counts).
 */
export function _devClearPerfData(): void;
/**
 * The same held moment drawn with a part and without it: two small pictures, and how much of the
 * picture the part changes. The moment stays held afterwards (the pictures are of it).
 * @internal
 */
export function _devCompare(index: any, id: any): any;
/**
 * Time what a part costs: the scene's own measure(), with the panel told as it goes.
 * @internal
 * @returns {Promise<object|null>} the result (null when it was cancelled or the scene went)
 */
export function _devMeasure(index: any, id: any, options?: {}): Promise<object | null>;
/** What the 3D tab's controls do, by scene (1 is the first): for the panel's buttons, and for tests. @internal */
export function _devSceneTools(index: any): {
    readonly ready: boolean;
    set: (id: any, on: any) => any;
    clear: () => any;
    hold: () => any;
    release: () => any;
    compare: (id: any) => any;
    measure: (id: any, options: any) => Promise<any>;
    cancel: () => void;
};
/**
 * A measurement, for a person: a row for each clock (with the part, without it, the difference
 * and whether that is outside the noise), where the numbers come from, and one sentence that
 * claims no more than they show.
 * @internal
 */
export function _describeMeasurement(r: any): {
    rows: any[];
    verdict: string;
    where: string;
    lost: string;
};
/**
 * A measurement as lines of text: what the tab shows, for a terminal, a test's log or a note.
 * @internal
 */
export function _formatMeasurement(r: any): string;
/**
 * What the 3D tab shows, as data: for every scene on the page, how it is drawn, whether it is
 * at rest, why its last picture was drawn, and who asked for pictures in the last second.
 * @internal
 */
export function _devScenes(now?: number): {
    index: number;
    name: any;
    label: any;
    tools: string;
    parts: any;
    held: any;
    shared: number;
    measuring: boolean;
    progress: any;
    compare: any;
    result: any;
    error: any;
    backend: any;
    width: any;
    height: any;
    renders: any;
    watching: boolean;
    perSecond: any;
    restFor: number;
    last: {
        frame: any;
        why: any[];
        calls: any;
        triangles: any;
        culled: any;
    };
    reasons: {
        why: any;
        frames: any;
    }[];
}[];
/**
 * Mount the devtools overlay into the current page.
 *
 * @param {object} [options]
 * @param {boolean} [options.open=false]      - Whether the panel starts visible
 * @param {string}  [options.position='br']   - Corner: 'tl'|'tr'|'bl'|'br'
 * @param {HTMLElement} [options.container]   - Mount target (default: document.body)
 * @param {(scene: object) => Promise<object | null>} [options.inspect] - `inspectScene` from @clarity-js/gl, for a page that is a build: the 3D tab's switches for effects and lights. On a dev server the tab finds them itself.
 * @param {string} [options.events='/_clarity/events'] - where the event line lives: the Events tab reads its log live from there (the line needs `devtools: true`)
 * @returns {{ dispose: () => void }}
 */
export function initDevtools({ open, position, container, inspect, events }?: {
    open?: boolean;
    position?: string;
    container?: HTMLElement;
    inspect?: (scene: object) => Promise<object | null>;
}): {
    dispose: () => void;
};
