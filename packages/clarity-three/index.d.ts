// Type definitions for @clarity-js/three

import type * as THREE_NS from 'three';

/** A prop may be a plain value, a signal/computed, or a getter function. */
export type Reactive<T> = T | { get(): T } | (() => T);
export type Vec3 = [number, number, number] | { x?: number; y?: number; z?: number } | number;
export type ColorValue = string | number | THREE_NS.Color;
type Ref<T> = { set(v: T): void } | ((v: T) => void) | { current: T | null };

export interface PointerEvent3D {
  type: string;
  /** The object whose handler is running (the event bubbles up the scene graph). */
  object: THREE_NS.Object3D;
  /** The object the ray actually hit. */
  hit?: THREE_NS.Object3D;
  point?: THREE_NS.Vector3;
  distance?: number;
  uv?: THREE_NS.Vector2;
  face?: THREE_NS.Face | null;
  nativeEvent: Event;
  stopPropagation(): void;
}

export interface Object3DProps {
  name?: Reactive<string>;
  position?: Reactive<Vec3>;
  rotation?: Reactive<Vec3>;
  scale?: Reactive<Vec3>;
  'position-x'?: Reactive<number>; 'position-y'?: Reactive<number>; 'position-z'?: Reactive<number>;
  'rotation-x'?: Reactive<number>; 'rotation-y'?: Reactive<number>; 'rotation-z'?: Reactive<number>;
  'scale-x'?: Reactive<number>; 'scale-y'?: Reactive<number>; 'scale-z'?: Reactive<number>;
  lookAt?: Reactive<Vec3>;
  visible?: Reactive<boolean>;
  castShadow?: Reactive<boolean>;
  receiveShadow?: Reactive<boolean>;
  renderOrder?: Reactive<number>;
  /** Merged into object.userData; userData.ai is reported by describeScene(). */
  userData?: Reactive<Record<string, unknown>>;
  ref?: Ref<THREE_NS.Object3D>;
  children?: unknown;
  onClick?: (e: PointerEvent3D) => void;
  onDoubleClick?: (e: PointerEvent3D) => void;
  onPointerDown?: (e: PointerEvent3D) => void;
  onPointerUp?: (e: PointerEvent3D) => void;
  onPointerMove?: (e: PointerEvent3D) => void;
  onPointerOver?: (e: PointerEvent3D) => void;
  onPointerOut?: (e: PointerEvent3D) => void;
  onContextMenu?: (e: PointerEvent3D) => void;
}

export type GeometryName = 'box' | 'sphere' | 'plane' | 'circle' | 'cylinder' | 'cone' | 'capsule' | 'torus' |
  'torusKnot' | 'ring' | 'icosahedron' | 'dodecahedron' | 'octahedron' | 'tetrahedron';
export type MaterialName = 'standard' | 'physical' | 'basic' | 'lambert' | 'phong' | 'toon' | 'normal' | 'depth';

export interface MeshProps extends Object3DProps {
  geometry?: Reactive<GeometryName | THREE_NS.BufferGeometry>;
  /** Constructor arguments of the geometry, e.g. [width, height, depth] for a box. */
  args?: Reactive<unknown[]>;
  material?: Reactive<MaterialName | THREE_NS.Material>;
  color?: Reactive<ColorValue>;
  emissive?: Reactive<ColorValue>;
  emissiveIntensity?: Reactive<number>;
  metalness?: Reactive<number>;
  roughness?: Reactive<number>;
  opacity?: Reactive<number>;
  transparent?: Reactive<boolean>;
  wireframe?: Reactive<boolean>;
  flatShading?: Reactive<boolean>;
  side?: Reactive<'front' | 'back' | 'double' | number>;
  /** A URL (loaded once, shared, freed when unused) or a THREE.Texture. Same for the other *Map props. */
  map?: Reactive<string | THREE_NS.Texture | null>;
  normalMap?: Reactive<string | THREE_NS.Texture | null>;
  roughnessMap?: Reactive<string | THREE_NS.Texture | null>;
  metalnessMap?: Reactive<string | THREE_NS.Texture | null>;
  emissiveMap?: Reactive<string | THREE_NS.Texture | null>;
  [materialProp: string]: unknown;
}

export interface EffectsPipeline {
  render(dt: number): void;
  setSize?(width: number, height: number): void;
  setPixelRatio?(ratio: number): void;
  dispose?(): void;
}

export interface SceneApi {
  scene: THREE_NS.Scene;
  readonly camera: THREE_NS.Camera;
  readonly renderer: unknown;
  /** 'webgpu' | 'webgl2' (WebGPU renderer on its WebGL backend) | 'webgl' | 'custom' */
  readonly backend: string | null;
  readonly controls: unknown;
  readonly effects: EffectsPipeline | null;
  readonly renders: number;
  canvas: HTMLCanvasElement;
  el: HTMLElement;
  invalidate(): void;
  screenshot(type?: string): string;
}

