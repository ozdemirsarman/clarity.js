// @clarity-js/gl — a light with an area: a glowing rectangle (a window, a screen, a light box
// over a table), a disc (a round lamp in a ceiling, a porthole) or a tube (a strip light), where
// the sun and the lamps are points with no size.
//
//   <Scene>
//     <AreaLight position={ [0, 3, 0] } target={ [0, 0, 0] } width={ 2 } height={ 1 } color="#fff1dd" intensity={ 4 } />
//     <AreaLight shape="disc" position={ [0, 3, 0] } target={ [0, 0, 0] } radius={ 0.6 } intensity={ 4 } />
//     <AreaLight shape="tube" position={ [0, 2.5, 0] } target={ [1, 2.5, 0] } length={ 3 } radius={ 0.04 } intensity={ 12 } />
//   </Scene>
//
//   const panel = areaLight(lights, { position: [0, 3, 0], target: [0, 0, 0], width: 2, height: 1, intensity: 4 })    by hand
//   panel.set({ intensity: 2 })
//
// It lights every surface that standard(), textured() and physical() make with those lights (and
// a shader of your own that calls shade()). `intensity` is the light its face shows: a white
// matte surface that sees nothing but the rectangle is as bright as that.
//
// The matte part is exact: how much of the half ball of directions over a point the rectangle
// fills, each part weighed by how squarely it shines on the surface (Lambert's sum round the
// rectangle's edges, cut where it goes below the surface's horizon). The shiny part stands the
// whole rectangle on one point, the one nearest the mirror's ray, and makes the glint as wide as
// the surface's own blur and the light's size together: right for a mirror (the rectangle is
// seen in it, where and as bright as it is) and for a small light far away, an estimate in
// between. It glows to its front only. Shadows come with areaShadows (areashadow.js).
//
// A disc is the same sum taken round twelve corners (set a hair outside the circle, so that the
// twelve-sided shape has the circle's area), and its glint is the point of the disc nearest the
// mirror's ray. A tube is a thin glowing bar that shines all round: to each point it is a
// rectangle as long as the tube and as wide as the tube is thick, turned to face that point, and
// its glint is the point of its axis nearest the mirror's ray, pushed out by its thickness.
// `target` is where a rectangle or a disc faces, and the way a tube lies.

import { _component, onDispose } from '@ozsarman/clarityjs/runtime';
import { Node } from './gl.js';
import { linear } from './lit.js';
import { element, bind, read, callback } from './components.js';

/** How many area lights a set of lights has. */
export const AREA_LIGHTS = 4;

