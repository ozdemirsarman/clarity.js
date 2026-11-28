// Types for @clarity-js/gl — Clarity's own 3D renderer (WebGL2, no dependencies).
// Angles are radians. Colours are '#rrggbb' (as written) or [r, g, b] (linear light).
// Vectors, quaternions and matrices are plain arrays or Float32Arrays.

export type Vec3 = [number, number, number] | Float32Array | number[];
export type Quat = [number, number, number, number] | Float32Array | number[];
export type Mat4 = Float32Array | number[];
export type Colour = string | [number, number, number] | number[];
/** A value, a Clarity signal, or a function that returns it: every prop of the components may be any of the three. */
export type MaybeReactive<T> = T | { get(): T } | (() => T);

// ── geometry, materials, textures ─────────────────────────────────────────────

export interface AttributeInit {
  data: Float32Array | Uint8Array | Uint16Array | Uint32Array | number[];
  /** Numbers per corner (3), or 16 for one matrix per copy. */
  size?: number;
  /** One value per copy instead of per corner. */
  instanced?: boolean;
  /** The data changes often. */
  dynamic?: boolean;
}
export interface GeometryInit {
  attributes: Record<string, AttributeInit>;
  index?: Uint16Array | Uint32Array | number[];
  count?: number;
  instances?: number;
  mode?: 'triangles' | 'lines' | 'points';
}
export class Geometry {
  constructor(init: GeometryInit);
  attributes: Record<string, AttributeInit & { version: number }>;
  index: Uint16Array | Uint32Array | null;
  count: number;
  /** How many copies to draw (instancing). Undefined: one, not instanced. */
  instances: number | undefined;
  mode: 'triangles' | 'lines' | 'points';
  /** Say that an attribute's data (or 'index') changed, so it is sent to the GPU again. */
  touch(name: string): void;
  dispose(): void;
}

export interface Uniform<T = any> { value: T }
export type Uniforms = Record<string, Uniform>;
export type Blend = null | 'alpha' | 'add';
export interface MaterialInit {
  vertex: string;
  fragment: string;
  uniforms?: Uniforms;
  defines?: Record<string, string | number>;
  blend?: Blend;
  depthTest?: boolean;
  depthWrite?: boolean;
  cull?: 'back' | 'front' | 'none';
  polygonOffset?: null | [number, number];
  colorWrite?: boolean;
}
export interface Material extends Required<Omit<MaterialInit, 'polygonOffset'>> {
  polygonOffset: null | [number, number];
}
/** A material is its two shaders, the values they read, and how it meets the depth buffer. */
export function material(init: MaterialInit): Material;

export type TextureFormat = 'rgba8' | 'srgb8' | 'rgba16f' | 'rgba32f' | 'r8';
export interface TextureInit {
  width: number;
  height?: number;
  /** More than 0: a cube of bytes (sampler3D), e.g. the data from noise3D(). */
  depth?: number;
  data?: ArrayBufferView | TexImageSource | null;
  format?: TextureFormat;
  filter?: 'linear' | 'nearest';
  wrap?: 'clamp' | 'repeat';
  mipmap?: boolean;
}
export class Texture {
  constructor(init: TextureInit);
  width: number; height: number; depth: number;
  data: ArrayBufferView | TexImageSource | null;
  version: number;
  /** Say that `data` changed. */
  touch(): void;
  dispose(): void;
}

// ── the scene graph ───────────────────────────────────────────────────────────

