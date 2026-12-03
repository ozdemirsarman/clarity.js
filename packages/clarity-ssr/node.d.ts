import type { IncomingMessage, ServerResponse as NodeResponse, Server } from 'node:http'
import type { Handler, HandlerOptions, Route } from './index.js'

export function toRequest(req: IncomingMessage & { body?: unknown; originalUrl?: string }, options?: { trustProxy?: boolean; res?: NodeResponse }): Request
export function sendResponse(res: NodeResponse, response: Response): Promise<void>
export function toNodeHandler(handler: Handler, options?: { trustProxy?: boolean }): (req: IncomingMessage, res: NodeResponse, next?: (err?: unknown) => void) => Promise<void>
export function serve(handler: Handler, options?: { port?: number; hostname?: string; trustProxy?: boolean; onListen?: (info: { port: number }) => void }): Server
export function scanRoutes(dir: string, options?: { extensions?: RegExp; ignore?: RegExp }): Promise<Route[]>
export function staticPaths(routes: Route[]): string[]
export function prerender(options: { handler: Handler; paths: string[] | (() => string[] | Promise<string[]>); outDir?: string; origin?: string; concurrency?: number; onPage?: (info: { path: string; file: string; shell: boolean; done: number; total: number }) => void; ppr?: boolean; pprDir?: string }): Promise<{ written: string[]; shells: string[]; failed: { path: string; status?: number; error?: unknown }[] }>
/** The files of a folder first (dist/client), then the handler. */
export function withStatic(handler: Handler, dir: string, options?: { immutable?: string }): Handler
/** The shells prerender({ ppr: true }) wrote, for createHandler({ ppr }). */
export function pprShells(dir: string): { get(path: string): Promise<string | null>; paths(): Promise<string[]> }

export function createExpressMiddleware(options?: HandlerOptions & { trustProxy?: boolean }): (req: IncomingMessage, res: NodeResponse, next: (err?: unknown) => void) => Promise<void>
export function clarityFastify(fastify: any, options?: HandlerOptions & { trustProxy?: boolean }): Promise<void>
export function createFastifyPlugin(options?: HandlerOptions & { trustProxy?: boolean }): (fastify: any) => Promise<void>
export default createExpressMiddleware