const DECL = /* glsl */`
uniform vec4 uAreaAt[${AREA_LIGHTS}];        // the middle of each glowing shape · 0: out, 1: a rectangle, 2: a disc, 3: a tube
uniform vec4 uAreaX[${AREA_LIGHTS}];         // from its middle to the middle of its right edge
uniform vec4 uAreaY[${AREA_LIGHTS}];         // and of its top edge
uniform vec4 uAreaLight[${AREA_LIGHTS}];     // the light its face shows
// one edge, a → b, of a shape on the ball of directions round a point: its part of Lambert's sum
vec3 areaEdge(vec3 a, vec3 b) {
  float x = clamp(dot(a, b), -1.0, 1.0);
  return cross(a, b) * (acos(x) / max(sqrt(1.0 - x * x), 1e-6));
}
// one more corner of what is left of the rectangle above the surface's horizon
void areaPut(vec3 v, inout vec3 first, inout vec3 last, inout float count, inout vec3 sum) {
  vec3 way = normalize(v);
  if (count < 0.5) first = way; else sum += areaEdge(last, way);
  last = way; count += 1.0;
}
// corner k of the shape, seen from the point: a rectangle's four, or twelve round a disc
vec3 areaCorner(float kind, int k, vec3 to, vec3 X, vec3 Y) {
  if (kind > 1.5 && kind < 2.5) { float a = float(k) * 0.52359878; return to + (X * cos(a) + Y * sin(a)) * 1.02332671; }
  return to + X * (k == 1 || k == 2 ? 1.0 : -1.0) + Y * (k == 2 || k == 3 ? 1.0 : -1.0);
}
vec3 areaLit(vec3 matte, vec3 f0, vec3 N, vec3 P, vec3 V, float a2) {
  vec3 c = vec3(0.0);
  for (int i = 0; i < ${AREA_LIGHTS}; i++) {
    float kind = uAreaAt[i].w;
    if (kind < 0.5) continue;
    vec3 X = uAreaX[i].xyz, Y = uAreaY[i].xyz, to = uAreaAt[i].xyz - P;
    float thick = length(Y);
    if (kind > 2.5) {
      // a tube: a rectangle as wide as it is thick, turned about its axis to face this point
      vec3 side = cross(X, to);
      float l = length(side);
      if (l < 1e-6) continue;                                              // looked at along its length: an end, which does not glow
      Y = side * (thick / l);
    }
    vec3 face = cross(X, Y);
    if (kind < 2.5 && dot(face, to) >= 0.0) continue;                      // behind it: a rectangle and a disc glow to their front only
    vec3 first = vec3(0.0), last = vec3(0.0), sum = vec3(0.0), a = areaCorner(kind, 0, to, X, Y);
    float count = 0.0, da = dot(N, a);
    int corners = kind > 1.5 && kind < 2.5 ? 12 : 4;
    for (int k = 1; k <= 12; k++) {
      if (k > corners) break;
      vec3 b = areaCorner(kind, k, to, X, Y);
      float db = dot(N, b);
      if (da >= 0.0) areaPut(a, first, last, count, sum);
      if (da * db < 0.0) areaPut(a + (b - a) * (da / (da - db)), first, last, count, sum);       // the edge goes through the horizon: cut there
      a = b; da = db;
    }
    if (count < 2.5) continue;                                             // all of it is below the horizon
    sum += areaEdge(last, first);
    vec3 light = uAreaLight[i].rgb;
    c += matte * light * (abs(dot(sum, N)) * 0.15915494);
    // the shiny part: the point of the shape nearest the mirror's ray stands for all of it
    vec3 R = reflect(-V, N), L;
    if (kind > 2.5) {
      // … of the tube's axis, then out towards the ray by as much as the tube is thick
      vec3 from = to - X, along = X * 2.0;
      float ra = dot(R, along), t = clamp((dot(R, from) * ra - dot(from, along)) / max(dot(along, along) - ra * ra, 1e-6), 0.0, 1.0);
      vec3 near = from + along * t, out2 = dot(near, R) * R - near;
      L = normalize(near + out2 * clamp(thick / max(length(out2), 1e-6), 0.0, 1.0));
    } else {
      vec3 hit = R * length(to);
      float along = dot(R, face);
      if (along < 0.0) hit = R * (dot(to, face) / along);                  // where the ray meets the shape's plane
      vec2 on = vec2(dot(hit - to, X) / dot(X, X), dot(hit - to, Y) / dot(Y, Y));
      if (kind > 1.5) on /= max(1.0, length(on)); else on = clamp(on, -1.0, 1.0);
      L = normalize(to + X * on.x + Y * on.y);
    }
    // the glint is as wide as the surface's own blur and the light's size together
    float size = length(sum) * 0.5, blur = 12.566371 * a2 * max(dot(V, normalize(L + V)), 1e-3);
    c += glint(L, light * (size * blur / (blur + size)), N, V, vec3(0.0), f0, a2);
  }
  return c;
}
`;
// where it goes into the lights' shader (lit.js): declared before shade(), added after what the occlusion map dims (it is direct light)
const BEFORE = 'vec3 shade(vec3 albedo, vec3 N, vec3 P, vec3 V, float roughness, float metalness, float shadowed, float open) {';
const AFTER = 'c *= open;';
const USE = '\n  c += areaLit(matte, f0, N, P, V, a2);';