export interface LightInfo {
  kind: 'sun' | 'sky' | 'ambient' | 'point';
  color?: Colour; intensity?: number;
  groundColor?: Colour;
  target?: Vec3; castShadow?: boolean; mapSize?: number; extent?: number;
  distance?: number; decay?: number;
}
export class Node {
  constructor(geometry?: Geometry | null, material?: Material | null);
  geometry: Geometry | null;
  material: Material | null;
  position: Vec3;
  /** [pitch, heading, roll]: heading (y) first, then pitch (x), then roll (z). */
  rotation: Vec3;
  /** Set it and the rotation above is ignored. */
  quaternion: Quat | null;
  scale: Vec3;
  visible: boolean;
  /** Draw order within solid things, and within things that blend. */
  order: number;
  layers: number;
  children: Node[];
  parent: Node | null;
  world: Mat4;
  name?: string;
  skin?: Skin | null;
  light?: LightInfo;
  add(...nodes: Node[]): this;
  remove(node: Node): this;
  updateWorld(parent: Mat4 | null): void;
}
/** A skeleton: joints are Nodes; the bones reach the vertex shader as a float texture. */
export class Skin {
  constructor(joints: Node[], inverse?: Float32Array | number[] | null);
  joints: Node[];
  inverse: Float32Array | number[] | null;
  /** One matrix a bone, in the world. */
  matrices: Float32Array;
  texture: Texture;
  /** Read where the joints are into the bones. The renderer calls this. */
  update(): void;
}
export interface Ray { origin: Vec3; direction: Vec3 }
export class Camera {
  position: Vec3; aspect: number; fov: number; near: number; far: number;
  view: Mat4; projection: Mat4; viewProjection: Mat4;
  perspective(fov: number, aspect: number, near: number, far: number): this;
  ortho(left: number, right: number, bottom: number, top: number, near: number, far: number): this;
  place(eye: Vec3, target: Vec3, up?: Vec3): this;
  shift(dx: number, dy: number, dz: number): this;
  /** World → screen, −1 … 1. */
  project(point: Vec3, out?: Vec3): Vec3;
  /** Screen (−1 … 1) → a ray into the scene. */
  ray(x: number, y: number): Ray;
  /** Screen → the point on the plane y = height, or null if the ray never meets it. */
  toGround(x: number, y: number, height?: number, out?: Vec3): Vec3 | null;
}

// ── the renderer ──────────────────────────────────────────────────────────────

export interface GpuTexture { tex: WebGLTexture | null; width: number; height: number; update(pixels: ArrayBufferView | TexImageSource): void; dispose(): void }
export interface TargetOptions {
  format?: TextureFormat;
  depth?: false | true | 'texture' | 'shadow';
  samples?: number;
  filter?: 'linear' | 'nearest';
  wrap?: 'clamp' | 'repeat';
}
export interface Target { width: number; height: number; texture: GpuTexture | null; depthTexture: GpuTexture | null; dispose(): void }
export interface RendererStats { calls: number; triangles: number; programs: number; frames: number; /** How many times a lost context came back. */ restored: number }
export interface Renderer {
  gl: WebGL2RenderingContext;
  canvas: HTMLCanvasElement;
  stats: RendererStats;
  readonly width: number;
  readonly height: number;
  /** The browser took the context away. Drawing does nothing until it is given back. */
  readonly lost: boolean;
  /** Call `fn` each time a lost context has come back and everything is on the GPU again. Returns a function that stops it. */
  onRestore(fn: () => void): () => void;
  render(root: Node, camera: Camera, options?: { override?: Material | null; layers?: number }): void;
  /** One geometry with one material, no scene and no camera: full-screen passes. */
  draw(geometry: Geometry, material: Material): void;
  texture(init: TextureInit & { compare?: boolean }): GpuTexture;
  texture3D(init: { size: number; data: ArrayBufferView; filter?: 'linear' | 'nearest'; wrap?: 'clamp' | 'repeat' }): GpuTexture;
  target(width: number, height: number, options?: TargetOptions): Target;
  setTarget(target?: Target | null): void;
  clear(r?: number, g?: number, b?: number, a?: number, depth?: boolean): void;
  setSize(width: number, height: number): void;
  dispose(): void;
}
export function createRenderer(canvas: HTMLCanvasElement, options?: { alpha?: boolean; antialias?: boolean; preserveDrawingBuffer?: boolean }): Renderer;

// ── light and the ready materials ─────────────────────────────────────────────

export interface Lights {
  uniforms: Uniforms;
  sky(colour: Colour, groundColour: Colour, strength?: number): void;
  ambient(colour: Colour, strength?: number): void;
  sun(from: Vec3, colour: Colour, strength?: number, target?: Vec3): void;
  /** i: 0 … POINT_LIGHTS − 1. */
  point(i: number, position: Vec3, colour: Colour, strength?: number, reach?: number, decay?: number): void;
  fog(colour: Colour | null, options?: { near?: number; far?: number; density?: number }): void;
  castShadows(renderer: Renderer, root: Node, options?: { size?: number; extent?: number; near?: number; far?: number; layers?: number; bias?: number }): void;
  noShadows(renderer: Renderer): void;
  toScreen(on: boolean): void;
  dispose(): void;
}
export function createLights(): Lights;

