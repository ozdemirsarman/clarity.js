// @clarity-js/gl/assets — the asset step of the build (Node).

export interface AssetOptions {
  /** Pack models (.glb, and .gltf with its files beside it) and name what is in them. Default true. */
  models?: boolean;
  /** Pack `.png?texture` and `.jpg?texture` pictures for the GPU. Default true. */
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

export function packModel(input: Uint8Array | ArrayBuffer | { json: any; bin: Uint8Array }, options?: { positionBits?: number; uvBits?: number; reorder?: boolean; /** Take the model's own pictures out of the file and hand them back, to be packed for the GPU. */ pictures?: boolean }): { bytes: Uint8Array; info: ModelInfo; /** With `pictures`: the pictures that were taken out (colours: srgb true; numbers such as normals: false). */ pictures: { index: number; name: string; bytes: Uint8Array; mime: 'image/png' | 'image/jpeg'; srgb: boolean }[] };
export function readGLB(bytes: Uint8Array | ArrayBuffer): { json: any; bin: Uint8Array };
export function writeGLB(model: { json: any; bin: Uint8Array }): Uint8Array;
/** A .gltf whose numbers and pictures are in other files, gathered into one buffer as a .glb has them. read(uri): the bytes of a file it names. */
export function gatherGLTF(source: string | Uint8Array | ArrayBuffer | object, read?: (uri: string) => Uint8Array | ArrayBuffer): { json: any; bin: Uint8Array; files: string[] };
export function describe(json: any, before?: number, after?: number): ModelInfo;
export function modelTypes(info: ModelInfo, file: string): string;
export function modelModule(info: ModelInfo, url: string, packed: boolean, pictures?: ({ src: string; bc: string; etc: string; width: number; height: number; alpha: boolean; srgb: boolean } | null)[] | null): string;
export function packTexture(input: Uint8Array | ArrayBuffer | Picture, options?: { srgb?: boolean; mipmaps?: boolean; maxSize?: number }): { bc: Uint8Array; etc: Uint8Array; info: TextureInfo };
export function encodeBlocks(picture: Picture, format: 'bc1' | 'bc3' | 'etc2' | 'etc2a'): Uint8Array;
export function resize(picture: Picture, width: number, height: number, srgb?: boolean): Picture;
export function decodePNG(bytes: Uint8Array | ArrayBuffer): Picture & { alpha: boolean };
export function encodePNG(picture: Picture): Uint8Array;

/** A solid's triangles (buildSolid) → a .glb file's bytes: one mesh with its corners, normals and colours, one material. */
export function solidGLB(mesh: { position: Float32Array; normal?: Float32Array; index: ArrayLike<number>; color?: Float32Array }, options?: { name?: string; roughness?: number; metalness?: number }): Uint8Array;
/** A picture of a solid from four sides (front and right above, top and a corner below), as RGBA. */
export function solidPicture(mesh: { position: Float32Array; normal?: Float32Array; index: ArrayLike<number>; color?: Float32Array }, options?: { size?: number; background?: [number, number, number] }): Picture & { sides: string[] };
/** The same picture as a PNG file's bytes. */
export function solidPNG(mesh: { position: Float32Array; normal?: Float32Array; index: ArrayLike<number>; color?: Float32Array }, options?: { size?: number; background?: [number, number, number] }): Uint8Array;
/** A JPEG read into RGBA: baseline or progressive, grey or colour, turned the way its camera says. */
export function decodeJPEG(bytes: Uint8Array | ArrayBuffer): Picture & { alpha: false };
/** How large a JPEG is, as it will be shown, without reading its picture. */
export function jpegSize(bytes: Uint8Array | ArrayBuffer): { width: number; height: number };
export const TEXTURE_TYPES: string;
