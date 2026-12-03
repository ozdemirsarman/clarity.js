// @clarity-js/agent — types.

export type Risk = 'read' | 'run' | 'write' | 'exec' | 'spend' | 'publish';
export interface ToolCall { id: string; name: string; args: Record<string, any> }
export type Message =
  | { role: 'user'; content: string }
  | { role: 'assistant'; content: string; toolCalls?: ToolCall[]; reasoning?: string }
  | { role: 'tool'; toolCallId: string; name: string; content: string; isError?: boolean };
export interface ChatRequest { model: string; system?: string; messages: Message[]; tools?: { name: string; description: string; inputSchema: object }[]; maxTokens?: number; temperature?: number; signal?: AbortSignal; json?: boolean }
export interface ChatResult { text: string; toolCalls: ToolCall[]; reasoning?: string; usage: { input: number; output: number }; stop: string | null; raw: unknown }
export interface Provider { id: string; config: { name: string; kind: 'anthropic' | 'openai' | 'gemini'; baseUrl: string }; chat(req: ChatRequest): Promise<ChatResult>; models(): Promise<string[]> }
export interface ProviderInfo { name: string; kind: 'anthropic' | 'openai' | 'gemini'; baseUrl: string; keyEnv?: string; model?: string; local?: boolean; aliases?: string[]; vars?: Record<string, { env?: string; default?: string }>; keyCommand?: string[]; noModelList?: boolean; note?: string }

export declare const PROVIDERS: Record<string, ProviderInfo>;
export declare function parseModel(spec: string): { id: string; model: string | null };
export declare function provider(id: string, options?: { key?: string; baseUrl?: string; toolMode?: 'native' | 'text'; fetchImpl?: typeof fetch; timeout?: number }): Provider;

export interface ToolResult { text: string; error?: boolean; data?: unknown; image?: string }
export interface ToolContext { root: string; signal?: AbortSignal; ask?: (q: { tool: string; summary: string }) => Promise<boolean | 'always'>; quote?: Quote | null }
export interface Tool { name: string; description: string; inputSchema: object; risk: Risk; run(args: any, ctx: ToolContext): ToolResult | Promise<ToolResult>; summary?(args: any): string; quote?(args: any, ctx: ToolContext): Quote | Promise<Quote> }
export interface Quote { connector?: string; name?: string; usd: number | null; note?: string; refuse?: string }
export interface Question { tool: string; args?: any; summary: string; risk: Risk; usd?: number | null; note?: string }
export interface Policy { mode: 'ask' | 'edits' | 'auto'; decide(tool: Tool, args: any): 'allow' | 'ask'; allowCommand(prefix: string): void }
export type AgentEvent =
  | { type: 'text'; text: string; step: number }
  | { type: 'tool'; call: ToolCall; summary: string; step: number }
  | { type: 'result'; call: ToolCall; result: ToolResult; step: number }
  | { type: 'usage'; usage: { input: number; output: number }; step: number }
  | { type: 'refused'; call: ToolCall; reason: string };

export declare const CORE_TOOLS: Tool[];
export declare function policy(options?: { mode?: 'ask' | 'edits' | 'auto'; allow?: string[] }): Policy;
export declare function inside(root: string, given?: string): string;
export declare function systemPrompt(options?: { root?: string; extra?: string; clarity?: boolean }): string;
export declare function runAgent(options: { provider: Pick<Provider, 'chat'>; model: string; system?: string; messages: Message[]; tools?: Tool[]; policy?: Policy; ask?: (q: Question) => Promise<boolean | 'always'>; on?: (e: AgentEvent) => void; root?: string; maxSteps?: number; maxTokens?: number; signal?: AbortSignal }): Promise<{ text: string; steps: number; usage: { input: number; output: number }; unfinished?: boolean }>;
export declare function clarityTools(options?: { importer?: (specifier: string) => Promise<any> }): Promise<Tool[]>;

