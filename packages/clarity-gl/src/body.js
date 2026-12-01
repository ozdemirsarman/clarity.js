// <Body of={ body }>: a body of Clarity's physics kit (@ozsarman/clarityjs/physics) in the scene.
//
//   <Body of={ crate } color="#b07a3c" castShadow />                       a mesh of its own shape and size
//   <Body of={ ball }><Mesh geometry="sphere" args={ [0.4] } /></Body>     or whatever you put inside
//   <Body of={ hero } rotation={ [0, facing, 0] }><Model src="/hero.glb" /></Body>   a character: where its feet are
//
// Nothing is copied: the node's position and quaternion are the body's own, so each picture shows the
// body where the last step left it. Moving the node (a handle, the devtools) places the body there.
// Without children it draws a sphere, a box or a capsule of the body's size, with the material props
// you give it (color, roughness, metalness, emissive, opacity, flatShading, material, params) and
// castShadow / receiveShadow; a plane or a mesh of triangles draws nothing, as you draw the ground yourself.

import { _component } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { node3d, appendChildren, bind, read, Mesh } from './components.js';
import { box, sphere, capsule } from './shapes.js';

const FOR_THE_MESH = ['color', 'emissive', 'emissiveIntensity', 'roughness', 'metalness', 'flatShading', 'receiveShadow', 'castShadow', 'opacity', 'material', 'params', 'side', 'uniforms', 'detail'];
const ORIGIN = [0, 0, 0];

/** The triangles of a body's shape (and how round they are), or null for one that is not drawn by itself. */
export function bodyShape(shape, detail = 3) {
  if (!shape) return null;
  if (shape.type === 'sphere') return [sphere(shape.radius, detail), 60];
  if (shape.type === 'box') return [box(shape.half[0] * 2, shape.half[1] * 2, shape.half[2] * 2), 0];
  if (shape.type === 'capsule') return [capsule(shape.radius, shape.half * 2, 16, 4), 60];
  return null;
}

export function Body(props = {}) {
  return _component(() => {
    const node = new Node();
    let body = null;
    // the node reads where the body is; a node that is moved moves the body
    Object.defineProperty(node, 'position', {
      get: () => body?.position ?? ORIGIN,
      set: (p) => { if (body) (body.place ? body.place(p, body.quaternion, true) : (body.position = [...p])); },
    });
    Object.defineProperty(node, 'quaternion', {
      get: () => body?.quaternion ?? node._own,
      set: (q) => { if (body?.place) body.place(body.position, q, true); else node._own = q; },
    });
    const own = {}, mesh = {};
    for (const k in props) if (k !== 'of' && k !== 'children') (FOR_THE_MESH.includes(k) ? mesh : own)[k] = props[k];
    const el = node3d('body', node, own);
    bind(el, props.of, (b) => { body = b ?? null; }, 'the body');
    const children = props.children;
    if (children != null && !(Array.isArray(children) && !children.length)) appendChildren(el, children);
    else {
      const made = bodyShape(read(props.of)?.shape, read(props.detail) ?? 3);
      if (made) appendChildren(el, Mesh({ ...mesh, geometry: made[0], crease: made[1] }));
    }
    return el;
  }, 'Body');
}
