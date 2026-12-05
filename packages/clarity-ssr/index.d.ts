export interface ServerContext {
  request: Request | null
  url: string
  path: string
  params: Record<string, string>
  query: Record<string, string>
  cookies: Record<string, string>
  locals: Record<string, any>
  platform: unknown
  response: { status: number; headers: Headers }
  setStatus(code: number): void
  setHeader(name: string, value: string): void
  appendHeader(name: string, value: string): void
}

export class ServerResponse extends Error {
  status: number
  location: string | null
  headers: Record<string, string>
  body: string | null
}
/** throw redirect('/login') */
export function redirect(location: string, status?: 301 | 302 | 303 | 307 | 308): ServerResponse
/** throw notFound() */
export function notFound(body?: string | null): ServerResponse
/** throw httpError(403, 'No entry') */
export function httpError(status: number, body?: string | null): ServerResponse

export interface DocumentOptions {
  title?: string
  titleTemplate?: string
  lang?: string
  dir?: 'ltr' | 'rtl'
  styles?: string
  stylesheets?: string | string[]
  clientScript?: string | string[]
  scripts?: string[]
  head?: string
  nonce?: string
  appId?: string
  bodyAttrs?: Record<string, string | boolean>
  htmlAttrs?: Record<string, string | boolean>
  /** 'json': the page's data as <script type="application/json" id="__CLARITY_DATA__"> — no inline script to run (1.14) */
  dataScript?: 'script' | 'json'
  /** a script the head loads with async (a prerendered shell loads /_clarity/fill.js) */
  fillScript?: string
  /** Your own document: gets the rendered parts (start = up to the static head, end = the rest). */
  document?: (parts: { html: string; state: object; head: { title: string; metas: string; links: string; scripts: string }; start: string; end: string; escapeHTML(s: string): string }) => string
}

export interface RenderOptions extends DocumentOptions {
  component: Function
  props?: Record<string, any>
  url?: string
  ctx?: Partial<ServerContext>
  /** Tags as useHead() takes them ({ title, meta, link }), set before the component's own. */
  headTags?: object
  idPrefix?: string
  /** partial prerendering: 'shell' draws each <defer> as its fallback, 'fill' draws its content (1.14) */
  ppr?: 'shell' | 'fill' | null
}

export function createContext(init?: { request?: Request; url?: string; params?: Record<string, string>; locals?: Record<string, any>; platform?: unknown }): ServerContext
export function renderPage(options: RenderOptions & { throwSignals?: boolean }): Promise<{ status: number; headers: Headers; html: string; state: object; serverData: object }>
/** A prerendered shell at once, then the contents of its <defer> holes for this request, in one response (1.14). */
export function streamPPR(options: RenderOptions & { shell: string; onError?: (error: unknown) => void }): { status: number; headers: Headers; body: ReadableStream<Uint8Array> }
/** The ids of the holes in a prerendered shell. */
export function shellHoles(shell: string): string[]
/** What a shell's nonce is until a request gives it its own. */
export const NONCE_PLACEHOLDER: string
export function streamPage(options: RenderOptions & { onError?: (error: unknown) => void }): { status: number; headers: Headers; body: ReadableStream<Uint8Array> }

export interface RouteModule {
  default?: Function
  loader?: (ctx: ServerContext) => any
  head?: object | ((info: { data: any; params: Record<string, string> }) => object)
  GET?: (request: Request, ctx: ServerContext) => any
  POST?: (request: Request, ctx: ServerContext) => any
  PUT?: (request: Request, ctx: ServerContext) => any
  PATCH?: (request: Request, ctx: ServerContext) => any
  DELETE?: (request: Request, ctx: ServerContext) => any
  [k: string]: any
}
export interface Route {
  pattern?: string
  path?: string
  file?: string
  load?: () => Promise<RouteModule>
  module?: RouteModule
  component?: Function
}

export interface HandlerOptions {
  routes?: Route[]
  app?: Function
  notFound?: Function
  error?: Function
  actions?: object | object[]
  /** The event line at /_clarity/events: `true` for the app's own line (what `on()` of '@ozsarman/clarityjs/events-server' registers with), its options, or a line made with createEventLine(). */
  events?: true | import('@ozsarman/clarityjs/events-server').EventLine | Parameters<typeof import('@ozsarman/clarityjs/events-server').createEventLine>[0]
  locals?: (request: Request, platform: unknown) => object | Promise<object>
  stream?: boolean
  basePath?: string
  passthrough?: boolean
  onError?: (error: unknown, request: Request) => void
  document?: Omit<DocumentOptions, 'nonce'> & { nonce?: string | ((request: Request) => string) }
  /** partial prerendering: the shells prerender({ ppr: true }) made — pprShells(dir) of '@clarity-js/ssr/node' (1.14) */
  ppr?: { get(path: string): string | null | Promise<string | null> }
}
export type Handler = (request: Request, platform?: unknown) => Promise<Response>
export function createHandler(options?: HandlerOptions): Handler
/** The prerendered shells for every handler that was not given its own `ppr` (1.14). */
/** What every page loads when its document names none: the browser entry Vite built (1.14). */
export function setClientAssets(assets: { scripts?: string[]; stylesheets?: string[] } | null): void
export function setShells(source: { get(path: string): string | null | Promise<string | null> } | Map<string, string> | Record<string, string> | null): void
export function toResponse(value: unknown, init?: ResponseInit): Response
