/** `clarity build --adapter <name>`: the app built for where it will run (1.14). */
export const ADAPTERS: ReadonlyArray<'node' | 'static' | 'vercel' | 'netlify' | 'cloudflare'>
export function build(options: {
  adapter: 'node' | 'static' | 'vercel' | 'netlify' | 'cloudflare'
  /** the project's root (default: the working directory) */
  root?: string
  /** the server entry, exporting the handler (default src/server.js) */
  server?: string
  /** where it goes (default dist) */
  out?: string
  mode?: string
  log?: (line: string) => void
}): Promise<{ adapter: string; client: string; written: string[]; shells: string[]; output: string[]; next: string; assets: { scripts: string[]; stylesheets: string[] } }>
/** The source of the module an adapter runs. */
export function adapterEntry(adapter: string, options: { entry: string; shells?: Record<string, string> | null; clientDir?: string; assets?: { scripts: string[]; stylesheets: string[] } | null }): string