export interface KeyStore { get(id: string): string | null; where(id: string): string | null; set(id: string, value: string): string; remove(id: string): void; list(ids: string[]): { id: string; set: boolean; masked: string; where: string | null }[] }
export declare function keyStore(options?: { env?: Record<string, string | undefined>; envName?: (id: string) => string | null }): KeyStore;
export declare function mask(key: string | null | undefined): string;
export declare function configDir(env?: Record<string, string | undefined>): string;

export interface Limits { daily?: number; monthly?: number; perConnector?: Record<string, number> }
export interface Ledger { limits: Required<Limits>; today(): number; thisMonth(): number; byConnector(id: string): number; check(connector: string, usd: number): string | null; record(entry: { connector: string; usd: number; [k: string]: unknown }): object; entries(): any[] }
export declare function ledger(options?: { env?: Record<string, string | undefined>; file?: string; limits?: Limits; now?: () => number }): Ledger;
export declare function usd(value: number | null | undefined): string;

export type AssetKind = 'image' | 'sprite' | 'texture' | 'vector' | 'video' | 'model3d' | 'voice' | 'sfx' | 'music';
export interface AssetRequest { kind: AssetKind; prompt: string; via?: string; model?: string; out?: string; name?: string; aspect?: string; seconds?: number; voice?: string; negative?: string; refs?: string[]; options?: Record<string, unknown> }
export interface Adapter { id: string; name: string; kinds: AssetKind[]; keyEnv?: string; keyHint?: string; local?: boolean; docs: string; models: Partial<Record<AssetKind, string | null>>; estimate(req: AssetRequest, config?: object): { usd: number | null; note: string }; generate(req: AssetRequest, ctx: { key: string | null; fetchImpl?: typeof fetch; signal?: AbortSignal; onProgress?: (i: number) => void; config?: Record<string, any> }): Promise<{ files: { bytes?: Uint8Array; url?: string; ext?: string; preview?: boolean }[]; usd?: number | null; meta?: object }> }
export declare const ADAPTERS: Adapter[];
export declare const KINDS: AssetKind[];
export interface Generator { adapters: Adapter[]; available(kind?: AssetKind): { id: string; name: string; kinds: AssetKind[]; local: boolean; ready: boolean }[]; pick(req: { kind: AssetKind; via?: string }): Adapter; quote(req: AssetRequest): Quote; make(req: AssetRequest, options?: { signal?: AbortSignal }): Promise<{ files: string[]; usd: number | null; connector: string; name: string; license: string; cached: boolean; meta: object }> }
export declare function generator(options?: { root?: string; keys?: KeyStore; ledger?: Ledger; config?: Record<string, any>; adapters?: Adapter[]; fetchImpl?: typeof fetch; onProgress?: (i: number) => void }): Generator;
export declare function assetTool(gen: Generator): Tool;

export interface ShipTarget { name: string; keyEnv?: string; extraEnv?: string[]; need?: string[]; docs: string; note?: string; args(options: Record<string, string>): string[] }
export declare const TARGETS: Record<'netlify' | 'cloudflare' | 'vercel' | 'github-pages' | 'surge' | 'itch', ShipTarget>;
export interface ShipRequest { target: string; dir?: string; site?: string; project?: string; domain?: string; game?: string; channel?: string; branch?: string }
export interface ShipPlan { target: string; name: string; dir: string; argv: string[]; command: string; env: string[]; keySet: boolean; missing: string[]; note: string | null; docs: string }
export interface Shipper { targets: typeof TARGETS; plan(req: ShipRequest): ShipPlan; ship(req: ShipRequest, options?: { signal?: AbortSignal; onOutput?: (text: string) => void }): Promise<{ ok: boolean; code: number | null; url: string | null; output: string; target: string; dir: string }> }
export declare function shipper(options?: { root?: string; keys?: KeyStore; config?: Record<string, any>; env?: Record<string, string | undefined>; spawnImpl?: (...args: any[]) => any }): Shipper;
export declare function shipTool(s: Shipper): Tool;
export declare function targetOf(name: string): string;

