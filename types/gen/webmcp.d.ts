// Written by scripts/gen-types.mjs from src/webmcp.js. Do not edit: edit the source and run the script.
/** The page's model context, where there is one: the standard's current place, then the earlier drafts'. */
export function modelContext(): any;
/** Whether this page asked to be left out. */
export function webmcpRefused(): boolean;
/**
 * The tools for the components on the page now, as WebMCP takes them. Pure: no browser needed (a test, or
 * another bridge, can use it).
 * @param {{ describe?: Record<string, string>, consequential?: string[], prefix?: string }} [options]
 *   describe: 'Component.action' → what it does (instead of the comment above it);
 *   consequential: 'Component.action' that change something the person would want to approve (a payment, a send);
 *   prefix: put before every tool name ('shop' → shop_cart_add_item).
 * @returns {{ name: string, description: string, inputSchema: object, annotations: object, execute: Function, component: string, action: string | null }[]}
 */
export function webmcpTools({ describe, consequential, prefix }?: {
    describe?: Record<string, string>;
    consequential?: string[];
    prefix?: string;
}): {
    name: string;
    description: string;
    inputSchema: object;
    annotations: object;
    execute: Function;
    component: string;
    action: string | null;
}[];
/** connectWebMCP(), unless the page asked to be left out (what the Vite plugin's line in index.html calls). */
export function autoWebMCP(options: any): any;
/**
 * Register the page's tools with the browser and keep them in step with the components that are on it.
 * → { supported, tools(): string[], refresh(), stop() }. Without WebMCP in this browser it does nothing.
 */
export function connectWebMCP(options?: {}): any;
