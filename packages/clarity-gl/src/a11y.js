// @clarity-js/gl — a scene that can be used without seeing it, and without a mouse.
//
//   <Scene events={ pointerEvents } a11y={ accessible } label="A room with two doors">
//     <Mesh geometry="box" label="Red door" on:click={ open("red") } />      // a button: Tab reaches it, Enter and Space press it
//     <Mesh geometry="sphere" label="The moon" />                             // read by a screen reader, not in the Tab order
//     <Mesh geometry="box" label="Volume" role="slider" focusable aria={ { valuenow: volume, valuemin: 0, valuemax: 10 } }
//           on:keydown={ (e) => { if (e.key === "ArrowUp") volume++ } } />
//   </Scene>
//
// A canvas is one opaque picture to a screen reader and to the keyboard. So every mesh that has a
// label gets a real element laid over the place where it is drawn, moved there again each time the
// scene is drawn: a <button> when the mesh can be clicked, so the keyboard, a screen reader, a
// switch and voice control all press it the way they press any button, and the press arrives at
// the mesh's own on:click. The pointer does not see these elements (it goes on to the canvas, as
// before), and they show nothing but a ring when the keyboard is on one.
//
// And describeView(scene) says what is in the picture in words and numbers, for an agent that has
// no eyes: what each thing is, where on the screen, how far, what hides it.

import { read } from './components.js';
import { raycast } from './pick.js';

const QUIET = 'position:absolute;width:1px;height:1px;margin:-1px;padding:0;overflow:hidden;clip-path:inset(50%);white-space:nowrap;border:0';
const LOOK = ':where([data-clarity-a11y])>:where(*){position:absolute;margin:0;padding:0;border:0;background:none;color:transparent;font-size:1px;overflow:hidden;pointer-events:none;border-radius:8px;outline:0}'
  + ':where([data-clarity-a11y])>:where(:focus-visible){outline:2px solid #fff;outline-offset:3px;box-shadow:0 0 0 6px rgba(0,0,0,.65)}';

// where a node and everything under it is, as a ball in the world: [x, y, z, radius]
function ball(node, out) {
  let n = 0, x0 = Infinity, y0 = Infinity, z0 = Infinity, x1 = -Infinity, y1 = -Infinity, z1 = -Infinity;
  const take = (m) => {
    const geo = m.geometry, pos = geo && geo.attributes.position, w = m.world;
    if (pos && pos.data && pos.size === 3 && geo.instances === undefined && geo.count > 0) {
      let b = geo._ball;
      if (!b || b.version !== pos.version) {
        const p = pos.data, end = Math.min(p.length, geo.index ? p.length : geo.count * 3);
        let ax = Infinity, ay = Infinity, az = Infinity, bx = -Infinity, by = -Infinity, bz = -Infinity;
        for (let i = 0; i < end; i += 3) { if (p[i] < ax) ax = p[i]; if (p[i] > bx) bx = p[i]; if (p[i + 1] < ay) ay = p[i + 1]; if (p[i + 1] > by) by = p[i + 1]; if (p[i + 2] < az) az = p[i + 2]; if (p[i + 2] > bz) bz = p[i + 2]; }
        const mx = (ax + bx) / 2, my = (ay + by) / 2, mz = (az + bz) / 2;
        let r2 = 0;
        for (let i = 0; i < end; i += 3) r2 = Math.max(r2, (p[i] - mx) ** 2 + (p[i + 1] - my) ** 2 + (p[i + 2] - mz) ** 2);
        b = geo._ball = { version: pos.version, x: mx, y: my, z: mz, r: Math.sqrt(r2) };
      }
      const cx = w[0] * b.x + w[4] * b.y + w[8] * b.z + w[12], cy = w[1] * b.x + w[5] * b.y + w[9] * b.z + w[13], cz = w[2] * b.x + w[6] * b.y + w[10] * b.z + w[14];
      const r = b.r * Math.max(Math.hypot(w[0], w[1], w[2]), Math.hypot(w[4], w[5], w[6]), Math.hypot(w[8], w[9], w[10]));
      x0 = Math.min(x0, cx - r); y0 = Math.min(y0, cy - r); z0 = Math.min(z0, cz - r); x1 = Math.max(x1, cx + r); y1 = Math.max(y1, cy + r); z1 = Math.max(z1, cz + r); n++;
    }
    for (const c of m.children) if (c.visible) take(c);
  };
  take(node);
  if (!n) { const w = node.world; out[0] = w[12]; out[1] = w[13]; out[2] = w[14]; out[3] = 0.5 * Math.max(Math.hypot(w[0], w[1], w[2]), 1e-3); return out; }
  out[0] = (x0 + x1) / 2; out[1] = (y0 + y1) / 2; out[2] = (z0 + z1) / 2; out[3] = Math.max(x1 - x0, y1 - y0, z1 - z0) / 2;
  return out;
}
// that ball on the screen: [x, y] of its middle in pixels, its radius in pixels, how far it is; null when it is behind the eye
function onScreen(camera, b, w, h) {
  const m = camera.viewProjection, cw = m[3] * b[0] + m[7] * b[1] + m[11] * b[2] + m[15];
  if (cw <= camera.near) return null;
  const cx = (m[0] * b[0] + m[4] * b[1] + m[8] * b[2] + m[12]) / cw, cy = (m[1] * b[0] + m[5] * b[1] + m[9] * b[2] + m[13]) / cw;
  return { x: (cx * 0.5 + 0.5) * w, y: (0.5 - cy * 0.5) * h, r: (b[3] * camera.projection[5] * h * 0.5) / (camera.isOrtho ? 1 : cw), depth: cw };
}
const clickable = (node) => { for (let n = node; n; n = n.parent) if (n.on && n.on.click) return true; return false; };

