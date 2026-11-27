// @clarity-js/fx — type definitions
import type * as THREE from 'three';

export declare const GLSL: {
  /** ACES filmic tone mapping: `vec3 aces(vec3)`. */
  aces: string;
  /** Linear → sRGB: `vec3 toSRGB(vec3)`. The last pass of a pipeline must do this. */
  srgb: string;
  /** Interleaved gradient noise: `float ign(vec2)`. */
  ign: string;
  /** `float hash12(vec2)`. */
  hash: string;
};

export interface Pass<U extends Record<string, THREE.IUniform> = Record<string, THREE.IUniform>> {
  material: THREE.RawShaderMaterial;
  uniforms: U;
  /** Draw the pass into `target` (null = the screen). */
  render(renderer: THREE.WebGLRenderer, target?: THREE.WebGLRenderTarget | null): void;
  dispose(): void;
}

/** A full-screen shader pass (GLSL ES 3). The fragment shader gets `in vec2 vUv` and declares its own `out vec4`. */
export declare function createPass<U extends Record<string, THREE.IUniform>>(
  fragment: string,
  uniforms?: U,
  options?: { defines?: Record<string, string | number>; blending?: THREE.Blending },
): Pass<U>;

/** An HDR (half-float) render target. `depth: true` adds a depth texture you can sample; `samples` enables MSAA. */
export declare function createTarget(
  width: number,
  height: number,
  options?: { depth?: boolean; samples?: number; type?: THREE.TextureDataType; filter?: THREE.MagnificationTextureFilter; wrap?: THREE.Wrapping; format?: THREE.PixelFormat },
): THREE.WebGLRenderTarget;

export interface Bloom {
  uniforms: { threshold: THREE.IUniform<number>; knee: THREE.IUniform<number>; spread: THREE.IUniform<number> };
  /** Size of the texture you will pass to render(). */
  setSize(width: number, height: number): void;
  /** Returns a half-resolution texture to add to the image. */
  render(renderer: THREE.WebGLRenderer, texture: THREE.Texture): THREE.Texture;
  dispose(): void;
}

/** A wide, stable bloom: 13-tap downsample chain with a Karis average, tent upsample. */
export declare function createBloom(options?: { levels?: number; threshold?: number; knee?: number; spread?: number }): Bloom;

export interface Feedback<U extends Record<string, THREE.IUniform> = Record<string, THREE.IUniform>> {
  /** The pass's uniforms: `tPrev` (the previous state), `uTexel`, and yours. */
  uniforms: U & { tPrev: THREE.IUniform<THREE.Texture | null>; uTexel: THREE.IUniform<THREE.Vector2> };
  /** A uniform object that always holds the latest state: share it with your materials. */
  uniform: THREE.IUniform<THREE.Texture>;
  readonly texture: THREE.Texture;
  step(renderer: THREE.WebGLRenderer): void;
  clear(renderer: THREE.WebGLRenderer): void;
  dispose(): void;
}

/** A texture that feeds back into itself: trails, wakes, ink, heat. */
export declare function createFeedback<U extends Record<string, THREE.IUniform>>(
  width: number,
  height: number,
  fragment: string,
  uniforms?: U,
  options?: { type?: THREE.TextureDataType; filter?: THREE.MagnificationTextureFilter; wrap?: THREE.Wrapping },
): Feedback<U>;

/** Tileable 3D value noise (R8, trilinear, repeating). */
export declare function noiseTexture3D(size?: number, seed?: number): THREE.Data3DTexture;

export interface AutoScale {
  /** Current render scale, 1 … min. */
  scale: number;
  /** Call once a frame. Returns true when `scale` dropped: re-allocate your targets. */
  tick(dt: number): boolean;
}

/** Lowers the render scale when the frame rate stays under `fps`. It only steps down. */
export declare function createAutoScale(options?: { fps?: number; min?: number; step?: number; settle?: number }): AutoScale;
