// @clarity-js/gl — cut: planes that cut a surface open, and levels of detail.
//
//   clip(standard(lights, { color: '#c33', side: 'double' }), [[0, -1, 0, 1.2]])     nothing above y = 1.2
//   <Mesh material={ (lights, p) => clip(standard(lights, p), planes) } />
//   <LOD distances={ [12, 40] }> <Mesh … fine /> <Mesh … plain /> <Mesh … rough /> </LOD>

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { node3d, read, callback, appendChildren } from './components.js';

/**
 * Cuts a material open along planes: what lies on the wrong side of any of them is not drawn.
 * A plane is [x, y, z, d]: the side kept is where x·px + y·py + z·pz + d ≥ 0, in the world's
 * own space ([0, -1, 0, 1.2] keeps everything below y = 1.2); or { normal, point }: the plane
 * through `point`, keeping the side `normal` points to.
 *
 * It works on the package's own surfaces (standard, basic, textured, physical, toon …) and on
 * any shader of yours whose vertex shader passes `out vec3 vW`, the place in the world. Give the
 * material side: 'double' to see inside what was cut. `material.clip(planes)` moves the planes
 * later (as many as it was made with, or fewer). Shadows are still thrown by the whole shape.
 */
export function clip(mat, planes = []) {
  const n = Math.max(1, planes.length), u = { value: new Float32Array(n * 4) };
  const put = (list) => {
    for (let i = 0; i < n; i++) {
      const q = list[i], at = i * 4;
      if (!q) u.value.set([0, 0, 0, 1], at);                // a plane that cuts nothing
      else if (q.normal) u.value.set([q.normal[0], q.normal[1], q.normal[2], -(q.normal[0] * q.point[0] + q.normal[1] * q.point[1] + q.normal[2] * q.point[2])], at);
      else u.value.set([q[0], q[1], q[2], q[3]], at);
    }
    return mat;
  };
  const has = /\bin\s+vec3\s+vW\b/.test(mat.fragment);
  mat.fragment = `uniform vec4 uClip[${n}];\n${has ? '' : 'in vec3 vW;\n'}` + mat.fragment.replace(/void\s+main\s*\(\s*\)\s*\{/, (m) => `${m}\n  for (int i = 0; i < ${n}; i++) if (dot(vec4(vW, 1.0), uClip[i]) < 0.0) discard;`);
  mat.uniforms.uClip = u; mat._key = null;
  mat.clip = put;
  return put(planes);
}

/**
 * Which level of detail a thing `distance` away should be drawn at: 0 while it is nearer than
 * distances[0], 1 up to distances[1] … and distances.length beyond the last. `current` (the
 * level it has now) and `slack` keep it from flickering at a boundary: it changes only once
 * the distance is past the boundary by that part of it.
 */
export function levelOf(distance, distances, current = -1, slack = 0.1) {
  let level = 0;
  while (level < distances.length && distance >= distances[level]) level++;
  if (current < 0 || level === current || current > distances.length) return level;
  const edge = level > current ? distances[current] * (1 + slack) : distances[current - 1] * (1 - slack);
  return (level > current ? distance >= edge : distance < edge) ? level : current;
}

/**
 * <LOD distances={ [12, 40] }> …one child for each level, the finest first… </LOD>
 *
 * Draws one of its children: the first while the eye is nearer than distances[0], the second up
 * to distances[1], and so on. With as many distances as children, nothing is drawn beyond the
 * last. slack (0.1) keeps a thing at a boundary from flickering between two. It takes position,
 * rotation and scale; `level` in onChange={ (level) => … } says which one is shown.
 * The children's own `visible` is set by it.
 */
export function LOD(props = {}) {
  return _component(() => {
    const node = new Node(), el = node3d('lod', node, props);
    let stop = null, level = -1;
    appendChildren(el, props.children);
    el.__glonAttach = (c) => {
      stop?.();
      stop = c.beforeRender(() => {
        const w = node.world, eye = c.camera.position, kids = node.children;
        const next = levelOf(Math.hypot(w[12] - eye[0], w[13] - eye[1], w[14] - eye[2]), read(props.distances) || [], level, read(props.slack) ?? 0.1);
        for (let i = 0; i < kids.length; i++) kids[i].visible = i === next;
        if (next !== level) { level = next; callback(props.onChange)?.(level); }
      });
    };
    onDispose(() => stop?.());
    return el;
  }, 'LOD');
}
