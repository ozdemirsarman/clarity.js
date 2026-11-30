// The lab with the devtools open: what the 3D tab's own tests look at (scripts/check-devtools-3d.mjs).
// A page of its own, so that the lab itself (index.html) stays a page that names neither the devtools nor WebGPU.
//   /devtools.html          the lab, drawn with WebGL2
//   /devtools.html?gpu      drawn with WebGPU where the browser has it
//   and the lab's own: ?case=still, ?sparks …
import * as devtools from '@ozsarman/clarityjs/devtools';
import { defaultBackend, webgpu } from '@clarity-js/gl';

if (new URLSearchParams(location.search).has('gpu')) defaultBackend(webgpu);
await import('./main.js');
globalThis.__devtools = devtools;
devtools.initDevtools({ open: true });