export interface Integration { name: string; kind: string; pkg: string; side: 'client' | 'server'; env: string[]; docs: string; code: string; note?: string }
export declare const INTEGRATIONS: Record<string, Integration>;
export declare function addIntegration(root: string, id: string, options?: { dir?: string; overwrite?: boolean }): { file: string; wrote: boolean; env: string[]; install: string; note: string | null; docs: string };
export declare function integrationTool(root: string): Tool;

export type McpServer = { command: string; args?: string[]; env?: Record<string, string>; risk?: Risk } | { url: string; headers?: Record<string, string>; risk?: Risk };
export declare function mcpTools(servers: Record<string, McpServer>, options?: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; timeout?: number }): Promise<{ tools: Tool[]; notes: string[]; close(): Promise<unknown> }>;
export declare function mcpConnect(name: string, server: McpServer, options?: { env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; timeout?: number }): { request(method: string, params?: unknown): Promise<any>; notify(method: string, params?: unknown): Promise<unknown>; close(): Promise<void> };

export declare function fillUrl(preset: ProviderInfo, options?: Record<string, any>, env?: Record<string, string | undefined>): string;
export declare function providerKey(id: string, keys: KeyStore, run?: (cmd: string[]) => string): string | null;

export type DreamMode = 'app' | 'site' | 'game';
export declare const MODES: DreamMode[];
export interface DreamResult { mode: DreamMode; idea: string; analysis: any; answers: Record<string, string>; concepts: { name: string; hook: string; look: string; core: string; why?: string }[]; chosen: any; design: any; style: any; assets: (AssetRequest & { name: string; use?: string; status: string; usd: number | null })[]; usage: { input: number; output: number }; files: string[] }
export declare function dream(options: { idea: string; provider: Pick<Provider, 'chat'>; model: string; mode?: DreamMode; answer?: (questions: { id: string; question: string; options?: string[] }[]) => Promise<Record<string, string>>; choose?: (concepts: DreamResult['concepts']) => Promise<number>; root?: string; dir?: string; write?: boolean; quote?: (asset: any) => number | null | Promise<number | null>; signal?: AbortSignal; on?: (step: string) => void }): Promise<DreamResult>;
export declare function guessMode(idea: string): DreamMode;
export declare function readJSON(text: string): any;
export declare function dreamMarkdown(result: DreamResult): string;
export declare function assetsYaml(assets: object[]): string;
export declare function readAssetsYaml(text: string): any[];

export interface Agent { root: string; model: string; provider: Provider; tools: Tool[]; policy: Policy; messages: Message[]; generator: Generator; shipper: Shipper; ledger: Ledger; mcpNotes: string[]; close(): Promise<unknown>; keys: KeyStore; run(prompt: string, options?: { signal?: AbortSignal }): Promise<{ text: string; steps: number; usage: { input: number; output: number }; total: { input: number; output: number }; unfinished?: boolean }>; dream(idea: string, options?: Partial<Parameters<typeof dream>[0]>): Promise<DreamResult> }
export declare function createAgent(options?: { root?: string; model?: string; mode?: 'ask' | 'edits' | 'auto'; allow?: string[]; ask?: (q: Question) => Promise<boolean | 'always'>; on?: (e: AgentEvent) => void; env?: Record<string, string | undefined>; fetchImpl?: typeof fetch; keys?: KeyStore; config?: object; tools?: Tool[]; maxSteps?: number }): Promise<Agent>;
export declare function loadConfig(options?: { root?: string; env?: Record<string, string | undefined> }): any;
export declare function saveUserConfig(patch: object, options?: { env?: Record<string, string | undefined> }): any;
export declare function chooseModel(options: { given?: string; config?: any; keys: KeyStore; env?: Record<string, string | undefined> }): { id: string; model: string | null; spec: string } | null;
export declare function envNameOf(id: string): string | null;
export declare const VERSION: string;