/**
 * Give it to <Scene a11y={ accessible }>. Every node with a `label` is then reachable: a button
 * (when it has on:click, or `role="button"`), something of another `role`, or plain words read
 * out (a mesh with a label and nothing to press is announced as a picture; a <Text> as its words).
 * `focusable` puts one in the Tab order that would not be; `focusable={ false }` takes one out.
 * `aria={ { pressed: true, valuenow: 3 } }` sets aria-* attributes. A node hears focus, blur,
 * keydown and keyup the way it hears a click (on:focus …), and they rise through its parents.
 * <Scene label="…"> names the picture as a whole, and <Scene announce={ message }> has a screen
 * reader say a message when it changes (the scene's api has announce(text, urgent) as well).
 */
// The ring's look, once per document: a constructed style sheet, or a <style> with the page's nonce, so a
// strict Content-Security-Policy lets it through.
const looked = new WeakSet();
function addLook(doc, el) {
  if (looked.has(doc) || doc.querySelector('style[data-clarity-a11y]')) return;
  looked.add(doc);
  const win = doc.defaultView;
  if (win && typeof win.CSSStyleSheet === 'function' && 'adoptedStyleSheets' in doc) {
    try { const sheet = new win.CSSStyleSheet(); sheet.replaceSync(LOOK); doc.adoptedStyleSheets = [...doc.adoptedStyleSheets, sheet]; return; } catch { /* an element, then */ }
  }
  const s = doc.createElement('style');
  s.setAttribute('data-clarity-a11y', '');
  const by = doc.querySelector('meta[property="csp-nonce"], script[nonce]');
  const nonce = by && (by.nonce || by.getAttribute('content'));
  if (nonce) s.nonce = nonce;
  s.textContent = LOOK;
  (doc.head || el).appendChild(s);
}