export interface SceneProps {
  camera?: Reactive<{ fov?: number; near?: number; far?: number; zoom?: number; position?: Vec3; lookAt?: Vec3 }>;
  background?: Reactive<ColorValue | THREE_NS.Texture | null>;
  fog?: Reactive<{ color?: ColorValue; near?: number; far?: number } | [ColorValue, number, number] | null>;
  shadows?: Reactive<boolean | 'basic' | 'vsm'>;
  /** 'auto' (default): WebGPU when the browser has an adapter, else WebGL. */
  renderer?: 'auto' | 'webgpu' | 'webgl' | ((canvas: HTMLCanvasElement, opts: object) => unknown);
  /** 'auto' (default): render on change and while frame() callbacks run; 'always'; 'demand' (only on change/invalidate()). */
  frameloop?: Reactive<'auto' | 'always' | 'demand'>;
  toneMapping?: Reactive<'aces' | 'agx' | 'neutral' | 'linear' | 'cineon' | 'reinhard' | 'none'>;
  /** Maximum device pixel ratio (default 2). */
  dpr?: Reactive<number>;
  antialias?: boolean;
  alpha?: boolean;
  controls?: 'orbit' | ((camera: THREE_NS.Camera, canvas: HTMLCanvasElement) => unknown);
  /**
   * Post-processing: return a pipeline that renders instead of renderer.render — e.g. an
   * EffectComposer with UnrealBloomPass. setSize/setPixelRatio are called on resize.
   */
  effects?: (ctx: { renderer: unknown; scene: THREE_NS.Scene; camera: THREE_NS.Camera; canvas: HTMLCanvasElement }) =>
    EffectsPipeline | Promise<EffectsPipeline>;
  /** Set to false to keep the cursor unchanged over clickable meshes. */
  cursor?: Reactive<boolean>;
  width?: Reactive<string>;
  height?: Reactive<string>;
  class?: Reactive<string>;
  style?: Reactive<string>;
  onCreated?: (api: SceneApi) => void;
  ref?: Ref<SceneApi>;
  children?: unknown;
}

export interface LightProps extends Object3DProps {
  color?: Reactive<ColorValue>;
  intensity?: Reactive<number>;
}
export interface ShadowLightProps extends LightProps {
  shadowMapSize?: Reactive<number>;
  shadowBias?: Reactive<number>;
  /** Half-size of a directional light's shadow camera. */
  shadowCameraSize?: Reactive<number>;
}

export declare function Scene(props?: SceneProps): HTMLElement;
export declare function Mesh(props?: MeshProps): HTMLElement;
export declare function Group(props?: Object3DProps): HTMLElement;
export declare function Primitive(props?: Object3DProps & { object: Reactive<THREE_NS.Object3D> }): HTMLElement;
export declare function Camera(props?: Object3DProps & { fov?: Reactive<number>; near?: Reactive<number>; far?: Reactive<number>; active?: Reactive<boolean> }): HTMLElement;
export declare function AmbientLight(props?: LightProps): HTMLElement;
export declare function HemisphereLight(props?: LightProps & { groundColor?: Reactive<ColorValue> }): HTMLElement;
export declare function DirectionalLight(props?: ShadowLightProps & { target?: Reactive<Vec3> }): HTMLElement;
export declare function PointLight(props?: ShadowLightProps & { distance?: Reactive<number>; decay?: Reactive<number> }): HTMLElement;
export declare function SpotLight(props?: ShadowLightProps & { distance?: Reactive<number>; angle?: Reactive<number>; penumbra?: Reactive<number>; decay?: Reactive<number>; target?: Reactive<Vec3> }): HTMLElement;

export interface ModelProps extends Object3DProps {
  src: Reactive<string>;
  /** Clip name or index; changing it cross-fades. */
  animation?: Reactive<string | number | null>;
  animationSpeed?: Reactive<number>;
  onLoad?: (model: { scene: THREE_NS.Object3D; animations: THREE_NS.AnimationClip[]; gltf: unknown }) => void;
  onError?: (error: unknown) => void;
}
export declare function Model(props: ModelProps): HTMLElement;
export declare function loadGLTF(src: string): Promise<{ scene: THREE_NS.Group; animations: THREE_NS.AnimationClip[] }>;
export declare function clearModelCache(src?: string): Promise<void>;
export declare function setGLTFLoader(loader: unknown): void;

export interface SceneEntry { name: string; type: string; position: [number, number, number]; visible: boolean; data?: unknown; }
/** Named objects with world positions (all objects with { all: true }); userData.ai → data. */
export declare function describeScene(sceneOrApi: THREE_NS.Object3D | SceneApi, options?: { all?: boolean; digits?: number }): SceneEntry[];

export declare function createRenderer(canvas: HTMLCanvasElement, options?: { renderer?: SceneProps['renderer']; antialias?: boolean; alpha?: boolean }): Promise<unknown>;
export declare function setRendererFactory(factory: ((canvas: HTMLCanvasElement, opts: object) => unknown) | null): void;
/** Request a render of every live <Scene> (after changing three.js objects by hand). */
export declare function invalidate(): void;
export declare const GEOMETRIES: Record<GeometryName, unknown>;
export declare const MATERIALS: Record<MaterialName, unknown>;

export { frame, frame as useFrame, clock } from '@ozsarman/clarityjs/game-loop';
export * as THREE from 'three';
