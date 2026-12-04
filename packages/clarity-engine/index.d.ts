// @clarity-js/engine — a game engine for AI agents, on Clarity.js.

/** game.json: plain data. The kit, the look, the levels and the checks; the rules are in rules.js. */
export interface Game {
  engine: 1;
  title: string;
  pitch?: string;
  kit: KitName;
  look?: { style?: Style; palette?: string[]; camera?: 'top' | 'side' | 'follow' | 'diorama' } & Partial<Recipe>;
  feel?: { pace?: 'calm' | 'steady' | 'fast'; input?: string[]; device?: 'phone-first' | 'any' };
  rules: string;
  settings?: Record<string, number>;
  levels?: Level[];
  checks?: { bots?: BotName[]; finish?: string | number };
  sound?: { music?: 'calm' | 'tense' | 'playful' | 'none'; sfx?: boolean; volume?: number };
  text?: Record<string, string>;
  splash?: unknown;
  credits?: unknown;
  /** Pictures in place of the kit's shapes (platformer, top-down, shmup): see createArt(). */
  art?: GameArt;
}

/** A frame of the art's sheet: its number in the grid, or its name in `frames`. */
export type ArtFrame = number | string;
export interface GameArt {
  /** The picture's address, from the page (or a data: address). */
  sheet: string;
  /** Cut as a grid of [width, height] pixels, numbered across then down from 0. */
  frame?: [number, number];
  /** Or rectangles by name: [x, y, width, height]. */
  frames?: Record<string, [number, number, number, number]>;
  fps?: number;
  /** true: smoothed when scaled (painted art). Default: hard pixels. */
  smooth?: boolean;
  /** Which frames stand for which part of the game: one frame, frames in turn, or a list for each thing the part does ({ idle, run, …, size: [w, h] in cells, fps }). */
  sprites: Record<string, ArtFrame | ArtFrame[] | ({ size?: [number, number]; fps?: number } & Record<string, ArtFrame | ArtFrame[] | [number, number] | number | undefined>)>;
}
export interface Art {
  readonly ready: boolean;
  has(role: string): boolean;
  frames(role: string, state?: string | null): { frames: ArtFrame[]; fps: number; size: [number, number] | null } | null;
  /** Draw a part in a box. → false when there is no picture for it (draw the shape instead). */
  draw(c: CanvasRenderingContext2D, role: string, x: number, y: number, w: number, h: number, options?: { state?: string | null; t?: number; flip?: boolean; key?: number }): boolean;
}
/** A game's art, ready to draw (null: the game has none). image: a picture already loaded, in place of fetching `sheet`. */
export function createArt(spec: GameArt | null | undefined, options?: { base?: string | null; image?: CanvasImageSource | null; onLoad?: () => void }): Art | null;
/** What is wrong with a game's "art": [path, message, fix?] rows. */
export function checkArt(art: unknown, kit: KitName): Array<[string, string, string?]>;
/** The parts of each kit a picture can stand for, and what the ones that do several things do. */
export const ART_ROLES: Record<'platformer' | 'top-down' | 'shmup', Record<string, string[]>>;

export type KitName = 'puzzle-grid' | 'platformer' | 'top-down' | 'shmup' | 'racing' | 'card-board' | 'explore-3d' | 'physics-toy' | 'blank';
export type Style = 'paper-marbling' | 'pixel' | 'neon-night' | 'ink-sketch' | 'toy-plastic' | 'pastel' | 'flat' | 'low-poly-diorama';
/** A look's finish: corners (a share of a shape's size), glow, gloss, outline, a pattern, the shading of sides in 3D. */
export interface Recipe { background: string; ink: string; radius: number; glow: number; gloss: number; outline: number; pattern: 'marble' | 'hatch' | 'bevel' | null; shade: number }
export type BotName = 'random' | 'greedy' | 'planner';

/**
 * A level. puzzle-grid: goal, size, moves, target, colors, map (push), presses (lights), shuffle (slide).
 * platformer: map, coins, time. top-down: map, gems, time. shmup: length, waves, boss. racing: track, width, laps,
 * rivals, rivalPace, place. card-board: goal (shed: colors, ranks, hand, rivals, rival, wilds, extra; line: size,
 * inRow, rival). explore-3d: size, heights, things, goal {x, y}, start, fog. physics-toy: goal (topple: blocks,
 * targets, shots; stack: platform, pieces, height).
 */
