/**
 * clarity-ai — TypeScript declarations
 */

export interface AIContract {
  /** Component display name */
  component: string;
  /** Audited getters for each declared-readable signal */
  readable: Record<string, () => unknown>;
  /** Returns a snapshot of all readable state (single audit entry) */
  snapshot(): Record<string, unknown>;
  /** Callable action functions (wrapped with audit + permission guard) */
  actionable: Record<string, (...args: unknown[]) => unknown>;
  /** Invoke a declared action by name */
  act(name: string, ...args: unknown[]): unknown;
  /** Execute multiple actions as one logical unit */
  batch(fn: (contract: AIContract) => void): unknown;
  /** Field names AI must never read or write */
  forbidden: string[];
}

export type AuditEntryType =
  | 'read'
  | 'snapshot'
  | 'act'
  | 'batch'
  | 'forbidden_write'
  | 'unknown_action';

export interface AuditEntry {
  type:       AuditEntryType;
  component:  string;
  field?:     string;
  action?:    string;
  value?:     unknown;
  args?:      unknown[];
  /** Populated for batch entries — contains all child entries */
  children?:  AuditEntry[];
  timestamp:  number;
}

/**
 * Main entry point for AI agents interacting with Clarity.js components.
 */
export declare class ClarityAI {
  constructor();

  /** Returns all live Clarity components that have an AI contract */
  discover(): AIContract[];

  /** Returns the AI contract for a DOM element (or nearest Clarity ancestor) */
  query(element: Element): AIContract | null;

  /** Finds the first component by name (case-insensitive) */
  find(name: string): AIContract | null;

  /**
   * Executes multiple actions as a single logical batch.
   * All audit entries are grouped under one 'batch' entry.
   */
  batch(fn: (ai: ClarityAI) => void): AuditEntry;

  /** Subscribe to real-time audit events */
  onAction(fn: (entry: AuditEntry) => void): () => void;

  /** Returns a copy of the complete audit log */
  getLog(): ReadonlyArray<AuditEntry>;

  /** Clears the in-memory audit log */
  clearLog(): void;

  /** Detach all listeners (call when agent is done) */
  destroy(): void;
}

/** Returns a copy of the global audit log */
export declare function getAIAuditLog(): ReadonlyArray<AuditEntry>;

/** Clears the global audit log */
export declare function clearAIAuditLog(): void;

/**
 * Creates a ClarityAI instance, calls fn, then destroys it.
 * Useful for one-shot scripts or server-side data extraction.
 */
export declare function withAI<T>(fn: (ai: ClarityAI) => T): T;
