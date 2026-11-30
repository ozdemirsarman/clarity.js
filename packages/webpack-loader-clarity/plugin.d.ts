import type { Compiler } from 'webpack';
/** `import { Routes } from 'virtual:clarity-pages'` in a webpack build: the pages folder as a table of routes. */
declare class ClarityPages {
  constructor(options?: { pagesDir?: string; pagesRouterPath?: string });
  apply(compiler: Compiler): void;
}
export = ClarityPages;
