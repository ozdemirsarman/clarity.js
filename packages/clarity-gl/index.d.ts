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
  /** The numbers. Left out when `shared` says whose to read. */
  data?: Float32Array | Uint8Array | Uint16Array | Uint32Array | number[];
  /** Read another geometry's numbers on the GPU in place of its own: [geometry, attribute name]. */
  shared?: [Geometry, string];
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
  /** Other shapes of the same mesh (morph targets): for each, how far every corner moves and how its normal turns, and the shape at rest. See blendShapes(). */
  morph?: { position: (Float32Array | null)[]; normal: (Float32Array | null)[]; base: { position: Float32Array; normal: Float32Array | null } };
  mode: 'triangles' | 'lines' | 'points';
  /** Say that an attribute's data (or 'index') changed, so it is sent to the GPU again. */
  touch(name: string): void;
  /**
   * The box and the ball the geometry fits in, in its own space. Worked out from the `position`
   * attribute, and again when that changes; null where there is no telling. Set it by hand where the
   * shader moves the corners or the geometry is drawn in copies (`{ center, radius }` or `{ min, max }`):
   * the mesh is then left out of pictures those bounds are not in. `given` is true when it was set.
   */
  get bounds(): Bounds | null;
  set bounds(b: { center?: Vec3; radius?: number; min?: Vec3; max?: Vec3 } | null);
  /**
   * Where copy `i` stands, written as sixteen numbers into `m`: for copies your own shader places.
   * Copies placed by an `instanceMatrix` attribute (what the package's materials read) need none.
   * With either, raycast() and pointer events find the copies one by one (`hit.instance`).
   */
  placeCopy?: (i: number, m: Mat4) => void;
  dispose(): void;
}
export interface Bounds { min: Vec3; max: Vec3; center: Vec3; radius: number; given?: boolean }

export interface Uniform<T = any> { value: T }
/** A box with a value, a signal or computed (read when the picture is drawn), or a function that gives the value. */
export type UniformSource<T = any> = Uniform<T> | { peek(): T } | (() => T);
export type Uniforms = Record<string, UniformSource>;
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
  /** { output of the vertex shader: attribute it is kept in }, for feedback(). */
  feedback?: Record<string, string> | null;
}
export interface Material extends Required<Omit<MaterialInit, 'polygonOffset' | 'feedback'>> {
  polygonOffset: null | [number, number];
  feedback: Record<string, string> | null;
  /** What a shadow pass draws this mesh with, in place of its own depth material: for a shader that moves corners (a sprite), or cuts a shape out of a picture. */
  cast?: Material;
  /** Set on a material a whole pass is drawn with when that pass writes depth alone (depthMaterial()): meshes with a `cast` material then use theirs. */
  depthOnly?: boolean;
}
/** A material is its two shaders, the values they read, and how it meets the depth buffer. */
export function material(init: MaterialInit): Material;
/**
 * Work on the GPU, kept: run the material's vertex shader over every vertex of `from` and put
 * what it writes to the outputs named in `material.feedback` into those attributes of `to`.
 * Nothing is drawn, and nothing comes back to JavaScript.
 */
export function feedback(renderer: Renderer, from: Geometry, to: Geometry, material: Material): void;
/** What an attribute holds on the GPU now (after feedback() or compute() wrote it). With either renderer. */
export function readAttribute(renderer: Renderer, geometry: Geometry, name: string): Promise<Float32Array>;

export type TextureFormat = 'rgba8' | 'srgb8' | 'rgba16f' | 'rgba32f' | 'r8' | 'rg8';
/** A picture the build packed for the GPU: BC for desktops ('bc1'; 'bc3' with alpha), ETC2 for phones ('etc2'; 'etc2a' with alpha). */
/** ASTC's blocks other than four by four. */
export type AstcBlock = 'astc5x4' | 'astc5x5' | 'astc6x5' | 'astc6x6' | 'astc8x5' | 'astc8x6' | 'astc8x8' | 'astc10x5' | 'astc10x6' | 'astc10x8' | 'astc10x10' | 'astc12x10' | 'astc12x12';
export type PackedFormat = 'bc1' | 'bc3' | 'etc2' | 'etc2a' | 'astc4' | 'bc7' | 'bc4' | 'bc5' | 'bc6h' | AstcBlock;
export interface TextureInit {
  width: number;
  height?: number;
  /** More than 0: a cube of bytes (sampler3D), e.g. the data from noise3D(). */
  depth?: number;
  /** Pixels; for a packed format, a list: the picture and its smaller copies. */
  data?: ArrayBufferView | TexImageSource | ArrayBufferView[] | null;
  format?: TextureFormat | PackedFormat;
  /** How many looks along a slope, for a picture seen at a low angle (a road, a floor): 1 (none, the default) … 16. It needs `mipmap`. */
  anisotropy?: number;
  filter?: 'linear' | 'nearest';
  wrap?: 'clamp' | 'repeat';
  mipmap?: boolean;
  /** With a packed format: the picture holds colours as written (the shader gets linear light). */
  srgb?: boolean;
}
export class Texture {
  constructor(init: TextureInit);
  width: number; height: number; depth: number;
  format: TextureFormat | PackedFormat; srgb: boolean;
  data: ArrayBufferView | TexImageSource | ArrayBufferView[] | null;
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
  /** false: left out of baked light (a thing that moves); it neither takes nor casts any (bakeLighting). */
  bake?: boolean;
  layers: number;
  children: Node[];
  parent: Node | null;
  world: Mat4;
  name?: string;
  skin?: Skin | null;
  light?: LightInfo;
  /** false: the pointer and raycast() pass through it (and through its children). */
  pickable?: boolean;
  /**
   * Whether the mesh is left out of a picture it cannot be in. Not set: it is, where its bounds can be
   * trusted (see Camera.sees). true: always tested. false: always drawn.
   */
  cull?: boolean;
  /** Where this mesh can be, in its own space. Not set: its geometry's bounds. */
  bounds?: { center: Vec3; radius: number } | null;
  /** Pointer handlers, by event name: node.on = { click(e) { … } }. Heard when the scene has events={ pointerEvents }. */
  on?: PointerHandlers;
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
  /**
   * Whether any of a mesh can be in this camera's picture: its bounds against the six sides of the
   * view. The renderer asks before every draw, in every pass (a shadow is a picture too), and leaves
   * out what is not seen. A mesh is tested when it says `cull = true`, when its bounds were given by
   * hand, or when it is drawn by one of the package's materials with no bones and no copies; a mesh
   * with `cull = false`, or one nobody can vouch for, is always seen.
   */
  sees(mesh: Node): boolean;
  /**
   * The projection for a picture whose depth is reversed (1.11): near at depth 1, far at 0, clip-space depth
   * 0 … 1. Worked out from the numbers the lens was made with, in double precision (far may be Infinity);
   * a projection set by hand is turned over as it is. The renderer uses it for a target made with `reversed`.
   */
  readonly reversedProjection: Mat4;
}

// ── the renderer ──────────────────────────────────────────────────────────────

export interface GpuTexture { tex: WebGLTexture | null; width: number; height: number; update(pixels: ArrayBufferView | TexImageSource): void; dispose(): void }
export interface TargetOptions {
  format?: TextureFormat;
  depth?: false | true | 'texture' | 'shadow';
  samples?: number;
  filter?: 'linear' | 'nearest';
  wrap?: 'clamp' | 'repeat';
  /**
   * Reversed depth (1.11): near 1, far 0, kept as 32-bit floats, so far things no longer fight. Drawn with the
   * camera's reversedProjection. Where the browser cannot (WebGL2 without EXT_clip_control) the target is an
   * ordinary one: `Target.reversed` says which it got.
   */
  reversed?: boolean;
}
export interface Target { width: number; height: number; texture: GpuTexture | null; depthTexture: GpuTexture | null; /** Its depth is reversed (1.11). */ reversed?: boolean; dispose(): void }
export interface RendererStats { calls: number; triangles: number; programs: number; frames: number; /** How many times a lost context came back. */ restored: number; /** Meshes left out because no part of them was in the picture being drawn. */ culled: number }
export interface Renderer {
  /** Which way to the GPU this renderer is. */
  backend: 'webgl2' | 'webgpu';
  /** The WebGL2 context (null on the WebGPU renderer, which has `device`). */
  gl: WebGL2RenderingContext | null;
  /** The WebGPU device (the WebGPU renderer only). */
  device?: any;
  canvas: HTMLCanvasElement;
  stats: RendererStats;
  /** Whether a picture of floats can be drawn into. */
  readonly floatTargets: boolean;
  /** Whether a target can have reversed depth here (1.11): WebGPU, or WebGL2 with EXT_clip_control. */
  readonly reversedDepth: boolean;
  /** Send what has been drawn. WebGL sends as it goes; the WebGPU renderer draws in passes and sends them here (<Scene> calls it after every picture). */
  flush(): void;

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
  texture3D(init: { size?: number; width?: number; height?: number; depth?: number; data: ArrayBufferView; filter?: 'linear' | 'nearest'; wrap?: 'clamp' | 'repeat'; format?: 'r8' | 'rg8' }): GpuTexture;
  target(width: number, height: number, options?: TargetOptions): Target;
  setTarget(target?: Target | null): void;
  /**
   * Draw into one part of the target from now on: its corner (from the bottom left) and its size, in
   * pixels. No arguments: the whole of it again; setTarget() does that too. clear() is for the whole target.
   */
  viewport(x?: number, y?: number, width?: number, height?: number): void;
  /**
   * The screen is somewhere else from now on: one part of a picture that is not the canvas's (an
   * eye of a headset). What draws "to the screen" draws there, and `width` and `height` are that
   * part's. WebGL2: `{ fbo, x, y, width, height }`, the corner from the bottom left. WebGPU:
   * `{ view, format, fullWidth, fullHeight, x, y, width, height }`, the corner from the top left.
   * No argument: the canvas again.
   */
  screen(where?: { fbo?: WebGLFramebuffer | null; view?: any; format?: string; fullWidth?: number; fullHeight?: number; x: number; y: number; width: number; height: number } | null): void;
  clear(r?: number, g?: number, b?: number, a?: number, depth?: boolean): void;
  setSize(width: number, height: number): void;
  dispose(): void;
}
export function createRenderer(canvas: HTMLCanvasElement, options?: { alpha?: boolean; antialias?: boolean; preserveDrawingBuffer?: boolean }): Renderer;
/** What <Scene backend> takes: makes a renderer for a canvas, or resolves to null when it cannot (the scene then draws with WebGL2). */
export type Backend = (canvas: HTMLCanvasElement, options?: { alpha?: boolean; antialias?: boolean }) => Promise<Renderer | null> | Renderer | null;
/**
 * <Scene backend={ webgpu }>: the scene is drawn with WebGPU where the browser has it and with
 * WebGL2 where it has not. Your GLSL shaders are translated to WGSL as they are first used. The
 * WebGPU renderer is a piece of code of its own, fetched only by browsers that have WebGPU.
 */
export const webgpu: Backend;
/** One thing a scene draws with, as a tool lists it. */
export interface ScenePart {
  /** Stays the same for as long as the scene lives: hand it to set() and measure(). */
  id: string;
  group: 'effect' | 'light';
  /** 'bloom', 'refraction', 'depthOfField', 'ambientOcclusion', 'pass', 'lens', 'unknown' … · 'sun', 'sky', 'ambient', 'point', 'spot', 'area'. */
  kind: string;
  /** Its name where it has one; otherwise what it is, with a number where there are several ("area light 2"). */
  label: string;
  /** What the page has it set to now ("intensity 4"). */
  detail: string;
  /** false: a tool has it switched off. */
  on: boolean;
  /** false: it cannot be stepped over safely, and `why` says why. */
  can: boolean;
  why: string;
  /** Not '' when the page itself has it dark now (hidden, an intensity of 0, the quality dial): why. */
  idle: string;
}
/** median, p95 and how many, of times in milliseconds. */
export interface TimeSummary { median: number; p95: number; p25: number; p75: number; n: number; /** The smallest step the clock took between two readings. */ grain: number }
/** With the part, less without it. `band`: what the two medians may differ by through chance alone. `real`: the difference is outside it. */
export interface TimeDifference { ms: number; band: number; real: boolean }
export interface MeasuredSide {
  /** Between the browser's frames while this was drawn: the whole page, never less than the display's beat. null over a moving sequence. */
  interval: TimeSummary | null;
  /** The page's own time issuing the picture's commands (performance.now()): the GPU has not drawn them yet. */
  cpu: TimeSummary | null;
  /** The GPU's time for the picture, by its own clock; null where the browser gives none. */
  gpu: TimeSummary | null;
  /** Readings of the GPU's clock left out because the GPU said its clock had been disturbed. */
  lost: number;
}
/** What scene tools' measure() resolves to. */
export interface Measurement {
  part: { id: string; kind: string; label: string };
  moving: boolean; warmup: number; frames: number;
  backend: 'webgl2' | 'webgpu'; device: string; width: number; height: number; quality: string | null;
  /** Where each number comes from. `gpu` null: no GPU clock here, and `why` says so. */
  clock: { interval: 'requestAnimationFrame' | null; cpu: 'performance.now()'; gpu: string | null; why: string };
  on: MeasuredSide; off: MeasuredSide;
  difference: { interval: TimeDifference | null; cpu: TimeDifference | null; gpu: TimeDifference | null };
}
/** The tools the devtools' 3D tab works with. A switch here is the tool's: nothing the page set is written over. */
export interface SceneTools {
  /** What this scene really draws with: the lens's bloom and passes, and every light. */
  parts(): ScenePart[];
  /** Switch a part off for now (false), or let it go (true). Returns whether anything changed. */
  set(id: string, on: boolean): boolean;
  /** Let every switch go. Returns how many were off. */
  clear(): number;
  /** Hold this moment: the shared clock is paused (the whole page). `ours`: false when it was paused already, and release() then leaves it so. */
  hold(): { ours: boolean };
  release(): boolean;
  /**
   * What a part costs: the same pictures drawn with it and without it, and timed. warmup (30) and frames (180) for each;
   * moving: the game is stepped `dt` (1/60 s) at a time and every step drawn both ways. `done` resolves to null when it was
   * cancelled or the scene went, and rejects when the picture's size, the quality level or (for a held moment) the camera
   * changed meanwhile. Whatever happens, the part, the clock, the quality dial and the pointer are left as found.
   */
  measure(id: string, options?: { warmup?: number; frames?: number; moving?: boolean; dt?: number; onProgress?: (progress: { done: number; of: number }) => void }): { done: Promise<Measurement | null>; cancel(): void };
  readonly held: { ours: boolean } | null;
  readonly measuring: boolean;
  /** Draw this moment again now, with time standing still. */
  draw(): void;
  /** Let go of everything: switches, the hold, a measurement. The scene does this itself when it goes. */
  dispose(): void;
}
/**
 * The tools the devtools' 3D tab works with, for a scene of your own: `await inspectScene(scene)` with what onCreated was
 * given. They are a file of their own, fetched when first asked for. A page that is a build hands them to the devtools:
 * initDevtools({ inspect: inspectScene }).
 */
export function inspectScene(scene: SceneApi): Promise<SceneTools | null>;
/** The backend scenes use when they are not given one: defaultBackend(webgpu) once, and every <Scene> uses it. null: back to WebGL2. */
export function defaultBackend(backend: Backend | null): void;

// ── compute ──────────────────────────────────────────────────────────────────
export interface ComputeInit {
  /** How many elements. */
  count: number;
  /** What every element keeps: { name: { size: 1 … 4, data? } }. data: numbers for all of them, or (i) => a number or an array for element i. */
  state: Record<string, { size?: 1 | 2 | 3 | 4; data?: ArrayLike<number> | ((index: number) => number | ArrayLike<number>) }>;
  /**
   * GLSL with a main(), run for every element. The element's values are variables under their
   * names (what they hold when main() ends is its new state); `index` is which element this is,
   * `count` how many there are; at_name(j) reads any other element as it was before the step.
   */
  step: string;
  /** Boxes for the uniforms the step declares. */
  uniforms?: Uniforms;
  defines?: Record<string, string | number>;
}
export interface Compute {
  readonly count: number;
  /** The material that runs the step (its uniforms are yours). */
  readonly material: Material;
  /** One step for every element, or several. Call it before the scene is drawn. */
  run(times?: number): Compute;
  /** A Node that draws your geometry once an element, the state arriving as attributes that step once a copy. names: { position: 'aPos' } when the shader calls them something else. */
  node(geometry: GeometryInit, material: Material, names?: Record<string, string>): Node;
  /** A Node that draws one point an element (the shader sets gl_PointSize). */
  points(material: Material, names?: Record<string, string>): Node;
  /** For a Geometry of your own: the state as it is now (ask again after run()). */
  attribute(name: string, instanced?: boolean): { size: number; instanced: boolean; shared: [Geometry, string] };
  /** What the GPU holds now, `size` numbers an element. */
  read(name: string): Promise<Float32Array>;
  /** Numbers of your own, for all elements or from element `first` on. */
  write(name: string, data: ArrayLike<number>, first?: number): Compute;
  dispose(): void;
}
/**
 * Work done on the GPU for every element of a set, and kept there. One GLSL step: a compute pass
 * with the WebGPU renderer, a vertex shader whose outputs are kept (transform feedback) with WebGL2.
 */
export function compute(renderer: Renderer, init: ComputeInit): Compute;

// ─── fluid: a body of water that moves when something touches it (1.12) ─────

export interface FluidInit {
  /** Cells across (16 … 1024; 256). */
  size?: number;
  /** [width, depth] of the water in metres, or one number for a square ([8, 8]). */
  extent?: number | [number, number];
  /** Its corner nearest −x −z: [x, z]. None: centred on 0 0. */
  origin?: [number, number];
  /** How fast a wave travels, m/s (1.4). Held where the step stays stable. */
  speed?: number;
  /** What a second leaves of a wave's height: 0 still at once … 1 never (0.4). */
  calm?: number;
  /** Steps a second (120). */
  rate?: number;
  /** Where there is no water (a pier, a rock): (x, z) => true, or size × size bytes (1: solid). Waves come back from it. */
  solid?: ((x: number, z: number) => boolean) | ArrayLike<number>;
}
export interface Fluid {
  readonly size: number;
  /** [x, z, width, depth]: give it to a shader as uFluidBox. */
  readonly box: { value: [number, number, number, number] };
  /** The latest water (rgba16f: height, its speed, slope along x, slope along z): give it to a shader as tFluid. */
  readonly uniform: { value: Texture };
  readonly texture: Texture;
  /** A bump of `height` metres (below 0: a hollow) over `radius` at (x, z): a pebble, a diver, a finger. */
  drop(x: number, z: number, radius?: number, height?: number): Fluid;
  /** The same for something moving through the water: call it every frame. */
  wake(x: number, z: number, radius?: number, height?: number): Fluid;
  /** Move the water on by dt seconds (whole steps; at most eight a call). */
  step(dt?: number): Fluid;
  /** Exactly n steps. */
  steps(n: number): Fluid;
  setSolid(solid: FluidInit['solid']): Fluid;
  clear(): Fluid;
  dispose(): void;
}
/** The same water in JavaScript, step for step: heights where you need them (a boat riding on it), tests, no GPU. */
export interface FluidCPU {
  readonly size: number;
  readonly box: [number, number, number, number];
  readonly height: Float32Array;
  readonly speed: Float32Array;
  drop(x: number, z: number, radius?: number, height?: number): FluidCPU;
  wake(x: number, z: number, radius?: number, height?: number): FluidCPU;
  step(dt?: number): FluidCPU;
  steps(n: number): FluidCPU;
  heightAt(x: number, z: number): number;
  normalAt(x: number, z: number): [number, number, number];
  setSolid(solid: FluidInit['solid']): FluidCPU;
  clear(): FluidCPU;
}
/** A height field of water on the GPU, moved by the wave equation. */
export function fluid(renderer: Renderer, init?: FluidInit): Fluid;
export function fluidCPU(init?: FluidInit): FluidCPU;
/** GLSL to read the water: fluidUv(xz), fluidHeight(xz), fluidNormal(xz), fluidCaustic(xz, depth). Declare `uniform sampler2D tFluid; uniform vec4 uFluidBox;` yourself. */
export const FLUID_GLSL: string;

// ── what the build's asset step packs (@clarity-js/gl/assets), opened in the page ─────────
/** What `import wall from './wall.png?texture'` gives with the asset step in the build. */
export interface TextureAsset { kind?: 'texture'; src: string; bc?: string; etc?: string; width?: number; height?: number; alpha?: boolean; srgb?: boolean }
/** What `import ship from './ship.glb'` gives with the asset step in the build (the names are typed in the file written beside the model). */
export interface ModelAsset { url: string; packed: boolean; nodes: Record<string, string>; meshes: Record<string, string>; materials: Record<string, string>; clips: Record<string, string>; triangles: number; vertices: number; bounds: { min: readonly number[]; max: readonly number[] }; /** The model's own pictures, packed for the GPU by the build: where each one's kinds are, or null where it stayed inside the file. */ pictures?: readonly (TextureAsset | null)[]; /** With `pictures`: what opens them (the module brings it). */ openPicture?: typeof openPicture }
/**
 * Opens one of the pictures a build took out of a model and packed: the kind this GPU reads, or the picture itself where it reads neither.
 * What importing such a model gives carries this function, and loadGLTF() calls it.
 */
export function openPicture(ref: TextureAsset, options?: { renderer?: Renderer | null; fetch?: typeof fetch; decodeImage?: ((blob: Blob) => Promise<any>) | null }): Promise<{ packed: { width: number; height: number; levels: Uint8Array[]; format: string; srgb: boolean } } | TexImageSource | { width: number; height: number; data: ArrayBufferView } | null>;
/** A picture for materials: the packed kind this GPU reads where the build made one, the plain picture otherwise. */
export function loadTexture(src: string | TextureAsset, options?: { filter?: 'linear' | 'nearest'; wrap?: 'repeat' | 'clamp'; srgb?: boolean; renderer?: Renderer | null; fetch?: typeof fetch; anisotropy?: number }): Promise<Texture>;
/** Which packed pictures this device's GPU reads (of the renderer, when you hand it one). */
/** astc: every block size; bc7: BC6H as well; rgtc: BC4 and BC5. */
export function textureSupport(renderer?: Renderer | null): { bc: boolean; etc: boolean; astc: boolean; bc7: boolean; rgtc: boolean };
/** A packed model's bytes → ordinary glTF: { json, bin }. loadGLTF() does this by itself. */
export function unpackModel(bytes: ArrayBuffer | Uint8Array): Promise<{ json: any; bin: Uint8Array }>;
/** A packed picture's bytes → what the GPU takes: the picture and its smaller copies. */
export function unpackTexture(bytes: ArrayBuffer | Uint8Array): Promise<{ width: number; height: number; format: PackedFormat; srgb: boolean; alpha: boolean; levels: Uint8Array[] }>;

// ── 3D islands ───────────────────────────────────────────────────────────────
export interface IslandProps {
  /** The picture the server sends (make it from the running scene: saveStill()). */
  still?: MaybeReactive<string>;
  /** The shape of the box. */
  width?: MaybeReactive<number>; height?: MaybeReactive<number>;
  /** What the picture shows, for people who do not see it. */
  label?: MaybeReactive<string>;
  /** () => import('./Scene.clarity'), or () => a component. The module's default export is mounted, or the one named by `export`. */
  load?: () => Promise<any> | any;
  export?: string;
  /** Given to the component. */
  props?: Record<string, any>;
  /** When the scene is fetched: in view (default), when the browser is idle, at once, when pressed, or never. */
  when?: 'visible' | 'idle' | 'load' | 'click' | 'never';
  /** How near the screen counts as in view. Default '200px'. */
  margin?: string;
  /** 'unmount': off the screen the scene is taken down and the picture is back. Default 'keep'. */
  away?: 'keep' | 'unmount';
  onLive?: (el: HTMLElement) => void;
  onError?: (error: unknown) => void;
  class?: string;
}
/** A still picture from the server, the scene when it comes into view. Also at '@clarity-js/gl/island', with nothing else of the package. */
export function Island(props?: IslandProps): HTMLElement;
/** The picture for an island, from the running scene: saved as a file through the browser, and returned as a data: address. */
export function saveStill(scene: { screenshot(type?: string, quality?: number): string }, options?: { name?: string; type?: string; quality?: number; download?: boolean }): string;

// ── light and the ready materials ─────────────────────────────────────────────

export interface Lights {
  uniforms: Uniforms;
  sky(colour: Colour, groundColour: Colour, strength?: number): void;
  ambient(colour: Colour, strength?: number): void;
  sun(from: Vec3, colour: Colour, strength?: number, target?: Vec3): void;
  /** i: 0 … POINT_LIGHTS − 1. */
  point(i: number, position: Vec3, colour: Colour, strength?: number, reach?: number, decay?: number): void;
  /**
   * Lamp number i as a cone of light, from `position` towards `target`. angle: from the middle of the cone
   * to its edge, degrees (30). penumbra: how much of that is a soft edge, 0 … 1 (0.2).
   */
  spot(i: number, position: Vec3, target?: Vec3, colour?: Colour, strength?: number, options?: { angle?: number; penumbra?: number; reach?: number; decay?: number }): void;
  fog(colour: Colour | null, options?: { near?: number; far?: number; density?: number }): void;
  /** Draw the sun's shadow map. extent: half the width of the square it covers, round the sun's target. For a shadow that follows the camera, near and far: cascaded(). */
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
  /** How open each point is to the light from all round, in its red (as glTF packs it): creases stay dark under the sky. The sun and the lamps are not touched. */
  occlusionMap?: Texture | null;
  /** How much of the map is used, 0 … 1 (1). */
  occlusionStrength?: number;
  alphaTest?: number; transparent?: boolean;
}
export interface LitMaterial<P> extends Material { set(params: Partial<P>): this }
export interface PhysicalParams extends TexturedParams {
  /** How much of a clear layer lies over the surface, 0 … 1: car paint, varnished wood, a wet stone. */
  clearcoat?: number;
  /** How smooth that layer is (0: a mirror's glint). Default 0.05. */
  clearcoatRoughness?: number;
  /** The colour of the soft light at its edges: velvet, felt, a peach. '#000000': none. */
  sheen?: Colour;
  /** How wide that light is, 0 … 1 (0.5). */
  sheenRoughness?: number;
  /** How much of a film of colours lies on the surface, 0 … 1: oil on water, a soap bubble, a beetle's back. */
  iridescence?: number;
  /** How strongly that film bends light (1.3). */
  iridescenceIOR?: number;
  /** How thick the film is, in nanometres (400). The colours go round as it grows, and with the angle it is seen at. 0: no film. */
  iridescenceThickness?: number;
  /** How far the surface's glints are drawn out one way, 0 … 1: brushed metal, hair, a record. */
  anisotropy?: number;
  /** Which way they are drawn out: the angle from the direction of the picture's u, in radians (a shape with no uv: from level). */
  anisotropyRotation?: number;
  /** A picture of the brushing, for a direction that changes over the surface: red and green are the direction along the picture's u and v (0.5 is none), turned by anisotropyRotation; blue is how much, times anisotropy. Load it with srgb: false. */
  anisotropyMap?: Texture | null;
  /** How strongly the stuff bends light (1.5; water 1.33, diamond 2.4): what a surface that is not a metal throws back, seen square on, follows from it. */
  ior?: number;
  /** That share made weaker (0 … 1) and coloured. */
  specular?: number; specularColor?: Colour;
  /** A picture of the coat: its red is how much; clearcoatRoughnessMap: its green is how rough. The same picture for both, or one. */
  clearcoatMap?: Texture | null; clearcoatRoughnessMap?: Texture | null;
  /** A picture of the film: its red is how much; iridescenceThicknessMap: its green is how thick, from iridescenceThicknessMinimum (100) to iridescenceThickness. */
  iridescenceMap?: Texture | null; iridescenceThicknessMap?: Texture | null; iridescenceThicknessMinimum?: number;
}
/** A lit surface with more to it: everything textured() takes, a clear coat over it, the sheen of cloth, a film of colours, glints drawn out one way. */
export function physical(lights: Lights, params?: PhysicalParams): LitMaterial<PhysicalParams>;
export interface ToonParams extends StandardParams {
  /** How many flat bands of light from dark to lit (3). */
  steps?: number;
  /** A line of light round the edge of the shape, as bright as this times the sun (0: none). */
  rim?: number;
  /** How far in from the edge it reaches, 0 … 1 (0.25). */
  rimWidth?: number;
}
/** A surface drawn like a cartoon: light in flat bands with a clean step between them. */
export function toon(lights: Lights, params?: ToonParams): LitMaterial<ToonParams>;
/** A surface lit by a picture of a ball (`matcap`: a Texture with format 'srgb8'): each point takes the colour the ball has where it faces the same way. */
export function matcap(lights: Lights, params?: StandardParams & { matcap?: Texture | null }): LitMaterial<StandardParams & { matcap?: Texture | null }>;
/** A surface that shows which way it faces: red to the right, green up, blue towards the eye. */
export function normalMaterial(lights: Lights, params?: StandardParams): LitMaterial<StandardParams>;
/**
 * The edges of a shape as a geometry of lines: every edge, or only those where two faces meet at more
 * than `angle` degrees. source: a triangle list, or a Geometry.
 */
