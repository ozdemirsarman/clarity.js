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
 * What the 3D tab shows, as data: for every scene on the page, how it is drawn, whether it is
 * at rest, why its last picture was drawn, and who asked for pictures in the last second.
 * @internal
 */
export function _devScenes(now?: number): {
    index: number;
    label: any;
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
 * @returns {{ dispose: () => void }}
 */
export function initDevtools({ open, position, container }?: {
    open?: boolean;
    position?: string;
    container?: HTMLElement;
}): {
    dispose: () => void;
};
