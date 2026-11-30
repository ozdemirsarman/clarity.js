export interface ClarityLoaderOptions {
  /** 'inject' (default): each component adds its own `<style>`. 'import': through your `.css` rules. false: no CSS. */
  css?: 'inject' | 'import' | false;
  /** Also emit a `.d.ts` for every component. */
  types?: boolean;
  sourceMap?: boolean;
  runtimePath?: string;
  routerPath?: string;
}
declare function clarityLoader(this: unknown, source: string): void;
export default clarityLoader;