export interface StandardParams {
  color?: Colour; emissive?: Colour; emissiveIntensity?: number;
  roughness?: number; metalness?: number;
  flatShading?: boolean; receiveShadow?: boolean;
  opacity?: number; side?: 'front' | 'back' | 'double';
}
export interface TexturedParams extends StandardParams {
  map?: Texture | null; normalMap?: Texture | null; normalScale?: number;
  /** Green: roughness, blue: metalness (as glTF packs them). */
  surfaceMap?: Texture | null; emissiveMap?: Texture | null;
  alphaTest?: number; transparent?: boolean;
}
export interface LitMaterial<P> extends Material { set(params: Partial<P>): this }
/** The lit material: colour, roughness, metalness, the scene's lights, fog and the sun's shadow. */
export function standard(lights: Lights, params?: StandardParams): LitMaterial<StandardParams>;
/** The lit material with pictures. The geometry needs `uv`. */
export function textured(lights: Lights, params?: TexturedParams): LitMaterial<TexturedParams>;
/** Shows its own colour whatever the light; fog still applies. */
export function basic(lights: Lights, params?: { color?: Colour; opacity?: number; side?: 'front' | 'back' | 'double'; blend?: Blend }): LitMaterial<{ color?: Colour; opacity?: number }>;
/** What a shadow pass draws everything with. */
export function depthMaterial(): Material;
/** GLSL for a shader of your own: shade(), sunShadow(), finish(). */
export const LIGHTS: string;
/** GLSL for a vertex shader of your own: `mat4 m = skinned(modelMatrix);` */
export const SKIN: string;
export const POINT_LIGHTS: number;
/** '#rrggbb' or [r, g, b] → [r, g, b] as written. */
export function rgb(colour: Colour): [number, number, number];
/** '#rrggbb' or [r, g, b] → linear light. */
export function linear(colour: Colour): [number, number, number];

// ── shapes: plain arrays of triangles (x, y, z, …), counter-clockwise from outside ─

export type Triangles = number[];
export function box(w: number, h: number, d: number): Triangles;
export function sphere(radius?: number, detail?: number): Triangles;
export function octahedron(radius?: number): Triangles;
export function torus(radius: number, tube: number, segments?: number, sides?: number): Triangles;
export function cylinder(radius: number, height: number, segments?: number, options?: { top?: number; open?: boolean }): Triangles;
export function cone(radius: number, height: number, segments?: number): Triangles;
/** profile: [[radius, y], …], turned round the y axis. */
export function lathe(profile: [number, number][], segments?: number): Triangles;
/** Upright, faces +z. */
export function plane(w: number, h: number): Triangles;
/** Lies at y = 0, faces up. */
export function ground(width: number, depth?: number): Triangles;
/** Pairs of points for mode: 'lines'. */
export function gridLines(size?: number, divisions?: number): number[];
export function translate<T extends number[] | Float32Array>(p: T, x: number, y: number, z: number): T;
export function scale<T extends number[] | Float32Array>(p: T, x: number, y?: number, z?: number): T;
export function rotateX<T extends number[] | Float32Array>(p: T, angle: number): T;
export function rotateY<T extends number[] | Float32Array>(p: T, angle: number): T;
export function rotateZ<T extends number[] | Float32Array>(p: T, angle: number): T;
/** crease 0: facets; 30 … 60 rounds round things and keeps edges; 180 rounds everything. */
export function normals(p: number[] | Float32Array, crease?: number): Float32Array;

// ── math ──────────────────────────────────────────────────────────────────────

export const vec3: {
  create(x?: number, y?: number, z?: number): Float32Array;
  set(out: Vec3, x: number, y: number, z: number): Vec3;
  copy(out: Vec3, a: Vec3): Vec3;
  add(out: Vec3, a: Vec3, b: Vec3): Vec3;
  sub(out: Vec3, a: Vec3, b: Vec3): Vec3;
  addScaled(out: Vec3, a: Vec3, b: Vec3, s: number): Vec3;
  scale(out: Vec3, a: Vec3, s: number): Vec3;
  cross(out: Vec3, a: Vec3, b: Vec3): Vec3;
  normalize(out: Vec3, a: Vec3): Vec3;
  dot(a: Vec3, b: Vec3): number;
  length(a: Vec3): number;
  [more: string]: (...args: any[]) => any;
};
export const quat: {
  create(): Float32Array;
  fromAxisAngle(out: Quat, axis: Vec3, angle: number): Quat;
  fromEulerYXZ(out: Quat, x: number, y: number, z: number): Quat;
  multiply(out: Quat, a: Quat, b: Quat): Quat;
  slerp(out: Quat, a: Quat, b: Quat, t: number): Quat;
  /** Turn a thing modelled along +z to face `direction`. */
  look(out: Quat, direction: Vec3, up?: Vec3): Quat;
  [more: string]: (...args: any[]) => any;
};
export const mat4: {
  create(): Float32Array;
  identity(out: Mat4): Mat4;
  copy(out: Mat4, a: Mat4): Mat4;
  multiply(out: Mat4, a: Mat4, b: Mat4): Mat4;
  invert(out: Mat4, a: Mat4): Mat4 | null;
  perspective(out: Mat4, fov: number, aspect: number, near: number, far: number): Mat4;
  ortho(out: Mat4, left: number, right: number, bottom: number, top: number, near: number, far: number): Mat4;
  compose(out: Mat4, position: Vec3, quaternion: Quat, scale: Vec3): Mat4;
  lookAt(out: Mat4, eye: Vec3, target: Vec3, up: Vec3): Mat4;
  transformPoint(out: Vec3, m: Mat4, point: Vec3): Vec3;
  [more: string]: (...args: any[]) => any;
};

