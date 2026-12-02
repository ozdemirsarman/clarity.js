/**
 * Type declarations for @clarity-js/ai — the agent's side of Clarity's AI contracts.
 */

/** A single AI audit log entry. */
export interface AuditEntry {
  type: 'read' | 'snapshot' | 'act' | 'batch' | 'forbidden_write' | 'forbidden_read' | 'unknown_action';
  component: string;
  field?: string;
  action?: string;
  value?: unknown;
  args?: unknown[];
  /** Populated for `batch` entries — the grouped child events. */
  children?: AuditEntry[];
  timestamp: number;
}

/** The runtime AI contract exposed by a mounted component. */
export interface AIContract {
  /** Component name. */
  component: string;
  /** Audited field getters — reading calls record a `read` audit entry. */
  readable: Record<string, () => unknown>;
  /** All readable state captured at once. */
  snapshot(): Record<string, unknown>;
  /** Read a readable field by name; throws `ClarityAIForbiddenError` if not readable. */
  read(name: string): unknown;
  /** Callable action functions declared `ai:actionable`. */
  actionable: Record<string, (...args: unknown[]) => unknown>;
  /** Invoke an action by name. */
  act(name: string, ...args: unknown[]): unknown;
  /** Run several acts as one logical unit. */
  batch(fn: (contract: AIContract) => void): unknown;
  /** Field names the agent must never touch (`ai:forbidden`). */
  forbidden: string[];
}

export interface StreamOptions {
  replay?: boolean;
  filter?: (entry: AuditEntry) => boolean;
}

export interface StreamHandle { close(): void; }
export interface ConnectHandle { close(): void; readonly socket: unknown; }

/** Main entry point for an AI agent interacting with Clarity.js components. */
export class ClarityAI {
  constructor();
  /** All mounted components that expose an AI contract. */
  discover(): AIContract[];
  /** Contract for a DOM element (or its nearest Clarity ancestor). */
  query(element: Element): AIContract | null;
  /** First live component whose name matches (case-insensitive). */
  find(name: string): AIContract | null;
  /** Group all audit entries produced in `fn` under a single `batch` entry. */
  batch(fn: (ai: ClarityAI) => void): AuditEntry;
  /** Subscribe to real-time audit events. Returns an unsubscribe fn. */
  onAction(fn: (entry: AuditEntry) => void): () => void;
  /** Immutable snapshot of the full audit log. */
  getLog(): ReadonlyArray<AuditEntry>;
  /** Clear the audit log. */
  clearLog(): void;
  /** Stream audit events to an arbitrary sink. */
  stream(send: (entry: AuditEntry) => void, opts?: StreamOptions): StreamHandle;
  /** Connect to a remote audit stream over WebSocket (browser). */
  connect(url: string, onEntry: (entry: AuditEntry) => void, opts?: Record<string, unknown>): ConnectHandle;
  /** Detach all listeners. */
  destroy(): void;
}

export function withAI<T>(fn: (ai: ClarityAI) => T): T;
export function getAIAuditLog(): ReadonlyArray<AuditEntry>;
export function clearAIAuditLog(): void;

export function createAuditStream(send: (entry: AuditEntry) => void, opts?: StreamOptions): StreamHandle;
export function connectAuditStream(url: string, onEntry: (entry: AuditEntry) => void, opts?: Record<string, unknown>): ConnectHandle;
export function attachAuditStreamToServer(wss: unknown, opts?: { replay?: boolean; filter?: (entry: AuditEntry) => boolean }): StreamHandle;

/** A chain entry: the audit entry as hashed, with the previous entry's hash and its own. */
export type ChainEntry = AuditEntry & { prevH: string; h: string };
export interface ExportedChain { version: string; algorithm: 'SHA-256' | 'HMAC-SHA256'; head: string; entries: ChainEntry[] }
export interface ChainOptions { key?: string | Uint8Array }
export interface VerifyResult { ok: boolean; brokenAt: number; length: number }

export const CHAIN_VERSION: string;
export function canonical(value: unknown): string;
export function appendEntry(chain: ChainEntry[], entry: object, opts?: ChainOptions): ChainEntry[];
export function buildChain(entries: object[], opts?: ChainOptions): ChainEntry[];
export function verifyChain(chain: ChainEntry[] | ExportedChain, opts?: ChainOptions): VerifyResult;
export function setHasher(fn: ((prevHash: string, entry: object) => string) | null): void;
export interface SignedAudit {
  get(): ChainEntry[];
  verify(): VerifyResult;
  export(): ExportedChain;
  stop(): void;
}
export function attachSignedAudit(options?: ChainOptions & { subscribe?: (fn: (entry: AuditEntry) => void) => () => void; onEntry?: (entry: ChainEntry) => void } | ((fn: (entry: AuditEntry) => void) => () => void)): SignedAudit;

export function sha256(data: string | Uint8Array): string;
export function hmacSha256(key: string | Uint8Array, data: string | Uint8Array): string;
