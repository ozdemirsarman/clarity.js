export interface SecurityIssue { message: string; line: number | null; compile?: boolean }
export function checkSource(source: string, filename?: string): SecurityIssue[]
export function forbiddenFields(source: string, filename?: string): { component: string; field: string }[]
export function secureCompile(source: string, options?: { filename?: string; runtimePath?: string; mangle?: false | 'short' | 'opaque'; [k: string]: unknown }): { code: string; redacted: { component: string; field: string }[]; integrity: string; renamed: number }
export class SecureBuildError extends Error { filename: string; issues: SecurityIssue[] }
export function integrityOf(content: string | Uint8Array, algorithm?: 'sha256' | 'sha384' | 'sha512'): string
export interface IntegrityManifest { version: 1; algorithm: string; files: Record<string, string> }
export function buildManifest(files: Record<string, string | Uint8Array>, algorithm?: 'sha256' | 'sha384' | 'sha512'): IntegrityManifest
export function verifyManifest(manifest: IntegrityManifest, files: Record<string, string | Uint8Array>): { ok: boolean; changed: string[]; missing: string[]; added: string[] }
export function mangle(code: string, options?: { style?: 'short' | 'opaque' }): { code: string; map: Record<string, string>; renamed: number }
export const available: boolean