export function wires(source: ArrayLike<number> | Geometry, angle?: number): Geometry;
/** The lit material: colour, roughness, metalness, the scene's lights, fog and the sun's shadow. */
export function standard(lights: Lights, params?: StandardParams): LitMaterial<StandardParams>;
/** The lit material with pictures. The geometry needs `uv`. */
export function textured(lights: Lights, params?: TexturedParams): LitMaterial<TexturedParams>;
/** Shows its own colour whatever the light; fog still applies. */
export function basic(lights: Lights, params?: { color?: Colour; opacity?: number; side?: 'front' | 'back' | 'double'; blend?: Blend }): LitMaterial<{ color?: Colour; opacity?: number }>;
/** What a shadow pass draws everything with. */
/** What a shadow pass draws with (it says `depthOnly`: a mesh whose own material has a `cast` material is drawn with that instead). */
export function depthMaterial(): Material;
/** GLSL for a shader of your own: shade(), sunShadow(), finish(). */
export const LIGHTS: string;
/** GLSL for a vertex shader of your own: `mat4 m = skinned(modelMatrix);` */
export const SKIN: string;
/** How many lamps (point and spot lights together) a set of lights has: 8. */
export const POINT_LIGHTS: number;
/** How many tiles the lamps' shadow map has: a cone takes one, a lamp that shines all round takes six. */
export const LAMP_TILES: number;
/** Which of a lamp's six looks a point is seen by, and where in it: `v` is from the lamp to the point. → [right, up, how far along the look, which look (0 … 5)]. */
export function lampSide(v: Vec3): [number, number, number, number];
/**
 * Shadows from lamps: `<Scene shadows lamps={ lampShadows }>` and `castShadow` on a `<SpotLight>` or a
 * `<PointLight>`. In a loop of your own, call it before the scene is drawn: `which` are the numbers of
 * the lamps that cast. Up to six cones, or one lamp that shines all round.
 */
export function lampShadows(lights: Lights, renderer: Renderer, root: Node, options?: { which?: number[]; size?: number; layers?: number; bias?: number; near?: number; far?: number; /** The widest and tallest the whole map may be, in texels (4096): tiles are made smaller to fit. */ most?: number }): Lights;
/** Where each casting lamp's tiles go in the lamps' shadow map: lamps all round first (a block of three by two each), then the cones. `at`: the column and row of each lamp's first tile. */
export function lampTiles(lamps: { cone: boolean }[]): { cols: number; rows: number; at: [number, number][] };

/** Lamps beyond the eight of a set of lights: what manyLamps() gives. Their numbers are their own (0 … most − 1). */
export interface ManyLamps {
  /** How many lamps there can be. */
  readonly most: number;
  /** How many of the lamps, from number 0, are looked at. */
  count: number;
  /** After update(): lamps in the picture, the most a cell had, and how many numbers the list of cells holds. */
  readonly stats: { lamps: number; busiest: number; entries: number };
  /** Lamp i as a light that shines all round. reach 0: it fades but never ends. strength 0 turns it off. */
  point(i: number, position: Vec3, colour?: Colour, strength?: number, reach?: number, decay?: number): ManyLamps;
  /** Lamp i as a cone, from position towards target. */
  spot(i: number, position: Vec3, target?: Vec3, colour?: Colour, strength?: number, options?: { angle?: number; penumbra?: number; reach?: number; decay?: number }): ManyLamps;
  /** A material of your own that puts LIGHTS in its fragment and calls shade(): it is given the lamps of the cells too. */
  include<M extends Material>(material: M): M;
  /** Every lamp goes out, and the surfaces stop looking at the cells until update() is called again. */
  clear(): ManyLamps;
  /** Lamp i goes out. */
  off(i: number): ManyLamps;
  /** Sort the lamps into the cells of what the camera sees; before the picture is drawn. */
  update(camera: Camera): ManyLamps;
  dispose(): void;
}
/**
 * More point and spot lights than the eight every lit surface adds up: the picture is cut into cells (a grid
 * across the screen and slices of distance), the lamps are sorted into the cells their light reaches before
 * each picture, and a surface adds up the lamps of its own cell. `<Scene manyLamps={ manyLamps }>` does it for
 * the lamps of a scene; the lamps that cast a shadow stay among the eight, nearest to the eye first.
 * most: how many there can be (256). cells: [across, up, in depth] ([16, 9, 24]).
 */
export function manyLamps(lights: Lights, options?: { most?: number; cells?: [number, number, number] }): ManyLamps;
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
/** A pill on the y axis: a drum `height` tall with half a ball on each end. */
export function capsule(radius?: number, height?: number, segments?: number, rings?: number): Triangles;
/** A flat ring, upright and facing +z; `sweep` (radians) makes it an arc. */
export function ring(inner: number, outer: number, segments?: number, sweep?: number): Triangles;
/** A flat disc, upright and facing +z; with `sweep`, a slice of one. */
export function disc(radius?: number, segments?: number, sweep?: number): Triangles;
/** A pipe along points or a curve. radius: a number, or (t) => number for one that tapers. */
export function tube(path: Curve | ArrayLike<number>[], radius?: number | ((t: number) => number), options?: { segments?: number; sides?: number; closed?: boolean; caps?: boolean }): Triangles;
/** A pipe wound `p` times round an axis and `q` times through the hole of a ring. */
export function torusKnot(radius?: number, tube?: number, segments?: number, sides?: number, p?: number, q?: number): Triangles;
export function tetrahedron(radius?: number): Triangles;
export function icosahedron(radius?: number): Triangles;
export function dodecahedron(radius?: number): Triangles;
/** A flat face from an outline of [x, y] points (either direction), with holes; upright, facing +z. */
export function polygon(outline: ArrayLike<number>[], holes?: ArrayLike<number>[][]): Triangles;
/** An outline pushed out into a solid `depth` thick, centred on z = 0. */
export function extrude(outline: ArrayLike<number>[], depth?: number, options?: {
  holes?: ArrayLike<number>[][];
  /** How far its edges are cut back, front and back (0: square; no more than half its depth). */
  bevel?: number;
  /** 1 cuts each edge off straight; more round it. */
  bevelSegments?: number;
}): Triangles;

// ── curves ───────────────────────────────────────────────────────────────────

/** A path through space. t and u run 0 … 1 (round and round on a closed curve). */
export interface Curve {
  readonly closed: boolean;
  /** Where it is at t: on a smooth curve t runs faster where its points are far apart. */
  at(t: number): [number, number, number];
  /** Where it is after the part u of its length: an even speed. */
  along(u: number): [number, number, number];
  /** Which way it runs at t (a unit vector); tangentAlong by length. */
  tangent(t: number): [number, number, number];
  tangentAlong(u: number): [number, number, number];
  readonly length: number;
  /** n points along it, evenly spaced (even: false: evenly in t). A closed curve does not repeat its first point. */
  points(n: number, even?: boolean): [number, number, number][];
}
/** A smooth path through every point (centripetal Catmull-Rom). alpha: 0.5; 0 uniform, 1 chordal. */
export function catmullRom(points: ArrayLike<number>[], options?: { closed?: boolean; alpha?: number }): Curve;
/** A Bézier curve: three points (one handle) or four (two). */
export function bezier(a: ArrayLike<number>, b: ArrayLike<number>, c: ArrayLike<number>, d?: ArrayLike<number>): Curve;
/** Straight from point to point. */
export function polyline(points: ArrayLike<number>[], closed?: boolean): Curve;
/** Several curves one after another, as one. */
export function path(...curves: (Curve | Curve[])[]): Curve;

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
export interface LensOptions {
  /** How bright the picture is (1). */
  exposure?: number;
  /** How much glow is added around what is brighter than paper white (0.5). 0 or false: none. */
  bloom?: number | false;
  threshold?: number; knee?: number; levels?: number; spread?: number;
  /** Smooth edges: samples for each pixel (4). 0: as drawn. */
  samples?: number;
  /** Darker corners, 0 … 1 (0). */
  vignette?: number;
  /** Film grain, 0 … 0.1 (0). */
  grain?: number;
  /** The film curve: 'hill' (the one the materials use themselves, the default), 'aces', or 'none'. */
  tone?: 'hill' | 'aces' | 'none';
  /** More for the lens to do, in the order given: ambientOcclusion(), depthOfField(), outline(), fxaa(), grade(), or a lensPass() of your own. */
  passes?: MakeLensPass[];
}
/** What a pass is told before every picture. */
export interface LensFrame {
  /** The eye the picture is drawn for (in a headset: one eye at a time). */
  camera: Camera;
  dt: number;
  /** The size of the picture, in its own pixels, and how many of those a CSS pixel is. */
  width: number; height: number; pixelRatio: number;
  /** The depth of the scene, where a pass asked for it. */
  depth: GpuTexture | null;
  /** That depth is reversed (1.11; <Scene depth="reversed">): LENS_DEPTH reads either kind. */
  reversed?: boolean;
  /** A tool is holding this moment still: a pass that remembers the last picture keeps what it remembers. */
  held?: boolean;
}
/** One step of a lens: it reads the picture so far and draws the next (`output` null: the screen). */
export interface LensPass {
  /** 'light': before the glow and the film curve, on linear light. 'screen': after them, on the colours the screen shows. */
  stage?: 'light' | 'screen';
  /** true: the lens keeps the scene's depth as a texture and hands it over in `frame.depth`. */
  depth?: boolean;
  /** What it is, for tools: 'refraction', 'depthOfField', 'ambientOcclusion' …, 'pass' for a lensPass() of your own. A pass made by hand without one is listed, and cannot be switched. */
  kind?: string;
  /** What tools call it. */
  name?: string;
  /** Set by a tool (the devtools): the lens steps over this pass, and none of its work is done. */
  off?: boolean;
  /** A pass that took meshes over gives them back (a tool switched it off). */
  rest?(): void;
  /** Why a tool must not step over this pass (what comes after it needs it): it is listed without a switch, with these words. */
  fixed?: string;
  setSize?(width: number, height: number): void;
  render(input: GpuTexture, output: Target | null, frame: LensFrame): void;
  dispose?(): void;
}
/** What createLens({ passes }) takes: called once for each lens, with what the lens itself was given. */
export type MakeLensPass = ((context: Parameters<MakeLens>[0]) => LensPass) & { uniforms?: Uniforms };
/** A number or a colour that may change from picture to picture: the value, a signal, or a function. */
export type Live<T> = T | { get(): T } | (() => T);
/**
 * The shader chunk a pass with `depth: true` reads the scene's depth with: it declares `tDepth` and
 * `uProj` and gives `float viewZ(vec2 uv)` (−distance along the eye's axis) and `vec3 viewAt(vec2 uv)`
 * (the point in the eye's space). Perspective and orthographic cameras alike.
 */
export const LENS_DEPTH: string;
/**
 * A pass of your own for createLens({ passes }). The fragment shader gets `in vec2 vUv` and reads the
 * picture so far from `uniform sampler2D tColor` (`uniform vec2 uPixel`: one pixel of it).
 * stage: 'light' (default) or 'screen'. depth: true to read depth (paste LENS_DEPTH).
 * update: called before every picture. name: what tools call it (the devtools list a lens's passes, and can step over one).
 */
export function lensPass(fragment: string, options?: { uniforms?: Uniforms; stage?: 'light' | 'screen'; depth?: boolean; defines?: Record<string, string | number>; update?: (frame: LensFrame) => void; name?: string; kind?: string }): MakeLensPass;
export interface AmbientOcclusionOptions {
  /** How far, in the scene's units, a thing darkens what is near it (0.5). */
  radius?: Live<number>;
  strength?: Live<number>;
  /** Raise it if flat surfaces show speckle (0.03). */
  bias?: Live<number>;
  /** Looks per pixel (12). */
  samples?: number;
  /** The size it is worked out at: 1, or 0.5 for a quarter of the cost. */
  scale?: number;
  /** Show the shading alone, as greys. */
  only?: boolean;
}
/** Corners, creases and the ground under things a little darker, read from the depth of the picture. */
export function ambientOcclusion(options?: AmbientOcclusionOptions): MakeLensPass;
export interface DepthOfFieldOptions {
  /** The distance from the eye that is sharp, in the scene's units (5). */
  focus?: Live<number>;
  /** How soft the far distance is: the width of its blur as a part of the picture's height (0.015). */
  aperture?: Live<number>;
  /** The most blur anything gets, as a part of the picture's height (0.02). */
  most?: Live<number>;
  /** Looks per pixel (24). */
  samples?: number;
}
/** Sharp at one distance, soft nearer and further; bright points out of focus spread into discs. */
export function depthOfField(options?: DepthOfFieldOptions): MakeLensPass;
/** Smooths stair-stepped edges on the finished picture (FXAA): one cheap pass. Put it last, or before grade(). */
export function fxaa(): MakeLensPass;
/** Edges smoothed over several frames (temporal anti-aliasing): each picture is drawn a fraction of a pixel aside and they are added up, following the camera through depth. A still view settles in `frames` pictures (8). What moves on its own leaves a faint trail. Put it first. */
export function taa(options?: { frames?: number }): MakeLensPass;
export interface OutlineOptions {
  /** What to draw a line round: a node (with all under it), a list or a Set of nodes; nothing: no line. */
  of?: Live<Node | Iterable<Node> | null | undefined>;
  colour?: Live<Colour>;
  /** In CSS pixels (2). */
  width?: Live<number>;
  /** How much of the line shows where the thing is behind something else (0.35; 0: none). */
  hidden?: Live<number>;
  hiddenColour?: Live<Colour | null>;
  /** How much of the colour is laid over the thing itself (0). */
  fill?: Live<number>;
}
/** A line round the meshes you name: what is picked, what the pointer is over. */
export function outline(options?: OutlineOptions): MakeLensPass;
/**
 * Reflections of what is in the picture, on the surfaces you name (a wet street, a polished floor, still water), for
 * createLens({ passes }). Not given `of`: every surface mirrors. Added to what the surface already shows; it mirrors only
 * what the picture holds (nothing behind the eye, off the picture's edge or hidden behind another thing).
 */
export function reflections(options?: {
  /** The surfaces that mirror: a node, a list or a Set of them, or a signal or a function that gives one of these. */
  of?: Live<Node | Iterable<Node> | null | undefined>;
  strength?: Live<number>;
  /** How much it mirrors looked at straight on (0.04, as water; 1: a mirror); more the flatter it is looked along. */
  fresnel?: Live<number>;
  /** 0: sharp; more: blurred, the more the further off the mirrored thing is. */
  roughness?: Live<number>;
  /** How far a ray is followed, in the scene's units (20). */
  reach?: number;
  /** How deep a thing is taken to be behind its front (0.4). */
  thickness?: number;
  /** Looks along a ray (32). */
  steps?: number;
  /** The share of the picture, at its edges, over which a reflection fades out (0.1). */
  fade?: number;
}): MakeLensPass;
/**
 * The blur of a moving eye, for createLens({ passes }): when the camera turns or travels the picture is smeared along
 * the way each point has come since the picture before. Only the camera's movement is known to it.
 */
export function motionBlur(options?: {
  /** 1: the whole way since the last picture; 0.5: half of it. */
  strength?: Live<number>;
  /** No point is smeared further than this share of the picture's height (0.05). */
  most?: number;
  /** Looks along the way (12). */
  samples?: number;
  /** true: things that move by themselves are smeared too (the scene's meshes are drawn once more to say how far each has come). false (the default): only the camera's movement is known. */
  objects?: boolean;
}): MakeLensPass;
export interface GradeOptions {
  /** A colour table from cubeLUT() or loadLUT(), or the promise of one. */
  lut?: Texture | Promise<Texture> | null;
  /** How much of the table's answer is taken (1). */
  strength?: Live<number>;
  /** Added to every colour (0). */
  brightness?: Live<number>;
  /** Around mid grey (1). */
  contrast?: Live<number>;
  /** 1; 0: black and white. */
  saturation?: Live<number>;
  /** Every colour is multiplied by it ('#ffffff'). */
  tint?: Live<Colour>;
}
/** The look of the finished picture: brightness, contrast, saturation, a tint, and a colour table. */
export function grade(options?: GradeOptions): MakeLensPass;
/** The colour table of a .cube file (its text) as a texture for grade({ lut }). */
export function cubeLUT(text: string): Texture;
/** Loads a colour table: a .cube file, or a strip picture (256×16, 1024×32 …). */
export function loadLUT(src: string, options?: { fetch?: typeof fetch }): Promise<Texture>;

export interface BounceOptions {
  /** How far, in the scene's units, a surface lights what is near it (1.5); never further than a quarter of the picture's height. */
  radius?: Live<number>;
  /** 1: what a patch of that brightness would really shed. */
  strength?: Live<number>;
  /** Raise it if flat surfaces light themselves (0.05). */
  bias?: Live<number>;
  /** Looks per pixel (16). */
  samples?: number;
  /** The size it is worked out at (0.5); 1 for every pixel. */
  scale?: number;
  /** Brighter things count as this bright (8), so one glint does not sparkle. */
  most?: number;
  /** Show the bounced light alone. */
  only?: boolean;
}
/**
 * The light of what is in the picture on what is beside it (a red wall in the sun reddens the floor
 * at its foot), read from the picture and its depth: any material, in the same frame as things
 * move. One bounce; what is out of the picture or hidden sheds nothing (see lightProbes).
 */
export function bounce(options?: BounceOptions): MakeLensPass;

// ── baked light (1.11) ───────────────────────────────────────────────────────

export interface BakeOptions {
  /** The set the scene is lit with: its sky, sun and lamps as they are when the bake starts. */
  lights: Lights;
  /** Texels to a unit of length (8). */
  texels?: number;
  /** The widest a lightmap may be (512): fewer texels to a unit where it would be wider. */
  most?: number;
  /** Directions looked along from each texel for the sky and for what bounces (64). */
  samples?: number;
  /** How many times light bounces after it first lands (1). */
  bounces?: number;
  /** The sun's width in degrees: soft shadow edges (0.5). */
  sunSize?: number;
  /** A lamp's width, in units (0.1). */
  lampSize?: number;
  /** Rays towards each light from a texel (4). */
  shadowSamples?: number;
  /** 'all': the lightmap holds all the light and the lights no longer shade baked surfaces; 'indirect': the sky and what bounced, the sun and the lamps still shade them as they draw. */
  mode?: 'all' | 'indirect';
  /** Smooth the sampling's speckle within each piece (true). */
  denoise?: boolean;
  /** Another seed, another (equally right) speckle (1). */
  seed?: number;
  /** Texels round each piece of a lightmap (2). */
  padding?: number;
  onProgress?: (share: number) => void;
}
export interface BakedMesh { node: Node; geometry: Geometry; texture: Texture; width: number; height: number; data: Uint16Array }
export interface Baked {
  meshes: BakedMesh[];
  mode: 'all' | 'indirect';
  stats?: { meshes: number; texels: number; triangles: number; ms: number };
  /** Draw every baked mesh with its lightmap (its geometry becomes the copy with uv2; its material reads the lightmap). */
  apply(intensity?: number): this;
  /** The bake as bytes, for loadBake(). */
  save(): Uint8Array;
  dispose(): void;
}
/**
 * Bake the light of the meshes under `root` (lit materials: standard, textured, physical; a node with `bake = false` is
 * left out): soft shadows of the sun and the lamps, the sky, and light that bounces. Plain JavaScript, a little at a
 * time, the same bytes on every machine; it runs in Node too. Nothing changes until apply().
 */
export function bakeLighting(root: Node, options: BakeOptions): Promise<Baked>;
/** A saved bake on the same scene: the meshes bakeLighting would bake, in the same order, get their light back (applied). */
export function loadBake(bytes: Uint8Array | ArrayBuffer, root: Node, lights: Lights, options?: { intensity?: number }): Baked;
/** A copy of a geometry with no index and `uv2`: every triangle on a lightmap, none on another. */
export function lightmapUVs(geometry: Geometry, options?: { world?: Mat4; texels?: number; padding?: number; most?: number }): { geometry: Geometry; width: number; height: number; texels: number };
/** A lit material that also takes its light from a lightmap (changed in place; shared: a copy). */
export function lightMapped(material: Material, lights: Lights, lightmap: Texture, options?: { mode?: 'all' | 'indirect'; intensity?: number; shared?: boolean }): Material;
/** Whether a material can take a lightmap: standard(), textured() and physical() can. */
export function bakeable(material: Material | null): boolean;
export interface LightProbesOptions {
  /** The box the grid of probes fills. */
  bounds: { min: [number, number, number]; max: [number, number, number] } | [[number, number, number], [number, number, number]];
  /** How many probes along x, y and z ([4, 2, 4]). */
  grid?: [number, number, number];
  /** How many are looked at again each frame (1; may be a fraction; 0: only on refresh()). Each is six small pictures of the scene. */
  perFrame?: Live<number>;
  /** The side of those small pictures, in pixels (16). */
  size?: number;
  strength?: Live<number>;
  /** How far a probe sees (100). */
  reach?: number;
  /** Brighter things count as this bright (16). */
  most?: number;
  /** true: the scene's background counts as light from the sky; or a colour that does. */
  sky?: boolean | Colour;
  /** Show the probes' light alone. */
  only?: boolean;
  /** Light that goes on bouncing: the share of the probes' light a surface sends on to the other probes (0: one bounce; 0.5 is a fair guess). */
  further?: number;
}
/**
 * The light that arrives at a grid of points in the scene, looked at again a few points a frame and
 * laid on every surface from the points round it: also the light of what is behind the camera or
 * hidden. One bounce. The maker has refresh(): look at every probe again with the next picture.
 */
export function lightProbes(options: LightProbesOptions): MakeLensPass & { refresh(): void; probes: number };

/**
 * See-through surfaces drawn right whatever order they come in: a pass for createLens, put
 * first. It takes over every mesh whose material blends ('alpha') and tests depth; each adds
 * its colour (counted by how much it covers and how near it is) and how much it lets through
 * into sums that come out the same in any order. One surface alone is exactly what it was;
 * where several overlap their colours are mixed by nearness. range (20): about how far from
 * the camera the see-through part of the scene reaches.
 */
export function transparency(options?: { range?: Live<number> }): MakeLensPass;

export interface AreaLightOptions {
  /** 'rectangle' (the default), 'disc' or 'tube'. */
  shape?: 'rectangle' | 'disc' | 'tube';
  /** Its middle ([0, 3, 0]). */
  position?: Vec3;
  /** The place a rectangle or a disc faces ([0, 0, 0]): it glows to that side only. A tube lies along the way from position to target, and glows all round. */
  target?: Vec3;
  /** Which way its top is, about (world up; a light that faces straight up or down: along z). */
  up?: Vec3;
  /** A rectangle's size (1, 1); a disc's width and height (an ellipse when they differ). */
  width?: number; height?: number;
  /** A disc: half its width and height. A tube: half its thickness (0.05). */
  radius?: number | null;
  /** A tube: how long it is (1). */
  length?: number;
  color?: Colour;
  /** The light its face shows (1): a white matte surface that sees nothing but it is as bright as that. */
  intensity?: number;
  /** false: dark, and nothing is worked out for it. */
  on?: boolean;
  /** What tools call it (the devtools list every light, and switch one off at a time). */
  name?: string;
}
export interface AreaLightControl extends Required<AreaLightOptions> {
  /** Set by a tool (the devtools): dark for now, whatever `on` and `intensity` say. What the page sets meanwhile is kept. */
  off: boolean;
  /** Change it. A field written by hand takes effect at the next set(). */
  set(changes?: AreaLightOptions): this;
  /** Its four corners in the world, round it: to draw its face, or to see where it is. */
  corners(): Vec3[];
  /** Put it out and give its place to another. */
  dispose(): void;
}
/** How many area lights a set of lights has. */
export const AREA_LIGHTS: number;
/**
 * A glowing rectangle (a window, a screen, a light box) that lights the surfaces standard(), textured() and physical()
 * make with these lights. Matte light from it is exact; a mirror shows it where and as bright as it is; in between the
 * glint is an estimate. It glows to its front only and casts no shadows. At most AREA_LIGHTS (4).
 */
export function areaLight(lights: Lights, options?: AreaLightOptions): AreaLightControl;
/** `<AreaLight position target width height color intensity up on shadows mapSize />` inside a `<Scene>`: a glowing rectangle. Every prop may be state. */
export function AreaLight(props?: { [K in keyof AreaLightOptions]?: MaybeReactive<AreaLightOptions[K]> } & {
  /** `shadows={ areaShadows }`: it throws soft shadows. */
  shadows?: typeof areaShadows;
  /** Its shadow map's width in texels (512). */
  mapSize?: MaybeReactive<number>;
}): any;
/**
 * Shadows from area lights: draws the shadow maps of the lights in `which` and lets their light be shaded by them: soft
 * edges, sharp where a thing touches what it shades and wider the further it stands from it and the larger the light.
 * Call it before the scene is drawn (`<AreaLight shadows={ areaShadows }>` does). An estimate: the light sees the scene
 * from its middle.
 */
export function areaShadows(lights: Lights, renderer: Renderer, root: Node, options?: {
  /** The area lights that cast (what areaLight() gave). */
  which?: AreaLightControl[];
  /** A tile's width in texels (512). */
  size?: number;
  /** Meshes whose `layers` share a bit cast (2). */
  layers?: number;
  /** How far to step off a surface before asking, in the world's units (0.03). */
  bias?: number;
  near?: number; far?: number;
  /** How many places a surface looks at, twice over (16; fixed by the first call). */
  samples?: number;
}): Lights;
export interface GlassOptions {
  /** How strongly it bends light: water 1.33, glass 1.5 (the default), diamond 2.4; 1: not at all. */
  ior?: number;
  /** How far light goes through it, in the scene's units (0.5): more bends further. */
  thickness?: number;
  /** The colour it gives what is seen through it. */
  tint?: Colour;
  /** How much it blurs what is behind it, 0 … 1. */
  frost?: number;
  /** How much more of its own surface shows where it is seen at a slant (1: as glass does; 0: none). */
  edge?: number;
  /** How far the colours part in it (0: not at all; window glass about 0.3, flint glass 0.55: twenty over the glass's Abbe number, as glTF counts it). */
  dispersion?: number;
}
/**
 * Make a material glass: with the refraction() pass in the lens, what is behind a mesh drawn with
 * it is seen through it, bent. The material itself is what the glass's surface looks like, and its
 * opacity how much of that lies over what is seen through. null makes it plain again.
 */