export interface Level {
  id?: string;
  goal?: 'match' | 'push' | 'lights' | 'slide' | 'shed' | 'line' | 'topple' | 'stack' | { x: number; y: number };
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

export const KITS: KitName[];
export const STYLES: Style[];
export const BOTS: BotName[];
export const LOOKS: Record<Style, Recipe & { palette: string[] }>;
/** A game's look: its style's recipe with what game.json changes. */
export function lookOf(game: Game): Recipe & { palette: string[] };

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

/** Level makers of the kits, each by a seeded chance (createRng from @ozsarman/clarityjs/sim). */
export function topdownLevel(rng: () => number, options?: { rooms?: number; chasers?: number; sentries?: number; gems?: number; locked?: boolean; room?: [number, number] }): string[];
export function shmupLevel(rng: () => number, options?: { length?: number; density?: number; fire?: number; bossHp?: number; pattern?: 'ring' | 'fan' | 'spiral' }): Level;
export function trackPoints(rng: () => number, options?: { points?: number; radius?: number; wobble?: number }): Array<[number, number]>;
export function buildTrack(points: Array<[number, number]>, samples?: number): { pts: Array<{ x: number; y: number; s: number; h: number; bend: number }>; total: number; n: number };
export function bestLap(level: Level, game?: Game): number | null;
export function exploreLevel(rng: () => number, options?: { size?: number; items?: number; trees?: number; rocks?: number; npcs?: number; fog?: number; says?: string }): Level;
export function toppleLevel(rng: () => number, options?: { floors?: number; towers?: number; shots?: number; distance?: number }): Level;
export function stackLevel(rng: () => number, options?: { pieces?: number; platform?: number; height?: number }): Level;
/** A race's rivals as fast as they can be while the planner still finishes in place; a card game's head start. */
export function tuneRace(level: Level, hard?: number): Level;
export function tuneShed(level: Level): Level;

/** The changes that make a level easier or harder for its kit, smallest first. */
export function levelChanges(game: Game | KitName, level: Level, way?: 'easier' | 'harder'): Array<{ change: Partial<Level>; say: string }>;

/** Music composed from a seed in a mood, as data (times in beats). */
export interface Song { mood: string; bpm: number; beats: number; notes: Array<{ t: number; dur: number; note: number; vel: number; voice: 'lead' | 'bass' | 'pad' | 'kick' | 'snare' | 'hat' }>; lead: OscillatorType; bass: OscillatorType }
export const MOODS: Record<'calm' | 'playful' | 'tense', { scale: number[]; root: number; bpm: number; lead: OscillatorType; bass: OscillatorType; swing: number; density: number; drums: boolean }>;
export const EFFECTS: Record<string, object[]>;
export const EVENT_SOUNDS: Record<string, string | null>;
export function compose(options?: { seed?: any; mood?: 'calm' | 'playful' | 'tense'; bars?: number }): Song;
export function moodOf(game: Game): 'calm' | 'playful' | 'tense' | null;
/** Music and effects for a game in the page (the context starts on the first press). */
export function createSound(game: Game, options?: { context?: AudioContext; seed?: any }): { readonly context: AudioContext | null; readonly muted: boolean; mood: string | null; heard: string[]; start(): void; stop(): void; play(effect: string): void; hear(event: { type: string }): void; mute(on?: boolean): boolean; close(): void };
export function renderMusic(song: Song, seconds?: number, OfflineContext?: typeof OfflineAudioContext): Promise<AudioBuffer>;

// ── @clarity-js/engine/view ──
/** The game in the page: drawn on a canvas in its look; keys, touch, a pad, or an agent through its contract. Returns unmount. */
export function mountGame(el: Element, game: Game, rules?: Rules, options?: { level?: number; seed?: any }): () => void;
export function GameView(props: { game: Game; rules?: Rules; level?: number; seed?: any }): Node;

// ── @clarity-js/engine/node ──
export function readGame(dir: string): Promise<{ dir: string; text: string; validation: Validation; game: Game | null; rules: Rules }>;
export function createGame(options: { pitch: string; dir?: string; base?: string; kit?: Game['kit']; goal?: Level['goal']; style?: Style; seeds?: number; overwrite?: boolean }): Promise<{ dir: string; game: Game; report: Report; rounds: Array<{ fixed: string[] }>; files: string[] }>;
export function playGame(dir: string, options?: { seeds?: number; bots?: BotName[]; seconds?: number; turns?: number }): Promise<Report | { ok: false; validation: Validation }>;
export function formatReport(report: Report | { validation: Validation }): string;

// ── @clarity-js/engine/editor ──
/** A level editor in the page: maps painted cell by cell, other levels as forms; Play, Ask the bots, download. Returns unmount. */
export function mountEditor(el: Element, game: Game, rules?: Rules, options?: { onChange?: (game: Game) => void; level?: number }): () => void;
export function LevelEditor(props: { game: Game; rules?: Rules; onChange?: (game: Game) => void; level?: number }): Node;
/** The map characters of each map kit: [character, label, palette index]. */
export const TILES: Record<'platformer' | 'top-down' | 'push', Array<[string, string, number]>>;
