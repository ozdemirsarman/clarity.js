// @clarity-js/engine — a game engine for AI agents, on Clarity.js.

/** game.json: plain data. The kit, the look, the levels and the checks; the rules are in rules.js. */
export interface Game {
  engine: 1;
  title: string;
  pitch?: string;
  kit: 'puzzle-grid' | 'platformer' | 'blank';
  look?: { style?: Style; palette?: string[]; camera?: 'top' | 'side' };
  feel?: { pace?: 'calm' | 'steady' | 'fast'; input?: string[]; device?: 'phone-first' | 'any' };
  rules: string;
  settings?: Record<string, number>;
  levels?: Level[];
  checks?: { bots?: BotName[]; finish?: string | number };
  sound?: unknown;
  text?: Record<string, string>;
  splash?: unknown;
  credits?: unknown;
}

export type Style = 'paper-marbling' | 'pixel' | 'neon-night' | 'ink-sketch' | 'toy-plastic' | 'pastel' | 'flat';
export type BotName = 'random' | 'greedy' | 'planner';

/** A level. puzzle-grid: goal, size, moves, target, colors, map (push), presses (lights), shuffle (slide). platformer: map, coins, time. */
export interface Level {
  id?: string;
  goal?: 'match' | 'push' | 'lights' | 'slide';
  size?: [number, number];
  moves?: number;
  target?: number;
  colors?: number;
  presses?: number;
  shuffle?: number;
  /** One string a row. Push: # wall, . mark, $ crate, * crate on a mark, @ keeper. Platformer: # ground, - ledge, @ start, o coin, E walker, ^ spikes, D door, C checkpoint. */
  map?: string[];
  coins?: number;
  time?: number;
  [key: string]: unknown;
}

/** The hooks of rules.js (its default export). Every one is optional. ctx: { rng, emit(event), t }. */
export interface Rules {
  setup?(state: any, ctx: Ctx, level: Level): void;
  step?(state: any, dt: number, ctx: Ctx): void;
  actions?: Record<string, (state: any, ctx: Ctx, ...args: any[]) => unknown>;
  won?(state: any): boolean;
  lost?(state: any): boolean;
  score?(state: any): number;
  value?(state: any): number;
  legal?(state: any): Array<{ act: string; args: any[] }>;
  report?(state: any): any;
}
export interface Ctx { rng: (() => number) & { int(n: number): number; pick<T>(list: T[]): T }; emit(event: object): void; t: number; }

export interface Mistake { path: string; message: string; fix?: string; line?: number | null }
export interface Validation { ok: boolean; errors: Mistake[]; warnings: Mistake[]; game: Game | null }

/** A simulation of one level (createSim's, with legal() and value() for the bots). */
export interface GameSim {
  seed: any; t: number; state: any; log: Array<{ t: number; act: string; args: any[] }>; events: any[]; actions: string[];
  kit: KitCard;
  step(dt: number): void;
  act(name: string, ...args: any[]): unknown;
  report(): any;
  on(fn: (event: any) => void): () => void;
  snapshot(): object;
  restore(snap: object): GameSim;
  legal?(): Array<{ act: string; args: any[] }>;
  value(): number;
  sense?(): { dir: number; wall: boolean; gap: boolean; spikes: boolean; walker: boolean; doorAbove: boolean; onGround: boolean };
}

export interface KitCard {
  name: string; title: string; describe: string;
  settings: Record<string, { value: number; min?: number; max?: number; unit?: string }>;
  goals?: string[]; level?: Record<string, Level>; examples: string[]; input: string[];
  continuous?: boolean;
}

export interface LoadedGame { game: Game; kit: KitCard; rules: Rules; levels: Level[]; make(level?: number, seed?: any): GameSim }

export interface BotRun { bot: BotName; seed: any; won: boolean; lost: boolean; t: number; moves: number; score: number; deaths: Array<{ x: number; y: number; why: string }>; progress?: number; error?: string }
export interface Check { name: string; pass: boolean; soft?: boolean; value?: unknown; want?: number; why: string; fix?: { change?: Partial<Level>; rate?: number; say: string } }
export interface LevelReport { id: string; bots: Record<string, { rate: number; games: number; time: number | null; moves: number | null; score: number; errors: string[] }>; deaths: Array<{ x: number; y: number; why: string }> }
export interface Report { title: string; kit: string; ok: boolean; checks: Check[]; levels: LevelReport[] }

