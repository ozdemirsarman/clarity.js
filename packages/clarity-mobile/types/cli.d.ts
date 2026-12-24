// @clarity-js/mobile/cli: the `clarity mobile` commands, for Node (a build script, a CI step). Not for a page.
export type Status = 'pass' | 'fail' | 'warn' | 'skipped'
/** One check: `code` stays the same between versions. */
export interface Check { code: string; status: Status; required: boolean; why: string; fix?: string; [more: string]: unknown }
/** What every command returns, and what --json writes. */
export interface Result {
  format: 'clarity-mobile'; version: 1; command: 'doctor' | 'sync' | 'build' | 'verify'
  ok: boolean; strict: boolean; platform?: 'android' | 'ios'; checks: Check[]
  summary: { pass: number; fail: number; warn: number; skipped: number }
  outputs?: string[]; states?: { compile: string; archive: string; sign: string; upload: 'never' }; note?: string
}
export interface ToolAnswer { found: boolean; status: number | null; stdout: string; stderr: string }
export type RunTool = (cmd: string, args?: string[], options?: { cwd?: string; timeout?: number }) => ToolAnswer
export type RunShell = (line: string, options?: { cwd?: string; env?: Record<string, string | undefined> }) => { status: number | null; stdout: string; stderr: string }
export interface Tools { run?: RunTool; sh?: RunShell; env?: Record<string, string | undefined>; cwd?: string }
/** `clarity mobile …` with these arguments: 0 passed, 1 a required check failed, 2 not understood. */
export function main(args: string[], io?: Tools & { log?: (line: string) => void; err?: (line: string) => void }): Promise<number>
export function parseArgs(args: string[]): Record<string, unknown> & { _: string[] }
export const USAGE: string
export function doctor(options: { dir?: string; platform: 'android' | 'ios'; strict?: boolean; node?: string } & Tools): Result
export function sync(options: { dir?: string; platform: 'android' | 'ios'; mode?: 'production' | 'development'; buildCommand?: string; webDir?: string; build?: boolean; strict?: boolean } & Tools): Result
export function build(options: { dir?: string; platform: 'android' | 'ios'; format?: 'apk' | 'aab'; mode?: 'debug' | 'release'; target?: 'simulator' | 'archive'; strict?: boolean } & Tools): Result
export function verify(file: string, options?: { dir?: string; webDir?: string; manifest?: string; appId?: string; permissions?: string[]; allowUnsigned?: boolean; strict?: boolean } & Tools): Result
export function openPackage(file: string): { kind: 'apk' | 'aab' | 'ipa' | 'app' | 'xcarchive'; platform: 'android' | 'ios'; web: string; files: Map<string, { name: string; size: number; bytes(): Uint8Array }> }
export function readZip(file: string): Map<string, { name: string; size: number; bytes(): Uint8Array }>
export function webManifest(webDir: string): { format: string; version: number; webDir: string; files: { path: string; size: number; sha256: string }[] }
export function formatResult(result: Result): string
export const FORMAT: 'clarity-mobile'
export const VERSION: 1
