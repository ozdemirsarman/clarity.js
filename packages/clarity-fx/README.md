# @clarity-js/fx

The pieces a lens is made of, for scenes built with [`@clarity-js/three`](../clarity-three):
full-screen passes, HDR render targets, bloom, feedback buffers, 3D noise and a frame-rate
guard. Plain three.js (WebGL2) underneath; no build step, no image files.

```bash
npm install @clarity-js/fx three
```

`<Scene effects={…}>` hands you the renderer, the scene and the camera and asks for
`{ render(dt), setSize(w, h), setPixelRatio?(r), dispose() }`. A lens with bloom:

```js
import { createPass, createTarget, createBloom, GLSL } from '@clarity-js/fx';

export function makeLens({ renderer, scene, camera }) {
  const bloom = createBloom({ levels: 5, threshold: 1.0 });
  const final = createPass(`
    in vec2 vUv; out vec4 o;
    uniform sampler2D tColor, tBloom;
    ${GLSL.aces} ${GLSL.srgb}
    void main() {
      vec3 c = texture(tColor, vUv).rgb + texture(tBloom, vUv).rgb * 0.6;
      o = vec4(toSRGB(aces(c)), 1.0);
    }`, { tColor: { value: null }, tBloom: { value: null } });
  let rt, w = 1, h = 1, dpr = 1;
  return {
    setPixelRatio(r) { dpr = r; },
    setSize(nw, nh) {
      w = nw; h = nh; rt?.dispose();
      rt = createTarget(Math.round(w * dpr), Math.round(h * dpr), { depth: true, samples: 4 });
      bloom.setSize(rt.width, rt.height);
      final.uniforms.tColor.value = rt.texture;
    },
    render() {
      renderer.setRenderTarget(rt); renderer.clear(); renderer.render(scene, camera);
      final.uniforms.tBloom.value = bloom.render(renderer, rt.texture);
      final.render(renderer, null);
    },
    dispose() { rt?.dispose(); bloom.dispose(); final.dispose(); },
  };
}
```

```clarity
<Scene toneMapping="none" effects={ makeLens }> … </Scene>
```

Render with `toneMapping="none"`: the scene goes into the HDR target in linear light, and
your last pass does the tone mapping and the sRGB conversion (`GLSL.aces`, `GLSL.srgb`).

## What is in the box

| | |
|---|---|
| `createPass(fragment, uniforms, { defines, blending })` | A full-screen shader pass (GLSL ES 3). The fragment gets `in vec2 vUv` and declares its own `out vec4`. `render(renderer, target)`; `null` is the screen. |
| `createTarget(w, h, { depth, samples, type, filter, wrap })` | A half-float render target. `depth: true` adds a depth texture you can sample; `samples: 4` turns on MSAA. |
| `createBloom({ levels, threshold, knee, spread })` | Mip-chain bloom: 13-tap downsample with a Karis average on the first step (thin, very bright lights do not flicker), tent upsample. `render(renderer, texture)` returns a half-resolution texture to add to the image. |
| `createFeedback(w, h, fragment, uniforms)` | A texture that feeds back into itself. Each `step(renderer)` runs your fragment with the previous state in `tPrev`. Hand `feedback.uniform` to any material: it always points at the latest state. Wakes, trails, ink, heat. |
| `noiseTexture3D(size, seed)` | Tileable 3D value noise (R8, trilinear). Sample it at two scales for drifting fog. |
| `createAutoScale({ fps, min })` | Watches the frame time; when the device cannot hold `fps`, `tick(dt)` returns true and `scale` has dropped. Re-allocate your targets at `size × scale`. It only steps down. |
| `GLSL` | Chunks to paste into a shader: `aces`, `srgb`, `ign` (dither noise for ray-march offsets), `hash`. |

## In use

The [Lightkeeper demo](https://clarity-js.com/demos/Lightkeeper.html) was first built from these:
the wakes and the glowing plankton were one `createFeedback` texture; the light in the air one
`createPass` that ray-marches the beam's cone through `noiseTexture3D` mist; `createBloom` and a
final `createPass` finished the picture. It has since moved to `@clarity-js/gl`, Clarity's own
renderer, which has the same pieces without three.js.

MIT