// ── the pieces a lens is made of ──────────────────────────────────────────────

export interface Pass { uniforms: Uniforms; material: Material; render(renderer: Renderer, target?: Target | null): void }
/** A full-screen pass. The fragment shader gets `in vec2 vUv`. */
export function createPass(fragment: string, uniforms?: Uniforms, options?: { defines?: Record<string, string | number>; blend?: Blend }): Pass;
export interface Bloom { uniforms: Uniforms; setSize(w: number, h: number): void; render(texture: GpuTexture): GpuTexture; dispose(): void }
export function createBloom(renderer: Renderer, options?: { levels?: number; threshold?: number; knee?: number; spread?: number }): Bloom;
export interface Feedback { uniform: Uniform<GpuTexture>; readonly texture: GpuTexture; uniforms: Uniforms; step(): void; clear(): void; dispose(): void }
/** A texture that remembers: each step draws it from its own last picture (`tPrev`, `uTexel`). */
export function createFeedback(renderer: Renderer, w: number, h: number, fragment: string, uniforms?: Uniforms, options?: TargetOptions): Feedback;
export interface AutoScale { scale: number; /** true when the scale just dropped */ tick(dt: number): boolean }
export function createAutoScale(options?: { fps?: number; min?: number; step?: number; settle?: number }): AutoScale;
/** Bytes for new Texture({ width: size, depth: size, data }). */
export function noise3D(size?: number, seed?: number): Uint8Array;
export const GLSL: { aces: string; acesHill: string; srgb: string; ign: string; hash: string; [more: string]: string };

// ── models, bones, animation ──────────────────────────────────────────────────

export interface Track { node: Node; path: 'position' | 'quaternion' | 'scale'; times: Float32Array | number[]; values: Float32Array | number[]; mode?: 'LINEAR' | 'STEP' | 'CUBICSPLINE'; size?: number }
export interface Clip { name: string; duration: number; tracks: Track[] }
export interface Model {
  /** root.add(model.scene), or <Primitive object={ model.scene } /> */
  scene: Node;
  nodes: Node[]; meshes: Node[]; materials: Material[]; skins: Skin[]; clips: Clip[];
  /** The names of the clips. */
  names: string[];
  /** Standing still: enough to place a camera. */
  bounds: { min: Vec3; max: Vec3; center: Vec3; radius: number };
  json: any;
  find(name: string): Node | null;
  dispose(): void;
}
export interface LoadOptions {
  lights?: Lights | null; castShadow?: boolean; receiveShadow?: boolean;
  baseUrl?: string; fetch?: typeof fetch;
  decodeImage?: ((bytes: Uint8Array, mimeType: string) => Promise<TexImageSource | { width: number; height: number; data: ArrayBufferView }>) | null;
}
/** Reads glTF 2.0: a URL, the bytes of a .glb, or the JSON of a .gltf. */
export function loadGLTF(source: string | ArrayBuffer | Uint8Array | object, options?: LoadOptions): Promise<Model>;
/** The two chunks of a .glb: its JSON and its binary. */
export function parseGLB(bytes: ArrayBuffer | Uint8Array): { json: any; bin: Uint8Array | null };
export interface Animator {
  names: string[];
  readonly current: string | null;
  readonly time: number;
  readonly duration: number;
  readonly playing: boolean;
  readonly fading: boolean;
  speed: number;
  onFinish: ((name: string) => void) | null;
  play(name: string, options?: { loop?: boolean; fade?: number; speed?: number; from?: number }): this;
  stop(fade?: number): this;
  seek(time: number): this;
  update(dt: number): void;
}
export function createAnimator(source: Model | { clips: Clip[] }): Animator;
/** One track's value at a time. */
export function sample(track: Track, t: number, out?: number[] | Float32Array): number[] | Float32Array;