export function accessible({ canvas, el, camera, scene }) {
  const doc = el.ownerDocument;
  addLook(doc, el);
  if (!el.style.position) el.style.position = 'relative';
  const layer = doc.createElement('div');
  layer.setAttribute('data-clarity-a11y', '');
  layer.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none';
  const says = [doc.createElement('div'), doc.createElement('div')];
  says[0].setAttribute('aria-live', 'polite'); says[0].setAttribute('role', 'status'); says[1].setAttribute('aria-live', 'assertive'); says[1].setAttribute('role', 'alert');
  for (const s of says) { s.style.cssText = QUIET; el.appendChild(s); }
  el.appendChild(layer);
  const made = new Map(), b = [0, 0, 0, 0];

  const send = (node, type, extra) => {
    let stopped = false;
    const e = { type, target: node, object: node, ...extra, stopPropagation() { stopped = true; } };
    for (let n = node; n && !stopped; n = n.parent) { const fn = n.on && n.on[type]; if (fn) { e.object = n; fn(e); } }
  };
  function proxy(node, button) {
    const p = doc.createElement(button ? 'button' : 'div');
    if (button) p.type = 'button';
    p.__node = node; p.__button = button;
    p.addEventListener('focus', (ev) => send(node, 'focus', { nativeEvent: ev }));
    p.addEventListener('blur', (ev) => send(node, 'blur', { nativeEvent: ev }));
    p.addEventListener('keydown', (ev) => send(node, 'keydown', { key: ev.key, code: ev.code, nativeEvent: ev, preventDefault: () => ev.preventDefault() }));
    p.addEventListener('keyup', (ev) => send(node, 'keyup', { key: ev.key, code: ev.code, nativeEvent: ev, preventDefault: () => ev.preventDefault() }));
    // Enter and Space on a button, a screen reader's "activate", a switch, a voice command: all of them are a click here
    p.addEventListener('click', (ev) => send(node, 'click', { keyboard: true, point: null, nativeEvent: ev }));
    return p;
  }
  // the order the keyboard walks them in is the order they are written in the page (a node that joins late is last
  // among its scene's nodes, but not in the markup). Only new elements are put in: one that has focus is never moved.
  const before = (x, y) => (x._el && y._el ? (x._el.compareDocumentPosition(y._el) & 4 ? -1 : 1) : 0);
  function seat(fresh) {
    const order = [...made.keys()].sort(before);
    for (let i = order.length - 1; i >= 0; i--) { const p = made.get(order[i]); if (fresh.has(p)) layer.insertBefore(p, i + 1 < order.length ? made.get(order[i + 1]) : null); }
  }
  const attr = (p, name, value) => { if (value == null || value === false && !name.startsWith('aria-')) { if (p.hasAttribute(name)) p.removeAttribute(name); } else if (p.getAttribute(name) !== String(value)) p.setAttribute(name, String(value)); };

  /** Put every element where its mesh is now. The scene calls this after each picture. */
  function place() {
    const w = canvas.clientWidth || canvas.width || 1, h = canvas.clientHeight || canvas.height || 1, seen = new Set(), fresh = new Set();
    const walk = (node, shown) => {
      shown = shown && node.visible;
      const a = node.a11y, label = a ? read(a.label) : null;
      if (a && label != null && label !== '') {
        const role = read(a.role), words = role === 'text', button = !words && (role === 'button' || (!role && clickable(node)));
        let p = made.get(node);
        if (p && p.__button !== button) { p.remove(); p = null; }
        if (!p) { p = proxy(node, button); made.set(node, p); fresh.add(p); }
        seen.add(node);
        const focus = read(a.focusable);
        if (words) { if (p.textContent !== String(label)) p.textContent = String(label); attr(p, 'aria-label', null); attr(p, 'role', null); }
        else { attr(p, 'aria-label', label); attr(p, 'role', button ? null : role || (focus ? 'group' : 'img')); }
        attr(p, 'tabindex', button ? (focus === false ? -1 : null) : focus ? 0 : null);
        const more = read(a.aria);
        if (more || p.__aria) { for (const k of p.__aria || []) if (!more || !(k in more)) p.removeAttribute('aria-' + k); p.__aria = more ? Object.keys(more) : null; if (more) for (const k of p.__aria) attr(p, 'aria-' + k, read(more[k])); }
        const s = shown ? onScreen(camera, ball(node, b), w, h) : null;
        const out = !s || s.x + s.r < 0 || s.x - s.r > w || s.y + s.r < 0 || s.y - s.r > h;
        if (out && doc.activeElement !== p) { if (!p.hidden) p.hidden = true; }
        else {
          if (p.hidden) p.hidden = false;
          const r = Math.max(12, s ? s.r : 12), css = s ? `left:${Math.round(s.x - r)}px;top:${Math.round(s.y - r)}px;width:${Math.round(r * 2)}px;height:${Math.round(r * 2)}px` : p.__css || '';
          if (p.__css !== css) { p.__css = css; p.style.cssText = css; }
        }
      }
      for (const c of node.children) walk(c, shown);
    };
    walk(scene, true);
    for (const [node, p] of made) if (!seen.has(node)) { p.remove(); made.delete(node); }
    if (fresh.size) seat(fresh);
  }
  let turn = 0;
  return {
    layer, place,
    /** Have a screen reader say something (a score, "game over"). urgent: it interrupts what is being said. */
    announce(text, urgent = false) {
      const s = says[urgent ? 1 : 0], mine = ++turn;
      s.textContent = '';                                // the same words twice are said twice
      Promise.resolve().then(() => { if (mine === turn) s.textContent = text == null ? '' : String(text); });
    },
    /** The element laid over a node (to focus it from code: a11y.element(node)?.focus()). */
    element: (node) => made.get(node) || null,
    stop() { layer.remove(); for (const s of says) s.remove(); made.clear(); },
  };
}

const hex = (c) => '#' + [0, 1, 2].map((i) => { const v = Math.max(0, Math.min(1, c[i])), s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055; return Math.round(s * 255).toString(16).padStart(2, '0'); }).join('');
const WHERE = [['upper left', 'top', 'upper right'], ['left', 'centre', 'right'], ['lower left', 'bottom', 'lower right']];
const round = (v, k = 100) => Math.round(v * k) / k;

/**
 * What is in the picture, for whoever cannot see it. `target`: a <Scene>'s element, or the api
 * its onCreated hands over. It lists every node that has a name or a label and is in view,
 * nearest first:
 *   { name, label, kind, text, position (in the world), screen: { x, y (0 … 1 from the top left), size (its share
 *     of the view's height) }, where ('upper left' … 'centre' … 'lower right'), distance, color, clickable, behind }
 * `behind` names what stands in front of it, when something does. Options: limit (40: the nearest
 * so many), all (true: also what is out of view, marked inView: false), occlusion (false: do not
 * work out what hides what; it costs a ray a thing).
 * → { size: [w, h], camera: { position, forward, fov }, things, text }   (`text`: the same, as lines to read)
 */
