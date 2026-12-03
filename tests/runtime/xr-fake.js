/**
 * A headset that is not there: enough of WebXR for a scene to go in, be drawn for two eyes, and
 * hear a controller. Used by the unit tests (a fake WebGL context) and, as a string, by the
 * browser tests (a real one), so it is plain script with no imports: `installFakeXR(globalThis)`.
 *
 *   const xr = installFakeXR(globalThis, { width: 200, height: 100, makeFramebuffer })
 *   xr.head = { position: [0, 1.6, 0], yaw: 0 }      where the head is, in the reference space
 *   xr.hands = [{ handedness: 'right', position: [0.2, 1.4, -0.3], yaw: 0, pitch: 0 }]
 *   xr.frame(time)        the headset's next frame: runs what the session was asked to run
 *   xr.press('right')     selectstart, select, selectend
 *   a hand the headset sees itself: { handedness, position, joints: 25 × [x, y, z], radius } (xr.JOINTS has the names)
 *   xr.fill = false       the frame has no fillPoses(): joints are asked for one by one
 *   xr.surface = { position, yaw, pitch }    what a hit test finds (null: nothing); xr.touch: the same for a finger on a screen
 *   xr.made               the anchors that were made; move one with `anchorSpace.anchor.position`
 *   gpu: { layout: 'array' | 'wide', format }   the browser also has the WebXR/WebGPU binding: a texture with a
 *                         layer for each eye, or one wide texture with an eye in each half (xr.layer.texture)
 *   xr.squeeze('right', true)   a controller's grip button goes down (false: up)
 *   xr.depth = { usage: 'cpu-optimized' | 'gpu-optimized', format: 'luminance-alpha' | 'unsigned-short' | 'float32',
 *                width, height, metres(eye, column, row), raw: 0.001, own: { near, far }, texture(eye, gl) }
 *                         what the headset measures of the room, given when the session was asked for depth
 *                         sensing: metres() is how far each pixel is (rows from the top); `own` makes the GPU's
 *                         picture a depth buffer with that near and far; texture() makes the GPU's picture
 *                         (a WebGLTexture) for the browser tests; xr.depthAsked counts the pictures handed over
 *   xr.session            the session, once one was asked for
 */