const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const unit = (a) => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };

// a set of lights learns of area lights once: its materials, those there are and those still to be made, are given the lines
function install(lights) {
  const u = lights.uniforms, boxes = {};
  for (const name of ['uAreaAt', 'uAreaX', 'uAreaY', 'uAreaLight']) boxes[name] = u[name] = { value: new Float32Array(AREA_LIGHTS * 4) };
  const add = (m) => {
    if (!m.fragment || m.fragment.includes('areaLit(') || !m.fragment.includes(BEFORE) || !m.fragment.includes(AFTER)) return;
    m.fragment = m.fragment.replace(BEFORE, DECL + BEFORE).replace(AFTER, AFTER + USE); m._key = null;
    Object.assign(m.uniforms, boxes);
  };
  const before = lights._env;
  lights._env = before ? (m) => { before(m); add(m); } : add;
  for (const ref of lights._lit) { const m = ref.deref(); if (m) add(m); }
  return { boxes, slots: new Array(AREA_LIGHTS).fill(null) };
}

const SHAPES = { rectangle: 1, rect: 1, disc: 2, disk: 2, tube: 3 };
/**
 * A glowing shape that lights the surfaces made with these lights. Up to AREA_LIGHTS (4) of them.
 *   shape      'rectangle' (the default), 'disc' or 'tube'
 *   position   its middle ([0, 3, 0])
 *   target     the place a rectangle or a disc faces ([0, 0, 0]): it glows to that side only. A tube lies along
 *              the way from position to target, and glows all round
 *   up         which way its top is, about (world up; a light that faces straight up or down: along z)
 *   width, height   a rectangle's size (1, 1); a disc's width and height (an ellipse when they differ)
 *   radius     a disc: half its width and height; a tube: half its thickness (0.05)
 *   length     a tube: how long it is (1)
 *   color      its colour ('#ffffff')
 *   intensity  the light its face shows (1): a white matte surface that sees nothing but it is as bright as that
 *   on         false: dark, and nothing is worked out for it
 *   name       what tools call it
 * → { shape, position, target, up, width, height, radius, length, color, intensity, on, name, set(changes), corners(), dispose() }
 * (`off` is a tool's switch, the devtools': while it is set the light is dark, and what the page sets is kept for when it is not.)
 */
