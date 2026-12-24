// Written by scripts/gen-types.mjs from src/vite-plugin.js. Do not edit: edit the source and run the script.
/**
 * @param {object} opts
 * @param {string}  opts.runtimePath   — what the compiled JS imports from (default: '@ozsarman/clarityjs/runtime')
 * @param {string}  opts.routerPath    — what the compiled JS imports router from (default: '@ozsarman/clarityjs/router')
 * @param {boolean} opts.sourceMap     — emit source maps (default: follows Vite mode)
 * @param {boolean} opts.types         — emit .d.ts on build (default: false)
 * @param {object|false} opts.typescript — read components as TypeScript with this `typescript` module, or `false` for JavaScript
 *                                       (default: by the project — TypeScript where there is a tsconfig.json and `typescript` is installed)
 * @param {boolean} opts.hmr           — enable stateful HMR (default: true)
 * @param {boolean} opts.shaders       — import .glsl/.vert/.frag files as text, and in dev swap an edited shader
 *                                       into the running scene without reloading it (default: true)
 * @param {string}  opts.glHotPath     — where the dev-only shader swapper lives (default: '@clarity-js/gl/hot')
 * @param {boolean} opts.verbose       — log compile times (default: false)
 * @param {boolean} opts.codeSplitting — split pages/ into separate route chunks (default: false)
 * @param {string}  opts.pagesDir      — relative path to pages directory (default: 'pages')
 * @param {boolean} opts.partNames     — an export build: every element of a component carries its part name, its place in
 *                                       the markup (data-part="as/foot/console/drive"), for tools that carry the page to
 *                                       another engine (src/part-names.js). Off by default: an ordinary build is unchanged
 * @param {boolean} opts.webmcp        — where the browser has WebMCP, offer the page's AI contracts to its agent as
 *                                       tools (default: true). A few bytes in index.html; the bridge is a chunk of
 *                                       its own, fetched only by such a browser (1.11)
 */
export default function clarityPlugin(opts?: {
    runtimePath: string;
    routerPath: string;
    sourceMap: boolean;
    types: boolean;
    typescript: object | false;
    hmr: boolean;
    shaders: boolean;
    glHotPath: string;
    verbose: boolean;
    codeSplitting: boolean;
    pagesDir: string;
    partNames: boolean;
    webmcp: boolean;
}): {
    name: string;
    enforce: string;
    config(config: any, { command }: {
        command: any;
    }): void;
    transformIndexHtml: {
        order: string;
        handler(): {
            tag: string;
            attrs: {
                type: string;
            };
            injectTo: string;
            children: string;
        }[];
    };
    configResolved(config: any): void;
    configureServer(server: any): void;
    resolveId(id: any): any;
    load(id: any): any;
    transform(rawSource: any, id: any, transformOptions: any): {
        code: any;
        map: any;
    } | Promise<{
        code: any;
        map: any;
    }>;
    generateBundle(options: any, bundle: any): void;
};