export const KITS: Array<Game['kit']>;
export const STYLES: Style[];
export const BOTS: BotName[];
export const LOOKS: Record<Style, { palette: string[]; background: string; ink: string }>;

/** The kits, as cards: what each gives, its settings and goals, example pitches. */
export function kits(): KitCard[];
/** game.json against its schema (its text: then each mistake has its line). */
export function validateGame(game: Game | string): Validation;
/** Where each value starts in a JSON text, by path ('levels[0].moves'). */
export function jsonPlaces(text: string): Map<string, number>;
/** A game ready to play. Throws with every mistake of game.json. */
export function loadGame(game: Game | string, rules?: Rules): LoadedGame;
/** Bots play every level on a few seeds; the game's checks pass or fail, each with why and, where found, the fix. */
export function play(loaded: LoadedGame, options?: { seeds?: number; bots?: BotName[]; seconds?: number; turns?: number; fixes?: boolean }): Report;
/** Play, apply the fixes found, play again — until every check passes or `rounds` are spent. */
export function fit(game: Game | string, rules?: Rules, options?: { rounds?: number; seeds?: number; bots?: BotName[]; seconds?: number; turns?: number }): { game: Game; report: Report; rounds: Array<{ fixed: string[] }> };
/** A first game from one sentence: the kit, the goal and the look read from it; levels made and checked. */
export function newGame(options: { pitch: string; kit?: Game['kit']; goal?: Level['goal']; style?: Style }): { game: Game; rules: string };
/** What a pitch says: kit, goal, style, pace, hard (−1, 0, 1), phone. */
export function readPitch(pitch: string): { kit: Game['kit']; goal?: Level['goal']; style: Style; pace: 'calm' | 'steady' | 'fast'; hard: number; phone: boolean };
export function titleOf(pitch: string): string;
export function levelsFor(options: { kit: Game['kit']; goal?: Level['goal']; hard?: number }, rng: () => number): Level[];
export function platformerLevel(rng: () => number, options?: { length?: number; gaps?: number; walkers?: number; spikes?: number; ledges?: number; coins?: number; height?: number }): string[];
export function pushLevel(rng: () => number, options?: { w?: number; h?: number; crates?: number; walls?: number; pulls?: number }): string[];
/** A push level and the moves of the way found to solve it; with minMoves, made again until one takes that many. */
export function pushLevelWith(rng: () => number, options?: { w?: number; h?: number; crates?: number; walls?: number; pulls?: number; minMoves?: number; tries?: number }): { map: string[]; moves: number | null };
/** One game played by a bot. */
export function runBot(make: (seed: any) => GameSim, options?: { bot?: BotName; seed?: any; seconds?: number; turns?: number; budget?: number }): BotRun;
/** Lights out by algebra: the cells to press (indices), or null. */
export function solveLights(cells: number[], w: number, h: number): number[] | null;
/** The shortest moves to a push or slide goal, by search, or null. */
export function search(sim: GameSim, options?: { budget?: number }): Array<{ act: string; args: any[] }> | null;

// ── @clarity-js/engine/view ──
/** The game in the page: drawn on a canvas in its look; keys, touch, a pad, or an agent through its contract. Returns unmount. */
export function mountGame(el: Element, game: Game, rules?: Rules, options?: { level?: number; seed?: any }): () => void;
export function GameView(props: { game: Game; rules?: Rules; level?: number; seed?: any }): Node;

// ── @clarity-js/engine/node ──
export function readGame(dir: string): Promise<{ dir: string; text: string; validation: Validation; game: Game | null; rules: Rules }>;
export function createGame(options: { pitch: string; dir?: string; base?: string; kit?: Game['kit']; goal?: Level['goal']; style?: Style; seeds?: number; overwrite?: boolean }): Promise<{ dir: string; game: Game; report: Report; rounds: Array<{ fixed: string[] }>; files: string[] }>;
export function playGame(dir: string, options?: { seeds?: number; bots?: BotName[]; seconds?: number; turns?: number }): Promise<Report | { ok: false; validation: Validation }>;
export function formatReport(report: Report | { validation: Validation }): string;