// ── a conversation for a window to show (session.js), and the window (app.js) ──
export type SessionItem =
  | { id: string; kind: 'user' | 'text' | 'error'; text: string }
  | { id: string; kind: 'tool'; name: string; summary: string; done: boolean; error: boolean; output: string }
  | { id: string; kind: 'ask'; tool: string | null; summary: string; risk: Risk | null; usd: number | null; note: string | null; answer: null | boolean | 'always' }
  | { id: string; kind: 'refused'; summary: string }
  | { id: string; kind: 'done'; steps: number; unfinished?: boolean; stopped?: boolean };
export interface SessionStatus { busy: boolean; model: string | null; mode: 'ask' | 'edits' | 'auto'; problem: string | null; usage: { input: number; output: number }; spent: { today: number; month: number } | null }
/** What the page is told. */
export type SessionOut = ({ type: 'state'; root: string; name: string; items: SessionItem[] } & SessionStatus) | { type: 'item'; item: SessionItem } | ({ type: 'status' } & SessionStatus);
/** What the page says. */
export type SessionIn = { type: 'hello' | 'stop' | 'new' } | { type: 'send'; text: string } | { type: 'answer'; id: string; value: boolean | 'always' } | { type: 'model'; spec: string | null } | { type: 'mode'; mode: 'ask' | 'edits' | 'auto' };
export interface Session { readonly busy: boolean; state(): SessionOut; handle(message: SessionIn): Promise<void>; dispose(): Promise<void> }
/** A conversation with the agent, as messages in and out: what an editor's panel and the desktop window both talk to. */
export declare function createSession(options?: { root?: string; post?: (message: SessionOut) => void; make?: (options: object) => Promise<Agent> | Agent; model?: string | null; mode?: 'ask' | 'edits' | 'auto'; options?: object }): Session;
/** The agent in a window of its own: a server on 127.0.0.1 with a token for this run, and the panel as its page (`@clarity-js/agent/app`). */
export declare function startApp(options?: { root?: string; port?: number; open?: boolean; model?: string | null; mode?: 'ask' | 'edits' | 'auto'; make?: (options: object) => Promise<Agent> | Agent; options?: object; clarity?: { compile: Function; runtimeDir: string }; keys?: KeyStore }): Promise<{ url: string; port: number; token: string; session: Session; shown: { cmd: string; args: string[]; window: boolean } | null; close(): Promise<void> }>;
export declare function openWindow(url: string, options?: object): { cmd: string; args: string[]; window: boolean } | null;

// ── what changed, kept and put back (diff.js, checkpoints.js) ──
export interface Diff { text: string; added: number; removed: number; hunks: number; binary: boolean }
/** The difference between two texts as a unified diff (null: the file is not there). */
export declare function lineDiff(before: string | null, after: string | null, options?: { path?: string; context?: number; most?: number }): Diff;
export interface ChangedFile { path: string; status: 'made' | 'changed' | 'removed'; added: number; removed: number; diff: string; kept: boolean }
export interface Checkpoint { id: number | null; label: string; at: number; files: ChangedFile[]; /** Files a command changed meanwhile: seen, not kept, not undone. */ others: string[]; undone?: boolean }
export interface Checkpoints {
  root: string;
  begin(label?: string, options?: { watch?: boolean }): { touch(file: string): void; end(): Checkpoint | null };
  list(): Checkpoint[]; get(id: number): Checkpoint | null;
  before(id: number, path: string): Buffer | null;
  /** Put the files back as before step `id` (that step and the later ones). A file changed by somebody else since is a conflict: nothing is undone unless `force`. */
  undo(id: number, options?: { force?: boolean }): { done: boolean; restored: string[]; conflicts: string[]; skipped: string[]; ids: number[] };
  clear(): void;
}
export declare function createCheckpoints(options?: { root?: string; dir?: string; most?: number }): Checkpoints;

