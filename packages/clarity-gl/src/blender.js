// @clarity-js/gl/blender — the browser's end of the Clarity add-on for Blender (packages/clarity-blender).
//
//   const live = blenderLink({ src: '/TeaHouse.glb', camera: { fov: 40, position: [0, 4, 10], lookAt: [0, 1, 0] } })
//   const sun = live.light('Sun', { position: [0, 10, 0], color: '#fff3e7', intensity: 3 })
//   <Scene camera={ live.camera } onCreated={ live.scene }>
//     <DirectionalLight position={ sun.position } color={ sun.color } intensity={ sun.intensity } />
//     <Model src={ live.src } onLoad={ live.model } />
//   </Scene>
//
// What the add-on exports uses it as above. With the page's address ending in ?blender (or ?blender=<port>)
// and the add-on's live link on, what moves in Blender moves here as it moves (objects, the camera, the
// lamps), and a moment after anything else changes (a mesh, a material) the scene is fetched again. Without
// ?blender it is the exported scene and nothing more: no connection is made.

import { signal, batch, onDispose, getOwner } from '@ozsarman/clarityjs/runtime';

const KEYS = ['position', 'target', 'color', 'intensity', 'distance', 'angle', 'penumbra'];

function wanted(live) {
  if (live != null) return live === false ? null : live === true ? 7340 : Number(live) || 7340;
  if (typeof location === 'undefined') return null;
  const m = /[?&]blender(?:=(\d+))?(?:&|$)/.exec(location.search);
  return m ? Number(m[1] || 7340) : null;
}

/**
 * @param {{ src?: string, camera?: object, live?: boolean | number, host?: string }} [options]
 *   src and camera: the exported scene's (what the page shows without the link); live: connect whatever the
 *   address says (a port, or true for 7340), or never (false); host: where Blender is (127.0.0.1).
 * @returns {{ src, camera, light(name, start), model(m), scene(api), connected, version }}
 */
export function blenderLink({ src = null, camera = {}, live, host = '127.0.0.1' } = {}) {
  const S = signal(src), C = signal({ ...camera }), connected = signal(false), version = signal(0);
  const lamps = new Map(), placed = new Map();
  let model = null, api = null;

  const node = (name) => model?.nodes?.find((n) => n.name === name) ?? null;
  const place = (m) => {
    const n = node(m.name);
    if (!n) return false;
    if (m.position) n.position = [...m.position];
    if (m.quaternion) n.quaternion = [...m.quaternion];
    if (m.scale) n.scale = [...m.scale];
    return true;
  };
  const redraw = () => api?.invalidate?.();

  const port = wanted(live);
  if (port && typeof EventSource !== 'undefined') {
    const base = `http://${host}:${port}`;
    const es = new EventSource(`${base}/events`);
    es.onopen = () => connected.set(true);
    es.onerror = () => connected.set(false);
    es.onmessage = (e) => {
      let m;
      try { m = JSON.parse(e.data); } catch { return; }
      if (m.type === 'hello') { connected.set(true); if (m.glb) { version.set(m.version); S.set(`${base}/scene.glb?v=${m.version}`); } }
      else if (m.type === 'reload') { placed.clear(); version.set(m.version); S.set(`${base}/scene.glb?v=${m.version}`); }
      else if (m.type === 'transform') { placed.set(m.name, m); if (place(m)) redraw(); }
      else if (m.type === 'camera') { C.set({ ...C.peek(), ...(m.fov != null ? { fov: m.fov } : {}), ...(m.near != null ? { near: m.near } : {}), ...(m.far != null ? { far: m.far } : {}), ...(m.position ? { position: m.position } : {}), ...(m.lookAt ? { lookAt: m.lookAt } : {}) }); redraw(); }
      else if (m.type === 'light') {
        const l = lamps.get(m.name);
        if (l) { batch(() => { for (const k of KEYS) if (k in m && l[k]) l[k].set(m[k]); }); redraw(); }
      }
    };
    if (getOwner()) onDispose(() => es.close());
  }

  return {
    /** The model's address: the exported .glb, then Blender's newest. */
    src: S,
    /** The camera: <Scene camera={ live.camera }>. */
    camera: C,
    /** Whether Blender's link is connected. */
    connected,
    /** How many times Blender sent the scene. */
    version,
    /** A lamp's values by its name in Blender, each a signal: <PointLight color={ lamp.color } … />. */
    light(name, start = {}) {
      let l = lamps.get(name);
      if (!l) { l = {}; for (const k of KEYS) if (k in start) l[k] = signal(start[k]); lamps.set(name, l); }
      return l;
    },
    /** For <Model onLoad={ live.model }>: the model whose objects move. */
    model(m) { model = m; let any = false; for (const t of placed.values()) any = place(t) || any; if (any) redraw(); },
    /** For <Scene onCreated={ live.scene }>: so a move is drawn at once. */
    scene(a) { api = a; },
  };
}
