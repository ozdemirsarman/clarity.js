import type { Plugin } from 'rollup';

export interface ClarityRollupOptions {
  /** 'inject' (default): each component adds its own `<style>`. 'extract': one CSS file. false: no CSS. */
  css?: 'inject' | 'extract' | false;
  /** The file for `css: 'extract'`, inside the output folder. Default 'clarity.css'. */
  cssFileName?: string;
  sourceMap?: boolean;
  /** Also write a `.d.ts` for every component. */
  types?: boolean;
  /** Read components as TypeScript with this `typescript` module, or `false` for JavaScript. Default: the project decides (a tsconfig.json, and `typescript` installed). */
  typescript?: object | false;
  /** `.glsl`, `.vert` and `.frag` files import as strings. Default true. */
  shaders?: boolean;
  /** Make `virtual:clarity-pages` from the pages folder. */
  scanPages?: boolean;
  pagesDir?: string;
  root?: string;
  /** Find `@ozsarman/clarityjs/…` imports without a resolve plugin. Default true. */
  resolve?: boolean;
  include?: RegExp;
  runtimePath?: string;
  routerPath?: string;
  pagesRouterPath?: string;
}

export default function clarity(options?: ClarityRollupOptions): Plugin;