export function glass<M extends Material>(material: M, options?: GlassOptions | null): M;
/** Light bent through glass: a pass for createLens, after transparency() if both are used. It draws the meshes whose material was made glass. */
/** layers (4): in how many goes the things of glass are drawn, furthest first. Each go after the first sees the glass before it (glass through glass) and costs a copy of the picture. */
export function refraction(options?: { layers?: number }): MakeLensPass;

/**
 * A texture that shows a <video> as it plays: it takes the video's size once the video knows it and
 * is sent to the GPU again for every frame the video shows. onFrame: a new frame is in it (ask the
 * scene for a picture there). dispose() also stops following the video.
 */
export function videoTexture(video: HTMLVideoElement, options?: { filter?: 'linear' | 'nearest'; wrap?: 'clamp' | 'repeat'; onFrame?: (texture: Texture) => void }): Texture & { readonly ready: boolean };

export interface ReflectionProbeOptions {
  /** Where it looks from ([0, 1, 0]). */
  position?: [number, number, number];
  /** The side of each of its six pictures, in pixels (64). The canvas must be six of them wide and two high. */
  size?: number;
  /** How the surroundings are kept: the width of the picture (64) and how many copies, sharp to blurred (5). */
  detail?: number; levels?: number;
  near?: number; far?: number;
  /** The colour where nothing is. */
  background?: Colour;
  intensity?: number;
}
export interface ReflectionProbeControl {
  position: [number, number, number]; intensity: number; background: Colour;
  /** What it saw last (null before the first look). */
  env: EnvironmentMap | null;
  /** Look at the scene now and make it the surroundings of the lit materials. Call before drawing a picture. */
  capture(renderer: Renderer, scene: Node): EnvironmentMap;
  /** The same, worked out on the GPU with nothing read back: cheap enough for every frame. Its result has no at() or arriving(). */
  update(renderer: Renderer, scene: Node): EnvironmentMap;
  dispose(): void;
}
/** A point that looks at the scene all round and makes what it sees the surroundings of the lit materials: mirrors, blurred mirrors, light on matte surfaces. */
export function reflectionProbe(lights: Lights, options?: ReflectionProbeOptions): ReflectionProbeControl;
/** `<ReflectionProbe position={ [0, 1.2, 0] } refresh={ level } />`, inside `<Scene>`: looks before the first picture and whenever `refresh` changes. */
export function ReflectionProbe(props?: Omit<ReflectionProbeOptions, 'position' | 'intensity'> & { position?: MaybeReactive<[number, number, number]>; intensity?: MaybeReactive<number>; refresh?: MaybeReactive<unknown>; /** Look again before every picture, on the GPU. */ live?: MaybeReactive<boolean>; /** With `live`: before every n-th picture (1). */ every?: MaybeReactive<number>; onCapture?: (env: EnvironmentMap) => void }): HTMLElement;
/**
 * A ready lens for `<Scene effects={ createLens({ bloom: 0.6 }) }>`: the scene in linear light, glow,
 * exposure, the film curve, vignette and grain. In a headset (VR) it draws each eye. The lens it
 * makes has `uniforms` { exposure, bloom, vignette, grain } to change while it runs.
 */
export function createLens(options?: LensOptions): MakeLens;
export interface Feedback { uniform: Uniform<GpuTexture>; readonly texture: GpuTexture; uniforms: Uniforms; step(): void; clear(): void; dispose(): void }
/** A texture that remembers: each step draws it from its own last picture (`tPrev`, `uTexel`). */
export function createFeedback(renderer: Renderer, w: number, h: number, fragment: string, uniforms?: Uniforms, options?: TargetOptions): Feedback;
export interface AutoScale { scale: number; /** true when the scale just dropped */ tick(dt: number): boolean }
export function createAutoScale(options?: { fps?: number; min?: number; step?: number; settle?: number }): AutoScale;
/** Bytes for new Texture({ width: size, depth: size, data }). */
export function noise3D(size?: number, seed?: number): Uint8Array;
export const GLSL: { aces: string; acesHill: string; srgb: string; ign: string; hash: string; [more: string]: string };

// ── models, bones, animation ──────────────────────────────────────────────────

export interface Track { node: Node; /** 'weights': how much of each of a mesh's other shapes (size: how many there are). */ path: 'position' | 'quaternion' | 'scale' | 'weights'; times: Float32Array | number[]; values: Float32Array | number[]; mode?: 'LINEAR' | 'STEP' | 'CUBICSPLINE'; size?: number }
export interface Clip { name: string; duration: number; tracks: Track[] }
export interface Model {
  /** root.add(model.scene), or <Primitive object={ model.scene } /> */
  scene: Node;
  nodes: Node[]; meshes: Node[]; materials: Material[]; skins: Skin[]; clips: Clip[];
  /** The names of the clips. */
  names: string[];
  /** Standing still: enough to place a camera. */
  bounds: { min: Vec3; max: Vec3; center: Vec3; radius: number };
  /** The cameras kept in the file. One looks along its node's -z. */
  cameras: ModelCamera[];
  /** The lights kept in the file (KHR_lights_punctual). One shines along its node's -z. */
  lights: ModelLight[];
  /** The names of its other shapes (morph targets: a face's expressions), from every mesh that has them. */
  morphs: string[];
  /** How much of a shape, 0 … 1: every mesh that has one of that name takes it, and keeps it under clips that do not move it. */
  morph(name: string, value: number): Model;
  /** How much of it there is now. */
  morph(name: string): number;
  /** The names of its other finishes (KHR_materials_variants). */
  variants: string[];
  /** Wear a finish: every part that has a material for it takes it. null: every part its own again. */
  variant(name: string | null): Model;
  /** The finish worn now (null: its own). */
  variant(): string | null;
  json: any;
  find(name: string): Node | null;
  dispose(): void;
}
export interface ModelCamera {
  node: Node; name: string; type: 'perspective' | 'orthographic';
  /** Perspective: the field of view, degrees, top to bottom. */
  fov?: number; aspect?: number | null;
  /** Orthographic: half the width and half the height of what it sees. */
  xmag?: number; ymag?: number;
  near: number; far: number | null;
}
export interface ModelLight {
  node: Node; name: string; type: 'directional' | 'point' | 'spot';
  /** Linear red, green, blue. */
  color: number[];
  /** As the file has it: lux for a sun, candela for the others. */
  intensity: number;
  /** How far it reaches (0: no end). */
  range: number;
  /** A spot's cone, radians from its middle: full strength inside `inner`, none outside `outer`. */
  inner: number; outer: number;
}
/**
 * Puts a geometry that has other shapes (`geometry.morph`) at these weights: its corners and
 * normals are moved and sent to the GPU again. A model's nodes do it themselves (`node.blend()`)
 * when `model.morph()` or a clip changes their `weights`.
 */
export function blendShapes(geometry: Geometry, weights: ArrayLike<number>): Geometry;
export interface LoadOptions {
  lights?: Lights | null; castShadow?: boolean; receiveShadow?: boolean;
  /** How sharp the model's pictures stay on a surface seen at a low angle: 1 (the default) … 16. */
  anisotropy?: number;
  baseUrl?: string; fetch?: typeof fetch;
  /** The renderer that will draw it: of the model's packed pictures, the kind its GPU reads is fetched. */
  renderer?: Renderer | null;
  decodeImage?: ((bytes: Uint8Array, mimeType: string) => Promise<TexImageSource | { width: number; height: number; data: ArrayBufferView }>) | null;
}
/** Reads glTF 2.0: a URL, the bytes of a .glb, or the JSON of a .gltf. */
export function loadGLTF(source: string | ArrayBuffer | Uint8Array | ModelAsset | object, options?: LoadOptions): Promise<Model>;

// ── KTX2 pictures ─────────────────────────────────────────────────────────────

export interface Ktx2Level { /** Where its bytes are in the file, and how many. */ offset: number; length: number; /** How many it opens to. */ size: number; width: number; height: number }
export interface Ktx2Header {
  width: number; height: number; depth: number; layers: number; faces: number; levelCount: number; vkFormat: number;
  /** Its name: 'RGBA8 sRGB', 'BC3', 'ETC1S', 'UASTC', … */
  format: string;
  /** How it is given to a Texture; null for a kind that is not read. */
  kind: 'plain' | PackedFormat | null;
  srgb: boolean;
  /** A Basis Universal picture, else null. */
  basis: 'etc1s' | 'uastc' | null;
  /** What a Basis picture's channels hold. */
  channels: 'rgb' | 'rgba' | 'rrr' | 'rrra' | 'rrrg' | 'rg' | null;
  /** Where the file keeps what all its levels share (a Basis picture's books), and how many bytes. */
  global: { offset: number; length: number };
  supercompression: 'none' | 'basislz' | 'zstd' | 'zlib' | string;
  premultiplied: boolean;
  /** KTXorientation: 'rd' (right and down) when the file has none. */
  orientation: string;
  keys: Record<string, string | Uint8Array>;
  /** The largest first. */
  levels: Ktx2Level[];
}
/** Read a KTX2 file's header (nothing is opened). It throws on what is not a KTX2 file or is cut short. */
export function parseKTX2(data: ArrayBuffer | ArrayBufferView): Ktx2Header;
/** Read a KTX2 file and open its levels (plain, Zstandard or zlib): `data` holds each level's bytes, the largest first. */
export function readKTX2(data: ArrayBuffer | ArrayBufferView): Promise<Ktx2Header & { data: Uint8Array[] }>;
export interface Ktx2Options {
  /** The renderer that will draw it: asked whether its GPU reads a packed kind (BC, ETC2, ASTC, BC7). */
  renderer?: Renderer | null;
  filter?: 'linear' | 'nearest'; wrap?: 'repeat' | 'clamp'; anisotropy?: number;
  /** Whether it holds colours; not given: what the file says. */
  srgb?: boolean;
  /** true: a Basis Universal picture is always opened to pixels, never kept packed. */
  pixels?: boolean;
  fetch?: typeof fetch;
}
/** What a Texture is made of, from a KTX2 file: pixels top row first, or (packed) the levels as the GPU takes them. */
export interface Ktx2Picture { width: number; height: number; format: 'rgba8' | 'srgb8' | 'r8' | 'rg8' | 'rgba16f' | 'rgba32f' | PackedFormat; data: Uint8Array | Uint16Array | Float32Array | Uint8Array[]; srgb: boolean; mipmap: boolean; packed: boolean; orientation: string }
/** Open a KTX2 file's picture. rgba: plain pictures of one, two or three bytes a pixel are made four. */
export function openKTX2(bytes: ArrayBuffer | ArrayBufferView, options?: { renderer?: Renderer | null; srgb?: boolean; rgba?: boolean; pixels?: boolean }): Promise<Ktx2Picture>;
/**
 * A picture from a KTX2 file (a URL or its bytes), as a Texture: plain 8-bit and float formats on every GPU, BC1 / BC3 /
 * BC7 / ETC2 / ASTC in blocks of 4 × 4 kept packed where the GPU reads them, Basis Universal pictures (UASTC and ETC1S)
 * opened to plain pixels, or, with their levels in the file, kept packed where `renderer`'s GPU reads the kind (UASTC as
 * ASTC, or as the nearest BC7 blocks where only BC7 is read; ETC1S as ETC2, or as the nearest BC1 or BC3 blocks where BC
 * is read and ETC2 is not). It throws, naming what the file holds,
 * for ASTC in blocks of another size, cube maps, arrays and texture video, and for a packed kind this GPU does not read.
 */
export function loadKTX2(source: string | ArrayBuffer | ArrayBufferView, options?: Ktx2Options): Promise<Texture & { orientation: string }>;
/** Let models read the pictures they keep in KTX2 files (glTF's KHR_texture_basisu): call it once, before loadGLTF() or a <Model>. */
export function useKTX2(): void;
/**
 * Open Zstandard (RFC 8878): compressed bytes → what they held. Frames one after another, skippable frames; no
 * dictionaries; the checksum is not checked. size: how many bytes come out, if you know.
 */
export function unzstd(data: ArrayBuffer | ArrayBufferView, options?: { size?: number }): Uint8Array;
/**
 * Open a UASTC picture (Basis Universal's high-quality kind): blocks of 16 bytes for every 4 × 4 pixels → RGBA8, top row
 * first. A block that is not valid is purple; `bad` says how many there were.
 */
export function decodeUASTC(blocks: ArrayBuffer | ArrayBufferView, width: number, height: number): Uint8Array & { bad: number };
/**
 * The same picture kept packed: UASTC blocks → ASTC blocks of 4 × 4 pixels (16 bytes each), which a GPU that reads ASTC
 * takes as they are. Nothing is lost in the turning: UASTC is a part of ASTC written another way.
 */
export function packUASTC(blocks: ArrayBuffer | ArrayBufferView, width: number, height: number): Uint8Array;
/**
 * A UASTC picture for a GPU that reads BC7 (desktops): UASTC blocks → BC7 blocks (16 bytes each). Near, not exact: BC7
 * keeps the ends of a colour line, and in some modes its weights, more coarsely than UASTC does.
 */
export function bc7UASTC(blocks: ArrayBuffer | ArrayBufferView, width: number, height: number): Uint8Array;
/** An ETC1S file's two books and the tables its slices are read with, each as the bytes the file keeps. */
export interface Etc1sBooks { endpointCount: number; selectorCount: number; endpoints: Uint8Array; selectors: Uint8Array; tables: Uint8Array }
/**
 * Open an ETC1S picture (Basis Universal's small kind): its slice of colours and, if it has one, a second slice (the
 * picture's alpha, or with `as: 'green'` the second of two numbers) → RGBA8, top row first. Texture video is not read.
 */
export function decodeETC1S(books: Etc1sBooks, colour: Uint8Array, second: Uint8Array | null, width: number, height: number, options?: { as?: 'alpha' | 'green' }): Uint8Array;
/**
 * The same picture kept packed: a slice of colours → ETC1 blocks (eight bytes for four by four pixels), which a GPU that
 * reads ETC2 takes as they are. Nothing is lost in the turning: an ETC1S block is an ETC1 block said in fewer bits. With
 * a slice of alpha: ETC2 RGBA blocks (16 bytes each), the colours exact still and the alpha the nearest ETC2 can say.
 */
export function packETC1S(books: Etc1sBooks, colour: ArrayBufferView, width: number, height: number, alpha?: ArrayBufferView | null): Uint8Array;
/**
 * An ETC1S picture for a GPU that reads BC and not ETC2 (desktop cards): a slice of colours → BC1 blocks (8 bytes each),
 * or, with a slice of alpha, BC3 blocks (16 bytes each). Near, not exact: BC1 keeps two colours of 5, 6 and 5 bits and the
 * thirds between them, where ETC1S has four shades.
 */
export function bcETC1S(books: Etc1sBooks, colour: ArrayBufferView, width: number, height: number, alpha?: ArrayBufferView | null): Uint8Array;

// ── OBJ, STL and PLY ──────────────────────────────────────────────────────────

/** One mesh of an OBJ file, as triangles. uv and color are null when the file has none; uv's v runs down, as the pictures here do. */
export interface ObjMesh { name: string; object: string; group: string; material: string; position: Float32Array; normal: Float32Array; uv: Float32Array | null; color: Float32Array | null }
/** Read the text of an OBJ file: one mesh for each object (or group) and material, and the .mtl files it names. */
/** What an OBJ file draws as lines (`l`) and as free curves, for one object and material: a stretch's two ends, one after the other. */
export interface ObjLines { name: string; object: string; group: string; material: string; position: Float32Array }
export function parseOBJ(text: string | ArrayBuffer | ArrayBufferView, options?: { /** The stretches a curve's span is cut into (16). */ curveSteps?: number }): { meshes: ObjMesh[]; lines: ObjLines[]; libraries: string[] };
/** One material of an MTL file: colours linear, pictures as the file names them. */
export interface MtlMaterial { name: string; color: [number, number, number]; emissive: [number, number, number]; roughness: number; metalness: number; opacity: number; map: string | null; emissiveMap: string | null; normalMap: string | null; bump: string | null; clamp: boolean }
/** Read the text of an MTL file. A shininess (Ns) is taken as roughness = 1 − √(Ns / 1000). */
export function parseMTL(text: string | ArrayBuffer | ArrayBufferView): Record<string, MtlMaterial>;
/** Read an STL file of either kind. Normals are worked out from the corners; color is null unless the file carries Magics colours. */
export function parseSTL(data: string | ArrayBuffer | ArrayBufferView): { name: string; triangles: number; position: Float32Array; normal: Float32Array; color: Float32Array | null };
/** Read a PLY file: written out, or binary of either byte order. index is null for a cloud of points. */
export function parsePLY(data: string | ArrayBuffer | ArrayBufferView): { vertices: number; faces: number; position: Float32Array; normal: Float32Array | null; uv: Float32Array | null; color: Float32Array | null; index: Uint32Array | null; comments: string[]; elements: { name: string; count: number; properties: string[] }[] };
export interface PlainLoadOptions {
  /** The lights its materials answer to (createLights(), or a <Scene>'s api.lights); without them it brings its own. */
  lights?: Lights | null; castShadow?: boolean; receiveShadow?: boolean; fetch?: typeof fetch;
  /** 'z': the file's z is up (parts for printing): it is turned to stand. */
  up?: 'y' | 'z';
  /** One material of your own for all of it. */
  material?: Material | null;
}
export interface FinishOptions { /** What it is made of: the file says nothing of that ('#ffffff', 0.6, 0). */ color?: Colour; roughness?: number; metalness?: number }
export interface ObjLoadOptions extends PlainLoadOptions {
  /** Its materials: the text of an .mtl, or what parseMTL() gave; false: none. Not given: the .mtl the file names is fetched from beside it. */
  mtl?: string | Record<string, Partial<MtlMaterial>> | false;
  baseUrl?: string; anisotropy?: number;
  decodeImage?: ((blob: Blob) => Promise<TexImageSource | { width: number; height: number; data: ArrayBufferView }>) | null;
  /** A map_Bump in the .mtl holds normals (Blender writes them so), not heights. */
  bumpIsNormal?: boolean;
  /** The stretches a curve's span is cut into (16). */
  curveSteps?: number;
}
/** Load an OBJ model (a URL, or the file's bytes or text) with its .mtl and pictures. `missing`: the files it asked for and did not get. */
export function loadOBJ(source: string | ArrayBuffer | ArrayBufferView, options?: ObjLoadOptions): Promise<Model & { missing: string[]; /** What the file draws as lines and curves, in the scene already. */ lines: Node[] }>;
/** Load an STL model (a URL, or the file's bytes or text). smooth: round the edges between triangles that meet at less than this angle, in degrees. */
export function loadSTL(source: string | ArrayBuffer | ArrayBufferView, options?: PlainLoadOptions & FinishOptions & { smooth?: number }): Promise<Model>;
/** Load a PLY model (a URL, or the file's bytes or text). A file with no faces is a cloud of points, each `pointSize` pixels wide (2). */
export function loadPLY(source: string | ArrayBuffer | ArrayBufferView, options?: PlainLoadOptions & FinishOptions & { pointSize?: number }): Promise<Model>;
/**
 * A Draco file (.drc) on its own: a mesh, or a cloud of points told in order (one packed as a k-d tree is refused by name).
 * Opened by the package's own decoder, fetched when this is first called. Colours are kept, normals the file lacks are rounded.
 */
export function loadDRC(source: string | ArrayBuffer | ArrayBufferView, options?: PlainLoadOptions & FinishOptions & { pointSize?: number }): Promise<Model>;
/** A material for a geometry of points (`mode: 'points'`): each a square `size` pixels wide, of `color` times the point's own. Not lit. */
export function pointsMaterial(lights: Lights, params?: { color?: Colour; size?: number }): LitMaterial<{ color?: Colour; opacity?: number }>;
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
  /** How much of each playing clip is in the pose now. What they leave of 1 is the model standing still. */
  readonly weights: Record<string, number>;
  /** The named clip's weight goes to 1 and every other to 0, over `fade` seconds. false: no such clip. */
  play(name: string | number, options?: { loop?: boolean; fade?: number; speed?: number; from?: number }): boolean;
  /**
   * Several clips at once, by weight: mix({ Walk: 0.3, Run: 0.7 }). sync: they keep step (each runs
   * at the speed that makes them come round together). With `fade` the weights go there over that
   * long; without it they go on from where they are, with no starting over: call it every frame with
   * weights that follow a speed. false: none of the names is a clip.
   */
  mix(weights: Record<string, number>, options?: { fade?: number; sync?: boolean; loop?: boolean; speed?: number }): boolean;
  stop(fade?: number): void;
  seek(time: number): void;
  update(dt: number): void;
}
export function createAnimator(source: Model | { clips: Clip[] }): Animator;

/** A state of a state machine: a clip (by name, or with how to play it), or a mix of clips whose weights may follow the params. */
export type AnimationState<P> = string
  | { clip: string; loop?: boolean; speed?: number; fade?: number; /** Where to go when a clip that does not loop has ended. */ then?: string; fadeOut?: number }
  | { mix: Record<string, number> | ((params: P, machine: StateMachine<P>) => Record<string, number>); /** Keep the clips in step. Default true. */ sync?: boolean; speed?: number; fade?: number };
export interface AnimationMove<P> { /** A state, a list of states, or none for any. */ from?: string | string[]; to: string; when: (params: P, machine: StateMachine<P>) => unknown; fade?: number }
export interface StateMachine<P = Record<string, any>> {
  readonly state: string | null;
  /** Seconds since this state was entered. */
  readonly time: number;
  params: P;
  animator: Animator;
  onChange: ((to: string, from: string | null) => void) | null;
  set(values: Partial<P>): this;
  /** Go to a state now, whatever the moves say. false: no such state. */
  go(name: string, fade?: number): boolean;
  /** Once a frame: takes the first move whose condition holds, then moves the animator on (do not call its update() as well). */
  update(dt: number): void;
}
/** Which clips play is decided by where the character is in a graph of states; the moves between them by conditions on `params`. */
export function createStateMachine<P = Record<string, any>>(animator: Animator, definition: { start?: string; states: Record<string, AnimationState<P>>; moves?: AnimationMove<P>[]; params?: P }): StateMachine<P>;
/** One track's value at a time. */
export function sample(track: Track, t: number, out?: number[] | Float32Array): number[] | Float32Array;

// ── markup: the scene as components, bound to state ───────────────────────────