export function areaLight(lights, options = {}) {
  const state = (lights._area ??= install(lights)), slot = state.slots.indexOf(null);
  if (slot < 0) throw new Error(`[clarity/gl] areaLight: a set of lights has at most ${AREA_LIGHTS} area lights. dispose() one first.`);
  const light = {
    shape: 'rectangle', position: [0, 3, 0], target: [0, 0, 0], up: [0, 1, 0], width: 1, height: 1, radius: null, length: 1, color: '#ffffff', intensity: 1, on: true, name: '', off: false,
    /** Change it: set({ shape, position, target, up, width, height, radius, length, color, intensity, on }). A field written by hand takes effect at the next set(). */
    set(next = {}) {
      for (const k in next) if (next[k] !== undefined && k in light && typeof light[k] !== 'function') light[k] = next[k];
      const { boxes } = state, f = unit(sub(light.target, light.position));
      let y = sub(light.up, f.map((v) => v * dot(light.up, f)));
      if (dot(y, y) < 1e-8) y = sub([0, 0, 1], f.map((v) => v * f[2]));                 // it faces straight up or down: its top is along z
      y = unit(y);
      const kind = SHAPES[light.shape];
      if (!kind) throw new Error(`[clarity/gl] areaLight: shape is 'rectangle', 'disc' or 'tube', not ${JSON.stringify(light.shape)}`);
      const r = light.radius == null ? null : Number(light.radius);
      // a tube lies along the way it "faces": its length is the shape's width, its thickness the height
      const x = kind === 3 ? f : cross(y, f);
      const w = (kind === 3 ? Number(light.length) : kind === 2 && r != null ? r * 2 : Number(light.width)) / 2, h = kind === 3 ? (r ?? 0.05) : kind === 2 && r != null ? r : Number(light.height) / 2;
      const c = linear(light.color), s = Number(light.intensity), lit = light.on && !light.off && s > 0 && w > 0 && h > 0;
      boxes.uAreaAt.value.set([light.position[0], light.position[1], light.position[2], lit ? kind : 0], slot * 4);
      boxes.uAreaX.value.set([x[0] * w, x[1] * w, x[2] * w, 0], slot * 4);
      boxes.uAreaY.value.set([y[0] * h, y[1] * h, y[2] * h, 0], slot * 4);
      boxes.uAreaLight.value.set([c[0] * s, c[1] * s, c[2] * s, 0], slot * 4);
      return light;
    },
    /** Its corners in the world, round it: a rectangle's four (a tube's: of the bar seen from its `up` side), or twelve round a disc. To draw its face, or to see where it is. */
    corners() {
      const at = state.boxes.uAreaAt.value, X = state.boxes.uAreaX.value, Y = state.boxes.uAreaY.value, o = slot * 4;
      const round = SHAPES[light.shape] === 2 ? Array.from({ length: 12 }, (_, k) => [Math.cos(k * Math.PI / 6), Math.sin(k * Math.PI / 6)]) : [[-1, -1], [1, -1], [1, 1], [-1, 1]];
      return round.map(([a, b]) => [0, 1, 2].map((k) => at[o + k] + a * X[o + k] + b * Y[o + k]));
    },
    /** Put it out and give its place to another. */
    dispose() { if (state.slots[slot] === light) { state.slots[slot] = null; state.boxes.uAreaAt.value[slot * 4 + 3] = 0; } },
  };
  state.slots[slot] = light;
  return light.set(options);
}

/**
 * `<AreaLight shape position target width height radius length color intensity up on name />` inside a
 * `<Scene>`: a glowing rectangle, disc or tube, as areaLight(). Every prop may be state. `shadows={ areaShadows }` lets
 * it throw soft shadows (areashadow.js; `mapSize`: its map's width in texels, 512).
 */
export function AreaLight(props = {}) {
  return _component(() => {
    const el = element('arealight', new Node());
    let light = null, ctx = null;
    const KEYS = ['shape', 'position', 'target', 'up', 'width', 'height', 'radius', 'length', 'color', 'intensity', 'on', 'name'];
    const now = () => { const o = {}; for (const k of KEYS) { const v = read(props[k]); if (v != null) o[k] = v; } return o; };
    for (const k of KEYS) bind(el, props[k], (v) => { if (light && v != null) { light.set({ [k]: v }); ctx.invalidate('an area light'); } });
    el.__glonAttach = (c) => {
      if (light) return;
      ctx = c; light = areaLight(c.lights, now());
      // shadows={ areaShadows }: before every picture the scene's area lights that cast have their maps drawn, all in one go
      const shade = callback(props.shadows);
      if (shade) {
        const casting = (c._areaCast ??= []);
        if (!casting.length) c.beforeRender((dt, renderer) => { if (casting.length) { let top = el.__glnode; while (top.parent) top = top.parent; shade(c.lights, renderer, top, { which: casting, size: casting.size }); } });
        casting.push(light); casting.size = Math.max(casting.size || 0, Number(read(props.mapSize)) || 512);
      }
      c.invalidate('an area light');
    };
    onDispose(() => { const casting = ctx?._areaCast, i = casting ? casting.indexOf(light) : -1; if (i >= 0) casting.splice(i, 1); light?.dispose(); ctx?.invalidate('an area light'); });
    return el;
  }, 'AreaLight');
}
