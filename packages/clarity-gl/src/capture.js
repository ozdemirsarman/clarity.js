// @clarity-js/gl — the picture a scene draws, as bytes: for golden-frame tests
// (@ozsarman/clarityjs/golden compares them with a picture kept beside the tests).
//
//   clock.pause(); for (let i = 0; i < 120; i++) clock.step(1 / 60)      // a fixed moment
//   const frame = readFrame(scene)             // scene: what <Scene onCreated> hands you
//   return packFrame(frame)                    // text, to cross from the page to the test

/** The picture on the screen as bytes: { width, height, data } RGBA, top row first. With either renderer. */
export function readPixels(renderer) {
  if (renderer.pixels) return renderer.pixels();                                 // WebGPU
  const gl = renderer.gl, w = renderer.width, h = renderer.height, raw = new Uint8Array(w * h * 4), data = new Uint8Array(w * h * 4);
  renderer.setTarget(null);
  gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, raw);
  for (let y = 0; y < h; y++) data.set(raw.subarray((h - 1 - y) * w * 4, (h - y) * w * 4), y * w * 4);
  return { width: w, height: h, data };
}

/** Draw a picture now and read it back. → { width, height, data }: RGBA bytes, top row first. */
export function readFrame(scene) {
  scene.render();
  return readPixels(scene.renderer);
}

/** A frame with its bytes as base64 text: it goes through JSON, and matchGolden() takes it as it is. */
export function packFrame(frame) {
  let s = '';
  for (let i = 0; i < frame.data.length; i += 0x8000) s += String.fromCharCode.apply(null, frame.data.subarray(i, i + 0x8000));
  return { width: frame.width, height: frame.height, data: btoa(s) };
}