export function installFakeXR(g, { width = 200, height = 100, modes = ['immersive-vr'], ipd = 0.064, makeFramebuffer = () => ({ fake: 'framebuffer' }), blend = 'opaque', gpu = null } = {}) {
  const PARTS = ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
  const JOINTS = ['wrist', ...PARTS.filter((p) => p !== 'phalanx-intermediate').map((p) => 'thumb-' + p), ...['index', 'middle', 'ring', 'pinky'].flatMap((n) => PARTS.map((p) => n + '-finger-' + p))];
  const rigid = (position, yaw = 0, pitch = 0) => {
    const cy = Math.cos(yaw / 2), sy = Math.sin(yaw / 2), cp = Math.cos(pitch / 2), sp = Math.sin(pitch / 2);
    const q = { x: cy * sp, y: sy * cp, z: -sy * sp, w: cy * cp };                       // yaw about y, then pitch about x
    const x = q.x, y = q.y, z = q.z, w = q.w;
    const m = new Float32Array([1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w), 0, 2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w), 0, 2 * (x * z + y * w), 2 * (y * z - x * w), 1 - 2 * (x * x + y * y), 0, position[0], position[1], position[2], 1]);
    return { position: { x: position[0], y: position[1], z: position[2], w: 1 }, orientation: q, matrix: m };
  };
  const perspective = (fov, aspect, near, far) => { const f = 1 / Math.tan(fov / 2), nf = 1 / (near - far); return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]); };
  const xr = {
    head: { position: [0, 1.6, 0], yaw: 0, pitch: 0 }, hands: [], session: null, asked: null, ended: 0, tracking: true,
    JOINTS, fill: true, surface: null, touch: null, made: [], sources: [], anchors: true,
    // the room: planes { planeSpace: { anchor: { position, yaw } }, polygon, orientation, lastChangedTime, semanticLabel }, meshes { meshSpace, vertices, indices, … }; and the light estimated in it
    planes: null, meshes: null, light: null, probes: 0,
    depth: null, depthAsked: 0,
    frame(time) {
      const s = xr.session; if (!s) return 0;
      const run = s._queue.splice(0), near = s.renderState.depthNear ?? 0.1, far = s.renderState.depthFar ?? 1000;
      const h = xr.head, right = [Math.cos(h.yaw) * ipd / 2, 0, -Math.sin(h.yaw) * ipd / 2];
      const eye = (name, k) => ({ eye: name, projectionMatrix: perspective(Math.PI / 2, (width / 2) / height, near, far), transform: rigid([h.position[0] + right[0] * k, h.position[1], h.position[2] + right[2] * k], h.yaw, h.pitch) });
      const f = {
        session: s,
        getViewerPose: () => (xr.tracking ? { transform: rigid(h.position, h.yaw, h.pitch), views: [eye('left', -1), eye('right', 1)] } : null),
        getPose: (space) => (space && space.hand ? { transform: rigid(space.hand.position, space.hand.yaw || 0, space.hand.pitch || 0) } : space && space.anchor ? { transform: rigid(space.anchor.position, space.anchor.yaw || 0, space.anchor.pitch || 0) } : null),
        getJointPose: (space) => { const at = space && space.of.joints && space.of.joints[space.index]; return at ? { transform: rigid(at, at[3] || 0), radius: space.of.radius ?? 0.01 } : null; },
        getHitTestResults: (src) => (xr.surface && !src.cancelled ? [found(xr.surface)] : []),
        getHitTestResultsForTransientInput: (src) => (xr.touch && !src.cancelled ? [{ inputSource: {}, results: [found(xr.touch)] }] : []),
      };
      if (xr.fill) {
        f.fillPoses = (spaces, base, out) => { for (let i = 0; i < spaces.length; i++) { const p = f.getJointPose(spaces[i]); if (!p) return false; out.set(p.transform.matrix, i * 16); } return true; };
        f.fillJointRadii = (spaces, out) => { for (let i = 0; i < spaces.length; i++) out[i] = spaces[i].of.radius ?? 0.01; return true; };
      }
      if (xr.planes) f.detectedPlanes = new Set(xr.planes);
      if (xr.meshes) f.detectedMeshes = new Set(xr.meshes);
      if (xr.light) f.getLightEstimate = (probe) => (probe && probe.fake === 'probe' ? xr.light : null);
      if (xr.depth && s.depthUsage === 'cpu-optimized') f.getDepthInformation = (view) => depthOf(view, null);
      xr.lastFrame = f;
      for (const cb of run) cb(time, f);
      return run.length;
    },
    squeeze(handedness = 'right', down = true) {
      const s = xr.session, src = s.inputSources.find((i) => i.handedness === handedness), type = down ? 'squeezestart' : 'squeezeend';
      for (const fn of [...(s._on[type] || [])]) fn({ type, inputSource: src, frame: xr.lastFrame });
    },
    press(handedness = 'right') {
      const s = xr.session, src = s.inputSources.find((i) => i.handedness === handedness);
      for (const type of ['selectstart', 'select', 'selectend']) for (const fn of [...(s._on[type] || [])]) fn({ type, inputSource: src, frame: xr.lastFrame });
    },
  };
  // what the headset measures for one eye: numbers the page can read, or a picture that stays on the GPU
  const depthOf = (view, gl) => {
    const d = xr.depth, k = view.eye === 'right' ? 1 : 0, raw = d.raw ?? 0.001, n = d.width * d.height;
    xr.depthAsked++;
    // the view's top left corner is the picture's first number: nothing to turn
    const out = { width: d.width, height: d.height, rawValueToMeters: raw, normDepthBufferFromNormView: { matrix: new Float32Array(d.uv || [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]) } };
    if (gl) {
      out.texture = d.texture(k, gl); out.textureType = d.array ? 'texture-array' : 'texture-2d'; out.imageIndex = d.array ? k : null;
      if (d.own) { out.depthNear = d.own.near; out.depthFar = d.own.far; }
      return out;
    }
    if (d.format === 'float32') { const f = new Float32Array(n); for (let i = 0; i < n; i++) f[i] = d.metres(k, i % d.width, i / d.width | 0) / raw; out.data = f.buffer; }
    else { const u = new Uint16Array(n); for (let i = 0; i < n; i++) u[i] = Math.round(d.metres(k, i % d.width, i / d.width | 0) / raw); out.data = u.buffer; }
    out.getDepthInMeters = (x, y) => d.metres(k, Math.min(d.width - 1, x * d.width | 0), Math.min(d.height - 1, y * d.height | 0));
    return out;
  };
  g.XRWebGLBinding = class { constructor(session, gl) { this.session = session; this.gl = gl; xr.glBinding = this; } getDepthInformation(view) { return xr.depth && this.session.depthUsage === 'gpu-optimized' ? depthOf(view, this.gl) : null; } };
  const found = (surface) => ({
    getPose: () => ({ transform: rigid(surface.position, surface.yaw || 0, surface.pitch || 0) }),
    createAnchor: xr.anchors ? async () => { const a = { anchorSpace: { anchor: { position: [...surface.position], yaw: surface.yaw || 0, pitch: surface.pitch || 0 } }, deleted: false, delete() { a.deleted = true; } }; xr.made.push(a); return a; } : undefined,
  });
  const source = (kind) => { const src = { ...kind, cancelled: false, cancel() { src.cancelled = true; } }; xr.sources.push(src); return src; };
  const fingersOf = (hand) => (hand.joints ? (hand._fingers ||= { size: 25, get: (name) => (hand._spaces ||= {})[name] ||= { of: hand, index: JOINTS.indexOf(name) } }) : null);
  const sources = () => xr.hands.map((hand) => (hand._source ||= { handedness: hand.handedness, targetRayMode: 'tracked-pointer', targetRaySpace: { hand }, gripSpace: hand.grip === false ? null : { hand }, gamepad: null, get hand() { return fingersOf(hand); } }));
  g.XRWebGLLayer = class { constructor(session, gl, options) { this.options = options; this.framebuffer = makeFramebuffer(gl, width, height); this.framebufferWidth = width; this.framebufferHeight = height; } getViewport(view) { return { x: view.eye === 'right' ? width / 2 : 0, y: 0, width: width / 2, height }; } };
  const system = {
    isSessionSupported: async (mode) => modes.includes(mode),
    requestSession: async (mode, options) => {
      if (!modes.includes(mode)) throw new Error('NotSupportedError');
      xr.asked = { mode, options };
      const s = xr.session = {
        mode, environmentBlendMode: blend, renderState: {}, _queue: [], _on: {},
        // depth sensing, where the page asked for it and the headset has it: the first of the page's wishes the headset knows
        ...(xr.depth && options && options.depthSensing && (options.optionalFeatures || []).includes('depth-sensing') && options.depthSensing.usagePreference.includes(xr.depth.usage) && options.depthSensing.dataFormatPreference.includes(xr.depth.format) ? { depthUsage: xr.depth.usage, depthDataFormat: xr.depth.format } : {}),
        get inputSources() { return sources(); },
        updateRenderState(state) { Object.assign(s.renderState, state); },
        requestHitTestSource: async (options) => source({ space: options.space }),
        requestHitTestSourceForTransientInput: async (options) => source({ transient: true, profile: options.profile }),
        requestLightProbe: async () => { xr.probes++; return { fake: 'probe' }; },
        requestReferenceSpace: async (kind) => { if (kind === 'local-floor' && xr.noFloor) throw new Error('NotSupportedError'); return { kind }; },
        requestAnimationFrame(cb) { s._queue.push(cb); return s._queue.length; },
        addEventListener(type, fn) { (s._on[type] ||= []).push(fn); },
        removeEventListener(type, fn) { s._on[type] = (s._on[type] || []).filter((x) => x !== fn); },
        end: async () => { if (xr.session !== s) return; xr.ended++; for (const fn of [...(s._on.end || [])]) fn({ type: 'end' }); xr.session = null; },
      };
      return s;
    },
  };
  const had = Object.getOwnPropertyDescriptor(g.navigator, 'xr');
  Object.defineProperty(g.navigator, 'xr', { value: system, configurable: true });
  if (gpu) g.XRGPUBinding = class {
    constructor(session, device) { this.session = session; this.device = device; xr.binding = this; }
    getPreferredColorFormat() { return gpu.format || 'rgba8unorm'; }
    createProjectionLayer(init) {
      const wide = gpu.layout === 'wide';
      const texture = this.device.createTexture({ size: wide ? [width, height, 1] : [width / 2, height, 2], format: init.colorFormat, usage: 0x10 | 0x04 | 0x01 });     // drawn into, read, copied out
      return (xr.layer = { init, texture, wide });
    }
    getViewSubImage(layer, view) {
      const right = view.eye === 'right', w = width / 2;
      return { colorTexture: layer.texture, viewport: { x: layer.wide && right ? w : 0, y: 0, width: w, height }, getViewDescriptor: () => (layer.wide ? {} : { dimension: '2d', baseArrayLayer: right ? 1 : 0, arrayLayerCount: 1 }) };
    }
  };
  xr.remove = () => { if (had) Object.defineProperty(g.navigator, 'xr', had); else delete g.navigator.xr; delete g.XRWebGLLayer; delete g.XRWebGLBinding; if (gpu) delete g.XRGPUBinding; };
  return xr;
}
