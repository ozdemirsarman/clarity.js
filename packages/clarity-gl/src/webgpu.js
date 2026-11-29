// @clarity-js/gl/webgpu — the second way to the GPU, kept apart so a page that draws with
// WebGL2 alone does not carry it.
//
//   import { webgpu } from '@clarity-js/gl/webgpu'
//   <Scene backend={ webgpu } … />
export { webgpu, createGPURenderer } from './gpu.js';
export { translate } from './wgsl.js';