export function describeView(target, { limit = 40, all = false, occlusion = true } = {}) {
  const api = target && target.__glscene ? target.__glscene : target;
  if (!api || !api.camera || !api.scene) throw new Error('[clarity-gl] describeView needs a <Scene> element or its api');
  const { camera, scene, canvas } = api, w = canvas.clientWidth || canvas.width || 1, h = canvas.clientHeight || canvas.height || 1;
  scene.updateWorld(null);
  const things = [], b = [0, 0, 0, 0], eye = camera.position, v = camera.view;
  const named = (n) => { for (let m = n; m; m = m.parent) { const l = m.a11y ? read(m.a11y.label) : null; if (m.name || (l != null && l !== '')) return m; } return null; };
  const walk = (node, parent) => {
    if (!node.visible) return;
    const label = node.a11y ? read(node.a11y.label) : null, role = node.a11y ? read(node.a11y.role) : null;
    let me = parent;
    if ((node.name || (label != null && label !== '')) && !(parent && parent.name === node.name && parent.kind === 'text')) {
      ball(node, b);
      const s = onScreen(camera, b, w, h), inView = !!s && s.x + s.r >= 0 && s.x - s.r <= w && s.y + s.r >= 0 && s.y - s.r <= h;
      if (inView || all) {
        const u = node.material && node.material.uniforms, col = u && u.uColor && u.uColor.value;
        const t = {
          name: node.name || null, label: label == null || label === '' || role === 'text' ? null : String(label), kind: node.kind || (node.geometry ? 'mesh' : 'group'),
          position: [round(b[0]), round(b[1]), round(b[2])], distance: round(Math.hypot(b[0] - eye[0], b[1] - eye[1], b[2] - eye[2])),
          inView, clickable: clickable(node),
        };
        if (role === 'text' && label != null) t.text = String(label);
        if (col && col.length >= 3) t.color = hex(col);
        if (parent) t.in = parent.name || (parent.a11y ? String(read(parent.a11y.label)) : null);
        if (s) { t.screen = { x: round(s.x / w), y: round(s.y / h), size: round((s.r * 2) / h) }; t.where = WHERE[Math.max(0, Math.min(2, Math.floor((s.y / h) * 3)))][Math.max(0, Math.min(2, Math.floor((s.x / w) * 3)))]; }
        t._node = node; t._ball = [b[0], b[1], b[2]];
        things.push(t);
      }
      me = node;
    }
    for (const c of node.children) walk(c, me);
  };
  walk(scene, null);
  things.sort((p, q) => p.distance - q.distance);
  things.length = Math.min(things.length, limit);
  for (const t of things) {
    if (occlusion && t.inView && t.kind !== 'group') {
      // a ray from the eye to its middle: what does it meet first?
      const d = [t._ball[0] - eye[0], t._ball[1] - eye[1], t._ball[2] - eye[2]], l = Math.hypot(d[0], d[1], d[2]) || 1;
      const hit = raycast(scene, eye, [d[0] / l, d[1] / l, d[2] / l], { far: l })[0];
      if (hit) { let inside = false; for (let n = hit.node; n; n = n.parent) if (n === t._node) { inside = true; break; } const front = inside ? null : named(hit.node); if (front && front !== t._node && hit.distance < l * 0.98) t.behind = front.name || String(read(front.a11y.label)); }
    }
    delete t._node; delete t._ball;
  }
  const say = (t) => `${t.label ? `"${t.label}"` : t.text != null ? `"${t.text}"` : t.name}${t.label && t.name ? ` (${t.name})` : ''}: ${t.kind}${t.color ? ' ' + t.color : ''}, ${t.inView ? t.where : 'out of view'}, ${t.distance} away${t.screen ? `, ${Math.round(t.screen.size * 100)}% of the view high` : ''}${t.clickable ? ', can be clicked' : ''}${t.behind ? `, behind ${t.behind}` : ''}`;
  const forward = [round(-v[2]), round(-v[6]), round(-v[10])];
  return {
    size: [w, h],
    camera: { position: [round(eye[0]), round(eye[1]), round(eye[2])], forward, fov: camera.fov },
    things,
    text: `A view ${w} × ${h} from (${[0, 1, 2].map((i) => round(eye[i])).join(', ')}) looking along (${forward.join(', ')}). ${things.length ? things.length + (things.length === 1 ? ' thing' : ' things') + ' with a name in it, nearest first:' : 'Nothing with a name is in it.'}\n` + things.map((t) => '- ' + say(t)).join('\n'),
  };
}
