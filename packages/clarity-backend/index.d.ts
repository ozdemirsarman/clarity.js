// @clarity-js/backend — WizuDB and AIPL for a Clarity app's server.

// ── WizuDB ──────────────────────────────────────────────────────────────────────────────────────
export declare class WizuDBError extends Error {
  status: number
  sql: string | null
  /** "database busy": another transaction holds the writer lock; roll back and try again. */
  busy: boolean
}
/** A piece of SQL whose values are already literals. */
export interface SqlFragment { readonly text: string }
/** Rows as objects; `columns` and `rows` as WizuDB sent them; `affected` for INSERT/UPDATE/DELETE. */
export type WizuResult<Row = Record<string, unknown>> = Row[] & { readonly columns: string[]; readonly rows: unknown[][]; readonly affected: number; readonly message: string | null }
export type WizuValue = null | undefined | boolean | number | bigint | string | Date | unknown[] | Record<string, unknown> | SqlFragment
export interface WizuRunner {
  query<Row = Record<string, unknown>>(statement: string | SqlFragment, params?: WizuValue[]): Promise<WizuResult<Row>>
  sql<Row = Record<string, unknown>>(strings: TemplateStringsArray, ...values: WizuValue[]): Promise<WizuResult<Row>>
  one<Row = Record<string, unknown>>(statement: string | SqlFragment, params?: WizuValue[]): Promise<Row | null>
}
export interface WizuDB extends WizuRunner {
  readonly url: string
  id(name: string): SqlFragment
  unsafe(text: string): SqlFragment
  literal(value: WizuValue): string
  transaction<T>(fn: (tx: WizuRunner) => Promise<T>, options?: { retries?: number; backoff?: number }): Promise<T>
  tables(): Promise<string[]>
  health(): Promise<{ status: string; version: string; engine: string }>
  stats(): Promise<Record<string, unknown>>
}
export declare function connectWizuDB(options?: { url?: string; key?: string | null; fetch?: typeof fetch; timeout?: number; allowBrowser?: boolean }): WizuDB
export declare function sql(strings: TemplateStringsArray, ...values: WizuValue[]): SqlFragment
export declare function fill(statement: string, params?: WizuValue[]): string
export declare function literal(value: WizuValue): string
export declare function id(name: string): SqlFragment
export declare function unsafe(text: string): SqlFragment
export declare function plainDecimal(n: number): string

// ── AIPL ────────────────────────────────────────────────────────────────────────────────────────
export declare class AIPLError extends Error {
  /** 0 when the client refused before sending. */
  status: number
  code: string
  fields: Array<{ in?: string; field: string; problem: string }>
}
export interface AIPLInput { from: 'path' | 'query' | 'header' | 'cookie' | 'body' | 'form'; name: string; type: string; default?: unknown }
export interface AIPLRoute { name: string; method: string; path: string; in: AIPLInput[]; returns: string | null; stream: boolean; socket: boolean; describe: string | null }
export interface AIPLDescription { service?: string; describe?: string | null; port?: number; routes: Array<{ method: string; path: string; in?: AIPLInput[]; returns?: string; describe?: string }>; types?: Record<string, Record<string, string>> }
export interface AIPLClient {
  readonly routes: AIPLRoute[]
  readonly types: Record<string, Record<string, string>>
  readonly url: string
  readonly service: string | null
  call<T = unknown>(route: string, inputs?: Record<string, unknown>, options?: { signal?: AbortSignal; headers?: Record<string, string> }): Promise<T>
  stream<T = unknown>(route: string, inputs?: Record<string, unknown>, options?: { signal?: AbortSignal; headers?: Record<string, string> }): AsyncIterable<T>
  [route: string]: unknown
}
export declare function aiplClient(description: AIPLDescription, options?: { url?: string; fetch?: typeof fetch; headers?: Record<string, string>; check?: boolean }): AIPLClient
export declare function connectAIPL(options: { url: string; fetch?: typeof fetch; headers?: Record<string, string>; check?: boolean }): Promise<AIPLClient>
export declare function fromOpenAPI(doc: object): AIPLDescription
export declare function routesOf(description: AIPLDescription): AIPLRoute[]
export declare function routeName(method: string, path: string): string
export declare function parseType(type: string): { name: string; args: Array<{ name: string; args: unknown[] }> }
export declare function checkType(type: string, value: unknown, types?: Record<string, Record<string, string>>, field?: string): Array<{ field: string; problem: string }>
export declare function tsType(type: string): string
export declare function clientModule(description: AIPLDescription, options?: { url?: string | null; from?: string }): string
export declare function clientTypes(description: AIPLDescription): string