/** A picture a scene has drawn: which one, when, why, and what it took. */
export interface SceneFrame { frame: number; /** performance.now() when it was done. */ time: number; dt: number; why: string[]; calls: number; triangles: number; culled: number }
export interface SceneApi {
  canvas: HTMLCanvasElement; el: HTMLElement;
  camera: Camera; scene: Node; lights: Lights; renderer: Renderer;
  effects: Lens | null; stats: RendererStats; readonly renders: number;
  /** The picture's depth is reversed (<Scene depth="reversed"> where the browser can). */
  readonly reversedDepth?: boolean;
  /** What <Scene name="…"> was given ('' when nothing): how tools tell the scenes of a page apart. */
  readonly name: string;
  /** The dial given with quality={ … }, when there is one. */
  readonly quality?: Quality;
  /** 'webgl2' or 'webgpu', once the scene has started. */
  readonly backend: 'webgl2' | 'webgpu' | null;
  /** Ask for a draw: the scene draws when something changed, not every frame. Say who asks, and `why` and the devtools can tell: invalidate('the tide turned'). */
  invalidate(who?: string | Element, what?: string): void;
  /** Draw a picture now, whatever the frame loop thinks. */
  render(): void;
  /** What asked for the picture drawn last, in words: ['frame() callbacks are running', 'mesh "ship": position ×3']. */
  readonly why: string[];
  /** Call `fn` after every picture with what it was and why it was drawn. Returns a function that stops it. */
  watch(fn: (frame: SceneFrame) => void): () => void;
  screenshot(type?: string, quality?: number): string;
  /**
   * For tools (the devtools' 3D tab): what this scene draws with, to switch off for a while, to hold still and to time.
   * The code arrives when this is first called. On a dev server it always resolves to the tools; a build has them only
   * when the page names inspectScene, and resolves to null when it does not.
   */
  inspect(): Promise<SceneTools | null>;
  /** With events={ pointerEvents }: the nearest mesh under a point of the page (an event's clientX, clientY), or null. */
  pick?(clientX: number, clientY: number): Hit | null;
  /** With a11y={ accessible }: have a screen reader say something. urgent: it interrupts what is being said. */
  announce(text: string, urgent?: boolean): void;
  readonly a11y: Accessibility | null;
  /** With xr={ immersive }: the way into a headset. */
  xr?: Immersive;
}
export interface Lens {
  render(dt: number): void; setSize(w: number, h: number): void; setPixelRatio?(ratio: number): void; dispose?(): void;
  /** What createLens() made, for tools: its passes as made (each with its `kind`), and `glow`, which stands for the bloom. One whose `off` a tool has set is stepped over. A lens of your own without them is listed whole, with no switch. */
  passes?: LensPass[];
  glow?: { kind: 'bloom'; off: boolean } | null;
  /** A tool is holding this moment still. */
  held?: boolean;
}
export type MakeLens = (context: { renderer: Renderer; scene: Node; camera: Camera; canvas: HTMLCanvasElement; lights: Lights; quality?: Quality; /** Ask for one more picture. */ invalidate(who?: string, what?: string): void; /** The scene's background, linear red, green, blue as written. */ background(): number[] }) => Lens | Promise<Lens>;
export interface SceneProps {
  /** A name for the scene: how tools tell the scenes of a page apart (the devtools, `clarity gpu-check --scene main`). */
  name?: MaybeReactive<string>;
  camera?: MaybeReactive<{ fov?: number; near?: number; far?: number; position?: Vec3; lookAt?: Vec3 }>;
  /**
   * "reversed" (1.11): the depth of the picture runs from 1 near to 0 far in 32-bit floats, so far things stop
   * fighting (camera far may be Infinity). WebGL2 needs EXT_clip_control; SceneApi.reversedDepth says whether it got it.
   */
  depth?: 'reversed' | 'ordinary';
  background?: MaybeReactive<Colour | null>;
  fog?: MaybeReactive<{ color: Colour; near?: number; far?: number; density?: number } | null>;
  shadows?: MaybeReactive<boolean>;
  /** cascades={ cascaded }: a sun with cascades={ 3 } then throws shadows near and far. */
  cascades?: typeof cascaded;
  /** lamps={ lampShadows }: point and spot lights with castShadow throw shadows. */
  lamps?: typeof lampShadows;
  /** manyLamps={ manyLamps }: more than eight point and spot lights; without it a scene draws eight and says so. */
  manyLamps?: typeof manyLamps;
  antialias?: boolean; alpha?: boolean;
  /** The most device pixels per CSS pixel (2). */
  dpr?: MaybeReactive<number>;
  frameloop?: MaybeReactive<'auto' | 'always' | 'demand'>;
  /** A tree of your own to draw. */
  root?: Node; lights?: Lights; effects?: MakeLens;
  /** upscale={ upscaler() }: the scene is drawn small and shown large and sharp. Used in place of a lens. */
  upscale?: MakeLens;
  /** A dial from createQuality(): resolution, shadows, their map and the lens follow its level. */
  quality?: Quality;
  /** events={ pointerEvents }: meshes hear the pointer (on:click, onPointerOver …). */
  events?: typeof pointerEvents;
  /** backend={ webgpu }: draw with WebGPU where the browser has it, with WebGL2 where it has not. false: WebGL2, whatever defaultBackend() says. */
  backend?: Backend | false | null;
  /** false: leave the cursor alone (default: a hand over anything that takes a click). */
  cursor?: MaybeReactive<boolean>;
  /** a11y={ accessible }: meshes with a label are reached by the keyboard and read by a screen reader. */
  a11y?: typeof accessible;
  /** xr={ immersive }: the scene can go into a headset (its handle gets `xr`). Such a scene is drawn with WebGL2; with backend={ webgpu } of its own, with WebGPU where the browser has the WebXR/WebGPU binding. */
  xr?: typeof immersive;
  /** What the picture as a whole is, for a screen reader. */
  label?: MaybeReactive<string>;
  /** A message a screen reader says when it changes (with a11y). */
  announce?: MaybeReactive<string | null>;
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
  /** false: left out of baked light, as a thing that moves (1.11). */
  bake?: MaybeReactive<boolean>;
  /** false: the pointer passes through it. */
  pickable?: MaybeReactive<boolean>;
  /** Pointer events (also written on:click, on:dblclick, on:contextmenu in a .clarity file). They rise from the mesh that was hit through its parents. */
  onClick?: PointerHandler; onDblclick?: PointerHandler; onDoubleClick?: PointerHandler; onContextmenu?: PointerHandler;
  onPointerDown?: PointerHandler; onPointerUp?: PointerHandler; onPointerMove?: PointerHandler;
  /** These two go to the nearest node that listens for anything, and do not rise. */
  onPointerOver?: PointerHandler; onPointerOut?: PointerHandler;
  /** A fingertip in a headset meets the mesh, moves on it, leaves it (with <XRTouch> in the scene). */
  onPoke?: (e: PokeEvent) => void; onPokeMove?: (e: PokeEvent) => void; onPokeEnd?: (e: PokeEvent) => void;
  /**
   * With <Scene a11y={ accessible }>: what a screen reader calls it. A node with a label and an
   * on:click is a button (Tab reaches it, Enter and Space press it); with a label alone it is read
   * out as a picture.
   */
  label?: MaybeReactive<string | null>;
  /** An ARIA role in place of the one worked out: 'button', 'slider', 'checkbox', 'img' … */
  role?: MaybeReactive<string | null>;
  /** true: in the Tab order though it is no button; false: out of it though it is one. */
  focusable?: MaybeReactive<boolean>;
  /** aria-* attributes: { pressed: true, valuenow: 3, valuemin: 0, valuemax: 10 }. */
  aria?: MaybeReactive<Record<string, MaybeReactive<string | number | boolean | null>>>;
  /** Focus and keys, from the keyboard (also written on:focus, on:blur, on:keydown, on:keyup). They rise through the parents. */
  onFocus?: (event: FocusEvent3D) => void; onBlur?: (event: FocusEvent3D) => void;
  onKeyDown?: (event: KeyEvent3D) => void; onKeyUp?: (event: KeyEvent3D) => void;
  ref?: (node: Node) => void; children?: any;
}
export interface FocusEvent3D { type: 'focus' | 'blur'; target: Node; object: Node; nativeEvent: FocusEvent; stopPropagation(): void }
export interface KeyEvent3D { type: 'keydown' | 'keyup'; target: Node; object: Node; key: string; code: string; nativeEvent: KeyboardEvent; preventDefault(): void; stopPropagation(): void }
export type ShapeName = 'box' | 'sphere' | 'icosahedron' | 'octahedron' | 'plane' | 'ground' | 'cylinder' | 'cone' | 'torus';
export interface MeshProps extends NodeProps, Omit<StandardParams, 'color' | 'emissive' | 'roughness' | 'metalness' | 'opacity'> {
  geometry?: ShapeName | (string & {}) | number[] | Float32Array | Geometry;
  args?: number[];
  /** 'standard' (lit), 'basic' (its own colour), a material you made, or a maker of materials: material={ toon }, material={ physical }. */
  material?: 'standard' | 'basic' | Material | ((lights: Lights, params?: any) => Material);
  /** What a maker of materials takes beyond the mesh's own colour props: params={ { steps: 3 } }. May be state. */
  params?: MaybeReactive<Record<string, any>>;
  /** Values for a material of your own, from state: uniforms={ { uHeat: heat } }. */
  uniforms?: MaybeReactive<Record<string, any>>;
  color?: MaybeReactive<Colour>; emissive?: MaybeReactive<Colour>;
  roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; opacity?: MaybeReactive<number>;
  [prop: string]: any;
}
export function Mesh(props?: MeshProps): HTMLElement;
export function Group(props?: NodeProps): HTMLElement;
/** A body of the physics kit (@ozsarman/clarityjs/physics), or a character: anything with a position, and a quaternion if it turns. */
export interface PhysicsBodyLike {
  position: number[]; quaternion?: number[] | null;
  shape?: { type: string; radius?: number; half?: number | number[] };
  place?(position: number[], quaternion?: number[], keep?: boolean): unknown;
}
export interface BodyProps extends Omit<MeshProps, 'position' | 'quaternion' | 'geometry' | 'args'> {
  /** The body: the node is where it is, every picture, with nothing copied. May be state. */
  of: MaybeReactive<PhysicsBodyLike | null>;
  /** With no children, how finely a sphere or a capsule is drawn (3). */
  detail?: number;
}
/**
 * <Body of={ body }>: a physics body in the scene. Its children move with it; with none, a sphere, box or
 * capsule of the body's own size is drawn with the material props given.
 *   <Body of={ crate } color="#b07a3c" castShadow />
 */
export function Body(props: BodyProps): HTMLElement;
/** A sheet of cloth from the physics kit (cloth() in @ozsarman/clarityjs/joints), as cloth() gives it. */
export interface ClothSheet { positions: Float32Array; indices: Uint32Array; uvs: Float32Array; count: number; columns: number; rows: number; version: number; normals(out?: Float32Array): Float32Array }
/** <Cloth of={ sheet }>: a cloth sheet drawn where the last step left it. Material props as for <Mesh>; side defaults to 'double'. */
export function Cloth(props: NodeProps & { of: MaybeReactive<ClothSheet | null>; color?: MaybeReactive<Colour>; roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; emissive?: MaybeReactive<Colour>; emissiveIntensity?: MaybeReactive<number>; opacity?: MaybeReactive<number>; side?: 'front' | 'back' | 'double'; receiveShadow?: MaybeReactive<boolean>; material?: unknown; params?: Record<string, unknown> }): HTMLElement;
/** A soft body from the physics kit (softBody() in @ozsarman/clarityjs/soft), as softBody() gives it. */
export interface SoftSkin { positions: Float32Array; indices: Uint32Array; uvs: Float32Array; count: number; version: number; normals(out?: Float32Array): Float32Array }
/** <SoftBody of={ jelly }>: a soft body's skin drawn where the last step left its points. Material props as for <Mesh>; its front is drawn. */
export function SoftBody(props: NodeProps & { of: MaybeReactive<SoftSkin | null>; color?: MaybeReactive<Colour>; roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; emissive?: MaybeReactive<Colour>; emissiveIntensity?: MaybeReactive<number>; opacity?: MaybeReactive<number>; side?: 'front' | 'back' | 'double'; receiveShadow?: MaybeReactive<boolean>; material?: unknown; params?: Record<string, unknown> }): HTMLElement;
/** A Geometry that shows a cloth sheet (the same numbers, not a copy); sync() takes the latest step and says whether anything changed. */
export function clothGeometry(sheet: ClothSheet): Geometry & { sync(): boolean };
/** The triangles of a physics body's shape and how round they are ([triangles, crease]), or null for a plane or a mesh. */
export function bodyShape(shape: PhysicsBodyLike['shape'], detail?: number): [Float32Array | number[], number] | null;
export interface PanelProps extends NodeProps {
  /** Its size in the scene; height defaults to width × 0.625. */
  width?: number; height?: number;
  /** How wide its DOM is laid out, in CSS pixels (480); its height follows the aspect. */
  pixels?: number;
  /** Texture pixels per CSS pixel (the screen's, at most 2). */
  resolution?: number;
  /** Lit by the scene's lights (false: its own colours, as a screen). */
  lit?: boolean;
  /** What its DOM leaves clear is see-through. */
  transparent?: boolean;
  opacity?: MaybeReactive<number>;
  /** 'auto': HTML-in-Canvas where the browser has it, else the DOM in front · 'canvas' · 'overlay'. May be state. */
  mode?: MaybeReactive<'auto' | 'canvas' | 'overlay'>;
  /** The panel element's own class and style. */
  class?: MaybeReactive<string>; style?: MaybeReactive<string | Record<string, string>>;
  /** Which way it is drawn, once it knows: 'canvas', 'overlay' or 'none'. */
  onMode?: (mode: 'canvas' | 'overlay' | 'none') => void;
  color?: Colour; roughness?: number; metalness?: number;
  children?: any;
}
/**
 * <Panel>: a part of the page's own interface on a surface of the scene. Its children are Clarity markup;
 * where the browser has HTML-in-Canvas they are drawn onto a rectangle of the scene and the pointer finds
 * them there; elsewhere they stand in front of the scene as DOM, turned in CSS to where the rectangle is.
 */
export function Panel(props: PanelProps): HTMLElement;
/** Whether this browser can draw HTML into this canvas with this renderer. */
export function htmlInCanvas(canvas: HTMLCanvasElement | null, renderer: any): boolean;
/** Where a box of DOM (CSS pixels) lands on a canvas `across` × `down` through a node's world matrix and a camera. */
export function panelTransform(world: ArrayLike<number>, camera: Camera, size: [number, number], box: [number, number], across: number, down: number): { matrix: number[]; facing: boolean; inFront: boolean };
export interface DecalOptions {
  /** Its middle, on the surface (world space). */
  at?: number[];
  /** The way it looks out of the surface. */
  normal?: number[];
  /** Width and height across the surface, and how deep it reaches into it. */
  size?: number[];
  /** Its turn about the normal, radians. */
  spin?: number;
  /** How far it stands off the surface (0.002). */
  lift?: number;
  map?: Texture | null; color?: Colour; opacity?: number; roughness?: number; metalness?: number; normalMap?: Texture | null;
  /** Pixels of the map no more solid than this are left out (0.02). */
  alphaTest?: number;
}
/** A decal on every mesh under `target`: { nodes, material, set(changes), dispose() }. */
export function createDecal(lights: Lights, target: Node, options?: DecalOptions): { readonly nodes: Node[]; material: Material; set(changes: DecalOptions): void; dispose(): void };
/** The triangles of a geometry inside a decal's box, cut to it, in the geometry's own space. */
export function decalTriangles(geometry: Geometry, world: ArrayLike<number>, options?: DecalOptions): { positions: Float32Array; normals: Float32Array; uvs: Float32Array } | null;
/** <Decal of={ node } at normal size map />: a decal on a mesh you hold (a ref). */
export function Decal(props: Omit<DecalOptions, 'at' | 'normal' | 'size' | 'map'> & { of: MaybeReactive<Node | null>; at?: MaybeReactive<number[]>; normal?: MaybeReactive<number[]>; size?: MaybeReactive<number[]>; map?: MaybeReactive<Texture | null>; name?: string }): HTMLElement;
/** Words as a solid: triangles for a <Mesh geometry>, extruded from their outlines in a browser font. */
export function textShape(text: string, options?: { size?: number; depth?: number; font?: string; weight?: number | string; style?: string; align?: 'center' | 'left' | 'right'; px?: number; tolerance?: number; bevel?: number; bevelSegments?: number }): Float32Array;
/** Closed outlines round what is solid in a picture of greys: [{ outline, holes }] in its pixels. */
export function outlinesOf(grey: ArrayLike<number>, width: number, height: number, options?: { tolerance?: number }): { outline: number[][]; holes: number[][][] }[];
/** A Node, or a whole tree, that you built by hand. */
export function Primitive(props: NodeProps & { object: Node }): HTMLElement;
export interface ModelProps extends NodeProps {
  src: MaybeReactive<string>;
  /** The clip to play; changing it fades one into the next. */
  /** The clip to play, or weights for several at once: { Walk: 0.3, Run: 0.7 }. */
  animation?: MaybeReactive<string | Record<string, number> | null>;
  /** With weights: keep the clips in step. Default true. */
  sync?: MaybeReactive<boolean>;
  /** Given the animator, returns a state machine: (animator) => createStateMachine(animator, { … }). It then decides what plays. */
  states?: (animator: Animator, model: Model) => StateMachine<any>;
  /** What the state machine's conditions read; kept up to date. */
  params?: MaybeReactive<Record<string, any>>;
  loop?: MaybeReactive<boolean>; speed?: MaybeReactive<number>; fade?: number;
  receiveShadow?: boolean;
  onLoad?: (model: Model, animator: Animator, machine: StateMachine<any> | null) => void;
  onError?: (error: unknown) => void;
}
export function Model(props: ModelProps): HTMLElement;
export interface LightProps extends NodeProps { color?: MaybeReactive<Colour>; intensity?: MaybeReactive<number> }
export function AmbientLight(props?: LightProps): HTMLElement;
export function HemisphereLight(props?: LightProps & { groundColor?: MaybeReactive<Colour> }): HTMLElement;
export function DirectionalLight(props?: LightProps & {
  target?: MaybeReactive<Vec3>; shadowMapSize?: number;
  /** Half the width of the square round `target` that has shadows (without cascades). */
  shadowCameraSize?: number;
  /** 2 to 4, in a <Scene cascades={ cascaded }>: the shadow follows the camera, in that many maps, sharp near it and still there far away. */
  cascades?: MaybeReactive<number>;
  /** With cascades: how far from the camera shadows reach. Default 100. */
  shadowDistance?: MaybeReactive<number>;
}): HTMLElement;
export interface LampProps extends LightProps {
  /** How far it reaches (0: it fades and never ends). */
  distance?: MaybeReactive<number>;
  decay?: MaybeReactive<number>;
  /** It throws shadows, in a <Scene shadows lamps={ lampShadows }>. */
  castShadow?: MaybeReactive<boolean>;
  /** The width of one tile of its shadow map, texels (512). */
  shadowMapSize?: number;
}
/** A lamp that shines all round. A scene has up to eight lamps, point and spot together. */
export function PointLight(props?: LampProps): HTMLElement;
/** A cone of light, from where it is towards `target`. */
export function SpotLight(props?: LampProps & {
  /** A place in the world it points at ([0, 0, 0]). */
  target?: MaybeReactive<Vec3>;
  /** From the middle of the cone to its edge, degrees (30). */
  angle?: MaybeReactive<number>;
  /** How much of the cone is a soft edge, 0 … 1 (0.2). */
  penumbra?: MaybeReactive<number>;
}): HTMLElement;
/** The named shapes of <Mesh geometry="…">. Add your own: SHAPES.star = (points) => [triangles, crease]. */
export const SHAPES: Record<string, (...args: number[]) => [number[] | Float32Array, number?]>;
/** The layer bit of things that throw a shadow. */
export const CASTS: number;

// ── picking and pointer events ───────────────────────────────────────────────

export interface Hit {
  node: Node;
  /** Along the ray, in world units. */
  distance: number;
  point: [number, number, number];
  /** The face's normal in the world, turned towards where the ray came from. */
  normal: [number, number, number];
  /** Which triangle of the geometry. */
  triangle: number;
  /** Which copy, where the mesh is drawn many times by instancing; not there on a mesh drawn once. */
  instance?: number;
}
/**
 * Everything a ray meets under `root`, nearest first. `direction` has length 1 (camera.ray() gives it so).
 * Triangles of visible meshes; a skinned mesh where its bones have put it; not instanced copies, lines or points.
 */
export function raycast(root: Node, origin: Vec3, direction: Vec3, options?: { layers?: number; far?: number }): Hit[];

/**
 * The sun's shadow in 2 to 4 maps that follow `camera`: what it sees, out to `distance`, is cut into
 * slices, nearer ones thinner, each with a map of `size` to itself in one shared texture. Give it to a
 * scene (`<Scene shadows cascades={ cascaded }>`, with `<DirectionalLight castShadow cascades={ 3 } />`),
 * or call it by hand in place of lights.castShadows(), before every picture. reach: how far towards the
 * sun things that cast are looked for. spread (0…1): how much thinner the near slices are.
 */
export function cascaded(lights: Lights, renderer: Renderer, root: Node, options: { cascades?: number; camera: Camera; distance?: number; size?: number; layers?: number; bias?: number; reach?: number; spread?: number }): Lights;

export type PointerEventName = 'click' | 'dblclick' | 'contextmenu' | 'pointerdown' | 'pointerup' | 'pointermove' | 'pointerover' | 'pointerout';
export interface ScenePointerEvent {
  type: PointerEventName;
  /** The node whose handler this is. */
  object: Node;
  /** The mesh that was hit. */
  target: Node;
  point: [number, number, number] | null; normal: [number, number, number] | null; distance: number | null; triangle: number | null;
  /** Which copy of an instanced mesh. Going from one copy to the next is a pointerout and a pointerover. */
  instance: number | undefined;
  /** The browser's event (in a headset: the XRInputSourceEvent of a press, or null while only pointing). */
  nativeEvent: PointerEvent | MouseEvent | Event | null;
  /** In a headset: the hand or controller that points. */
  controller?: XRControllerState;
  stopPropagation(): void;
}
export type PointerHandler = (event: ScenePointerEvent) => void;
export type PointerHandlers = Partial<Record<PointerEventName, PointerHandler>>;
/** Give it to a scene, <Scene events={ pointerEvents }>, and its meshes hear the pointer. By hand: it sends a canvas's pointer events to the nodes under the pointer. */
export function pointerEvents(context: { canvas: HTMLCanvasElement; camera: Camera; scene: Node; cursor?: () => boolean }): { pick(clientX: number, clientY: number): Hit | null; stop(): void };

// ── the orbit control ────────────────────────────────────────────────────────

export interface OrbitOptions {
  /** The point it turns about ([0, 0, 0]). */
  target?: Vec3;
  minDistance?: number; maxDistance?: number;
  /** Radians from straight up. */
  minPolar?: number; maxPolar?: number;
  rotateSpeed?: number; zoomSpeed?: number;
  /** Right-drag, two fingers or shift-drag slide the target (true). */
  pan?: boolean;
  /** Arrow keys turn, + and − come closer and go away (true). */
  keys?: boolean;
  /** About how many seconds a turn takes to settle (0.4; 0: at once). */
  damping?: number;
}
export interface OrbitControl {
  enabled: boolean;
  readonly azimuth: number; readonly polar: number; readonly distance: number; readonly target: [number, number, number];
  /** true while it is still easing to where it was asked to be. */
  readonly moving: boolean;
  /** Ask it to go somewhere (any of azimuth, polar, distance, target) or change its limits. jump: be there now. */
  set(to: OrbitOptions & { azimuth?: number; polar?: number; distance?: number }, jump?: boolean): this;
  /** Ease, and place the camera. → true while still on its way. */
  update(dt: number): boolean;
  dispose(): void;
}
export function createOrbit(camera: Camera, element: HTMLElement, options?: OrbitOptions & { onChange?: () => void }): OrbitControl;
type Reactive<T> = { [K in keyof T]?: MaybeReactive<T[K]> };
export interface OrbitProps extends Reactive<OrbitOptions> {
  azimuth?: MaybeReactive<number>; polar?: MaybeReactive<number>; distance?: MaybeReactive<number>;
  enabled?: MaybeReactive<boolean>;
  onChange?: (orbit: OrbitControl) => void;
  ref?: ((orbit: OrbitControl) => void) | { current: OrbitControl | null };
}
/** <Orbit target={ [0, 1, 0] } />, inside <Scene>: drag to turn, wheel or pinch to come closer. */
export function Orbit(props?: OrbitProps): HTMLElement;

// ── more ways to hold the camera (controls.js) ───────────────────────────────
/**
 * Make a camera one with no perspective and keep it so (a scene's change of size included).
 * height: half the height of the picture in the scene's units; without it the picture is as
 * large as perspective would show what is at the distance an Orbit or a map control keeps.
 */
export function orthographic(camera: Camera, options?: { height?: number | null; near?: number | null; far?: number | null }): { height: number | null; dispose(): void };
export interface OrthographicProps { height?: MaybeReactive<number | null>; near?: number; far?: number }
/** `<Orthographic />`, inside `<Scene>`: its camera has no perspective. */
export function Orthographic(props?: OrthographicProps): HTMLElement;

export interface WalkOptions {
  /** Units a second (4; createFly: 8). */
  speed?: number;
  /** Times faster with Shift (2.5). */
  fast?: number;
  /** How far a drag turns (1: half the picture's height is a quarter turn). */
  look?: number;
  /** The height of the eye over the ground (1.6). */
  eye?: number;
  /** Seconds to get up to speed (0.12; 0: at once). */
  damping?: number;
}
export interface WalkControl {
  enabled: boolean;
  readonly position: number[]; readonly yaw: number; readonly pitch: number; readonly moving: boolean;
  set(to?: WalkOptions & { position?: number[]; yaw?: number; pitch?: number }, jump?: boolean): WalkControl;
  /** Move for dt seconds and place the camera. → true while it is still moving. */
  update(dt: number): boolean;
  dispose(): void;
}
export interface WalkMore {
  /** (x, z) → the height of the ground there. None: flat, where the camera stood. */
  ground?: ((x: number, z: number) => number) | null;
  /** A box it stays in. */
  limit?: { min: [number, number, number]; max: [number, number, number] } | null;
  /** Take the pointer on a click (Esc gives it back). */
  lock?: boolean;
  keys?: boolean;
}
/** A camera you walk with: W A S D or arrows, a drag to look, Shift to run; on touch the left half is a stick. */
export function createWalk(camera: Camera, element: HTMLElement, options?: WalkOptions & WalkMore & { fly?: boolean; onChange?: () => void }): WalkControl;
/** The same in flight: it moves the way it looks; Space or E up, Q or C down. */
export function createFly(camera: Camera, element: HTMLElement, options?: WalkOptions & WalkMore & { onChange?: () => void }): WalkControl;
export interface WalkProps extends Reactive<WalkOptions & { position?: number[]; yaw?: number; pitch?: number }>, WalkMore {
  enabled?: MaybeReactive<boolean>;
  onChange?: (control: WalkControl) => void;
  ref?: ((control: WalkControl) => void) | { current: WalkControl | null };
}
/** `<Walk eye={ 1.7 } ground={ (x, z) => y } />`, inside `<Scene>`. */
export function Walk(props?: WalkProps): HTMLElement;
/** `<Fly speed={ 8 } />`, inside `<Scene>`. */
export function Fly(props?: WalkProps): HTMLElement;

export interface MapOptions {
  /** The point of the ground in the middle of the picture; its y is the height of the ground. */
  target?: number[];
  minDistance?: number; maxDistance?: number;
  /** How far it tilts, in radians from straight down (0.05 … 1.45). */
  minPolar?: number; maxPolar?: number;
  /** Whether a right-drag or two fingers turn it (true). */
  rotate?: boolean;
  zoomSpeed?: number;
  damping?: number;
}
export interface MapControl {
  enabled: boolean;
  readonly azimuth: number; readonly polar: number; readonly distance: number; readonly target: number[]; readonly moving: boolean;
  set(to?: MapOptions & { azimuth?: number; polar?: number; distance?: number }, jump?: boolean): MapControl;
  update(dt: number): boolean;
  dispose(): void;
}
/** A camera over a map: a drag slides the ground with the pointer, the wheel or a pinch comes closer to where the pointer is, a right-drag turns. */
export function createMap(camera: Camera, element: HTMLElement, options?: MapOptions & { limit?: { min: [number, number]; max: [number, number] } | null; keys?: boolean; onChange?: () => void }): MapControl;
export interface MapControlsProps extends Reactive<MapOptions & { azimuth?: number; polar?: number; distance?: number }> {
  limit?: { min: [number, number]; max: [number, number] } | null;
  keys?: boolean;
  enabled?: MaybeReactive<boolean>;
  onChange?: (control: MapControl) => void;
  ref?: ((control: MapControl) => void) | { current: MapControl | null };
}
/** `<MapControls target={ [0, 0, 0] } maxDistance={ 80 } />`, inside `<Scene>`. */
export function MapControls(props?: MapControlsProps): HTMLElement;

// ── taking hold of things (handle.js) ────────────────────────────────────────
export interface HandleOptions {
  /** The node it is on, or several in a list for one handle on them all, at their middle (or a function or signal that gives either; none: nothing is shown). */
  of?: Node | Node[] | null | (() => Node | Node[] | null) | { get(): Node | Node[] | null };
  /** Arrows, rings, or sticks. */
  mode?: 'move' | 'turn' | 'scale';
  /** Along x, y and z of the world (the default) or the thing's own directions. Scaling is always along its own. */
  space?: 'world' | 'local';
  /** Several things: 'middle' (the default: they turn about their middle and scale away from it, as one thing would) or 'each' (each turns and scales where it stands). */
  pivot?: 'middle' | 'each';
  /** The length of an arrow, in pixels (96). */
  size?: number;
  /** Moving goes in steps of this many units (0: none). */
  snap?: number;
  /** Turning goes in steps of this many degrees (0: none). */
  turnSnap?: number;
}
export interface HandleControl extends Required<HandleOptions> {
  /** Add this to the scene. */
  readonly node: Node;
  enabled: boolean;
  /** Which part is held (0, 1, 2: x, y, z; 3: the block in the middle; −1: none), and which the pointer is over. */
  readonly held: number; readonly over: number;
  /** Keep it at its thing and the same size on the screen: call before each picture. */
  update(): void;
  dispose(): void;
}
/** A handle to move, turn or scale a node with the pointer. While a part is held nothing else on the canvas hears the pointer. */
export function createHandle(camera: Camera, element: HTMLElement, lights: Lights, options?: HandleOptions & { onStart?: (node: Node, nodes: Node[]) => void; onChange?: (node: Node, nodes: Node[]) => void; onEnd?: (node: Node, nodes: Node[]) => void; onHover?: () => void }): HandleControl;
export interface HandleProps extends Reactive<HandleOptions> {
  enabled?: MaybeReactive<boolean>;
  /** Told the node (the first of several) and, second, all of them. */
  onStart?: (node: Node, nodes: Node[]) => void; onChange?: (node: Node, nodes: Node[]) => void; onEnd?: (node: Node, nodes: Node[]) => void;
}
/** `<Handle of={ picked } mode="move" snap={ 0.5 } />`, inside `<Scene>`. `of` may be a list: one handle on several things. */
export function Handle(props?: HandleProps): HTMLElement;
export interface DragOptions {
  /** 'ground' (it keeps its height), 'view' (it keeps its distance from the camera), or a plane by its normal. */
  plane?: 'ground' | 'view' | { normal: [number, number, number] };
  /** Its place goes in steps of this many units. */
  snap?: number;
  limit?: { min: [number, number, number]; max: [number, number, number] } | null;
}
/** Let a node be dragged with the pointer, by any mesh of it. → a function that stops it. */
export function drag(camera: Camera, element: HTMLElement, node: Node, options?: DragOptions & { onStart?: (node: Node, event: PointerEvent) => void; onMove?: (position: number[], node: Node, event: PointerEvent) => void; onEnd?: (node: Node, event: PointerEvent) => void; enabled?: () => boolean }): () => void;
export interface DraggableProps extends NodeProps, DragOptions {
  enabled?: MaybeReactive<boolean>;
  onStart?: (node: Node, event: PointerEvent) => void; onMove?: (position: number[], node: Node, event: PointerEvent) => void; onEnd?: (node: Node, event: PointerEvent) => void;
  children?: unknown;
}
/** `<Draggable plane="ground" snap={ 1 }> … </Draggable>`, inside `<Scene>`: a group that can be dragged by any of its meshes. */
export function Draggable(props?: DraggableProps): HTMLElement;

