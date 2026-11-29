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
 *   xr.session            the session, once one was asked for
 */
export function installFakeXR(g, { width = 200, height = 100, modes = ['immersive-vr'], ipd = 0.064, makeFramebuffer = () => ({ fake: 'framebuffer' }), blend = 'opaque' } = {}) {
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
    frame(time) {
      const s = xr.session; if (!s) return 0;
      const run = s._queue.splice(0), near = s.renderState.depthNear ?? 0.1, far = s.renderState.depthFar ?? 1000;
      const h = xr.head, right = [Math.cos(h.yaw) * ipd / 2, 0, -Math.sin(h.yaw) * ipd / 2];
      const eye = (name, k) => ({ eye: name, projectionMatrix: perspective(Math.PI / 2, (width / 2) / height, near, far), transform: rigid([h.position[0] + right[0] * k, h.position[1], h.position[2] + right[2] * k], h.yaw, h.pitch) });
      const f = {
        session: s,
        getViewerPose: () => (xr.tracking ? { transform: rigid(h.position, h.yaw, h.pitch), views: [eye('left', -1), eye('right', 1)] } : null),
        getPose: (space) => (space && space.hand ? { transform: rigid(space.hand.position, space.hand.yaw || 0, space.hand.pitch || 0) } : null),
      };
      xr.lastFrame = f;
      for (const cb of run) cb(time, f);
      return run.length;
    },
    press(handedness = 'right') {
      const s = xr.session, src = s.inputSources.find((i) => i.handedness === handedness);
      for (const type of ['selectstart', 'select', 'selectend']) for (const fn of [...(s._on[type] || [])]) fn({ type, inputSource: src, frame: xr.lastFrame });
    },
  };
  const sources = () => xr.hands.map((hand) => ({ handedness: hand.handedness, targetRayMode: 'tracked-pointer', targetRaySpace: { hand }, gripSpace: hand.grip === false ? null : { hand }, gamepad: null }));
  g.XRWebGLLayer = class { constructor(session, gl, options) { this.options = options; this.framebuffer = makeFramebuffer(gl, width, height); this.framebufferWidth = width; this.framebufferHeight = height; } getViewport(view) { return { x: view.eye === 'right' ? width / 2 : 0, y: 0, width: width / 2, height }; } };
  const system = {
    isSessionSupported: async (mode) => modes.includes(mode),
    requestSession: async (mode, options) => {
      if (!modes.includes(mode)) throw new Error('NotSupportedError');
      xr.asked = { mode, options };
      const s = xr.session = {
        mode, environmentBlendMode: blend, renderState: {}, _queue: [], _on: {},
        get inputSources() { return sources(); },
        updateRenderState(state) { Object.assign(s.renderState, state); },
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
  xr.remove = () => { if (had) Object.defineProperty(g.navigator, 'xr', had); else delete g.navigator.xr; delete g.XRWebGLLayer; };
  return xr;
}
