// @clarity-js/gl — many lamps: more point and spot lights than the eight every lit surface adds up.
//
//   import { Scene, PointLight, manyLamps } from '@clarity-js/gl'
//   <Scene manyLamps={ manyLamps }>
//     <list items={ lanterns } key="id"><PointLight position={ item.at } color="#ffb060" intensity={ 3 } distance={ 6 } /></list>
//   </Scene>
//
// (A page that never asks does not carry the code.) The picture is cut into cells: a grid across the
// screen, and slices of distance from the eye, thinner near it. Before each picture the lamps are
// sorted into the cells their light reaches, on the CPU; a surface then adds up only the lamps of
// its own cell. Hundreds of lamps cost about what the few that reach a point cost.
//
// The eight lamps a set of lights has from createLights() stay as they are, and are the ones that
// can cast a shadow: a scene puts its lamps with castShadow there, nearest to the eye first, and
// the rest in the cells. The cells are made for the scene's own camera; a picture drawn from
// somewhere else (a reflection probe) sees the lamps of the cells that point would have.
//
// In a loop of your own:
//   const many = manyLamps(lights, { most: 512 })
//   many.point(0, [x, y, z], '#ffb060', 3, 6); many.spot(1, from, to, '#ffffff', 8, { angle: 25, reach: 12 })
//   many.update(camera)                                   // before the picture is drawn, after the camera moved
//
// The lamps here are their own: number 0 here is not lamp 0 of lights.point(). They light the
// surfaces shaded by lights' standard, textured and physical materials (the base layer: a clear
// coat and the sheen of cloth still take the eight lamps only), and a material of your own that
// calls shade() once it is given to many.include(material).

import { Texture } from './gl.js';
import { linear, POINT_LIGHTS } from './lit.js';

const LIST_WIDTH = 1024;                                   // texels in a row of the list; four lamps' numbers a texel
const EPSILON = 0.004;                                     // a lamp with no reach of its own ends where it adds less than this

/** The GLSL a lit material is given: the lamps of the cell a point is in, added after the eight. */
const DECL = /* glsl */`
uniform sampler2D tLampTable;    // four texels a lamp: where it is and its reach · its light and how fast it fades · the way it shines and its cone's edge · the cone's full-strength edge
uniform sampler2D tLampCells;    // a texel a cell: where its lamps begin in the list, and how many
uniform sampler2D tLampList;     // the lamps of every cell, one after another, four numbers a texel
uniform mat4 uCellVP;            // the eye the cells were made for
uniform vec4 uCellRow;           // its row for the distance along the eye
uniform vec4 uCellGrid;          // cells across, up, and in depth · log(far / near)
uniform vec2 uCellNear;          // near, far
vec3 manyLight(int k, vec3 P, out vec3 L) {
  vec4 at = texelFetch(tLampTable, ivec2(0, k), 0), light = texelFetch(tLampTable, ivec2(1, k), 0), way = texelFetch(tLampTable, ivec2(2, k), 0);
  vec3 l = at.xyz - P; float d = max(length(l), 1e-5); L = l / d;
  float fade = 1.0 / max(pow(d, light.a), 0.01);
  if (at.w > 0.0) { float q = clamp(1.0 - pow(d / at.w, 4.0), 0.0, 1.0); fade *= q * q; }
  if (way.w > -1.5) {
    float inside = dot(-L, way.xyz);
    if (inside <= way.w) return vec3(0.0);
    fade *= smoothstep(way.w, texelFetch(tLampTable, ivec2(3, k), 0).x, inside);
  }
  return light.rgb * fade;
}
`;
const USE = /* glsl */`
  if (uCellGrid.x > 0.0) {
    vec4 seen = uCellVP * vec4(P, 1.0);
    vec2 s = clamp(seen.xy / max(seen.w, 1e-5) * 0.5 + 0.5, vec2(0.0), vec2(0.9999));
    float far = max(-dot(uCellRow, vec4(P, 1.0)), uCellNear.x);
    int cz = int(clamp(floor(log(far / uCellNear.x) / uCellGrid.w * uCellGrid.z), 0.0, uCellGrid.z - 1.0));
    int cell = int(s.x * uCellGrid.x) + int(s.y * uCellGrid.y) * int(uCellGrid.x);
    vec4 span = texelFetch(tLampCells, ivec2(cell, cz), 0);
    int first = int(span.x + 0.5), count = int(span.y + 0.5);
    for (int j = 0; j < count; j++) {
      int e = first + j, t = e / 4, r = e - t * 4;
      vec4 four = texelFetch(tLampList, ivec2(t % ${LIST_WIDTH}, t / ${LIST_WIDTH}), 0);
      float which = r == 0 ? four.x : r == 1 ? four.y : r == 2 ? four.z : four.w;
      vec3 L; vec3 light = manyLight(int(which + 0.5), P, L);
      if (light.r + light.g + light.b > 0.0) c += glint(L, light, N, V, matte, f0, a2);
    }
  }`;
