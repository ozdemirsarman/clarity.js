// @clarity-js/gl/webgpu — the renderer on WebGPU, and the translator that feeds it.

import type { Renderer, Backend } from './index';

/**
 * The renderer on WebGPU: what createRenderer() gives, with `backend: 'webgpu'`, `device` and
 * flush(). Rejects when the browser has no WebGPU or gives no adapter; the canvas is then
 * untouched and createRenderer(canvas) still works on it.
 */
export function createGPURenderer(canvas: HTMLCanvasElement, options?: { alpha?: boolean; antialias?: boolean; powerPreference?: 'high-performance' | 'low-power'; /** A device a headset can take pictures from (a scene with xr asks for it itself). */ xr?: boolean }): Promise<Renderer>;
/** For <Scene backend={ webgpu }>: the renderer on WebGPU, or null where there is none. (The one in '@clarity-js/gl' fetches this file only when it is needed.) */
export const webgpu: Backend;

export interface Translated {
  /** WGSL for the vertex stage, the fragment stage, or (with `feedback`) one compute stage. */
  vertex: string | null; fragment: string | null; compute: string | null;
  /** The uniforms of both stages, gathered into one block (group 0, binding 0): where each sits. */
  uniforms: { name: string; type: string; length: number; offset: number; stride?: number }[];
  uniformBytes: number;
  /** Each sampler is a texture at `binding` and a sampler at `binding + 1`. */
  samplers: { name: string; type: string; binding: number; vertex?: boolean; fragment?: boolean }[];
  attributes: { name: string; type: string; location: number; columns: number; size: number }[];
  /** The vertex shader sets gl_PointSize. */
  pointSize: boolean;
  inputs?: { name: string; size: number; binding: number }[];
  outputs?: { name: string; attribute?: string; size?: number; binding?: number; type?: string; location?: number }[];
}
/**
 * GLSL ES 3.00 → WGSL: the shaders of a material, as it has them.
 * points: the geometry is points and the shader sets gl_PointSize (each is drawn as a square).
 * feedback: { out: 'attribute' } — no fragment shader: the vertex shader becomes a compute shader over buffers;
 * sizes: how those buffers are laid out; lookup: { functionName: 'attribute' } reads any element by its number.
 * lines: for tools: the first line of WGSL made from a statement ends in `//@` and the line of the GLSL it was written on.
 * An error it throws has `stage` ('vertex', 'fragment', or '' when it is the pair that does not fit) and `line` (of that shader's GLSL; 0 when none).
 */
export function translate(shaders: { vertex: string; fragment?: string | null; defines?: Record<string, string | number>; points?: boolean; feedback?: Record<string, string> | null; sizes?: Record<string, number>; lookup?: Record<string, string> | null; lines?: boolean }): Translated;
