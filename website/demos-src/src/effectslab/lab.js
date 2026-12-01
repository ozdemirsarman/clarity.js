// The Effects Lab's wall, and where its devtools panel is.
// The wall behind the glass ball: stripes one way and rings the other, so that what the glass bends is
// easy to see. It has no texture coordinates of its own: where a point is on it says where it is in the
// pattern. Colours are given as light (the lens brings them to the screen).

export const WALL_VERT = /* glsl */`
in vec3 position;
uniform mat4 modelMatrix, viewMatrix, projectionMatrix;
uniform vec2 uSize;
out vec2 vUv;
void main() {
  vUv = position.xy / uSize + 0.5;
  gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0);
}
`;

export const WALL_FRAG = /* glsl */`
in vec2 vUv;
uniform float uTime;
uniform vec3 uInk;
out vec4 color;
void main() {
  float stripes = step(0.5, fract(vUv.x * 14.0));
  float rings = step(0.5, fract(length(vUv - 0.5) * 9.0 - uTime * 0.25));
  vec3 paper = mix(vec3(0.82, 0.78, 0.66), uInk, stripes * 0.85);
  color = vec4(mix(paper, vec3(0.05, 0.07, 0.12), rings * 0.55), 1.0);
}
`;

/** Where the devtools panel is: its 3D tab, opened once the panel is on the page. */
export function openThreeDTab(tries = 40) {
  const button = document.querySelector('[data-clarity-devtools]')?.shadowRoot?.querySelector('button[data-tab="3d"]');
  if (button) { button.click(); return; }
  if (tries > 0) requestAnimationFrame(() => openThreeDTab(tries - 1));
}

/** Wide enough for the scene and the panel side by side. */
export const roomy = () => typeof matchMedia === 'function' && matchMedia('(min-width: 980px)').matches;