// ── things drawn to see what is there (helpers.js) ───────────────────────────
/** The box round a node and everything under it, in the world, as last drawn; null if nothing there has a shape. */
export function boundsOf(node: Node): { min: [number, number, number]; max: [number, number, number] } | null;
export interface Helper { node: Node; dispose(): void }
/** The three directions from one point: x red, y green, z blue. */
export function createAxes(lights: Lights, options?: { size?: number; width?: number; canvas?: HTMLElement | null; depthTest?: boolean }): Helper;
/** A grid lying on the ground. */
export function createGrid(lights: Lights, options?: { size?: number; divisions?: number; color?: Colour; axisColor?: Colour; width?: number; canvas?: HTMLElement | null }): Helper;
/** A box round a node and all under it; update() measures again. */
export function createBounds(lights: Lights, of: Node | null | (() => Node | null) | { get(): Node | null }, options?: { color?: Colour; width?: number; canvas?: HTMLElement | null; depthTest?: boolean }): Helper & { of: unknown; update(): { min: number[]; max: number[] } | null };
/** The part of the world a camera sees, as its twelve edges; update() after the camera moved. */
export function createFrustum(lights: Lights, camera: Camera, options?: { color?: Colour; width?: number; canvas?: HTMLElement | null }): Helper & { update(): void };
/** What has a skeleton: a Skin, a mesh that has one, a node with such meshes under it, or a loaded model. */
export type Skinned = Skin | Node | { skins: Skin[] } | { scene: Node };
/**
 * The bones of a skeleton: a line from every joint to the joint it hangs from, where they were last drawn.
 * Drawn over everything unless depthTest is true. update(): read the joints again (before each picture while it moves).
 */
export function createBones(lights: Lights, of: Skinned | null | (() => Skinned | null) | { get(): Skinned | null }, options?: { color?: Colour; width?: number; canvas?: HTMLElement | null; depthTest?: boolean }): Helper & { of: unknown; /** How many bones are drawn. */ bones: number; update(): unknown };
/**
 * Every lamp of a set of lights drawn where it is: the sun as a disc with its rays, a lamp as a small ball (and a
 * large one at its reach), a cone of light as its cone, an area light as its outline and the way it faces; each in
 * its light's colour unless `color` is given. What is put out is not drawn. update(): read the lights again.
 */
export function createLamps(lights: Lights, options?: { /** How large a lamp's own mark is, in the scene's units (0.3). */ size?: number; color?: Colour | null; width?: number; canvas?: HTMLElement | null; depthTest?: boolean; /** false: the sun is left out. */ sun?: boolean }): Helper & { size: number; color: Colour | null; width: number; sun: boolean; /** How many lamps are drawn. */ count: number; update(): unknown };
/** `<Bones of={ model } />`, inside `<Scene>`: the skeleton of what `of` gives, read again for every picture. */
export function Bones(props?: { of?: Skinned | null | (() => Skinned | null) | { get(): Skinned | null }; color?: Colour; width?: number; depthTest?: boolean }): HTMLElement;
/** `<Lamps size={ 0.3 } />`, inside `<Scene>`: every lamp of the scene, drawn where it is. */
export function Lamps(props?: { size?: MaybeReactive<number>; color?: MaybeReactive<Colour | null>; width?: MaybeReactive<number>; sun?: MaybeReactive<boolean>; depthTest?: boolean }): HTMLElement;
/** `<Axes size={ 2 } />`, inside `<Scene>`. */
export function Axes(props?: NodeProps & { size?: number; width?: number; depthTest?: boolean }): HTMLElement;
/** `<Grid size={ 20 } divisions={ 20 } />`, inside `<Scene>`. */
export function Grid(props?: NodeProps & { size?: number; divisions?: number; color?: Colour; axisColor?: Colour; width?: number }): HTMLElement;
/** `<Bounds of={ picked } />`, inside `<Scene>`: a box round what `of` gives, measured for every picture. */
export function Bounds(props?: { of?: Node | null | (() => Node | null) | { get(): Node | null }; color?: Colour; width?: number; depthTest?: boolean }): HTMLElement;
/** `<Frustum camera={ other } />`, inside `<Scene>`: what another camera sees. */
export function Frustum(props?: { camera: Camera; color?: Colour; width?: number }): HTMLElement;

// ── the quality dial ─────────────────────────────────────────────────────────

/** What <Scene quality> reads; a level may hold more keys of your own. */
export interface QualityLevel {
  /** Of the screen's own pixels (1). */
  scale?: number;
  shadows?: boolean;
  /** The most the shadow map may be. */
  shadowMapSize?: number;
  /** false: the scene is drawn without its lens. */
  effects?: boolean;
  /** A factor for loops in shaders (1). */
  steps?: number;
  /** For <Scene upscale>: which way this level is enlarged (default: the upscaler's own mode). */
  upscale?: 'off' | 'spatial' | 'temporal';
  [key: string]: any;
}
export interface Quality {
  /** A signal: the name of the level now. */
  level: { get(): string; peek(): string; set(name: string): string };
  /** Lowest first. */
  names: string[];
  /** While true, tick() steps down when pictures come slower than `fps`. */
  auto: boolean;
  /** The value for the level now (followed, when read in a render or an effect). */
  get(key: string): any;
  /** A computed that follows the level: for a prop, or as a shader uniform. */
  use(key: string): { get(): any; peek(): any };
  set(name: string): this;
  lower(): boolean; raise(): boolean;
  /** Once for every picture drawn (<Scene quality> does it). → true when it stepped down. */
  tick(seconds?: number): boolean;
}
/** One dial for resolution, shadows, effects and anything of yours: 'low' | 'medium' | 'high', starting at the top. */
export function createQuality(options?: { levels?: Record<string, QualityLevel>; start?: string; fps?: number; settle?: number; auto?: boolean }): Quality;

// ── frames, for golden-frame tests ───────────────────────────────────────────

export interface Frame { width: number; height: number; /** RGBA bytes, top row first. */ data: Uint8Array }
/** Draw a picture now and read it back. */
export function readFrame(scene: SceneApi): Frame;
/** The picture on the screen as bytes, RGBA, top row first. With either renderer. */
export function readPixels(renderer: Renderer): Frame;
/** A frame with its bytes as base64 text: it goes through JSON, and matchGolden() takes it as it is. */
export function packFrame(frame: Frame): { width: number; height: number; data: string };

// ── voxels ──────────────────────────────────────────────────────────────────────────────

/** A frame of the world's sheet, by number or name. */
export type BlockPicture = number | string;
/**
 * A block: its colour as written, or { color, opacity, texture, light }. opacity below 1: you can see through it.
 * texture: a frame of the world's sheet for every face, or { top, side, bottom } / [top, side, bottom] (the colour tints it).
 * light: 1 … 15, how far the block glows in a world that keeps light (true: 15).
 */
export type BlockSpec = string | number | number[] | {
  color?: string | number | number[]; opacity?: number;
  texture?: BlockPicture | [BlockPicture, BlockPicture, BlockPicture?] | { top?: BlockPicture; side?: BlockPicture; bottom?: BlockPicture };
  light?: number | boolean;
};
/** What lamp light looks like in a lit world, and how much of the scene's light is left where the sky's does not reach. */
export interface VoxelGlow { color: string | number | number[]; strength: number; dark: number; }
/** Where chunks come from: (x, y, z) → a block, or land from createVoxelLand(). */
export type VoxelSource = ((x: number, y: number, z: number) => Block) | VoxelLand;
/** A block named or numbered; 0, null or nothing is air. */
export type Block = string | number | null | undefined;
export interface VoxelHit {
  /** The cell of the block that was met. */
  block: [number, number, number];
  /** Which way the face that was met looks. */
  face: [number, number, number];
  /** The empty cell in front of that face: where a new block would go. */
  place: [number, number, number];
  id: number; name: string | null;
}
export interface VoxelPick extends VoxelHit { distance: number; point: Vec3; }
/** One part of a chunk's mesh, as meshChunk() makes it. */
export interface ChunkMesh {
  position: Float32Array; normal: Float32Array; color: Float32Array; index: Uint16Array | Uint32Array;
  /** With `pictures`: where each corner is on its face, in blocks, and the frame of its picture (u, v, width, height; all 0: none). */
  uv?: Float32Array; rect?: Float32Array;
  /** With `lightAt`: two numbers a corner, 0 … 1: the lamps' light and the sky's. */
  light?: Float32Array;
}
export interface VoxelModel { size: [number, number, number]; voxels: Uint8Array; palette: string[]; }
export interface VoxelSave { v: 1; chunk: number; blocks: string[]; chunks: Record<string, number[]>; }
export interface VoxelWorld {
  /** Holds one mesh for each chunk: add it to a scene (or use <Voxels>). */
  readonly node: Node;
  readonly chunk: number;
  readonly stats: { meshed: number; chunks: number; blocks: number; triangles: number };
  /** Counts every change. */
  readonly version: number;
  /** Block names by number (0: nothing). */
  readonly blocks: (string | null)[];
  /** Chunks waiting for update(). */
  readonly pending: number;
  /** The material solid blocks are drawn with (after attach). */
  readonly material: Material | null;
  id(block: Block): number;
  name(id: number): string | null;
  define(name: string, spec: BlockSpec): number;
  get(x: number, y: number, z: number): number;
  solid(x: number, y: number, z: number): boolean;
  set(x: number, y: number, z: number, block: Block): boolean;
  fill(min: Vec3, max: Vec3, block: Block): VoxelWorld;
  /** Ask a function (or land from createVoxelLand()) what every cell from min to max is. */
  generate(min: Vec3, max: Vec3, fn: VoxelSource): VoxelWorld;
  /** Many changes as one: the light is worked out once, when fn is done. → what fn gave back */
  batch<T>(fn: (world: VoxelWorld) => T): T;
  /** Does the world keep light in its cells? */
  readonly lit: boolean;
  /** The light in a cell, each 0 … 15 (level: the brighter). A world without light, and open air: the sky's, 15. */
  lightAt(x: number, y: number, z: number): { sky: number; lamp: number; level: number };
  /** What lamp light looks like: glow({ color, strength, dark }) changes it, glow() reads it. */
  glow(next?: Partial<VoxelGlow>): VoxelGlow;
  /** A whole chunk at once. source: a function, land, N³ numbers (x fastest, then z, then y), or nothing for air. */
  fillChunk(cx: number, cy: number, cz: number, source?: VoxelSource | ArrayLike<number> | null): VoxelWorld;
  /** Take a chunk away. quiet: leave the light of the chunks beside it as it is. → was it there? */
  dropChunk(cx: number, cy: number, cz: number, options?: { quiet?: boolean }): boolean;
  hasChunk(cx: number, cy: number, cz: number): boolean;
  /** A chunk as it is kept (not a copy), or null. edited: set() changed it since it was filled. */
  chunkAt(cx: number, cy: number, cz: number): { data: Uint8Array; count: number; edited: boolean } | null;
  /** The lowest and highest chunk of a column, or null. */
  columnAt(cx: number, cz: number): { lo: number; hi: number } | null;
  markEdited(cx: number, cy: number, cz: number, on?: boolean): VoxelWorld;
  /** Which chunks update() may draw: false leaves one waiting. null: all of them. */
  gate: ((cx: number, cy: number, cz: number) => boolean) | null;
  each(fn: (x: number, y: number, z: number, id: number) => void): VoxelWorld;
  bounds(): { min: [number, number, number]; max: [number, number, number] } | null;
  clear(): VoxelWorld;
  /** The first block a ray meets, in the scene's space. far: blocks to look through (96). */
  pick(origin: Vec3, direction: Vec3, far?: number): VoxelPick | null;
  /** A point on a face and its normal (as a pointer event gives them) → the block and the cell in front. */
  at(point: Vec3, normal: Vec3): VoxelHit;
  /** Slide a box (middle, half size, wanted move; in blocks) through the world. */
  move(position: Vec3, half: Vec3, delta: Vec3): { position: [number, number, number]; hit: [number, number, number]; grounded: boolean };
  save(): VoxelSave;
  load(data: VoxelSave): VoxelWorld;
  paste(model: VoxelModel, at?: Vec3, prefix?: string): VoxelWorld;
  attach(lights: Lights, options?: { castShadow?: boolean; receiveShadow?: boolean; roughness?: number; metalness?: number; material?: Material | null }): VoxelWorld;
  /** Mesh the chunks that changed; budget: milliseconds. → chunks still waiting */
  update(budget?: number): number;
  onChange(fn: (world: VoxelWorld) => void): () => void;
  dispose(): void;
}
/**
 * A world of blocks kept in chunks. blocks: names in the order of their numbers (the first is 1).
 * sheet: the pictures blocks wear (a block's `texture` is a frame of it). light: keep light in the cells
 * (the sky's and lamps'), or { color, strength, dark } for what lamp light looks like.
 */
export function createVoxels(options?: { blocks?: Record<string, BlockSpec>; chunk?: number; ao?: boolean; greedy?: boolean; sheet?: Sheet | null; light?: boolean | Partial<VoxelGlow> }): VoxelWorld;
/** The triangles of one chunk of n³ cells. look(x, y, z) answers from −1 to n. kind: 0 air, 1 solid, 2 see-through. */
export function meshChunk(n: number, look: (x: number, y: number, z: number) => number, kind: ArrayLike<number>, colour: ArrayLike<ArrayLike<number>>, options?: { ao?: boolean; greedy?: boolean; pictures?: ArrayLike<ArrayLike<ArrayLike<number>> | null> | null; lightAt?: ((x: number, y: number, z: number) => number) | null; emit?: ArrayLike<number> | null }): { solid: ChunkMesh | null; clear: ChunkMesh | null };
/** A MagicaVoxel .vox file, turned to stand on y. */
export function parseVox(bytes: ArrayBuffer | Uint8Array): VoxelModel;
export function loadVox(url: string): Promise<VoxelModel>;
/** What a pointer event on <Voxels> carries besides the usual. */
export type VoxelPointerEvent = ScenePointerEvent & VoxelHit;
type VoxelHandlerNames = 'onClick' | 'onDblclick' | 'onDoubleClick' | 'onContextmenu' | 'onPointerDown' | 'onPointerUp' | 'onPointerMove' | 'onPointerOver' | 'onPointerOut';
export interface VoxelsProps extends Omit<NodeProps, VoxelHandlerNames> {
  world?: MaybeReactive<VoxelWorld>;
  blocks?: Record<string, BlockSpec>;
  roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; receiveShadow?: MaybeReactive<boolean>;
  material?: Material;
  /** Milliseconds a frame may spend meshing changed chunks. */
  budget?: MaybeReactive<number>;
  /** A stream from createVoxelStream(world, …): the chunks round `around` are made as it moves. */
  stream?: VoxelStream;
  /** The place (in the world's own blocks) a stream keeps its chunks round. */
  around?: MaybeReactive<Vec3 | { x: number; z: number } | null>;
  onClick?: (e: VoxelPointerEvent) => void; onDblclick?: (e: VoxelPointerEvent) => void; onDoubleClick?: (e: VoxelPointerEvent) => void; onContextmenu?: (e: VoxelPointerEvent) => void;
  onPointerDown?: (e: VoxelPointerEvent) => void; onPointerUp?: (e: VoxelPointerEvent) => void; onPointerMove?: (e: VoxelPointerEvent) => void;
  onPointerOver?: (e: VoxelPointerEvent) => void; onPointerOut?: (e: VoxelPointerEvent) => void;
}
export function Voxels(props?: VoxelsProps): HTMLElement;

/** Numbers that wander smoothly, the same every time for the same seed. */
export interface Noise {
  readonly seed: number;
  /** −1 … 1, smooth over the plane; a unit is about one hill. */
  noise2(x: number, y: number): number;
  /** −1 … 1, smooth through space. */
  noise3(x: number, y: number, z: number): number;
  /** noise2 at several sizes added up. −1 … 1 */
  fbm2(x: number, y: number, options?: NoiseOctaves): number;
  fbm3(x: number, y: number, z: number, options?: NoiseOctaves): number;
  /** Sharp crests, at several sizes. About 0 … 1 */
  ridged2(x: number, y: number, options?: NoiseOctaves): number;
  /** 0 … 1 for a cell, with no smoothness: a throw of the dice. */
  hash(x: number, y?: number, z?: number): number;
}
export interface NoiseOctaves { octaves?: number; lacunarity?: number; gain?: number; }
export function createNoise(seed?: number): Noise;

/** The blocks createVoxelLand() builds with, by the names it uses. */
export const LAND_BLOCKS: Record<'grass' | 'dirt' | 'stone' | 'sand' | 'water' | 'snow' | 'bedrock' | 'wood' | 'leaves', BlockSpec>;
export interface VoxelLandOptions {
  /** The same seed is the same land, cell for cell. */
  seed?: number;
  /** The height of the water (20; null: no sea). */
  sea?: number | null;
  /** Where the ground is on average (24), and how far hills rise and valleys sink round it (18). */
  base?: number; relief?: number;
  /** How wide a hill is, in blocks (96); how much small detail (5). */
  scale?: number; octaves?: number;
  /** How much higher the mountains stand (28; 0: none). */
  peaks?: number;
  /** The height snow lies above (default: only the high peaks; null: never). */
  snow?: number | null;
  /** How deep the earth is over the stone (3); how far above the water the sand goes (2). */
  soil?: number; beach?: number;
  /** Tunnels under the ground: true, false, or { size: 28, width: 1 }. */
  caves?: boolean | { size?: number; width?: number };
  /** How many of the grass cells have a tree (0.012; 0: none). */
  trees?: number;
  /** The lowest layer, of bedrock (0). */
  floor?: number;
  /** Other names for the blocks: { grass: 'moss' }. */
  names?: Partial<Record<keyof typeof LAND_BLOCKS, string>>;
}
export interface VoxelLand {
  readonly seed: number; readonly sea: number | null; readonly floor: number;
  readonly names: Record<keyof typeof LAND_BLOCKS, string>;
  readonly noise: Noise;
  /** The blocks this land is made of, for createVoxels({ blocks }). */
  readonly blocks: Record<string, BlockSpec>;
  /** The y of the top block of ground at a column (water and trees aside). Stand at height + 1. */
  height(x: number, z: number): number;
  /** What is in a cell: a block's name, or null for air. */
  block(x: number, y: number, z: number): string | null;
  /** The same as a number of the world whose id (name → number, 0 when it has no such block) is given. */
  cell(x: number, y: number, z: number, id: (name: string) => number): number;
  /** A whole chunk: N³ numbers, or null when it is all air. The array is used again for the next chunk. */
  chunk(cx: number, cy: number, cz: number, N: number, id: (name: string) => number): Uint8Array | null;
}
/** Land made from a seed: hills, a sea, caves, trees. */
export function createVoxelLand(options?: VoxelLandOptions): VoxelLand;

export interface VoxelStreamOptions {
  /** Where chunks come from: land from createVoxelLand(), or (x, y, z) → a block. */
  source: VoxelSource;
  /** How many chunks away the world reaches (6), and how far a chunk may be before it is let go (radius + 1.5). */
  radius?: number; keep?: number | null;
  /** The heights (in blocks) the source is asked for (0 … 64). */
  bottom?: number; top?: number;
  /** How many columns of chunks one update() makes (2). */
  perFrame?: number;
  onLoad?: ((cx: number, cz: number) => void) | null;
  onDrop?: ((cx: number, cz: number) => void) | null;
}
export interface VoxelStream {
  readonly world: VoxelWorld; readonly radius: number;
  /** The columns of chunks that are there: 'cx,cz'. */
  readonly loaded: Set<string>;
  /** The chunk the stream is centred on, or null before the first update. */
  readonly centre: [number, number] | null;
  /** How many columns are still to come (at most). */
  readonly pending: number;
  /** position: in the world's own blocks; none: carry on where it is. all: make everything in reach now. → columns still to come */
  update(position?: Vec3 | { x: number; z: number } | null, options?: { all?: boolean }): number;
  /** The chunks changed by hand (those that are there and those let go), as plain data. */
  edits(): VoxelSave;
  /** Put back what edits() gave. */
  restore(data: VoxelSave): VoxelStream;
  dispose(): void;
}
/** A world with no end: the chunks round a place are made as it moves, the ones left behind are let go. */
export function createVoxelStream(world: VoxelWorld, options: VoxelStreamOptions): VoxelStream;

// ── land from a height map ──────────────────────────────────────────────────────────────

/** Heights in rows, the far row (−z) first. */
export interface HeightMap { width: number; height: number; data: Float32Array; }
export interface HeightsOptions {
  /** 'luma' (how bright; default) or one channel. */
  channel?: 'luma' | 'r' | 'g' | 'b' | 'a';
  /** 'gray' (0 … 1), 'rg16' (red × 256 + green, of 65535), or metres as map tiles pack them. */
  encoding?: 'gray' | 'rg16' | 'terrarium' | 'terrain-rgb';
  /** How many times to soften it (an eight-bit picture shows as steps: 1 or 2 takes them out). */
  smooth?: number;
}
/** The pixels of a picture (four bytes each) as heights. */
export function heightsFromPixels(pixels: { width: number; height: number; data: ArrayLike<number> }, options?: HeightsOptions): HeightMap;
/** A height map from a picture file (in a browser). */
export function loadHeights(url: string, options?: HeightsOptions & { fetch?: typeof fetch }): Promise<HeightMap>;
/** One ground of a land: a colour, a picture that repeats, and where it lies. */
export interface TerrainLayer {
  color?: string | number | number[];
  /** A picture that repeats every `scale` units (a Texture with wrap 'repeat'). */
  map?: Texture | null; scale?: number;
  /** The heights it lies between, and how soft those edges are. */
  from?: number; to?: number; blend?: number;
  /** The steepness it lies on, in degrees (0 flat, 90 a wall), and how soft those edges are. */
  slope?: [number, number]; slopeBlend?: number;
}
export interface TerrainOptions {
  /** Numbers (rows × columns, the far row first), what loadHeights() gives, or (x, z) → a height. */
  heights: ArrayLike<number> | HeightMap | ((x: number, z: number) => number);
  columns?: number; rows?: number;
  /** How wide the land is: a number, or [width, depth] (256). */
  size?: number | [number, number];
  /** What the samples are multiplied by (1), and what is added after (0). */
  height?: number; offset?: number;
  /** Cells along a chunk's side (32). */
  chunk?: number;
  /** Drawn coarser far from the eye: true, false, or { levels: 4, distance, ratio: 2 }. */
  lod?: boolean | { levels?: number; distance?: number; ratio?: number };
  /** Up to four grounds, the first under the others. */
  layers?: TerrainLayer[] | null;
  /** A picture as wide as the land: its red, green, blue and alpha say how much of layers 1 … 4 there is. */
  splat?: Texture | null;
  roughness?: number; metalness?: number;
  /** How far the edge of a chunk hangs down, to close the gaps between levels (1.5 cells; × 2 for each level). */
  skirt?: number | null;
}
export interface TerrainHit { point: [number, number, number]; normal: [number, number, number]; distance: number; }
export interface ScatterOptions {
  count?: number; seed?: number;
  area?: { min: [number, number]; max: [number, number] } | null;
  /** Only where the ground is this high / this steep (degrees). */
  height?: [number, number] | null; slope?: [number, number] | null;
  /** No two nearer than this. */
  spacing?: number;
  scale?: number | [number, number];
  /** 0: upright; 1: leaning with the ground. */
  align?: number;
  turn?: boolean; sink?: number;
  where?: ((x: number, z: number, height: number, slope: number) => boolean | void) | null;
}
export interface Scattered {
  count: number;
  /** x, y, z of each place. */
  positions: Float32Array;
  /** Sixteen numbers a place. */
  matrices: Float32Array;
  /** One mesh for all of them: a list of triangle corners (box(), cone() …) or { position, normal, index, … }. */
  geometry(shape: ArrayLike<number> | { position: ArrayLike<number>; index?: Uint16Array | Uint32Array | null; [attribute: string]: unknown }): Geometry;
}
export interface TerrainLand {
  readonly node: Node;
  readonly columns: number; readonly rows: number;
  readonly size: [number, number]; readonly cell: [number, number];
  readonly chunk: number; readonly levels: number;
  readonly stats: { chunks: number; built: number; triangles: number; levels: number[] };
  readonly version: number;
  readonly heights: Float32Array;
  readonly min: number; readonly max: number;
  readonly layers: TerrainLayer[];
  readonly material: Material | null;
  inside(x: number, z: number): boolean;
  /** A place → its sample [column, row], not rounded; a sample → its place. */
  sample(x: number, z: number): [number, number];
  place(column: number, row: number): [number, number, number];
  /** How high the ground is (the drawn surface, to the triangle). */
  heightAt(x: number, z: number): number;
  normalAt(x: number, z: number, into?: number[]): number[];
  /** Degrees: 0 flat, 90 a wall. */
  slopeAt(x: number, z: number): number;
  /** Where a ray meets the ground, in the scene's space. */
  raycast(origin: Vec3, direction: Vec3, far?: number): TerrainHit | null;
  set(column: number, row: number, value: number): TerrainLand;
  raise(x: number, z: number, radius: number, amount: number): TerrainLand;
  flatten(x: number, z: number, radius: number, to?: number | null, strength?: number): TerrainLand;
  smooth(x: number, z: number, radius: number, strength?: number): TerrainLand;
  scatter(options?: ScatterOptions): Scattered;
  /** The land as triangles at a level, for navMesh() and for physics ({ shape: 'mesh', ...land.mesh(1) }). */
  mesh(level?: number): { positions: Float32Array; index: Uint32Array; indices: Uint32Array };
  /** Change the layers (and the painted picture) without making the land again. */
  paint(layers: TerrainLayer[] | null, splat?: Texture | null): TerrainLand;
  attach(lights: Lights, options?: { castShadow?: boolean; receiveShadow?: boolean; material?: Material | null }): TerrainLand;
  /** Choose each chunk's level by the eye, make again what changed. → true when the picture should be drawn again */
  update(camera?: Camera | Vec3 | null): boolean;
  onChange(fn: (land: TerrainLand) => void): () => void;
  dispose(): void;
}
/** Land from heights, in chunks that are drawn finer near the eye. */
export function createTerrain(options: TerrainOptions): TerrainLand;
/** What a pointer event on <Terrain> carries besides the usual. */
export type TerrainPointerEvent = ScenePointerEvent & { height: number; slope: number };
type TerrainHandlerNames = 'onClick' | 'onDblclick' | 'onDoubleClick' | 'onContextmenu' | 'onPointerDown' | 'onPointerUp' | 'onPointerMove' | 'onPointerOver' | 'onPointerOut';
export interface TerrainProps extends Omit<NodeProps, TerrainHandlerNames>, Partial<Omit<TerrainOptions, 'layers' | 'splat'>> {
  terrain?: TerrainLand;
  layers?: MaybeReactive<TerrainLayer[] | null>; splat?: MaybeReactive<Texture | null>;
  receiveShadow?: MaybeReactive<boolean>;
  material?: Material;
  onClick?: (e: TerrainPointerEvent) => void; onDblclick?: (e: TerrainPointerEvent) => void; onDoubleClick?: (e: TerrainPointerEvent) => void; onContextmenu?: (e: TerrainPointerEvent) => void;
  onPointerDown?: (e: TerrainPointerEvent) => void; onPointerUp?: (e: TerrainPointerEvent) => void; onPointerMove?: (e: TerrainPointerEvent) => void;
  onPointerOver?: (e: TerrainPointerEvent) => void; onPointerOut?: (e: TerrainPointerEvent) => void;
}
export function Terrain(props?: TerrainProps): HTMLElement;

