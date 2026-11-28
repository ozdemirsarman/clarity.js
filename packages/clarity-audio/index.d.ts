// @clarity-js/audio — types

/** Hz, or a note's name: 'A4', 'C#5', 'Bb3'. */
export type Pitch = number | string;
export interface Recipe {
  name?: string;
  wave?: 'sine' | 'square' | 'saw' | 'triangle' | 'noise';
  /** A pitch, or [from, to]: it slides. For 'noise': how many times a second the noise changes (left out: hiss). */
  freq?: Pitch | [Pitch, Pitch];
  /** Seconds (0.2). */
  time?: number;
  /** Seconds to rise and to fall. */
  attack?: number; release?: number;
  /** 0 … 1 (0.5). */
  volume?: number;
  sustain?: number;
  /** Louder at the start. */
  punch?: number;
  /** How much of a square wave is high (0.5). */
  duty?: number;
  /** [semitones, times a second] */
  vibrato?: [number, number] | { depth?: number; rate?: number };
  /** Jump by these semitones as it goes, every `stepTime` seconds: a coin, an arpeggio. */
  steps?: number[]; stepTime?: number;
  /** A low-pass at Hz, or [from, to]: it sweeps. q: how much it rings. */
  filter?: number | [number, number]; q?: number;
  highpass?: number;
  /** 0 … 1 of hiss mixed in. */
  noise?: number;
  /** Another run of chance. */
  seed?: number;
  /** Seconds in, when it is a layer. */
  at?: number;
  /** Recipes sounding together. */
  layers?: Recipe[];
}
/** A recipe → its samples (one channel, -1 … 1). The same recipe gives the same samples. */
export function renderSound(recipe: Recipe, sampleRate?: number): Float32Array;
/** How long a recipe sounds, in seconds. */
export function soundLength(recipe: Recipe): number;
/** 'A4' → 440. A number passes through. */
export function noteToHz(note: Pitch): number;
/** Notes one after another: 'C5 E5 G5 . C6' ('.' a rest, '-' holds the note before it). step: seconds a note. */
export function tune(notes: string, options?: Recipe & { step?: number }): Recipe;
/** Sounds a game needs, as recipes. Another number gives another take of the same kind of sound. */
export const sfx: Record<'coin' | 'jump' | 'laser' | 'hit' | 'explosion' | 'powerup' | 'hurt' | 'blip' | 'step', (seed?: number) => Recipe>;

/** One value, or [least, most]: picked by chance each time. */
export type Around = number | [number, number];
export interface PlayOptions {
  volume?: Around; rate?: Around;
  /** Hundredths of a semitone. */
  detune?: Around;
  /** -1 left … 1 right. */
  pan?: number;
  /** It comes from there (see audio.listener). */
  position?: [number, number, number] | number[] | Float32Array | null;
  loop?: boolean;
  /** Seconds from now. */
  delay?: number;
  /** Seconds into the sound. */
  offset?: number;
  fadeIn?: number;
  /** Do not let it go if nobody has touched the page yet: play it when they do. */
  keep?: boolean;
  bus?: string;
  hrtf?: boolean; refDistance?: number; maxDistance?: number; rolloff?: number;
}
export interface Voice {
  readonly playing: boolean;
  volume: number; rate: number; pan: number;
  position: PlayOptions['position'];
  /** Stop it, fading over `fade` seconds (0.02). */
  stop(fade?: number): void;
  /** Resolves when it has ended or was stopped. */
  ended: Promise<void>;
}
export interface SoundOptions {
  name?: string;
  /** 'sfx' */
  bus?: string;
  volume?: number;
  /** How many may sound at once (8): the oldest gives way. */
  voices?: number;
  /** The least time between two starts (0.03 s). */
  gap?: number;
  /** For samples you made yourself (44100). */
  sampleRate?: number;
  refDistance?: number; maxDistance?: number; rolloff?: number;
}
export interface Sound {
  name: string; bus: string; volume: number; voices: number; gap: number;
  readonly duration: number; readonly loaded: boolean; readonly playing: boolean;
  /** Resolves when it can be played at once. */
  ready: Promise<Sound>;
  play(options?: PlayOptions): Voice;
  stop(fade?: number): void;
}
export interface Music {
  name: string; sound: Sound; ready: Promise<Sound>;
  readonly playing: boolean; volume: number;
  /** Bring it in over `fade` seconds; the piece that was playing goes out over the same time. */
  play(options?: { fade?: number; restart?: boolean }): Music;
  stop(options?: { fade?: number }): Music;
  /** Stop, remembering where. */
  pause(options?: { fade?: number }): Music;
}
export interface Bus { name: string; volume: number; muted: boolean }
export type AudioState = 'off' | 'waiting' | 'running' | 'paused';
export interface AudioSystem {
  /** A recipe, samples, an AudioBuffer, or the address of a file (it loads in the background). */
  sound(source: Recipe | Float32Array | AudioBuffer | string, options?: SoundOptions): Sound;
  music(source: Recipe | Float32Array | AudioBuffer | string, options?: { loop?: boolean; volume?: number; name?: string; bus?: string }): Music;
  load(url: string, options?: SoundOptions): Promise<Sound>;
  readonly context: BaseAudioContext | null;
  readonly state: AudioState;
  onState(fn: (state: AudioState) => void): () => void;
  /** Let sound through: call it from a click or a key handler (the first touch of the page calls it too). */
  unlock(): Promise<AudioState>;
  volume: number; muted: boolean;
  bus(name: string): Bus;
  pause(): AudioSystem; resume(): AudioSystem;
  stopAll(fade?: number): AudioSystem;
  listener: {
    position: number[];
    set(position: ArrayLike<number>, forward?: ArrayLike<number>, up?: ArrayLike<number>): AudioSystem['listener'];
    /** Anything with `position` and a `view` matrix: a @clarity-js/gl Camera. */
    follow(camera: { position: ArrayLike<number>; view?: ArrayLike<number> }): AudioSystem['listener'];
  };
  /** The last sounds asked for (up to 64). */
  played: Array<{ name: string; bus: string; time: number; volume: number }>;
  heard(name: string): number;
  clearLog(): AudioSystem;
  dispose(): void;
}
export function createAudio(options?: { volume?: number; muted?: boolean; buses?: string[]; pauseWhenHidden?: boolean; context?: BaseAudioContext | null }): AudioSystem;
/** One sound system for the page. */
export const audio: AudioSystem;