// ── nobody there: a headless run, a pipeline's job, a schedule (headless.js, ci.js, schedule.js) ──
export interface HeadlessResult { code: 0 | 1 | 2 | 3; state: 'done' | 'unfinished' | 'failed'; text: string; steps: number; usage: { input: number; output: number }; changed: { path: string; status: string; added: number; removed: number }[]; refused: string[]; commands: { command: string; code: number }[]; summary: string }
/** One task to its end with nothing asked: what would be asked is refused (or allowed with `yes`, never publishing). */
export declare function runHeadless(options: { root?: string; task: string; model?: string; mode?: 'ask' | 'edits' | 'auto'; allow?: string[]; yes?: boolean; json?: boolean; strict?: boolean; maxSteps?: number; summary?: string | null; env?: Record<string, string | undefined>; write?: (line: string) => void; create?: (options: object) => Promise<Agent> | Agent; options?: object }): Promise<HeadlessResult>;
export declare function runSummary(run: object): string;
export declare function githubWorkflow(options?: { schedule?: string | null; task?: string; model?: string; keyEnv?: string; allow?: string[]; node?: number }): string;
export declare function gitlabJob(options?: { task?: string; model?: string; keyEnv?: string; allow?: string[]; node?: number }): string;
export interface Cron { minute: Set<number>; hour: Set<number>; day: Set<number>; month: Set<number>; weekday: Set<number>; anyDay: boolean; anyWeekday: boolean }
export declare function parseCron(expr: string): Cron;
/** The first time after `from` a schedule allows, in this computer's time (or UTC). null: never. */
export declare function nextRun(expr: string | Cron, from?: Date, options?: { utc?: boolean }): Date | null;
export interface Schedule { id: string; cron: string; task: string; model: string | null; mode: 'ask' | 'edits' | 'auto'; allow: string[]; added: string; last: string | null; state: string | null; next?: string | null }
export declare function schedules(options?: { root?: string; now?: () => Date }): { file: string; list(): Schedule[]; add(entry: { cron: string; task: string; model?: string | null; mode?: 'ask' | 'edits' | 'auto'; allow?: string[] }): Schedule; remove(id: string): boolean; due(at?: Date): Schedule[]; ran(id: string, at: Date, result: { state: string; code: number }): void };
export declare function serveSchedules(options?: { root?: string; once?: boolean; signal?: AbortSignal | null; log?: (line: string) => void; now?: () => Date; sleep?: (ms: number) => Promise<void> }): Promise<{ id: string; state: string; code: number }[]>;

// ── from where a team talks (chat.js) ──
export declare const CHAT_KEYS: Record<string, string>;
export declare const CHAT_PLATFORMS: ('slack' | 'discord' | 'telegram' | 'linear')[];
export interface ChatAdapter { id: string; send(chat: string, message: { text: string; ask?: string }): Promise<void>; routes?: Record<string, (request: { headers: Record<string, string>; body: string; hub: ChatHub }) => Promise<{ status: number; type: string; body: string }>>; start?(hub: ChatHub): void; stop?(): Promise<void> }
export interface ChatHub { sessions: Map<string, { session: Session }>; hear(message: { platform: string; chat: string; user: string; text: string }): Promise<string>; answer(answer: { platform: string; chat: string; user: string; ask: string; value: boolean }): Promise<boolean>; http(method: string, path: string, headers: Record<string, string>, body: string): Promise<{ status: number; type: string; body: string }>; close(): Promise<void> }
/** Conversations by where they are held; only the people on `allow` are heard. */
export declare function createHub(options: { root?: string; adapters: Record<string, ChatAdapter>; allow: Record<string, string[]>; mode?: 'ask' | 'edits' | 'auto'; make?: (options: object) => Promise<Agent> | Agent; options?: object; most?: number; log?: (line: string) => void }): ChatHub;
export declare function chatAdapters(options: { keys: Pick<KeyStore, 'get'>; config?: object; fetchImpl?: typeof fetch; log?: (line: string) => void }): Record<string, ChatAdapter>;
export declare function serveChat(options: Parameters<typeof createHub>[0] & { port?: number; host?: string }): Promise<{ hub: ChatHub; port: number | null; url: string | null; close(): Promise<void> }>;