// ── smooth ground that can be dug ───────────────────────────────────────────────────────

/** The surface of a field as triangles (marching cubes). sample is asked from −1 to size + 1; above `iso` is inside. */
export function marchCubes(size: number | [number, number, number], sample: (x: number, y: number, z: number) => number, options?: { iso?: number; color?: ((x: number, y: number, z: number) => string | number | number[]) | null }): { position: Float32Array; normal: Float32Array; index: Uint16Array | Uint32Array; color?: Float32Array } | null;
export interface SmoothVoxelsOptions {
  /** { name: colour }, in the order of their numbers (the first is 1). */
  materials?: Record<string, string | number | number[]>;
  /** Cells along a chunk's side (16). */
  chunk?: number;
  /** A picture laid on from three sides, repeated every `mapScale` (4) cells. */
  map?: Texture | null; mapScale?: number;
}
export interface SmoothHit { point: [number, number, number]; normal: [number, number, number]; distance: number; local: [number, number, number]; }
export interface SmoothSave { v: 1; chunk: number; materials: string[]; chunks: Record<string, { f: number[]; m: number[] }>; }
export interface SmoothField {
  readonly node: Node; readonly chunk: number;
  readonly stats: { chunks: number; meshed: number; triangles: number };
  readonly version: number; readonly pending: number;
  readonly materials: (string | null)[];
  readonly material: Material | null;
  define(name: string, colour?: string | number | number[]): number;
  /** The field at a corner of the grid (above 0: inside the ground; −1 where nothing was put). */
  get(x: number, y: number, z: number): number;
  set(x: number, y: number, z: number, value: number, material?: string | number | null): SmoothField;
  materialAt(x: number, y: number, z: number): string | null;
  /** density: (x, y, z) → above 0 inside the ground (for hills, height(x, z) − y), or a shape from sdf. material: a name, or (x, y, z, density) → a name. */
  generate(min: Vec3, max: Vec3, density: ((x: number, y: number, z: number) => number) | SdfShape, material?: string | number | ((x: number, y: number, z: number, density: number) => string | number) | null): SmoothField;
  /** Take a ball out of the ground. */
  dig(point: Vec3, radius: number): SmoothField;
  /** Put a ball of ground there. */
  add(point: Vec3, radius: number, material?: string | number | null): SmoothField;
  paint(point: Vec3, radius: number, material: string | number): SmoothField;
  valueAt(x: number, y: number, z: number): number;
  solid(x: number, y: number, z: number): boolean;
  normalAt(x: number, y: number, z: number, into?: number[]): number[];
  /** Where a ray meets the ground, in the scene's space; `local` is the point in the field's own units. */
  raycast(origin: Vec3, direction: Vec3, far?: number): SmoothHit | null;
  /** Keep a ball out of the ground (the field's own units). */
  push(position: Vec3, radius: number): { position: [number, number, number]; hit: boolean; normal: [number, number, number] };
  mesh(): { positions: Float32Array; index: Uint32Array; indices: Uint32Array };
  save(): SmoothSave;
  load(data: SmoothSave): SmoothField;
  attach(lights: Lights, options?: { castShadow?: boolean; receiveShadow?: boolean; roughness?: number; metalness?: number; material?: Material | null }): SmoothField;
  update(budget?: number): number;
  onChange(fn: (field: SmoothField) => void): () => void;
  dispose(): void;
}
/** A field of numbers, drawn where it crosses zero: ground that is smooth and can be dug. */
export function createSmoothVoxels(options?: SmoothVoxelsOptions): SmoothField;
/** What a pointer event on <SmoothVoxels> carries besides the usual: the point in the field's own units. */
export type SmoothPointerEvent = ScenePointerEvent & { local: [number, number, number] };
type SmoothHandlerNames = 'onClick' | 'onDblclick' | 'onDoubleClick' | 'onContextmenu' | 'onPointerDown' | 'onPointerUp' | 'onPointerMove' | 'onPointerOver' | 'onPointerOut';
export interface SmoothVoxelsProps extends Omit<NodeProps, SmoothHandlerNames> {
  field?: SmoothField;
  materials?: Record<string, string | number | number[]>;
  roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; receiveShadow?: MaybeReactive<boolean>;
  material?: Material;
  /** Milliseconds a frame may spend making changed chunks. */
  budget?: MaybeReactive<number>;
  onClick?: (e: SmoothPointerEvent) => void; onDblclick?: (e: SmoothPointerEvent) => void; onDoubleClick?: (e: SmoothPointerEvent) => void; onContextmenu?: (e: SmoothPointerEvent) => void;
  onPointerDown?: (e: SmoothPointerEvent) => void; onPointerUp?: (e: SmoothPointerEvent) => void; onPointerMove?: (e: SmoothPointerEvent) => void;
  onPointerOver?: (e: SmoothPointerEvent) => void; onPointerOut?: (e: SmoothPointerEvent) => void;
}
export function SmoothVoxels(props?: SmoothVoxelsProps): HTMLElement;

// ── shapes from formulas ────────────────────────────────────────────────────────────────

/** A number, or a function that is asked again for every picture (the shape moves without being made again). */
export type SdfNumber = number | (() => number);
export type SdfVec = [number, number, number] | (() => [number, number, number] | number[]);
/** A shape that is a formula: for any point, how far it is from the surface (below 0: inside). */
export interface SdfShape {
  /** Each of these gives a new shape. */
  at(position: SdfVec): SdfShape;
  turn(rotation: SdfVec): SdfShape;
  scale(factor: SdfNumber): SdfShape;
  round(radius: SdfNumber): SdfShape;
  shell(thickness: SdfNumber): SdfShape;
  color(colour: string | number | number[] | (() => string | number | number[])): SdfShape;
  repeat(period: [number, number, number], count?: number | [number, number, number] | null): SdfShape;
  mirror(axes?: string): SdfShape;
  twist(radiansAUnit: SdfNumber): SdfShape;
  /** A join, a cut or a crossing with a soft seam, k wide. */
  smooth(k: SdfNumber): SdfShape;
  /** (a cut) The wall of the cut keeps the colour of what was cut, not the colour of what cut it. */
  keep(): SdfShape;
  distance(x: number, y: number, z: number): number;
  /** [r, g, b, distance]. */
  sample(x: number, y: number, z: number): number[];
  colorAt(x: number, y: number, z: number): [number, number, number];
  normalAt(x: number, y: number, z: number, into?: number[]): number[];
  raycast(origin: Vec3, direction: Vec3, far?: number): { point: [number, number, number]; normal: number[]; distance: number } | null;
  bounds(reach?: number): { min: [number, number, number]; max: [number, number, number] };
  /** A box that holds it, worked out from the formula itself: exact for plain shapes, never too small for the rest; Infinity where it has no end. */
  extent(): { min: [number, number, number]; max: [number, number, number] };
  /** Its surface as triangles (marching cubes). cell: how fine. */
  mesh(options?: { bounds?: [number, number, number] | { min: Vec3; max: Vec3 } | null; cell?: number | null; color?: boolean }): { position: Float32Array; normal: Float32Array; index: Uint16Array | Uint32Array; color?: Float32Array } | null;
  /** The formula as GLSL: `vec4 sdMap(vec3 p)` (colour, distance), and the uniforms for the numbers that move. */
  glsl(): { code: string; uniforms: Record<string, () => unknown>; moving: (() => unknown)[] };
}
/** Shapes from formulas, each centred on the origin. */
/** A solid's triangles, as marching cubes gives them. */
export interface SolidMesh { position: Float32Array; normal: Float32Array; index: Uint16Array | Uint32Array; color?: Float32Array }
/** What a text of a few lines says: the solid, its named parts and numbers, and what is expected of it. */
export interface SolidText {
  shape: SdfShape;
  parts: Record<string, SdfShape>;
  numbers: Record<string, number>;
  expects: Array<{ what: 'pieces' | 'holes' | 'rooms' | 'volume' | 'clearance'; value: number; line: number; op?: string; a?: string; b?: string }>;
}
export interface SolidCheck {
  vertices: number; triangles: number;
  /** Every edge has two sides. */
  watertight: boolean;
  /** Where an edge has one side only (the first dozen; `length` is how many there are). */
  open: Array<[number, number, number]>;
  tangled: number;
  /** Largest first. */
  pieces: Array<{ triangles: number; volume: number; holes: number; min: [number, number, number]; max: [number, number, number] }>;
  /** The piece each corner belongs to (an index into `pieces`). */
  of: Int32Array;
  holes: number; volume: number; area: number;
  min: [number, number, number]; max: [number, number, number];
}
export interface SolidProblem { what: string; where?: [number, number, number] | null; fix: string }
export interface SolidBuilt {
  /** Nothing in `problems`: the mesh may be kept. */
  ok: boolean;
  problems: SolidProblem[];
  /** To draw and to write: a corner on a sharp edge is there once for each side, and each triangle is of one colour. */
  mesh: SolidMesh | null;
  /** The same triangles with every corner there once: for physics, for checkSolid, for sectionSolid, for a printer's file. */
  closed?: SolidMesh;
  report: { size: [number, number, number]; min: [number, number, number]; max: [number, number, number]; cell: number; vertices: number; triangles: number; pieces: number; /** Hollows closed all round. */ rooms: number; holes: number; volume: number; area: number; watertight: boolean } | null;
  shape: SdfShape;
  parts: Record<string, SdfShape>;
}
/** A line that cannot be read: `.line` is which. */
export class SolidError extends Error { line: number | null; }
/** A solid said in a few lines (`plate = box 4 0.4 2 | round 0.05` …) → its shape, parts and expectations. Throws a SolidError. */
export function readSolid(text: string): SolidText;
/** The text (or what readSolid gave) made into triangles and checked: closed, one piece, the holes and volume expected. */
export function buildSolid(source: string | SolidText, options?: {
  /** Cells along the longest side (32 to 256; 96). */ detail?: number;
  /** How far the triangles may be from the surface, in cells, when those not needed are taken out (0.1). */ tolerance?: number;
  /** Corners are put on the formula's surface and on its edges: a box is its six flat sides (true). */ sharp?: boolean;
}): SolidBuilt;
/** A solid cut through, flat. */
export interface SolidSection {
  axis: 'x' | 'y' | 'z'; at: number;
  /** The axis that runs across the page, and the one that runs up it. */
  across: 'x' | 'y' | 'z'; up: 'x' | 'y' | 'z';
  /** Largest first; `hole` is one that is cut out of another. */
  outlines: Array<{ points: Array<[number, number]>; area: number; hole: boolean }>;
  area: number; min: [number, number]; max: [number, number]; size: [number, number];
}
/** The outline of a closed mesh (buildSolid's `closed`) in a flat cut: 'y' a floor plan, 'x' a side cut, 'z' a front cut; through the middle unless `at` is given. */
export function sectionSolid(mesh: { position: ArrayLike<number>; index: ArrayLike<number> }, options?: { axis?: 'x' | 'y' | 'z'; at?: number | null }): SolidSection;
/** What a mesh is as a solid: closed or not, its pieces, its holes, its volume. */
export function checkSolid(mesh: { position: ArrayLike<number>; index: ArrayLike<number> }): SolidCheck;
/** The nearest two shapes come to one another (0 where they touch or overlap), and where. */
export function clearance(a: SdfShape, b: SdfShape, options?: { detail?: number }): { distance: number; at: [number, number, number] | null };

export const sdf: {
  sphere(radius?: SdfNumber): SdfShape;
  box(size?: number | SdfVec): SdfShape;
  torus(ring?: SdfNumber, tube?: SdfNumber): SdfShape;
  capsule(length?: SdfNumber, radius?: SdfNumber): SdfShape;
  cylinder(radius?: SdfNumber, height?: SdfNumber): SdfShape;
  cone(radius?: SdfNumber, height?: SdfNumber): SdfShape;
  ellipsoid(radii?: SdfVec): SdfShape;
  octahedron(radius?: SdfNumber): SdfShape;
  /** Everything below a height. */
  plane(height?: SdfNumber): SdfShape;
  union(...shapes: (SdfShape | SdfShape[])[]): SdfShape;
  /** The first with the others cut out. */
  subtract(...shapes: (SdfShape | SdfShape[])[]): SdfShape;
  /** What all share. */
  intersect(...shapes: (SdfShape | SdfShape[])[]): SdfShape;
  is(value: unknown): value is SdfShape;
};
export interface SdfOptions {
  shape: SdfShape;
  /** The box the shape is looked for in, in its own space; none: found by trying the formula. */
  bounds?: number | [number, number, number] | { min: Vec3; max: Vec3 } | null;
  color?: string | number | number[]; roughness?: number; metalness?: number;
  /** How many steps a ray may take (96), and how near the surface counts as there (0.001). */
  steps?: number; precision?: number;
  /** How strong the shape's own shade is (1); 0: none. */
  shade?: number;
  castShadow?: boolean; receiveShadow?: boolean;
}
export function createSDF(lights: Lights, options: SdfOptions): { node: Node; material: Material; shape: SdfShape; bounds: { min: number[]; max: number[] }; set(next: Partial<Pick<SdfOptions, 'color' | 'roughness' | 'metalness' | 'shade' | 'receiveShadow'>>): unknown; dispose(): void };
/** What a pointer event on <SDF> carries: the point on the shape's own surface, and in its own space. */
export type SdfPointerEvent = ScenePointerEvent & { local: [number, number, number] };
type SdfHandlerNames = 'onClick' | 'onDblclick' | 'onDoubleClick' | 'onContextmenu' | 'onPointerDown' | 'onPointerUp' | 'onPointerMove' | 'onPointerOver' | 'onPointerOut';
export interface SDFProps extends Omit<NodeProps, SdfHandlerNames> {
  shape: SdfShape;
  bounds?: number | [number, number, number] | { min: Vec3; max: Vec3 } | null;
  color?: MaybeReactive<string | number | number[]>; roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>; shade?: MaybeReactive<number>;
  steps?: number; precision?: number;
  receiveShadow?: MaybeReactive<boolean>;
  onClick?: (e: SdfPointerEvent) => void; onDblclick?: (e: SdfPointerEvent) => void; onDoubleClick?: (e: SdfPointerEvent) => void; onContextmenu?: (e: SdfPointerEvent) => void;
  onPointerDown?: (e: SdfPointerEvent) => void; onPointerUp?: (e: SdfPointerEvent) => void; onPointerMove?: (e: SdfPointerEvent) => void;
  onPointerOver?: (e: SdfPointerEvent) => void; onPointerOut?: (e: SdfPointerEvent) => void;
}
export function SDF(props: SDFProps): HTMLElement;

// ── volumes ─────────────────────────────────────────────────────────────────────────────

/** Density in a box, a byte a cell (two with heat): what <Volume data> takes. */
export interface VolumeData { size: [number, number, number]; data: Uint8Array; channels: 1 | 2; }
/** fn(x, y, z), each 0…1 → density 0…1. heat: the same for how hot it is (fire). */
export function makeVolume(size: number | [number, number, number], fn: (x: number, y: number, z: number) => number, heat?: ((x: number, y: number, z: number) => number) | null): VolumeData;
/** A cloud made here, with no file. cover: 0 (wisps) … 1 (a full bank). */
export function cloudVolume(options?: { size?: number | [number, number, number]; seed?: number; cover?: number; lumps?: number }): VolumeData;
export interface VolumeParams {
  data: VolumeData | null;
  color: string | number | number[];
  /** How thick it is. */
  density: number;
  /** Samples a pixel takes through the box (at most 96). */
  steps: number;
  /** Samples towards the sun, so it shades itself (at most 8; 0: it does not). */
  sunSteps: number;
  /** How strongly hot parts glow, and from what heat (0…1) up. */
  fire: number; fireFrom: number;
  /** How much moving noise eats into the shape, and how fine that noise is. */
  detail: number; detailScale: number;
  opacity: number;
}
export interface VolumeMaterial extends Material { set(params: Partial<VolumeParams>): this; drift(x: number, y: number, z: number): void; dispose(): void; }
export function volumeMaterial(lights: Lights, params?: Partial<VolumeParams>): VolumeMaterial;
export interface VolumeProps extends NodeProps {
  data?: MaybeReactive<VolumeData | null>;
  color?: MaybeReactive<string | number | number[]>;
  density?: MaybeReactive<number>;
  /** Samples a pixel takes; a number up to 4 is a share of 48, so quality.use('steps') fits. */
  steps?: MaybeReactive<number>;
  sunSteps?: MaybeReactive<number>;
  fire?: MaybeReactive<number>; fireFrom?: MaybeReactive<number>;
  detail?: MaybeReactive<number>; detailScale?: MaybeReactive<number>;
  opacity?: MaybeReactive<number>;
  /** The detail noise drifts this far each second; the scene then draws every frame. */
  wind?: MaybeReactive<Vec3>;
}
export function Volume(props?: VolumeProps): HTMLElement;

// ── OpenVDB ─────────────────────────────────────────────────────────────────────────────

export interface VDBGridInfo { name: string; type: string; half: boolean; /** Can read() take it? (grids of numbers in the usual tree) */ readable: boolean; }
export interface VDBGrid {
  name: string; type: string; meta: Record<string, unknown>;
  voxelSize: [number, number, number]; translation: [number, number, number];
  background: number; leaves: number;
  /** The first and last cells that hold values. */
  min: [number, number, number]; max: [number, number, number];
  /** fn for every value that is not background: single voxels (size 1) and constant blocks (size 8, 128, 4096). */
  each(fn: (x: number, y: number, z: number, value: number, size: number) => void): void;
}
export interface VDBFile { version: number; meta: Record<string, unknown>; grids: VDBGridInfo[]; /** One grid, by name (default: the first grid of numbers). */ read(name?: string | null): VDBGrid; }
/** The table of contents of a .vdb file; grids are read when asked for. */
export function parseVDB(bytes: ArrayBuffer | Uint8Array): VDBFile;
export interface VDBVolumeOptions {
  /** The grid that is the density (default: the first grid of numbers). */
  grid?: string | null;
  /** A second grid, for fire. */
  heat?: string | null;
  /** The longest side of the box, in cells (192). */
  max?: number;
  /** The values that become 0 … 1 (default: 0 to the largest found). */
  range?: [number, number] | null; heatRange?: [number, number] | null;
  /** 'z' for files that stand on z. */
  up?: 'y' | 'z';
}
export interface VDBVolume extends VolumeData { voxelSize: [number, number, number]; worldMin: [number, number, number]; worldSize: [number, number, number]; range: [number, number]; heatRange?: [number, number]; }
export function vdbVolume(source: ArrayBuffer | Uint8Array | VDBFile, options?: VDBVolumeOptions): VDBVolume;
export function loadVDB(url: string, options?: VDBVolumeOptions): Promise<VDBVolume>;
/** A zlib stream → `size` bytes. */
export function inflate(src: Uint8Array, size: number, out?: Uint8Array): Uint8Array;
/** A Blosc (version 1) frame → its bytes (LZ4 and zlib codecs, byte shuffle). */
export function unblosc(src: Uint8Array): Uint8Array;

// ── Gaussian splats ─────────────────────────────────────────────────────────────────────

/** A set of splats, ready to draw: what <Splats data> takes. */
export interface SplatData {
  count: number; centers: Float32Array; bounds: { min: number[]; max: number[] };
  /** How much of the colour's change with the angle is kept: 0 (none) … 3. */
  degree: number;
}
/** What reading a file of splats takes. */
export interface SplatReadOptions {
  /** Read at most this many. */
  max?: number;
  /** How much of the change of colour with the angle to keep, as a degree 0 … 3 (3: all the file has). */
  sh?: number;
  /** The zstd reader, for an .spz of version 4: `import { unzstd } from '@clarity-js/gl'`. */
  unzstd?: ((data: Uint8Array, options?: { size?: number }) => Uint8Array) | null;
}
/** Splats from numbers: for splat i its position, sizes, turn [w, x, y, z] and colour [r, g, b, a] (0…1, as written). */
export function makeSplats(init: {
  count: number; position: (i: number) => ArrayLike<number>; scale: (i: number) => ArrayLike<number>; rotation?: (i: number) => ArrayLike<number>; color: (i: number) => ArrayLike<number>;
  /** 1, 2 or 3, with sh(i, k) → [r, g, b] for term k of 3, 8 or 15: how the colour changes with the angle. */
  degree?: number; sh?: ((i: number, k: number) => ArrayLike<number>) | null;
  /** The largest a term can be (4). */
  shRange?: number;
}): SplatData;
/** A file of splats: a 3D Gaussian Splatting .ply (plain, or packed as PlayCanvas writes it), an .spz, or a .splat. */
export function parseSplats(bytes: ArrayBuffer | Uint8Array, options?: SplatReadOptions): SplatData;
export function loadSplats(url: string, options?: SplatReadOptions): Promise<SplatData>;
/** The order to draw splats in, farthest first. row: [m2, m6, m10] of the model-view matrix. */
export function sortSplats(centers: Float32Array, count: number, row: ArrayLike<number>, out?: Uint32Array): Uint32Array;
export interface SplatsProps extends NodeProps {
  data?: MaybeReactive<SplatData | null>;
  opacity?: MaybeReactive<number>;
  /** Every splat this much larger or smaller on the screen. */
  size?: MaybeReactive<number>;
  /** How long each ordering took, in milliseconds. */
  onSort?: (ms: number) => void;
  /** The splats throw a shadow on the scene's meshes; a splat stops the light where it is at least `shadowCut` (0.35) solid. */
  castShadow?: MaybeReactive<boolean>; shadowCut?: MaybeReactive<number>;
  /** The sun's shadow falls on the splats, as dark as `shadow` (0.6) says. */
  receiveShadow?: boolean; shadow?: MaybeReactive<number>;
}
export function Splats(props?: SplatsProps): HTMLElement;

// ── upscaling ───────────────────────────────────────────────────────────────────────────

export interface UpscalerOptions {
  /** 'spatial': one frame at a time. 'temporal': frames drawn a fraction of a pixel aside, added up. */
  mode?: 'spatial' | 'temporal';
  /** How small the scene is drawn (0.25 … 1). Left out: the quality dial's `scale`, or 0.67. */
  scale?: number | null;
  /** 0 … 1. */
  sharpness?: number;
  /** How many frames a still view goes on improving for ('temporal'). */
  frames?: number;
}
export interface Upscaler extends Lens { readonly mode: 'off' | 'spatial' | 'temporal'; readonly size: [number, number]; readonly frames: number; }
/** For <Scene upscale={ upscaler() }>. */
export function upscaler(options?: UpscalerOptions): (context: Parameters<MakeLens>[0]) => Upscaler;

// ── light from the surroundings ─────────────────────────────────────────────────────────

/** The light (linear red, green, blue; may be brighter than 1) that comes from a direction. */
export type Surroundings = (x: number, y: number, z: number) => ArrayLike<number>;
export interface EnvironmentMap {
  texture: Texture; sh: Float32Array; levels: number; rows: number; width: number;
  /** The light from a direction as it is kept, at a level of blur (0: sharp). */
  at(x: number, y: number, z: number, level?: number): number[];
  /** The light arriving on a matte surface that faces (x, y, z). */
  arriving(x: number, y: number, z: number): number[];
  dispose(): void;
}
/** size: how wide the picture kept is (128); levels: copies from sharp to fully blurred (6). */
export function createEnvironment(fn: Surroundings, options?: { size?: number; levels?: number; samples?: number; clamp?: number }): EnvironmentMap;
export interface SkyOptions { top?: Colour; horizon?: Colour; ground?: Colour; /** Where the sun is: a direction, or a point it shines from. */ sun?: Vec3 | null; sunColor?: Colour; sunStrength?: number; /** Its radius, in degrees. */ sunSize?: number; strength?: number; }
/** A sky made here, with no file. */
export function sky(options?: SkyOptions): Surroundings;
/** A Radiance .hdr file. */
export function parseHDR(bytes: ArrayBuffer | Uint8Array): { width: number; height: number; data: Float32Array };
/** A panorama (the whole sphere, twice as wide as high) as surroundings. */
export function panorama(picture: { width: number; height: number; data: ArrayLike<number> }, strength?: number): Surroundings;
/** Fetch a panorama (.hdr, or any picture the browser reads) and make an environment of it. */
export function loadEnvironment(url: string, options?: { strength?: number; size?: number; levels?: number }): Promise<EnvironmentMap>;
/** Light every lit material of these lights by an environment (null: take it away). */
export function useEnvironment(lights: Lights, env: EnvironmentMap | null, options?: { intensity?: number; rotation?: number }): Lights;
export interface EnvironmentProps {
  name?: MaybeReactive<string>; visible?: MaybeReactive<boolean>;
  /** A sky made here (true: the default one). */
  sky?: MaybeReactive<SkyOptions | boolean>;
  /** A panorama to fetch. */
  src?: MaybeReactive<string>;
  map?: MaybeReactive<EnvironmentMap | null>;
  intensity?: MaybeReactive<number>;
  /** Turn it about y, in radians. */
  rotation?: MaybeReactive<number>;
  /** Show it behind everything, blurred by `blur` (0 … 1). */
  background?: boolean; blur?: MaybeReactive<number>;
  size?: number; levels?: number;
  onLoad?: (env: EnvironmentMap) => void;
}
export function Environment(props?: EnvironmentProps): HTMLElement;

// ── particles on the GPU ────────────────────────────────────────────────────────────────

/** One value, or [at birth, at death]. */
export type OverLife<T> = T | [T, T];
export interface ParticleOptions {
  /** The most alive at once (4096). Fixed once made. */
  count?: number;
  /** Born each second. Left out: enough to keep them all in use. */
  rate?: number;
  /** false: no births (the ones alive live on). */
  emitting?: boolean;
  /** Seconds, or [shortest, longest]. */
  lifetime?: number | [number, number];
  /** Half the size of the box they are born in. */
  spread?: Vec3 | number;
  /** A ball they are born in (it replaces the box). */
  radius?: number;
  velocity?: Vec3; velocitySpread?: Vec3 | number;
  gravity?: Vec3 | number; drag?: number;
  turbulence?: number; turbulenceScale?: number; turbulenceSpeed?: number;
  /** A height they bounce on (null: none), and how much speed they keep. */
  floor?: number | null; bounce?: number;
  size?: OverLife<number>; color?: OverLife<Colour>; opacity?: OverLife<number>;
  /** Drawn longer along their way: sparks, rain. */
  stretch?: number;
  /** 'add': light that adds up (fire, sparks); 'alpha': things that cover (smoke, dust, snow). Fixed once made. */
  blend?: 'add' | 'alpha';
  texture?: Texture | null;
  seed?: number;
  /** GLSL for a force of your own; it may change pos, vel, age, life and read dt, id. Fixed once made. */
  force?: string;
  /** Uniforms that `force` reads (declared for you by what they hold). */
  uniforms?: Uniforms;
}
export interface ParticleSystem {
  node: Node; readonly count: number; material: Material;
  /** The material that moves them. */
  step: Material;
  readonly rate: number;
  /** Seconds until the last one alive now is gone (0: nothing to draw). */
  readonly busy: number;
  readonly emitting: boolean;
  /** A frame: call before the scene is drawn. The emitter is where `node` is. */
  update(renderer: Renderer, dt: number): ParticleSystem;
  /** Give birth to `n` more at once. */
  emit(n?: number): ParticleSystem;
  set(options: Omit<ParticleOptions, 'count' | 'blend' | 'force' | 'uniforms'>): ParticleSystem;
  reset(): ParticleSystem;
  dispose(): void;
}
export function createParticles(lights: Lights, options?: ParticleOptions): ParticleSystem;
type ReactiveParticleProps = { [K in Exclude<keyof ParticleOptions, 'count' | 'blend' | 'force' | 'uniforms'>]?: MaybeReactive<ParticleOptions[K]> };
export interface ParticlesProps extends Omit<NodeProps, 'ref'>, ReactiveParticleProps {
  count?: number; blend?: 'add' | 'alpha'; force?: string; uniforms?: Uniforms;
  ref?: ((particles: ParticleSystem) => void) | { current: ParticleSystem | null };
}
export function Particles(props?: ParticlesProps): HTMLElement;