// ── markup: the scene as components, bound to state ───────────────────────────

export interface SceneApi {
  canvas: HTMLCanvasElement; el: HTMLElement;
  camera: Camera; scene: Node; lights: Lights; renderer: Renderer;
  effects: Lens | null; stats: RendererStats; readonly renders: number;
  /** Ask for a draw: the scene draws when something changed, not every frame. */
  invalidate(): void;
  screenshot(type?: string, quality?: number): string;
}
export interface Lens { render(dt: number): void; setSize(w: number, h: number): void; setPixelRatio?(ratio: number): void; dispose?(): void }
export type MakeLens = (context: { renderer: Renderer; scene: Node; camera: Camera; canvas: HTMLCanvasElement; lights: Lights }) => Lens | Promise<Lens>;
export interface SceneProps {
  camera?: MaybeReactive<{ fov?: number; near?: number; far?: number; position?: Vec3; lookAt?: Vec3 }>;
  background?: MaybeReactive<Colour | null>;
  fog?: MaybeReactive<{ color: Colour; near?: number; far?: number; density?: number } | null>;
  shadows?: MaybeReactive<boolean>;
  antialias?: boolean; alpha?: boolean;
  /** The most device pixels per CSS pixel (2). */
  dpr?: MaybeReactive<number>;
  frameloop?: MaybeReactive<'auto' | 'always' | 'demand'>;
  /** A tree of your own to draw. */
  root?: Node; lights?: Lights; effects?: MakeLens;
  onCreated?: (api: SceneApi) => void;
  class?: string; style?: string; children?: any;
  [prop: string]: any;
}
export function Scene(props?: SceneProps): HTMLElement;

/** position-x, rotation-y, scale-z, … */
export type AxisProps = { [K in `${'position' | 'rotation' | 'scale'}-${'x' | 'y' | 'z'}`]?: MaybeReactive<number> };
export interface NodeProps extends AxisProps {
  name?: string;
  position?: MaybeReactive<Vec3>; rotation?: MaybeReactive<Vec3>; scale?: MaybeReactive<Vec3 | number>;
  visible?: MaybeReactive<boolean>; castShadow?: MaybeReactive<boolean>; renderOrder?: MaybeReactive<number>;
  ref?: (node: Node) => void; children?: any;
}
export type ShapeName = 'box' | 'sphere' | 'icosahedron' | 'octahedron' | 'plane' | 'ground' | 'cylinder' | 'cone' | 'torus';
export interface MeshProps extends NodeProps, Omit<StandardParams, 'color' | 'emissive' | 'roughness' | 'metalness' | 'opacity'> {
  geometry?: ShapeName | (string & {}) | number[] | Float32Array | Geometry;
  args?: number[];
  material?: 'standard' | 'basic' | Material;
  color?: MaybeReactive<Colour>; emissive?: MaybeReactive<Colour>;
  roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; opacity?: MaybeReactive<number>;
  [prop: string]: any;
}
export function Mesh(props?: MeshProps): HTMLElement;
export function Group(props?: NodeProps): HTMLElement;
/** A Node, or a whole tree, that you built by hand. */
export function Primitive(props: NodeProps & { object: Node }): HTMLElement;
export interface ModelProps extends NodeProps {
  src: MaybeReactive<string>;
  /** The clip to play; changing it fades one into the next. */
  animation?: MaybeReactive<string | null>;
  loop?: MaybeReactive<boolean>; speed?: MaybeReactive<number>; fade?: number;
  receiveShadow?: boolean;
  onLoad?: (model: Model, animator: Animator) => void;
  onError?: (error: unknown) => void;
}
export function Model(props: ModelProps): HTMLElement;
export interface LightProps extends NodeProps { color?: MaybeReactive<Colour>; intensity?: MaybeReactive<number> }
export function AmbientLight(props?: LightProps): HTMLElement;
export function HemisphereLight(props?: LightProps & { groundColor?: MaybeReactive<Colour> }): HTMLElement;
export function DirectionalLight(props?: LightProps & { target?: MaybeReactive<Vec3>; shadowMapSize?: number; shadowCameraSize?: number }): HTMLElement;
export function PointLight(props?: LightProps & { distance?: MaybeReactive<number>; decay?: MaybeReactive<number> }): HTMLElement;
/** The named shapes of <Mesh geometry="…">. Add your own: SHAPES.star = (points) => [triangles, crease]. */
export const SHAPES: Record<string, (...args: number[]) => [number[] | Float32Array, number?]>;
/** The layer bit of things that throw a shadow. */
export const CASTS: number;
