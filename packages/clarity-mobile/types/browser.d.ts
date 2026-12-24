import type { MobileProvider } from './index.js';
/** The provider for a web page: the browser's own APIs. `env`: the window to use (default globalThis). */
export declare function browser(env?: unknown): MobileProvider;
