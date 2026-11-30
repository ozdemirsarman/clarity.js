// The same wall with one mistake in it, on line 10: `stripe` was never declared.
// (tests/gpu-check holds the check to this file and this line.)
in vec2 vUv;
uniform float uTime;
uniform vec3 uInk;
out vec4 color;
void main() {
  float stripes = step(0.5, fract(vUv.x * 14.0));
  vec3 paper = mix(vec3(0.82, 0.78, 0.66), uInk, stripe * 0.85);
  color = vec4(paper, 1.0);
}
