// A lens of one pass for the second headset bench: the scene, with blue added everywhere, so a
// picture that came through the lens can be told from one that did not.
import { createPass } from '@clarity-js/gl';

export const told = { sizes: [], ratios: [] };

export function lens({ renderer, scene, camera }) {
  let rt = null;
  const final = createPass(/* glsl */`in vec2 vUv; out vec4 o; uniform sampler2D tColor;
void main() { vec3 c = texture(tColor, vUv).rgb; o = vec4(c.r, c.g, c.b + 0.5, 1.0); }`, { tColor: { value: null } });
  return {
    render() {
      if (!rt) return;
      renderer.setTarget(rt); renderer.clear(0, 0, 0, 1);
      renderer.render(scene, camera);
      final.uniforms.tColor.value = rt.texture;
      final.render(renderer, null);
    },
    setSize(w, h) { rt?.dispose(); rt = renderer.target(Math.max(2, Math.round(w)), Math.max(2, Math.round(h)), { depth: true }); told.sizes.push(Math.round(w) + 'x' + Math.round(h)); },
    setPixelRatio(r) { told.ratios.push(r); },
    dispose() { rt?.dispose(); },
  };
}