// ── words in the scene ──────────────────────────────────────────────────────────────────

export interface Glyph { x: number; y: number; w: number; h: number; left: number; top: number; advance: number }
export interface FontOptions { /** As in CSS. */ family?: string; weight?: number | string; style?: string; /** How large a letter is drawn before it is measured (48). */ px?: number; /** How far its distance field reaches, in those pixels (6): also the widest outline. */ spread?: number }
export interface Font {
  family: string; weight: number | string; style: string; px: number; spread: number; css: string;
  /** The picture the letters are kept in. */
  readonly texture: Texture;
  version: number; ascent: number; descent: number; lineHeight: number;
  glyph(ch: string): Glyph;
  kern(a: string, b: string): number;
  onChange(fn: (font: Font) => void): () => void;
}
/** The same options give the same font, so texts share it. */
export function createFont(options?: FontOptions): Font;
export interface TextLayoutOptions {
  /** The height of the letters in the scene (1). */
  size?: number;
  /** Break lines to fit (0: only at "\n"). */
  maxWidth?: number;
  align?: 'left' | 'center' | 'right' | null;
  anchorX?: 'left' | 'center' | 'right';
  anchorY?: 'top' | 'middle' | 'baseline' | 'bottom';
  /** × the font's own. */
  lineHeight?: number;
  /** In ems. */
  letterSpacing?: number;
}
export interface TextLayout { position: Float32Array; uv: Float32Array; /** Vertices: six a letter. */ count: number; width: number; height: number; lines: number }
export function layoutText(font: Font, text: string, options?: TextLayoutOptions, into?: TextLayout | null): TextLayout;
/** How covered each cell is (0 … 255) → how far it is from the outline (128 on it), reaching 0 and 255 `spread` cells away. */
export function distanceField(alpha: ArrayLike<number>, width: number, height: number, spread: number): Uint8Array;
export interface TextOptions extends TextLayoutOptions {
  text?: string;
  color?: Colour; opacity?: number;
  /** A CSS family, or a font from createFont(). */
  font?: string | Font; weight?: number | string; style?: string;
  /** In ems, up to an eighth with the default font. */
  outlineWidth?: number; outlineColor?: Colour;
  /** It always faces the camera. Fixed once made. */
  billboard?: boolean;
  /** false: it shows through what is in front of it. */
  depthTest?: boolean;
}
export interface TextObject { node: Node; material: Material; width: number; height: number; lines: number; readonly font: Font; set(options: Omit<TextOptions, 'billboard'>): TextObject; dispose(): void }
export function createText(lights: Lights, options?: TextOptions): TextObject;
type ReactiveTextProps = { [K in Exclude<keyof TextOptions, 'billboard'>]?: MaybeReactive<TextOptions[K]> };
export interface TextProps extends NodeProps, ReactiveTextProps { billboard?: boolean; children?: unknown }
export function Text(props?: TextProps): HTMLElement;

// ── lines with a width, sprites, cuts and levels of detail ───────────────────

/** What a line runs through: points, a flat list of numbers, a curve, or a geometry of lines (wires()). */
export type LinePoints = ArrayLike<number>[] | ArrayLike<number> | Curve | Geometry;
export interface LineOptions {
  points?: LinePoints;
  /** In CSS pixels (2); with units: 'world', in the scene's units. */
  width?: number;
  color?: Colour; opacity?: number;
  /** Lengths along the line in the scene's units (0: a whole line; gap: as long as the dash), and a slide along it. */
  dash?: number; gap?: number | null; offset?: number;
  /** The last point joins the first. */
  closed?: boolean;
  /** Every two points are a stretch of their own (gridLines()). */
  pairs?: boolean;
  units?: 'pixels' | 'world';
  /** The canvas it is drawn on: pixels are measured against its height. */
  canvas?: { clientHeight: number } | null;
  depthTest?: boolean;
}
export interface LineHandle { node: Node; material: Material; set(changes: LineOptions): LineHandle; dispose(): void }
/** A line with a width, by hand: round ends and corners, dashes, the same width far and near (or in the scene's units). */
export function createLine(lights: Lights, options?: LineOptions): LineHandle;
export interface LineProps extends NodeProps {
  points?: MaybeReactive<LinePoints>;
  width?: MaybeReactive<number>; color?: MaybeReactive<Colour>; opacity?: MaybeReactive<number>;
  dash?: MaybeReactive<number>; gap?: MaybeReactive<number | null>; offset?: MaybeReactive<number>;
  closed?: MaybeReactive<boolean>;
  pairs?: boolean; worldUnits?: boolean; depthTest?: boolean;
}
/** `<Line points width color dash gap closed />`: a line with a width inside a `<Scene>`. */
export function Line(props?: LineProps): HTMLElement;

export interface SpriteOptions {
  /** A picture (colours: 'srgb8', or loadTexture()); none: a patch of `color`. */
  map?: Texture | null;
  color?: Colour; opacity?: number;
  /** Its height in the scene's units, or [width, height]. With attenuate: false, parts of the picture's height. */
  size?: number | [number, number];
  /** false: the same size on the screen wherever it is. */
  attenuate?: boolean;
  /** Turned in the picture, radians, counter-clockwise. */
  rotation?: number;
  /** The point of it that sits on the node: [0.5, 0.5] its middle. */
  center?: [number, number];
  /** Pixels of the map no more solid than this are left out. */
  alphaTest?: number;
  depthTest?: boolean;
  /** A sheet (sheet(), loadSheet()) in place of map: `frame` says which of its frames. size and center then default to the sheet's ppu and the frame's pivot. */
  sheet?: Sheet | null;
  /** Which frame of the sheet: a number or a name. */
  frame?: number | string;
  /** Mirrored about the pivot. */
  flipX?: boolean; flipY?: boolean;
  /** It stands along the world's up and turns only round it (a character in a 3D world seen at a slant). */
  upright?: boolean;
  /** 0 … 1: how far every pixel goes towards flashColor (white). */
  flash?: number; flashColor?: Colour;
  /** false: the picture's colours as they were painted; true: through the film curve like lit surfaces. Default: false with a sheet, true without. */
  tone?: boolean | null;
  /** What is solid in the picture throws a shadow (by hand: call face(camera) before each picture). */
  castShadow?: boolean;
}
export interface SpriteHandle { node: Node; material: Material; set(changes?: SpriteOptions): SpriteHandle; /** Tell a sprite that casts a shadow where the camera looks from. */ face(camera: Camera): SpriteHandle; dispose(): void }
/** A picture or a patch of colour that always faces the eye, by hand. */
export function createSprite(lights: Lights, options?: SpriteOptions): SpriteHandle;
type ReactiveSpriteProps = { [K in Exclude<keyof SpriteOptions, 'depthTest' | 'rotation'>]?: MaybeReactive<SpriteOptions[K]> };
export interface SpriteProps extends Omit<NodeProps, 'rotation' | 'castShadow'>, ReactiveSpriteProps {
  rotation?: MaybeReactive<number>; depthTest?: boolean;
  /** One of the sheet's clips, played on the scene's clock (the scene draws while it plays). */
  play?: MaybeReactive<string | null>;
  speed?: MaybeReactive<number>; paused?: MaybeReactive<boolean>;
  /** A clip that does not loop has reached its last frame. */
  onEnd?: (clip: string) => void;
}
/** `<Sprite map size position />`, `<Sprite sheet play="run" flipX />`: faces the eye, inside a `<Scene>`. */
export function Sprite(props?: SpriteProps): HTMLElement;
/** GLSL: `shown(colour, depth, asDrawn)`, what a sprite or a tile writes (asDrawn 1: no film curve). It needs LIGHTS before it. */
export const SHOWN: string;

// ── the flat world: sheets, many sprites, tiles, the 2D camera ─────────────────
/** One frame of a sheet. x, y, w, h: its pixels in the picture; sw, sh, ox, oy: the drawing before its empty edge was cut, and where the cut part sits in it. */
export interface SheetFrame { index: number; name: string | null; x: number; y: number; w: number; h: number; rotated: boolean; sw: number; sh: number; ox: number; oy: number; u0: number; v0: number; u1: number; v1: number; pivot: [number, number]; duration: number | null }
export interface SheetClip { name: string; frames: number[]; durations: number[]; loop: boolean | 'pingpong'; total: number }
export type FrameRect = [number, number, number, number] | { x: number; y: number; w: number; h: number; pivot?: [number, number]; duration?: number; rotated?: boolean; source?: [number, number]; offset?: [number, number]; name?: string };
export interface ClipDef {
  /** Frames in order (numbers or names), { from, to }, or the start of the frames' names. None: the clip's own name. */
  frames?: Array<number | string> | { from: number | string; to: number | string } | string;
  fps?: number; durations?: number[]; loop?: boolean | 'pingpong';
}
export interface SheetOptions {
  /** A grid of frames this size, in pixels. */
  frame?: [number, number] | number;
  /** Rectangles instead: a list, or by name. */
  frames?: FrameRect[] | Record<string, FrameRect>;
  margin?: number; spacing?: number; count?: number | null;
  /** Pixels per unit: with 16, a frame 32 pixels high stands two units tall. */
  ppu?: number | null;
  /** The point of a frame that sits on the sprite's place: [0.5, 0] the middle of its lower edge. */
  pivot?: [number, number];
  /** Pixels kept back from a frame's edge when it is read. */
  inset?: number;
  clips?: Record<string, ClipDef>;
  /** The picture's size, when there is no picture (numbers alone). */
  width?: number; height?: number;
}
export interface SheetPlayer {
  readonly clip: string | null; readonly frame: number; time: number; speed: number; playing: boolean; done: boolean;
  play(name: string, options?: { restart?: boolean; speed?: number; from?: number }): SheetPlayer;
  stop(): SheetPlayer;
  /** Move time on. → whether another frame is to be shown */
  update(dt: number): boolean;
}
export interface Sheet {
  texture: Texture | null; width: number; height: number; frames: SheetFrame[]; names: Record<string, number>; clips: Record<string, SheetClip>; ppu: number | null;
  columns?: number; rows?: number; image?: string | null;
  frame(which: number | string | SheetFrame): SheetFrame;
  /** [u0, v0, u1, v1]: the first row of the picture at v = 0. */
  uv(which: number | string | SheetFrame): [number, number, number, number];
  /** [width, height, pivot x, pivot y] of the quad that is drawn for a drawing `size` units high. */
  place(which: number | string | SheetFrame, size?: number | [number, number] | null, center?: [number, number] | null, into?: number[]): number[];
  clip(name: string, def?: ClipDef): Sheet;
  player(options?: { clip?: string; speed?: number; onEnd?: (clip: string) => void; onFrame?: (frame: number, clip: string) => void }): SheetPlayer;
}
/** One picture cut into frames (a grid, or rectangles), and the clips that play them. No GPU is needed. */
export function sheet(picture: Texture | { width: number; height: number } | null, options?: SheetOptions): Sheet;
/** Plays a sheet's clips: play(name), update(dt), frame. */
export function player(sheet: Sheet, options?: { clip?: string; speed?: number; onEnd?: (clip: string) => void; onFrame?: (frame: number, clip: string) => void }): SheetPlayer;
/** What TexturePacker (hash or array) or Aseprite wrote beside its picture → a sheet (trimmed and turned frames, pivots, durations, tags as clips). */
export function parseSheet(json: string | object, picture?: Texture | null, options?: SheetOptions): Sheet;
/** Fetch a sheet: a .json a packer wrote (its picture comes with it), or a picture cut by `frame`/`frames`. filter 'nearest' (pixel art, the default) | 'linear'. */
export function loadSheet(url: string, options?: SheetOptions & { filter?: 'nearest' | 'linear'; image?: string; fetch?: typeof fetch }): Promise<Sheet>;
/** A picture for sprites and tiles: no smaller copies, its edge not repeated. */
export function loadPicture(url: string, options?: { filter?: 'nearest' | 'linear'; wrap?: 'clamp' | 'repeat'; srgb?: boolean; fetch?: typeof fetch }): Promise<Texture>;

/** A sprite of a batch: a plain object of yours, read before every picture. */
export interface SpriteItem {
  x?: number; y?: number; z?: number; position?: ArrayLike<number>;
  frame?: number | string;
  /** One of the sheet's clips, played for this item. */
  play?: string | null; speed?: number; onEnd?: (item: SpriteItem) => void;
  /** Height in units, or [w, h] (none: what the sheet's ppu makes it); scale multiplies. */
  size?: number | [number, number]; scale?: number | [number, number];
  rotation?: number; flipX?: boolean; flipY?: boolean;
  /** A colour as written, or [r, g, b] as light. */
  color?: Colour | ArrayLike<number>; opacity?: number; flash?: number;
  center?: [number, number]; visible?: boolean;
  [more: string]: unknown;
}
export interface SpritesOptions {
  sheet: Sheet; items?: SpriteItem[];
  /** 'y': lower on the screen is drawn later · 'z' · 'depth': far from the camera first · your own. */
  sort?: null | 'y' | 'z' | 'depth' | ((a: SpriteItem, b: SpriteItem) => number);
  /** 'eye': they face the camera · 'upright': they stand along the world's up · 'flat': they lie in the node's x–y plane. */
  facing?: 'eye' | 'upright' | 'flat';
  alphaTest?: number; blend?: 'alpha' | 'add'; depthTest?: boolean; tone?: boolean; flashColor?: Colour; castShadow?: boolean;
  /** A tile map (or (y, item) => z): each sprite is drawn as near the eye as its foot's height makes it, between the map's standing tiles. */
  depth?: { depth(y: number): number } | ((y: number, item: SpriteItem) => number) | null;
}
export interface SpriteBatch {
  node: Node; material: Material; geometry: Geometry; sheet: Sheet; items: SpriteItem[];
  readonly count: number; readonly order: SpriteItem[]; readonly playing: boolean;
  set(changes: Partial<Omit<SpritesOptions, 'items' | 'blend' | 'depthTest' | 'castShadow'>>): SpriteBatch;
  /** Read the list and pack it. dt: seconds since the last picture; camera: for sort 'depth', shadows and picking. → how many are drawn */
  sync(dt?: number, camera?: Camera | null): number;
  /** The item a pointer event's `instance` stands for. */
  itemAt(instance: number): SpriteItem | null;
  dispose(): void;
}
/** Many sprites of one sheet in one draw call, by hand: scene.add(batch.node), batch.sync(dt, camera) before each picture. */
export function createSprites(lights: Lights, options: SpritesOptions): SpriteBatch;
export type SpritesPointerEvent = ScenePointerEvent & { item: SpriteItem | null; index: number };
type FlatHandlerNames = 'onClick' | 'onDblclick' | 'onDoubleClick' | 'onContextmenu' | 'onPointerDown' | 'onPointerUp' | 'onPointerMove' | 'onPointerOver' | 'onPointerOut';
export interface SpritesProps extends Omit<NodeProps, FlatHandlerNames | 'ref' | 'castShadow'> {
  sheet: MaybeReactive<Sheet>; items: MaybeReactive<SpriteItem[]>;
  sort?: MaybeReactive<SpritesOptions['sort']>; facing?: MaybeReactive<SpritesOptions['facing']>;
  alphaTest?: MaybeReactive<number>; tone?: MaybeReactive<boolean>; flashColor?: MaybeReactive<Colour>;
  blend?: 'alpha' | 'add'; depthTest?: boolean; castShadow?: boolean; depth?: SpritesOptions['depth'];
  ref?: ((batch: SpriteBatch) => void) | { current: SpriteBatch | null };
  onClick?: (e: SpritesPointerEvent) => void; onDblclick?: (e: SpritesPointerEvent) => void; onContextmenu?: (e: SpritesPointerEvent) => void;
  onPointerDown?: (e: SpritesPointerEvent) => void; onPointerUp?: (e: SpritesPointerEvent) => void; onPointerMove?: (e: SpritesPointerEvent) => void;
  onPointerOver?: (e: SpritesPointerEvent) => void; onPointerOut?: (e: SpritesPointerEvent) => void;
}
/** `<Sprites sheet items sort="y" />`: every item of the list is a sprite, all in one draw call. */
export function Sprites(props: SpritesProps): HTMLElement;

export type TileFlags = { flipX?: boolean; flipY?: boolean; diagonal?: boolean };
export interface TileLayerOptions {
  order?: number; opacity?: number; tint?: Colour; visible?: boolean; solid?: boolean; platform?: boolean; parallax?: [number, number]; offset?: [number, number]; z?: number; properties?: Record<string, unknown>;
  /** Which of its tiles stand up and are drawn by depth: true (all) · 'tall' (those taller than a cell: the default on a slanted map) · false (none: the default on squares). */
  sorted?: boolean | 'tall';
}
export interface TileLayer extends Required<TileLayerOptions> { name: string; index: number; node: Node; get(x: number, y: number): number }
export interface TiledObject {
  id: number; name: string; type: string; layer: string;
  /** Its upper left corner, and its size, in the map's units (y up). */
  x: number; y: number; width: number; height: number; center: [number, number];
  /** Radians, counter-clockwise. */
  rotation: number;
  /** The tile it shows, when it is one. */
  tile: number | null;
  point: boolean; ellipse: boolean; polygon: Array<[number, number]> | null; polyline: Array<[number, number]> | null; text: string | null; visible: boolean; properties: Record<string, unknown>;
  /** The cell its middle is in. (On a map of diamonds x and y are its upper corner, and width and height are told in cells.) */
  cell: number[];
}
export interface TilemapOptions {
  sheet?: Sheet | null; sheets?: Array<Sheet | { sheet: Sheet; first?: number; offset?: [number, number] | null }> | null;
  layers?: Array<string | (TileLayerOptions & { name: string })> | Record<string, TileLayerOptions | null>;
  width?: number | null; height?: number | null;
  /** A cell's size in units. */
  tile?: number | [number, number];
  /** 'down': row 0 is the top (the map hangs below the node's place) · 'up'. */
  rows?: 'down' | 'up';
  chunk?: number;
  /** How many pixels of the sheet a cell is. */
  pixels?: [number, number] | null;
  /** 'orthogonal': squares · 'isometric': diamonds (tile: [1, 0.5]) · 'staggered': diamonds in rows, every other one set half a cell aside. */
  orientation?: 'orthogonal' | 'isometric' | 'staggered';
  /** For 'staggered': which rows (axis 'y') or columns ('x') are set aside. */
  stagger?: { axis?: 'y' | 'x'; index?: 'odd' | 'even' } | null;
  /** How much nearer the eye a thing is drawn for each unit its foot is further down the picture (0.001). */
  depthScale?: number;
}
export interface Tilemap {
  node: Node; layers: TileLayer[]; sheets: Array<{ sheet: Sheet; first: number; last: number; offset: [number, number] }>;
  stats: { meshed: number; chunks: number; tiles: number; quads: number }; chunk: number; tile: [number, number];
  /** Whether rows count upwards from the node's place. */
  up: boolean;
  orientation: 'orthogonal' | 'isometric' | 'staggered';
  readonly width: number | null; readonly height: number | null;
  properties: Record<string, unknown>; tiles: Map<number, Record<string, unknown>>;
  /** Tile numbers that block, and ones that hold from above only. */
  solids: Set<number>; platforms: Set<number>;
  objects: TiledObject[];
  readonly extent: [number, number, number, number] | null; readonly pending: number; readonly time: number; readonly moving: boolean;
  layer(which: string | number | TileLayer): TileLayer;
  addLayer(name: string, options?: TileLayerOptions): TileLayer;
  addSheet(sheet: Sheet, first?: number, offset?: [number, number] | null): number;
  id(tile: number | string | null, flags?: TileFlags): number;
  tileOf(tile: number): { sheet: Sheet; frame: SheetFrame; flipX: boolean; flipY: boolean; diagonal: boolean } | null;
  get(layer: string | number | TileLayer, x: number, y: number): number;
  set(layer: string | number | TileLayer, x: number, y: number, tile: number | string | null, flags?: TileFlags): boolean;
  fill(layer: string | number | TileLayer, from: [number, number], to: [number, number], tile: number | string | null, flags?: TileFlags): number;
  rows(layer: string | number | TileLayer, lines: string[], legend: Record<string, number | string>, at?: [number, number]): Tilemap;
  paste(layer: string | number | TileLayer, data: ArrayLike<number>, across: number, at?: [number, number]): Tilemap;
  clear(layer?: string | number | TileLayer): Tilemap;
  look(layer: string | number | TileLayer, changes: TileLayerOptions): Tilemap;
  animate(tile: number | string, options: { frames: Array<number | string>; fps?: number; durations?: number[] | null }): Tilemap;
  cell(point: ArrayLike<number>, out?: number[]): number[];
  /** The middle of a cell (or another point of the box round it): [x, y, z], z the depth a thing standing there is drawn at. */
  point(x: number, y: number, anchor?: [number, number], out?: number[]): number[];
  /** A point of the grid, with fractions → [x, y, z] in the map's own space (squares and diamonds). */
  place(gx: number, gy: number, out?: number[]): number[];
  /** The way back from place(): [gx, gy]. */
  grid(point: ArrayLike<number>, out?: number[]): number[];
  /** The z to give a sprite whose foot is at height y of the map, so it goes behind what stands above it and in front of what stands below. */
  depth(y: number): number;
  /** The four cells that share an edge with a cell. */
  around(x: number, y: number): number[][];
  /** Open what stands in front of a place (the hero's foot), or close it again with null. */
  reveal(at: ArrayLike<number> | { x: number; y: number } | null, options?: { radius?: number; soft?: number; rest?: number; lift?: number }): Tilemap;
  at(x: number, y: number): { layer: string; tile: number; id: number } | null;
  solid(x: number, y: number): boolean;
  ledge(x: number, y: number): boolean;
  /** Slide a box through the map, one axis at a time. hit: [−1 | 0 | 1 across, −1 | 0 | 1 up]. On a map of diamonds the box is told in cells, hit is along the grid, and `cell` is where it is in the grid. */
  move(position: ArrayLike<number>, half: ArrayLike<number>, delta: ArrayLike<number>): { position: [number, number]; hit: [number, number]; grounded: boolean; cell?: [number, number] };
  /** The first solid cell on the way from one point to another, or null. */
  cast(from: ArrayLike<number>, to: ArrayLike<number>): { cell: [number, number]; point: [number, number]; normal: [number, number]; distance: number } | null;
  onChange(fn: () => void): () => void;
  attach(lights: Lights, options?: { alphaTest?: number; tone?: boolean }): Tilemap;
  update(dt?: number, camera?: Camera | null): number;
  dispose(): void;
  /** From a Tiled file: its picture layers, and its things by name and by type. */
  images?: Array<{ name: string; image: string; offset: [number, number]; opacity: number; visible: boolean; parallax: [number, number]; repeat: [boolean, boolean]; properties: Record<string, unknown> }>;
  object?(name: string): TiledObject | null;
  objectsOf?(type: string): TiledObject[];
  source?: object;
}
/** A world laid out of tiles: layers, chunks that re-mesh by themselves, what blocks, a box sliding through it. */
export function createTilemap(options?: TilemapOptions): Tilemap;
/** Where a tile's four corners read the picture (lower left, lower right, upper right, upper left), eight numbers into `out` at `at`. */
export function tileUV(frame: SheetFrame, flags: number, out: ArrayLike<number>, at: number, inside?: [number, number] | null): void;
/** Edges that join by themselves: put() sets or empties a cell and mends its neighbours. */
export function autotile(options: { tiles?: number[]; first?: number; pick?: (mask8: number, mask4: number) => number }): { tiles: Set<number>; has(tile: number): boolean; put(map: Tilemap, layer: string | number | TileLayer, x: number, y: number, on?: boolean): unknown };
export interface TiledOptions {
  /** (tileset) → the Texture of its picture. None: a map of numbers (it answers and collides, and draws nothing). */
  pictures?: ((tileset: { name?: string; image: string; source?: string }) => Texture | null | Promise<Texture | null>) | null;
  /** Tileset files by the name the map gives them. */
  tilesets?: Record<string, string | object>;
  /** A cell's size in units (1). */
  tile?: number | [number, number];
  inset?: number;
  /** The zstd reader (`import { unzstd } from '@clarity-js/gl'`), for a map whose tiles are packed with it. */
  unzstd?: (data: Uint8Array, options?: { size?: number }) => Uint8Array;
}
/** A map from the Tiled editor (.tmj/.json as an object or text, or the text of a .tmx) → a tilemap. */
export function parseTiled(data: string | object, options?: TiledOptions): Promise<Tilemap>;
/** Fetch a Tiled map, its tileset files and their pictures. */
export function loadTiled(url: string, options?: { tile?: number | [number, number]; filter?: 'nearest' | 'linear'; inset?: number; unzstd?: TiledOptions['unzstd']; fetch?: typeof fetch }): Promise<Tilemap>;
export type TilemapPointerEvent = ScenePointerEvent & { cell: number[]; tile: number; id: number; layer: string | null };
export interface TilemapProps extends Omit<NodeProps, FlatHandlerNames> {
  map: Tilemap;
  /** Tiles are cut out and solid: they hide by depth what is behind them. */
  alphaTest?: number;
  tone?: boolean;
  /** What must stay in sight (its foot, in the map's own space): what stands in front of it is opened round it. */
  reveal?: MaybeReactive<Followed>;
  revealRadius?: MaybeReactive<number>; revealSoft?: MaybeReactive<number>;
  onClick?: (e: TilemapPointerEvent) => void; onDblclick?: (e: TilemapPointerEvent) => void; onContextmenu?: (e: TilemapPointerEvent) => void;
  onPointerDown?: (e: TilemapPointerEvent) => void; onPointerUp?: (e: TilemapPointerEvent) => void; onPointerMove?: (e: TilemapPointerEvent) => void;
  onPointerOver?: (e: TilemapPointerEvent) => void; onPointerOut?: (e: TilemapPointerEvent) => void;
}
/** `<Tilemap map={ map } />` inside a `<Scene>`. */
export function Tilemap(props: TilemapProps): HTMLElement;

