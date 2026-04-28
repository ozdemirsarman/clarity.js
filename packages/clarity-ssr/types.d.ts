/**
 * @clarity-js/ssr — TypeScript declarations
 */

// ─── Core ─────────────────────────────────────────────────────────────────────

export interface RenderPageOptions {
  component: (props?: Record<string, unknown>) => unknown;
  props?: Record<string, unknown>;
  ctx?: Record<string, unknown>;
  title?: string;
  lang?: string;
  clientScript?: string | null;
  styles?: string | null;
  head?: string;
  bodyAttrs?: string;
}

export declare function renderPage(options: RenderPageOptions): Promise<string>;

export interface Renderer {
  render(overrides?: Partial<RenderPageOptions>): Promise<string>;
}
export declare function createRenderer(defaults?: Partial<RenderPageOptions>): Renderer;

// ─── Express ──────────────────────────────────────────────────────────────────

export interface ExpressMiddlewareOptions extends Partial<RenderPageOptions> {
  component: (props?: Record<string, unknown>) => unknown;
  getContext?: (req: unknown, res: unknown) => unknown | Promise<unknown>;
  getProps?: (req: unknown, res: unknown) => Record<string, unknown> | Promise<Record<string, unknown>>;
  getTitle?: (req: unknown, res: unknown) => string | Promise<string>;
  onError?: (err: Error, req: unknown, res: unknown, next: Function) => void;
}

export declare function createExpressMiddleware(options: ExpressMiddlewareOptions): Function;
export declare function createFileRouter(options: { pagesDir: string; defaults?: Partial<RenderPageOptions> }): Promise<unknown>;

// ─── Fastify ──────────────────────────────────────────────────────────────────

export interface FastifyPluginOptions extends Partial<RenderPageOptions> {
  component: (props?: Record<string, unknown>) => unknown;
  routes?: string[] | '*';
  getContext?: (request: unknown) => unknown | Promise<unknown>;
  getProps?: (request: unknown) => Record<string, unknown> | Promise<Record<string, unknown>>;
  getTitle?: (request: unknown) => string | Promise<string>;
}

export declare function createFastifyPlugin(fastify: unknown, options: FastifyPluginOptions): Promise<void>;

// ─── File Router ──────────────────────────────────────────────────────────────

export interface RouteRecord {
  path: string;
  file: string;
  component: (props?: Record<string, unknown>) => unknown;
  meta: Record<string, unknown>;
}

export declare class FileRouter {
  pagesDir: string;
  routes: RouteRecord[];
  constructor(pagesDir: string);
  scan(): Promise<void>;
  match(urlPath: string): { route: RouteRecord; params: Record<string, string> } | null;
}

// ─── SSG ──────────────────────────────────────────────────────────────────────

export interface RouteEntry {
  path: string;
  component: (props?: Record<string, unknown>) => unknown;
  title?: string;
  props?: Record<string, unknown>;
  ctx?: Record<string, unknown>;
}

export interface GenerateResult {
  generated: string[];
  failed: string[];
  duration: number;
}

export interface GenerateOptions {
  routes: RouteEntry[];
  outDir: string;
  clientScript?: string | null;
  styles?: string | null;
  lang?: string;
  head?: string;
  onProgress?: (info: { done: number; total: number; path: string; file: string }) => void;
  onError?: (info: { err: Error; route: RouteEntry }) => void;
}

export declare function generateStaticSite(options: GenerateOptions): Promise<GenerateResult>;
export declare function generateSitemap(options: {
  routes: RouteEntry[];
  baseUrl: string;
  outDir?: string | null;
}): Promise<string>;
