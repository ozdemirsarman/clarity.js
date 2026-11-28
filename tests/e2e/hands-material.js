// A material of its own for the hands bench (tests/e2e/HandsBench.clarity): a flat colour that
// two uniforms mix, so the test can read from one pixel which values reached the shader.
import { material } from '@clarity-js/gl';

/** uHeat: red, 0 … 1 (set from state through <Mesh uniforms>). uSteps: green (a computed, read by the renderer itself). */
export const makeGlow = (steps) => material({
  vertex: /* glsl */`in vec3 position; uniform mat4 modelMatrix, viewMatrix, projectionMatrix; void main() { gl_Position = projectionMatrix * viewMatrix * modelMatrix * vec4(position, 1.0); }`,
  fragment: /* glsl */`uniform float uHeat; uniform float uSteps; out vec4 o; void main() { o = vec4(uHeat, uSteps, 0.0, 1.0); }`,
  uniforms: { uHeat: { value: 0 }, uSteps: steps },
  cull: 'none',
});
