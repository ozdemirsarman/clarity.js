// @clarity-js/gl — Clarity's own 3D renderer. WebGL2, no dependencies.
//
//   import { Scene, Node, Mesh, Geometry, material, Camera } from '@clarity-js/gl'
//
// The renderer (gl.js), the math it needs (math.js), shapes to start from (shapes.js),
// the pieces a lens is made of (fx.js), and <Scene>, which puts them on Clarity's frame clock.

export { createRenderer, Geometry, Texture, material, Node, Mesh, Camera } from './gl.js';
export { vec3, quat, mat4 } from './math.js';
export { box, cylinder, cone, sphere, torus, lathe, plane, ground, normals, translate, scale, rotateX, rotateY, rotateZ } from './shapes.js';
export { createPass, createBloom, createFeedback, createAutoScale, noise3D, GLSL } from './fx.js';
export { Scene } from './Scene.js';