// where the lines go in the lit shader (lit.js): before shade(), and after its loop over the eight lamps
const BEFORE = 'vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {';
const AFTER = 'c += glint(normalize(uPointPos[i].xyz - P), light, N, V, matte, f0, a2);\n  }';

const kept = new WeakMap();
let warnedFull = false;

/**
 * Lamps beyond the eight, for the lit materials made with `lights`. Asked again for the same lights, it
 * gives the same lamps back. most: how many there can be (256). cells: [across, up, in depth] ([16, 9, 24]).
 * Returns { point(), spot(), off(i), count, update(camera), stats }: stats says, after update(), how many
 * lamps were in the picture and how many a cell had at most.
 */
export function manyLamps(lights, { most = 256, cells = [16, 9, 24] } = {}) {
  let many = kept.get(lights);
  if (many) return many;
  const [X, Y, Z] = cells.map((n) => Math.max(1, Math.floor(n)));
  const u = lights.uniforms;
  const table = new Float32Array(most * 16), lamps = Array.from({ length: most }, () => ({ on: false, at: [0, 0, 0], radius: 0 }));
  const span = new Float32Array(X * Y * Z * 4), count = new Int32Array(X * Y * Z), first = new Int32Array(X * Y * Z);
  let rows = 4, list = new Float32Array(LIST_WIDTH * 4 * rows), fill = new Int32Array(X * Y * Z);
  const box = (name, value) => (u[name] = { value });
  box('tLampTable', new Texture({ width: 4, height: most, data: table, format: 'rgba32f', filter: 'nearest' }));
  box('tLampCells', new Texture({ width: X * Y, height: Z, data: span, format: 'rgba32f', filter: 'nearest' }));
  box('tLampList', new Texture({ width: LIST_WIDTH, height: rows, data: list, format: 'rgba32f', filter: 'nearest' }));
  box('uCellVP', new Float32Array(16)); box('uCellRow', [0, 0, -1, 0]); box('uCellGrid', [0, Y, Z, 1]); box('uCellNear', [0.1, 100]);
  const boxes = { tLampTable: u.tLampTable, tLampCells: u.tLampCells, tLampList: u.tLampList, uCellVP: u.uCellVP, uCellRow: u.uCellRow, uCellGrid: u.uCellGrid, uCellNear: u.uCellNear };

  // every lit material, those there are and those still to be made, adds up the lamps of its cell
  const add = (m) => {
    if (!m.fragment || m.fragment.includes('manyLight(') || !m.fragment.includes(BEFORE) || !m.fragment.includes(AFTER)) return;
    m.fragment = m.fragment.replace(BEFORE, DECL + BEFORE).replace(AFTER, AFTER + USE); m._key = null;
    Object.assign(m.uniforms, boxes);
  };
  const before = lights._env;
  lights._env = before ? (m) => { before(m); add(m); } : add;
  for (const ref of lights._lit) { const m = ref.deref(); if (m) add(m); }

  const reachOf = (light, reach, decay) => {
    if (reach > 0) return reach;
    const strongest = Math.max(light[0], light[1], light[2]);
    return decay > 0 ? Math.pow(strongest / EPSILON, 1 / decay) : Infinity;
  };
  const view = [0, 0, 0, 0], corner = [0, 0, 0];

  many = {
    /** How many lamps there can be. */
    most,
    /** After update(): lamps in the picture, the most a cell had, and how many numbers the list holds. */
    stats: { lamps: 0, busiest: 0, entries: 0 },
    /** Lamp i as a light that shines all round. reach 0: it fades but never ends (it is still cut where it adds almost nothing). strength 0 turns it off. */
    point(i, position, colour = '#ffffff', strength = 1, reach = 0, decay = 2) {
      if (i < 0 || i >= most) return many;
      const c = linear(colour), o = i * 16, l = lamps[i];
      table[o] = position[0]; table[o + 1] = position[1]; table[o + 2] = position[2]; table[o + 3] = reach;
      table[o + 4] = c[0] * strength; table[o + 5] = c[1] * strength; table[o + 6] = c[2] * strength; table[o + 7] = decay;
      table[o + 8] = 0; table[o + 9] = -1; table[o + 10] = 0; table[o + 11] = -2;
      l.on = strength > 0 && c[0] + c[1] + c[2] > 0; l.at[0] = position[0]; l.at[1] = position[1]; l.at[2] = position[2];
      l.radius = reachOf([table[o + 4], table[o + 5], table[o + 6]], reach, decay);
      return many;
    },
    /** Lamp i as a cone, from `position` towards `target`: angle and penumbra as for lights.spot(). */
    spot(i, position, target = [0, 0, 0], colour = '#ffffff', strength = 1, { angle = 30, penumbra = 0.2, reach = 0, decay = 2 } = {}) {
      if (i < 0 || i >= most) return many;
      many.point(i, position, colour, strength, reach, decay);
      const d = [target[0] - position[0], target[1] - position[1], target[2] - position[2]], len = Math.hypot(d[0], d[1], d[2]) || 1;
      const edge = Math.min(89, Math.max(1, angle)) * Math.PI / 180, outer = Math.cos(edge), inner = Math.max(outer + 1e-4, Math.cos(edge * (1 - Math.min(1, Math.max(0, penumbra)))));
      const o = i * 16;
      table[o + 8] = d[0] / len; table[o + 9] = d[1] / len; table[o + 10] = d[2] / len; table[o + 11] = outer; table[o + 12] = inner;
      return many;
    },
    /**
     * A material of your own whose fragment puts ${LIGHTS} in and adds up light with shade(): it is given the lamps of the
     * cells as the lit materials are. Returns the material.
     */
    include(material) { add(material); return material; },
    /** Every lamp goes out, and the surfaces stop looking at the cells until update() is called again. */
    clear() { if (many.count || u.uCellGrid.value[0]) { for (let i = 0; i < most; i++) lamps[i].on = false; table.fill(0); many.count = 0; u.uCellGrid.value = [0, Y, Z, 1]; u.tLampTable.value.touch(); } return many; },
    /** Lamp i goes out. */
    off(i) { if (i >= 0 && i < most) { lamps[i].on = false; table.fill(0, i * 16 + 4, i * 16 + 7); } return many; },
    /** How many of the lamps, from number 0, are looked at (the rest are taken as off). */
    count: most,
    /** Sort the lamps into the cells of what `camera` sees. Call it before the picture is drawn. */
    update(camera) {
      const near = Math.max(camera.near, 1e-4), far = Math.max(Number.isFinite(camera.far) ? camera.far : near * 1e5, near * 1.0001), logSpan = Math.log(far / near);      // a far plane at Infinity: the cells reach a long way, not forever
      const v = camera.view, vp = camera.viewProjection, p = camera.projection;
      u.uCellVP.value.set(vp);
      u.uCellRow.value = [v[2], v[6], v[10], v[14]];
      u.uCellGrid.value = [X, Y, Z, logSpan];
      u.uCellNear.value = [near, far];
      const slice = (z) => Math.min(Z - 1, Math.max(0, Math.floor(Math.log(Math.max(z, near) / near) / logSpan * Z)));
      count.fill(0);
      const reach = [];                                     // for each lamp in the picture: x0, x1, y0, y1, z0, z1
      let lampsIn = 0;
      const n = Math.min(many.count, most);
      for (let i = 0; i < n; i++) {
        const l = lamps[i];
        if (!l.on) continue;
        // where it is from the eye
        for (let r = 0; r < 3; r++) view[r] = v[r] * l.at[0] + v[4 + r] * l.at[1] + v[8 + r] * l.at[2] + v[12 + r];
        const depth = -view[2], radius = Math.min(l.radius, far * 2);
        if (depth + radius < near || depth - radius > far) continue;
        let x0 = 0, x1 = X - 1, y0 = 0, y1 = Y - 1;
        if (depth - radius > near || camera.isOrtho) {
          // the corners of the box round its reach, on the screen
          let lx = Infinity, hx = -Infinity, ly = Infinity, hy = -Infinity;
          for (let k = 0; k < 8; k++) {
            corner[0] = view[0] + (k & 1 ? radius : -radius); corner[1] = view[1] + (k & 2 ? radius : -radius); corner[2] = view[2] + (k & 4 ? radius : -radius);
            const cx = p[0] * corner[0] + p[4] * corner[1] + p[8] * corner[2] + p[12];
            const cy = p[1] * corner[0] + p[5] * corner[1] + p[9] * corner[2] + p[13];
            const cw = p[3] * corner[0] + p[7] * corner[1] + p[11] * corner[2] + p[15];
            const w = Math.max(cw, 1e-6), sx = cx / w, sy = cy / w;
            if (sx < lx) lx = sx; if (sx > hx) hx = sx; if (sy < ly) ly = sy; if (sy > hy) hy = sy;
          }
          if (hx < -1 || lx > 1 || hy < -1 || ly > 1) continue;                    // all of its reach is off the screen
          x0 = Math.max(0, Math.floor((lx * 0.5 + 0.5) * X)); x1 = Math.min(X - 1, Math.floor((hx * 0.5 + 0.5) * X));
          y0 = Math.max(0, Math.floor((ly * 0.5 + 0.5) * Y)); y1 = Math.min(Y - 1, Math.floor((hy * 0.5 + 0.5) * Y));
        }
        const z0 = slice(depth - radius), z1 = slice(depth + radius);
        reach.push(i, x0, x1, y0, y1, z0, z1);
        for (let z = z0; z <= z1; z++) for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) count[x + y * X + z * X * Y]++;
        lampsIn++;
      }
      // where each cell's lamps begin in the list
      let total = 0, busiest = 0;
      for (let c = 0; c < count.length; c++) { first[c] = total; total += count[c]; if (count[c] > busiest) busiest = count[c]; }
      const need = Math.max(1, Math.ceil(total / (LIST_WIDTH * 4)));
      if (need > rows) {
        rows = need; list = new Float32Array(LIST_WIDTH * 4 * rows);
        u.tLampList.value.dispose();
        u.tLampList.value = new Texture({ width: LIST_WIDTH, height: rows, data: list, format: 'rgba32f', filter: 'nearest' });
      }
      if (total > LIST_WIDTH * 4 * 4096 && !warnedFull) { warnedFull = true; console.warn('[clarity-gl] manyLamps: the cells hold more lamps than the list can; some are left out'); }
      fill.set(first);
      for (let k = 0; k < reach.length; k += 7) {
        const i = reach[k];
        for (let z = reach[k + 5]; z <= reach[k + 6]; z++) for (let y = reach[k + 3]; y <= reach[k + 4]; y++) for (let x = reach[k + 1]; x <= reach[k + 2]; x++) list[fill[x + y * X + z * X * Y]++] = i;
      }
      for (let c = 0; c < count.length; c++) { span[c * 4] = first[c]; span[c * 4 + 1] = count[c]; }
      u.tLampTable.value.touch(); u.tLampCells.value.touch(); u.tLampList.value.touch();
      many.stats = { lamps: lampsIn, busiest, entries: total };
      return many;
    },
    /**
     * @internal — <Scene>'s lamps, every picture: of its light nodes, the lamps that shine and cast a shadow go among the eight
     * of `lights`, nearest to `camera` first; every other lamp goes into the cells. Returns [lamps among the eight, their map size].
     */
    _take(nodes, lights, camera, casting) {
      const eye = camera.position, away = (n) => (n.world[12] - eye[0]) ** 2 + (n.world[13] - eye[1]) ** 2 + (n.world[14] - eye[2]) ** 2, casts = (n) => n.light.castShadow && n.light.intensity > 0;
      const lamps = [...nodes].filter((n) => n.visible && !n.light.off && (n.light.kind === 'point' || n.light.kind === 'spot')).sort((a, b) => casts(b) - casts(a) || away(a) - away(b));
      const at = [0, 0, 0], set = (to, i, n) => {
        const l = n.light;
        at[0] = n.world[12]; at[1] = n.world[13]; at[2] = n.world[14];
        if (l.kind === 'spot') to.spot(i, at, l.target, l.color, l.intensity, l); else to.point(i, at, l.color, l.intensity, l.distance, l.decay);
      };
      let lamp = 0, k = 0, mapSize = 0;
      casting.length = 0;
      for (const n of lamps) {
        if (lamp < POINT_LIGHTS && casts(n)) { set(lights, lamp, n); casting.push(lamp++); mapSize = Math.max(mapSize, n.light.mapSize); }
        else if (k < most) set(many, k++, n);
      }
      for (let i = k; i < many.count; i++) many.off(i);
      many.count = k;
      many.update(camera);
      return [lamp, mapSize];
    },
    dispose() { for (const k of ['tLampTable', 'tLampCells', 'tLampList']) u[k].value?.dispose(); kept.delete(lights); if (lights._many === many) lights._many = null; },
  };
  lights._owned.add(many);
  lights._many = many;                                     // (a <Scene> told to stop using them puts them out)
  kept.set(lights, many);
  return many;
}