/** What a 2D camera follows: { x, y }, [x, y], a Node, or a function that says. */
export type Followed = { x: number; y: number } | ArrayLike<number> | Node | (() => { x: number; y: number } | ArrayLike<number> | Node | null) | null;
export interface Camera2DOptions {
  /** How many units the picture is high (10). */
  height?: number | null;
  /** Pixels of the art to a unit, and how many pixels of the screen each takes. */
  ppu?: number | null; zoom?: number;
  /** The zoom is a whole number and the camera stands on whole pixels of the screen. */
  pixelPerfect?: boolean;
  position?: [number, number];
  follow?: Followed;
  deadzone?: [number, number] | null;
  /** Seconds to catch up. */
  smooth?: number;
  bounds?: { min: [number, number]; max: [number, number] } | Tilemap | null;
  distance?: number; near?: number; far?: number;
}
export interface Camera2DControls {
  position: [number, number]; zoom: number; readonly height: number; readonly moving: boolean;
  set(options: Camera2DOptions): Camera2DControls;
  jump(x: number, y: number): Camera2DControls;
  moveTo(x: number, y: number): Camera2DControls;
  shake(amount?: number, seconds?: number): Camera2DControls;
  /** → whether the picture changed */
  update(dt?: number): boolean;
  toWorld(clientX: number, clientY: number, out?: number[]): number[];
  toScreen(x: number, y: number, out?: number[]): number[];
  view(): { min: [number, number]; max: [number, number] };
  dispose(): void;
}
/** Make a camera a flat one that looks down z, and keep it so: cam.update(dt) before each picture. */
export function camera2d(camera: Camera, canvas: HTMLCanvasElement, options?: Camera2DOptions): Camera2DControls;
export interface Camera2DProps {
  height?: MaybeReactive<number | null>; ppu?: MaybeReactive<number | null>; zoom?: MaybeReactive<number>; pixelPerfect?: MaybeReactive<boolean>;
  position?: MaybeReactive<[number, number]>; follow?: MaybeReactive<Followed>; deadzone?: MaybeReactive<[number, number] | null>; smooth?: MaybeReactive<number>;
  bounds?: MaybeReactive<Camera2DOptions['bounds']>; distance?: number; near?: number; far?: number;
  ref?: ((controls: Camera2DControls) => void) | { current: Camera2DControls | null };
}
/** `<Camera2D height follow bounds />`, `<Camera2D ppu zoom pixelPerfect />` inside a `<Scene>`. */
export function Camera2D(props?: Camera2DProps): HTMLElement;
export interface BackdropOptions {
  map?: Texture | null;
  /** How much of the camera's movement it shows: 0 stays with the camera, 1 is part of the world. */
  factor?: number | [number, number];
  repeat?: 'x' | 'y' | 'both' | boolean;
  /** Its height in units (none: the picture's height), or [w, h]. */
  size?: number | [number, number] | null;
  /** Units a second it drifts by itself. */
  scroll?: [number, number] | null;
  color?: Colour; opacity?: number; tone?: boolean;
}
/** A picture that fills the view and slides by the camera's place, by hand: update(camera, dt) before each picture. */
export function createBackdrop(lights: Lights, options?: BackdropOptions): { node: Node; material: Material; set(changes?: BackdropOptions): unknown; update(camera: Camera, dt?: number): boolean; dispose(): void };
export type ParallaxProps = NodeProps & { [K in keyof BackdropOptions]?: MaybeReactive<BackdropOptions[K]> } & { children?: unknown };
/** `<Parallax map factor repeat />`: a backdrop; `<Parallax factor>…</Parallax>`: children that lag behind the camera. */
export function Parallax(props?: ParallaxProps): HTMLElement;

/** A plane that cuts: [x, y, z, d] keeps where x·px + y·py + z·pz + d ≥ 0; or the plane through `point`, keeping the side `normal` points to. */
export type ClipPlane = [number, number, number, number] | number[] | { normal: ArrayLike<number>; point: ArrayLike<number> };
/**
 * Cuts a material open along planes (in the world's space): what is on the wrong side of any is not drawn.
 * Works on the package's surfaces and on shaders that pass `vW`. `material.clip(planes)` moves them later.
 */
export function clip<M extends Material>(material: M, planes?: ClipPlane[]): M & { clip(planes: ClipPlane[]): M };
/** Which level of detail a thing `distance` away is drawn at; `current` and `slack` keep it from flickering at a boundary. */
export function levelOf(distance: number, distances: ArrayLike<number>, current?: number, slack?: number): number;
export interface LODProps extends NodeProps {
  /** Where each level ends, nearest first. With as many distances as children, nothing is drawn beyond the last. */
  distances?: MaybeReactive<number[]>;
  slack?: MaybeReactive<number>;
  onChange?: (level: number) => void;
  children?: unknown;
}
/** `<LOD distances={ [12, 40] }>` draws one of its children, the finest first, by how far the eye is. */
export function LOD(props?: LODProps): HTMLElement;

// ── copies that cannot be seen are not drawn ─────────────────────────────────

/** The picture of depth cullCopies() reads what is hidden from. WebGPU; with WebGL2 it does nothing and `ready` stays false. */
export interface Occluders {
  readonly ready: boolean;
  /** Draw what hides things as `camera` sees it, once before each picture. only: just these nodes, instead of every solid mesh under root. */
  draw(root: Node, camera: Camera, only?: Node[] | null): void;
  dispose(): void;
}
export function occluders(renderer: Renderer, options?: { /** How wide the picture of depth is (256). */ size?: number }): Occluders;
export interface CopyCulling {
  /** The node drawn in the node's place: its geometry is the copies that can be seen. */
  twin: Node;
  /** Before each picture. hides: what occluders() gave, after its draw(); left out, only what is outside the picture is left out. */
  update(camera: Camera, hides?: Occluders | null): void;
  /** How many copies there are, and how many the last picture drew (read back from the GPU). */
  count(): number;
  drawn(): Promise<number>;
  /** Puts the node back as it was. */
  dispose(): void;
}
/**
 * Draws only the copies of a mesh that can be seen: those in the picture and, with WebGPU and occluders(),
 * not behind something else. With WebGPU a compute pass decides and the draw takes its count from the GPU.
 * node: one whose geometry has `instanceMatrix` (16 numbers a copy) and `instances`.
 */
export function cullCopies(renderer: Renderer, node: Node, options?: { bias?: number; bounds?: { center: ArrayLike<number>; radius: number } | null }): CopyCulling;
export interface CullingProps {
  /** false: leave out only what is outside the picture. */
  occlusion?: MaybeReactive<boolean>;
  /** How wide the picture of depth is (256). */
  size?: MaybeReactive<number>;
  /** Which meshes hide things (all solid ones that are not drawn in copies, if left out). */
  only?: (node: Node) => boolean;
  ref?: ((handle: { drawn(): Promise<number>; count(): number }) => void) | { current: unknown };
}
/** `<Culling />` inside a `<Scene>`: every mesh drawn in copies draws only the copies that can be seen. */
export function Culling(props?: CullingProps): HTMLElement;

// ── virtual geometry ─────────────────────────────────────────────────────────

/** How many numbers a cluster takes in ClusterData.clusters. */
export const CLUSTER: number;
/** A mesh cut into clusters, with coarser clusters to stand in for them: plain data, to keep or to send. */
export interface ClusterData {
  position: Float32Array; normal: Float32Array; color: Float32Array | null;
  /** The triangles of every cluster of every level, one after another. */
  indices: Uint32Array;
  /** CLUSTER numbers a cluster: read them through cutOf(). */
  clusters: Float32Array;
  count: number;
  /** Finest first. */
  levels: { clusters: number; triangles: number }[];
  /** The triangles of the mesh as it came. */
  triangles: number;
}
/**
 * Cuts a mesh into clusters of up to `size` (128) triangles and makes the coarser levels. source: a list
 * of triangles, a Geometry, or { position, index, normal, color }. Corners at one place are made one.
 */
export function buildClusters(source: ArrayLike<number> | Geometry | { position: ArrayLike<number>; index?: ArrayLike<number> | null; normal?: ArrayLike<number> | null; color?: ArrayLike<number> | null }, options?: { size?: number }): ClusterData;
/**
 * Which clusters are drawn for an eye at `eye` (in the mesh's own space) when `pixels` of error are allowed:
 * always one whole surface. scale: pixels a length of 1 takes at a distance of 1. With visit, null is returned.
 */
export function cutOf(data: ClusterData, eye: ArrayLike<number>, options?: { pixels?: number; scale?: number; near?: number; flat?: boolean; visit?: ((cluster: number) => void) | null }): number[] | null;
export interface Virtual {
  node: Node;
  /** The pixels of difference allowed (1): set it whenever you like. */
  error: number;
  readonly triangles: number; readonly clusters: number;
  /** Before each picture. */
  update(camera: Camera): void;
  /** What the last picture drew. */
  drawn(): Promise<{ triangles: number }>;
  dispose(): void;
}
/** Virtual geometry by hand: what buildClusters() made, drawn with as many triangles as the picture needs. WebGPU: chosen in a compute pass. */
export function createVirtual(renderer: Renderer, data: ClusterData, material: Material, options?: { error?: number }): Virtual;
/** What a mesh that comes piece by piece (loadClusters()) says of itself. */
export interface ClusterStream {
  /** How many pages the file has, how many have come, how many bytes of how many. */
  pages: number; readonly loaded: number; readonly bytes: number; total: number;
  /** True when nothing is on its way. */
  readonly idle: boolean;
  /** Fetch all that is left, whatever the eye needs. */
  whole(): Promise<any>;
  /** Ask for the pages this eye needs (createVirtual() does, before each picture). */
  ask(eye: number[], how?: { pixels?: number; scale?: number; near?: number; flat?: boolean }): void;
}
/** A mesh made by buildClusters() → the bytes of a file loadClusters() reads piece by piece, the coarsest first. page: about how large a piece is (48 KB). */
export function packClusters(data: ClusterData, options?: { page?: number }): Uint8Array;
/**
 * A mesh packed by packClusters(), for <VirtualMesh data> and createVirtual(): the coarsest of it now, the rest fetched by
 * byte range as the eye needs it; the surface is whole at every moment. source: a URL, or the file's bytes.
 */
export function loadClusters(source: string | ArrayBuffer | ArrayBufferView, options?: { fetch?: typeof fetch; parallel?: number; onPage?: (info: { page: number; pages: number; bytes: number; total: number }) => void }): Promise<ClusterData & { stream: ClusterStream }>;
export interface VirtualMeshProps extends NodeProps {
  data: MaybeReactive<ClusterData | null>;
  error?: MaybeReactive<number>;
  material?: (lights: Lights, params: Record<string, unknown>) => Material;
  params?: MaybeReactive<Record<string, unknown>>;
  color?: MaybeReactive<Colour>; roughness?: MaybeReactive<number>; metalness?: MaybeReactive<number>;
  emissive?: MaybeReactive<Colour>; emissiveIntensity?: MaybeReactive<number>; opacity?: MaybeReactive<number>; side?: 'front' | 'back' | 'double';
  onCreated?: (virtual: Virtual) => void;
}
/** `<VirtualMesh data={ buildClusters(mesh) } error={ 1 } />` inside a `<Scene>`. */
export function VirtualMesh(props: VirtualMeshProps): HTMLElement;

// ── a scene without eyes, and without a mouse ───────────────────────────────────────────

export interface Accessibility {
  /** The layer the elements are in (laid over the canvas). */
  layer: HTMLElement;
  /** Put every element where its mesh is now. The scene calls this after each picture. */
  place(): void;
  announce(text: string | null, urgent?: boolean): void;
  /** The element laid over a node: `api.a11y.element(node)?.focus()`. */
  element(node: Node): HTMLElement | null;
  stop(): void;
}
/** For <Scene a11y={ accessible }>: every node with a `label` gets a real element over the place where it is drawn. */
export function accessible(context: { canvas: HTMLCanvasElement; el: HTMLElement; camera: Camera; scene: Node }): Accessibility;
export interface ViewThing {
  name: string | null; label: string | null;
  /** 'mesh', 'group', 'text', 'particles', 'model', 'voxels' … */
  kind: string;
  /** The words of a <Text>. */
  text?: string;
  /** Its middle, in the world. */
  position: [number, number, number];
  distance: number;
  inView: boolean;
  clickable: boolean;
  color?: string;
  /** The named thing it is part of. */
  in?: string | null;
  /** 0 … 1 from the top left; size: its share of the view's height. */
  screen?: { x: number; y: number; size: number };
  where?: 'upper left' | 'top' | 'upper right' | 'left' | 'centre' | 'right' | 'lower left' | 'bottom' | 'lower right';
  /** What stands in front of it. */
  behind?: string;
}
export interface ViewDescription { size: [number, number]; camera: { position: number[]; forward: number[]; fov: number }; things: ViewThing[]; /** The same, as lines to read. */ text: string }
/** What is in the picture, in words and numbers: for an agent that cannot see it. `target`: a <Scene>'s element or its api. */
export function describeView(target: SceneApi | HTMLElement, options?: { limit?: number; all?: boolean; occlusion?: boolean }): ViewDescription;

// ── a scene in a headset (WebXR) ──────────────────────────────────────────────
export type XRMode = 'immersive-vr' | 'immersive-ar';
export type XRHandedness = 'left' | 'right' | 'none';
/** A hand or a controller: two nodes of the scene that follow it, and what it points at. */
export interface XRControllerState {
  hand: XRHandedness;
  /** A signal: true while the headset knows of it. */
  connected: { get(): boolean; peek(): boolean };
  /** Where the hand holds it. */
  grip: Node;
  /** Where it points from; it points along the node's -z. */
  ray: Node;
  /** What it points at now. */
  hit: Hit | null;
  /** The browser's XRInputSource (its gamepad has the buttons and sticks). */
  source: any | null;
  /** A signal: true while the headset sees the hand itself and knows its joints. */
  tracked: { get(): boolean; peek(): boolean };
  /** 25 matrices (16 numbers each), one for each name in JOINTS, in the player's space (under `origin`). */
  joints: Float32Array;
  /** How thick the hand is at each joint, metres. */
  radii: Float32Array;
  /** A Node that rides on one joint: hang things on it. Not drawn while the hand is not tracked. */
  joint(name: XRJoint): Node;
  /** How nearly the thumb and the first finger meet: 0 (apart) … 1 (touching). */
  pinch: number;
  /** A signal: true while they meet. */
  pinching: { get(): boolean; peek(): boolean };
  /** How nearly the hand is a fist: 0 (open) … 1 (the middle and ring fingers curled in). */
  fist: number;
  /** A signal: true while a controller's grip button is squeezed. */
  squeezing: { get(): boolean; peek(): boolean };
  /** A signal: true while the hand holds: a pinch, a fist, or a controller's squeeze. Worked out while something asks (<XRGrab>, xr.holds()). */
  holding: { get(): boolean; peek(): boolean };
  /** Where the hand holds, in the world (a matrix): between the thumb and the first finger in a pinch, in the palm of a fist, where a controller is gripped; turned as the hand is. */
  hold: Float32Array;
}
export type XRJoint = 'wrist' | 'thumb-metacarpal' | 'thumb-phalanx-proximal' | 'thumb-phalanx-distal' | 'thumb-tip'
  | `${'index' | 'middle' | 'ring' | 'pinky'}-finger-${'metacarpal' | 'phalanx-proximal' | 'phalanx-intermediate' | 'phalanx-distal' | 'tip'}`;
/** The 25 joints of a hand, in WebXR's order: the wrist, the thumb (4), then each finger (5) from the palm to the tip. */
export const JOINTS: XRJoint[];
/** A place held in the room. */
export interface XRAnchored {
  /** Stays where the surface was found, as the headset learns the room better: put what you place under it. */
  node: Node;
  /** True where the device has anchors; false: the place is kept as it was known when asked. */
  anchored: boolean;
  remove(): void;
}
/** A surface being looked for (AR). */
export interface XRHitTestHandle {
  /** Sits on the surface found, its y pointing out of it; not drawn while nothing is found. */
  node: Node;
  /** A signal: true while a surface is found. */
  found: { get(): boolean; peek(): boolean };
  /** Where it is, in the player's space. */
  matrix: Float32Array;
  onChange(fn: (found: boolean) => void): void;
  /** Hold the place found now. */
  anchor(): Promise<XRAnchored>;
  stop(): void;
}
export interface Immersive {
  /** The floor under the player, in the world: a node of the scene. Move it and the player moves; scale it and the player grows. */
  origin: Node;
  /** A signal: true while the scene is in the headset. */
  presenting: { get(): boolean; peek(): boolean };
  /** The browser's XRSession while in the headset. */
  readonly session: any | null;
  readonly mode: XRMode | null;
  /** How the headset puts the scene over the world: 'opaque' (it does not), 'alpha-blend' (a camera's picture behind it), 'additive' (glass). */
  readonly blend: 'opaque' | 'alpha-blend' | 'additive' | null;
  controller(hand?: XRHandedness): XRControllerState | null;
  /** Ask the device for this as well when the scene goes in ('hand-tracking', 'hit-test', 'anchors' …). <XRHand> and <XRHitTest> ask for theirs themselves. init: what the feature needs said with the session ({ depthSensing: { … } }). */
  want(feature: string, init?: Record<string, unknown> | null): Immersive;
  /** The scene this headset draws, the renderer that draws it, and the camera that is each eye in turn. */
  readonly scene: Node; readonly renderer: Renderer; readonly camera: Camera;
  /** While a frame of the headset runs: its eyes (the browser's XRViews), the one being drawn now, the space the player's origin is, and the headset's clock in milliseconds. */
  readonly views: any[]; readonly view: any | null; readonly space: any | null; readonly time: number;
  /** Something wants to know where the hands hold: `holding` and `hold` are worked out each frame from now on. Returns its undoing. */
  holds(): () => void;
  /** Hear every frame of the headset, before the scene is drawn: fn(frame, space). Returns its undoing. */
  onFrame(fn: (frame: any, space: any) => void): () => void;
  /** AR: the surface the viewer, a hand, or a finger on a phone's screen points at. */
  hitTest(options?: { from?: 'viewer' | 'left' | 'right' | 'screen' }): XRHitTestHandle;
  /** Hear every press (a trigger, a pinch, a tap). Returns its undoing. */
  onSelect(fn: (event: any, controller: XRControllerState) => void): () => void;
  /** Whether this browser and device can. */
  supported(mode?: XRMode): Promise<boolean>;
  /**
   * Go in: call it from a click. features: what else to ask the device for ('hand-tracking', 'hit-test', …).
   * scale: how sharp the headset's picture is, as a share of its own resolution (1). space: 'local-floor' (the default) or 'local'.
   */
  enter(mode?: XRMode, options?: { features?: string[]; scale?: number; space?: string }): Promise<any>;
  /** Come out. The headset's own button does it too. */
  exit(): Promise<void>;
  /** Say where the player stands (and which way, radians about y) instead of under the scene's camera. */
  place(position: Vec3, turn?: number): Immersive;
  dispose(): void;
}
/** Give it to a scene, <Scene xr={ immersive }>, and the scene can go into a headset: VR, or AR with the room behind it. */
export function immersive(context: { api: SceneApi; canvas: HTMLCanvasElement; camera: Camera; scene: Node; renderer: Renderer; lights?: Lights | null; resize?: (() => void) | null; background?: () => number[] }): Immersive;
export interface XRHandProps extends NodeProps {
  /** Which hand: 'left' or 'right' (the default). */
  hand?: 'left' | 'right';
  /** The joint its children ride on. None: they sit in the player's space. */
  joint?: XRJoint;
  /** false: the hand is not drawn. */
  show?: boolean;
  color?: string | number;
  /** The thumb and the first finger meet. */
  onPinch?: (e: { hand: XRHandedness; controller: XRControllerState }) => void;
  /** And part. */
  onRelease?: (e: { hand: XRHandedness; controller: XRControllerState }) => void;
  children?: any;
}
/**
 * A hand the headset sees itself, with no controller in it: drawn joint by joint, with a node on
 * any joint for what it carries, and a pinch. The scene asks for hand tracking when it goes in.
 */
export function XRHand(props?: XRHandProps): HTMLElement;
export interface XRSurfaceEvent {
  position: Vec3; quaternion: number[]; matrix: Float32Array;
  controller: XRControllerState; nativeEvent: any;
  /** Hold this place as the headset learns the room. */
  anchor(): Promise<XRAnchored>;
}
export interface XRHitTestProps extends NodeProps {
  /** 'viewer' (the middle of the view, the default), 'left' or 'right' (where that hand points), 'screen' (a finger on a phone's screen). */
  from?: 'viewer' | 'left' | 'right' | 'screen';
  /** The ring's colour, when it has no children of its own. */
  color?: string | number;
  /** A press (a trigger, a pinch, a tap) while a surface is found. */
  onSelect?: (e: XRSurfaceEvent) => void;
  onFound?: () => void;
  onLost?: () => void;
  children?: any;
}
/** AR: finds the floor, a table or a wall where something points and puts its children (or a ring) on it. */
export function XRHitTest(props?: XRHitTestProps): HTMLElement;
/** A part of the room a headset knows: a plane (a floor, a wall, a table top) or a mesh (the shape of a thing). */
export interface XRRoomPart {
  kind: 'plane' | 'mesh';
  /** The headset's name for it ('floor', 'wall', 'ceiling', 'table', …), or ''. */
  label: string;
  /** 'horizontal' or 'vertical' (planes), or ''. */
  orientation: string;
  /** Stays where the real thing is, under the player's origin. */
  node: Node;
  geometry: Geometry | null;
  /** The headset's own object (an XRPlane or an XRMesh). */
  source: any;
}
export interface XRRoomOptions {
  planes?: boolean; meshes?: boolean;
  /** Each part is drawn as depth alone, first: what is behind the real thing is not seen. */
  hides?: boolean;
  /** A material to draw the parts with instead (to show the room). */
  material?: Material | null;
  /** A set of lights to be given the light the device estimates in the room. */
  lights?: Lights | null;
  onAdd?: ((part: XRRoomPart) => void) | null; onChange?: ((part: XRRoomPart) => void) | null; onRemove?: ((part: XRRoomPart) => void) | null;
  onLight?: ((estimate: { direction: number[]; color: number[]; intensity: number; ambient: { sky: number[]; ground: number[] } }) => void) | null;
}
/**
 * The room the headset knows (WebXR plane and mesh detection), kept up to date while the scene is in it: nodes under
 * the player's origin that stay where the real things are. Written from the WebXR modules and tried against a headset
 * made up for the tests; not yet tried in a real one.
 */
export function xrRoom(xr: any, options?: XRRoomOptions): { node: Node; parts: Map<any, XRRoomPart>; find(label: string): XRRoomPart[]; stop(): void };
/** What a session is asked for so that it measures depth: `{ depthSensing: { usagePreference, dataFormatPreference } }`. gpuToo (true): the picture may stay on the GPU (a WebGL2 scene). */
export function depthSensing(gpuToo?: boolean): { depthSensing: { usagePreference: string[]; dataFormatPreference: string[] } };
export interface XRDepthHandle {
  /** The triangle that writes the depth (null once stopped). */
  readonly node: Node | null;
  /** A signal: true while the headset hands depth over. */
  active: { get(): boolean; peek(): boolean };
  /** 'cpu-optimized' (the page may read it) or 'gpu-optimized' (it stays on the GPU), and how its numbers are kept. */
  readonly usage: string | null; readonly format: string | null;
  readonly width: number; readonly height: number;
  /** How strongly the depth is drawn over the view (0 … 1): to see what the headset sees. */
  show: number;
  /** How far the real world is at a point of an eye's view (0 … 1 from its top left corner), in metres; null where the page cannot read it. */
  metres(x: number, y: number, eye?: number): number | null;
  stop(): void;
}
/**
 * Depth sensing for a scene in a headset (`xr`: the scene's api.xr): what the headset measures of the real world is
 * written as depth before the scene is drawn, so what walks into the room hides what is behind it. Call it before
 * the scene goes in. hides (true); show (0): how strongly the depth is drawn over the view.
 */
export function xrDepth(xr: Immersive, options?: { hides?: boolean; show?: number }): XRDepthHandle;
/** `<XRDepth />` inside a `<Scene xr={ immersive }>`: in AR, a hand, a person, a chair that was moved hide what is behind them. `show`: draw the depth as well. ref: the handle. */
export function XRDepth(props?: { hides?: MaybeReactive<boolean>; show?: MaybeReactive<boolean | number>; ref?: ((depth: XRDepthHandle) => void) | { current: XRDepthHandle | null } | { set(v: XRDepthHandle): void } }): HTMLElement;

/** The nearest point of a mesh. */
export interface ClosestHit { node: Node; point: Vec3; normal: Vec3; distance: number; triangle: number; instance?: number }
/** The point of a mesh under `root` nearest `point` (in the world), within `reach` of it, or null. skip(node): true leaves a node and all under it out. */
export function closest(root: Node, point: Vec3, options?: { reach?: number; layers?: number; skip?: ((node: Node) => boolean) | null }): ClosestHit | null;
/** What a mesh hears from a fingertip: onPoke, onPokeMove, onPokeEnd. depth: how far the tip is in, 0 … 1 of its thickness. */
export interface PokeEvent { type: 'poke' | 'pokemove' | 'pokeend' | 'click'; object: Node; target: Node; point: Vec3; normal: Vec3; distance: number; depth: number; triangle: number; instance?: number; hand: XRHandedness; controller: XRControllerState; stopPropagation(): void }
/** Fingertips that touch, for a scene in a headset: meshes hear `poke`, `pokemove`, `pokeend`, and a poke is a click as well. */
export function xrTouch(xr: Immersive, options?: { hands?: XRHandedness[]; finger?: XRJoint; radius?: number | null; click?: boolean; root?: Node | null }): { touching(hand?: XRHandedness): Node | null; stop(): void };
export interface GrabEvent { object: Node; hand: XRHandedness; controller: XRControllerState; point?: Vec3; /** onDrop: how fast it was going, in world units a second. */ velocity?: Vec3 }
/** A thing a hand can take hold of (a pinch, a fist, a controller's squeeze): `node` follows the hand that closes within `reach` of it. */
export function xrGrab(xr: Immersive, node: Node, options?: { reach?: number; hands?: XRHandedness[]; onGrab?: ((e: GrabEvent) => void) | null; onMove?: ((e: GrabEvent) => void) | null; onDrop?: ((e: GrabEvent) => void) | null }): { held: { get(): XRHandedness | null; peek(): XRHandedness | null }; release(): void; stop(): void };
/** `<XRTouch />` inside a `<Scene xr={ immersive }>`: fingertips touch; a mesh hears onPoke, onPokeMove, onPokeEnd, and on:click. */
export function XRTouch(props?: { hand?: MaybeReactive<XRHandedness | 'both'>; finger?: MaybeReactive<XRJoint>; radius?: MaybeReactive<number>; click?: MaybeReactive<boolean> }): HTMLElement;
/** `<XRGrab onGrab onDrop> … </XRGrab>` inside a `<Scene xr={ immersive }>`: its children are a thing a hand can take hold of and carry. */
export function XRGrab(props?: NodeProps & { hand?: MaybeReactive<XRHandedness | 'both'>; reach?: MaybeReactive<number>; onGrab?: (e: GrabEvent) => void; onMove?: (e: GrabEvent) => void; onDrop?: (e: GrabEvent) => void; children?: unknown }): HTMLElement;
/** `<XRRoom hides />` inside a `<Scene xr={ immersive }>`: the real floor, walls and furniture hide what is behind them; `show="#44ccff"` draws them instead; `light` lets the scene's lights follow the room's. */
export function XRRoom(props?: { hides?: MaybeReactive<boolean>; show?: MaybeReactive<Colour | boolean>; opacity?: MaybeReactive<number>; planes?: MaybeReactive<boolean>; meshes?: MaybeReactive<boolean>; light?: MaybeReactive<boolean>; onAdd?: (part: XRRoomPart) => void; onChange?: (part: XRRoomPart) => void; onRemove?: (part: XRRoomPart) => void }): any;
/** A plane's outline (points in its own space: y is the way out of it) → triangles that face out of it. */
export function planeGeometry(polygon: Iterable<{ x: number; y?: number; z: number }>): Geometry;
export interface XRControllerProps extends NodeProps {
  hand?: XRHandedness;
  /** 'grip': where the hand holds it (the default). 'ray': where it points from. */
  space?: 'grip' | 'ray';
  /** A thin line along where it points; a colour gives it one. */
  ray?: boolean | string;
  children?: any;
}
/** Its children follow a hand or a controller while the scene is in a headset. */
export function XRController(props?: XRControllerProps): HTMLElement;
