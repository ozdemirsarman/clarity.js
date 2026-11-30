// @clarity-js/gl — a moving picture as a texture: a video (a file, a camera, a canvas's stream)
// that a material shows, frame by frame.
//
//   const film = videoTexture(video, { onFrame: () => scene.invalidate('video') })
//   <Mesh geometry="plane" args={ [16, 9] } map={ film } material="textured" />
//   film.dispose()                              // stop following it
//
// The texture takes the video's size once the video knows it, and is sent to the GPU again for
// every new frame the video shows (and only then: a paused video costs nothing). A scene draws
// when something asks it to: `onFrame` is where to ask.

import { Texture } from './gl.js';

/**
 * A texture that shows a <video> as it plays. Starting the video (and what it plays) is yours:
 * video.muted = true and video.play() after a click, as the browser asks.
 * options: filter ('linear'), wrap ('clamp'), onFrame(texture): a new frame is in it.
 * → a Texture (colours as written: the shader gets linear light), with dispose() that also
 * stops following the video.
 */
export function videoTexture(video, { filter = 'linear', wrap = 'clamp', onFrame = null } = {}) {
  const blank = new Uint8Array([0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255]);
  const t = new Texture({ width: 2, height: 2, data: blank, format: 'srgb8', filter, wrap });
  let alive = true, handle = 0;
  const every = typeof video.requestVideoFrameCallback === 'function';
  const frame = () => {
    if (!alive) return;
    const w = video.videoWidth, h = video.videoHeight;
    if (w && h && video.readyState >= 2) {
      if (t.width !== w || t.height !== h || t.data !== video) { own(); t.width = w; t.height = h; t.data = video; }     // the first frame, or a video that changed size: a new picture on the GPU
      t.touch(); onFrame?.(t);
    }
    arm();
  };
  // told of every frame where the browser can; otherwise looked at once a screen frame while it plays
  const arm = () => { handle = every ? video.requestVideoFrameCallback(frame) : requestAnimationFrame(() => (video.paused || video.ended ? arm() : frame())); };
  const own = t.dispose.bind(t);
  /** Whether a frame of the video is in it yet. */
  Object.defineProperty(t, 'ready', { get: () => t.data === video });
  t.dispose = () => { alive = false; if (every) video.cancelVideoFrameCallback?.(handle); else cancelAnimationFrame(handle); own(); };
  if (video.readyState >= 2) frame(); else arm();
  return t;
}
