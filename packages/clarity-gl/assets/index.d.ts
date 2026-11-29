// @clarity-js/gl/assets — the asset step of the build (Node).

export interface AssetOptions {
  /** Pack .glb models and name what is in them. Default true. */
  models?: boolean;
  /** Pack `.png?texture` pictures for the GPU. Default true. */
  textures?: boolean;
  /** Write name.d.glb.ts beside each model. Default true. */
  types?: boolean;
  /** Packs in a build and not while developing; true or false to say otherwise. */
  pack?: boolean;
  /** Bits a number for positions (14; up to 16) and texture coordinates (12; up to 16). */
  positionBits?: number;
  uvBits?: number;
  /** The longest side of a packed picture. Default 4096. */
  maxSize?: number;
  /** A folder to keep packed pictures in between builds. */
  cache?: string;
}
export interface ModelInfo {
  nodes: string[]; meshes: string[]; materials: string[]; clips: string[];
  triangles: number; vertices: number;
  bounds: { min: [number, number, number]; max: [number, number, number] };
  bytes: { before: number; after: number };
}
export interface TextureInfo {
  width: number; height: number; alpha: boolean; srgb: boolean; levels: number;
  bytes: { before: number; bc: number; etc: number; onGPU: number; plainOnGPU: number };
}
export interface Picture { width: number; height: number; data: Uint8Array; alpha?: boolean }

/** A Vite and Rollup plugin. */
export default function assets(options?: AssetOptions): { name: string; enforce: 'pre'; configResolved(config: any): void; load(id: string): { code: string; map: null } | null };

export function packModel(input: Uint8Array | ArrayBuffer | { json: any; bin: Uint8Array }, options?: { positionBits?: number; uvBits?: number; reorder?: boolean }): { bytes: Uint8Array; info: ModelInfo };
export function readGLB(bytes: Uint8Array | ArrayBuffer): { json: any; bin: Uint8Array };
export function writeGLB(model: { json: any; bin: Uint8Array }): Uint8Array;
export function describe(json: any, before?: number, after?: number): ModelInfo;
export function modelTypes(info: ModelInfo, file: string): string;
export function modelModule(info: ModelInfo, url: string, packed: boolean): string;
export function packTexture(input: Uint8Array | ArrayBuffer | Picture, options?: { srgb?: boolean; mipmaps?: boolean; maxSize?: number }): { bc: Uint8Array; etc: Uint8Array; info: TextureInfo };
export function encodeBlocks(picture: Picture, format: 'bc1' | 'bc3' | 'etc2' | 'etc2a'): Uint8Array;
export function resize(picture: Picture, width: number, height: number, srgb?: boolean): Picture;
export function decodePNG(bytes: Uint8Array | ArrayBuffer): Picture & { alpha: boolean };
export function encodePNG(picture: Picture): Uint8Array;
export const TEXTURE_TYPES: string;
