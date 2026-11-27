// @clarity-js/three — declarative, signal-driven three.js scenes for Clarity.js.
//
//   import { Scene, Mesh, DirectionalLight, AmbientLight, frame } from '@clarity-js/three'
//
//   component Spinner() {
//     state angle = 0
//     onMount { frame((dt) => { angle += dt }) }
//     render {
//       <Scene camera={ { position: [0, 1.5, 4] } } background="#0b1020" shadows>
//         <AmbientLight intensity={ 0.4 } />
//         <DirectionalLight position={ [3, 5, 2] } castShadow />
//         <Mesh geometry="box" color="tomato" rotation-y={ angle } castShadow />
//       </Scene>
//     }
//   }
//
// A changed signal updates only the three.js property bound to it; nothing is
// re-rendered or diffed. Scenes render on demand through the shared frame clock.

export { Scene, createRenderer, setRendererFactory } from './Scene.js';
export {
  Mesh, Group, Primitive, Camera,
  AmbientLight, HemisphereLight, DirectionalLight, PointLight, SpotLight,
} from './objects.js';
export { Model, loadGLTF, clearModelCache, setGLTFLoader } from './Model.js';
export { describeScene } from './describe.js';
export { invalidate, GEOMETRIES, MATERIALS } from './core.js';
export { frame, frame as useFrame, clock } from '@ozsarman/clarityjs/game-loop';
export * as THREE from 'three';
