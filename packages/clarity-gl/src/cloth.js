// <Cloth of={ sheet }>: cloth of Clarity's physics kit (cloth() from @ozsarman/clarityjs/joints) in the scene;
// <SoftBody of={ jelly }>: a soft body (softBody() from @ozsarman/clarityjs/soft), drawn the same way.
//
//   <Cloth of={ flag } color="#c8102e" side="double" roughness={ 0.9 } castShadow />
//
// The sheet's points are drawn where the last step left them: before each picture the mesh takes the new
// places (the same numbers, not a copy) and works out which way each point faces. Material props as for
// <Mesh> (color, roughness, metalness, emissive, opacity, side, material, params); side defaults to 'double'.

import { _component } from '@ozsarman/clarityjs/runtime';
import { Geometry, Node } from './gl.js';
import { node3d, appendChildren, bind, Mesh } from './components.js';

const FOR_THE_MESH = ['color', 'emissive', 'emissiveIntensity', 'roughness', 'metalness', 'flatShading', 'receiveShadow', 'castShadow', 'opacity', 'material', 'params', 'side', 'uniforms'];

/**
 * A Geometry that shows a cloth sheet: its points, their normals, its picture coordinates and its triangles.
 * Call `sync()` (it returns whether anything changed) before drawing: <Cloth> does it for you.
 */
export function clothGeometry(sheet) {
  const normals = sheet.normals();
  const geo = new Geometry({ attributes: { position: { data: sheet.positions, dynamic: true }, normal: { data: normals, dynamic: true }, uv: { data: sheet.uvs, size: 2 } }, index: sheet.indices });
  let seen = sheet.version;
  geo.sync = () => {
    if (sheet.version === seen) return false;
    seen = sheet.version; sheet.normals(normals);
    geo.touch('position'); geo.touch('normal');
    return true;
  };
  return geo;
}

export function Cloth(props = {}) { return drawn(props, 'cloth', 'Cloth', 'double'); }

/**
 * `<SoftBody of={ jelly } color="#ff5a7a" roughness={ 0.3 } castShadow />`: a soft body of Clarity's physics kit
 * (softBody() from @ozsarman/clarityjs/soft) in the scene: its skin, drawn where the last step left its points,
 * lit by normals worked out from it each time. Material props as for <Mesh>; its front is what is drawn.
 */
export function SoftBody(props = {}) { return drawn(props, 'softbody', 'SoftBody', 'front'); }

function drawn(props, kind, name, side) {
  return _component(() => {
    const node = new Node(), own = {}, mesh = { side };
    for (const k in props) if (k !== 'of' && k !== 'children') (FOR_THE_MESH.includes(k) ? mesh : own)[k] = props[k];
    const el = node3d(kind, node, own);
    let geo = null;
    node.updateWorld = (parent) => { geo?.sync(); Node.prototype.updateWorld.call(node, parent); };      // before each picture: where the points are now
    bind(el, props.of, (sheet) => {
      if (!sheet) return;
      geo = clothGeometry(sheet);
      if (!node.children.length) appendChildren(el, Mesh({ ...mesh, geometry: geo }));
      else node.children[0].geometry = geo;
    }, 'the cloth');
    return el;
  }, name);
}
