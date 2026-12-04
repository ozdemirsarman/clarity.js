// @clarity-js/engine — art: a game's own pictures in place of the kits' shapes.
//
// game.json:
//   "art": {
//     "sheet": "art/sheet.png",            a picture, by its address from the page (or a data: address)
//     "frame": [16, 16],                   cut as a grid, numbered across and then down from 0 — or
//     "frames": { "hero0": [0, 0, 16, 24] }     rectangles by name: [x, y, width, height]
//     "fps": 8, "smooth": false,           how fast frames follow each other; false keeps hard pixels (pixel art)
//     "sprites": {
//       "coin": [10, 11, 12, 13],          a part of the game: one frame, or frames shown in turn
//       "hero": { "idle": 0, "run": [1, 2, 3, 4], "jump": 5, "size": [1, 1.5], "fps": 12 }      or a list for each thing it does
//     }
//   }
//
// A part that has no picture is drawn as the kit's shape, as before: art can come one piece at a
// time. Which parts a kit has: ART_ROLES. `clarity gen sprite` makes sheets.

/** The parts of each kit that a picture can stand for (and, for the ones that do several things, what they do). */
export const ART_ROLES = {
  platformer: { hero: ['idle', 'run', 'jump', 'fall'], walker: [], coin: [], ground: [], grass: [], ledge: [], spikes: [], door: [], doorOpen: [], flag: [], flagOn: [] },
  'top-down': { hero: ['idle', 'walk', 'attack', 'hurt'], chaser: [], sentry: [], wall: [], wallFront: [], floor: [], locked: [], exit: [], exitOpen: [], key: [], gem: [], heart: [], shot: [] },
  shmup: { ship: [], foe: ['line', 'vee', 'sine', 'dive', 'column'], boss: [], shot: [], bullet: [], item: [] },
};

const list = (v) => (v == null ? null : Array.isArray(v) ? v : [v]);

/**
 * A game's art, ready to draw. spec: game.json's "art". options: base (where a relative address starts: the page),
 * image (a picture already loaded, in place of fetching `sheet`), onLoad() when the picture has arrived.
 * → null when the game has no art, or { ready, has(role), frames(role, state), draw(c, role, x, y, w, h, options) }
 */
export function createArt(spec, { base = null, image = null, onLoad = null } = {}) {
  if (!spec || typeof spec !== 'object' || (!spec.sheet && !image)) return null;
  const fps = Number(spec.fps) || 8, roles = spec.sprites ?? {}, named = spec.frames ?? null, grid = spec.frame ?? null;
  let img = image, ready = !!image, failed = false;
  if (!img && typeof Image !== 'undefined') {
    img = new Image();
    img.onload = () => { ready = true; onLoad?.(); };
    img.onerror = () => { failed = true; console.warn(`[clarity-engine] the art's picture did not load: ${spec.sheet} (the shapes are drawn instead)`); };
    try { img.src = base ? new URL(spec.sheet, base).href : spec.sheet; } catch { img.src = spec.sheet; }
  }
  // where a frame is in the picture: [x, y, w, h]
  const rect = (f) => {
    if (named && named[f]) return named[f];
    if (typeof f !== 'number' || !grid) return null;
    const fw = grid[0], fh = grid[1], cols = Math.max(1, Math.floor((img.naturalWidth || img.width) / fw));
    return [(f % cols) * fw, Math.floor(f / cols) * fh, fw, fh];
  };
  const of = (role, state) => {
    const r = roles[role];
    if (r == null) return null;
    if (typeof r !== 'object' || Array.isArray(r)) return { frames: list(r), fps, size: null };
    // what it is doing now; failing that, standing still; failing that, the first thing it can do
    const pick = (state != null && r[state] != null ? r[state] : null) ?? r.idle ?? r.frames ?? Object.entries(r).find(([k, v]) => k !== 'fps' && k !== 'size' && v != null)?.[1];
    return pick == null ? null : { frames: list(pick), fps: Number(r.fps) || fps, size: r.size ?? null };
  };
  return {
    get ready() { return ready && !failed; },
    /** Whether a part has a picture (once the sheet has loaded). */
    has(role) { return ready && !failed && roles[role] != null; },
    /** The frames a part shows (doing `state`), and how fast: { frames, fps, size } or null. */
    frames: of,
    /**
     * Draw a part in a box. options: state (what it is doing: "run"), t (seconds: which frame of several), flip
     * (mirrored left to right), key (a number that sets each one's frames off from its neighbours').
     * A part's `size` [w, h] makes the picture that many boxes wide and high, standing on the box's lower edge.
     * → false when there is no picture for it: draw the shape instead.
     */
    draw(c, role, x, y, w, h, { state = null, t = 0, flip = false, key = 0 } = {}) {
      if (!ready || failed) return false;
      const a = of(role, state);
      if (!a || !a.frames.length) return false;
      const r = rect(a.frames[Math.floor(Math.max(0, t) * a.fps + key) % a.frames.length]);
      if (!r) return false;
      if (a.size) { const nw = w * a.size[0], nh = h * a.size[1]; x += (w - nw) / 2; y += h - nh; w = nw; h = nh; }
      const smooth = c.imageSmoothingEnabled;
      c.imageSmoothingEnabled = !!spec.smooth;
      if (flip) { c.save(); c.translate(x + w, y); c.scale(-1, 1); c.drawImage(img, r[0], r[1], r[2], r[3], 0, 0, w, h); c.restore(); }
      else c.drawImage(img, r[0], r[1], r[2], r[3], x, y, w, h);
      c.imageSmoothingEnabled = smooth;
      return true;
    },
  };
}

/** What is wrong with a game's "art", as [path, message, fix?] rows (none: it is fine). kit: the game's kit, for the names of its parts. */
export function checkArt(art, kit) {
  const out = [], bad = (p, m, f) => out.push([p, m, f]);
  if (art == null) return out;
  if (typeof art !== 'object' || Array.isArray(art)) { bad('art', 'art is an object: { sheet, frame, sprites }'); return out; }
  if (typeof art.sheet !== 'string' || !art.sheet) bad('art.sheet', 'sheet is the address of a picture', '"sheet": "art/sheet.png"');
  const isRect = (r, n) => Array.isArray(r) && r.length === n && r.every((v) => typeof v === 'number' && v >= 0);
  if (art.frame == null && art.frames == null) bad('art.frame', 'say how the picture is cut: frame: [width, height], or frames: { name: [x, y, width, height] }', '"frame": [16, 16]');
  if (art.frame != null && !(isRect(art.frame, 2) && art.frame[0] > 0 && art.frame[1] > 0)) bad('art.frame', 'frame is [width, height] in pixels', '"frame": [16, 16]');
  if (art.frames != null) {
    if (typeof art.frames !== 'object' || Array.isArray(art.frames)) bad('art.frames', 'frames is { name: [x, y, width, height] }');
    else for (const [k, r] of Object.entries(art.frames)) if (!isRect(r, 4)) bad(`art.frames.${k}`, 'a frame is [x, y, width, height] in pixels');
  }
  if (art.fps != null && !(typeof art.fps === 'number' && art.fps > 0 && art.fps <= 60)) bad('art.fps', 'fps is a number from 1 to 60');
  const known = ART_ROLES[kit] ?? null, sprites = art.sprites;
  if (sprites == null || typeof sprites !== 'object' || Array.isArray(sprites)) { bad('art.sprites', 'sprites says which frames stand for which part of the game', known ? `"sprites": { "${Object.keys(known)[0]}": 0 }` : undefined); return out; }
  const isFrame = (f) => (typeof f === 'number' && f >= 0 && Number.isInteger(f) && art.frame != null) || (typeof f === 'string' && art.frames != null && typeof art.frames === 'object' && f in art.frames);
  const frames = (p, v) => { for (const f of list(v)) if (!isFrame(f)) bad(p, typeof f === 'string' ? `no frame is called "${f}"` : `"${f}" is not a frame: a number counts the grid's frames from 0, a name is one of art.frames`); };
  for (const [role, v] of Object.entries(sprites)) {
    if (known && !(role in known)) { bad(`art.sprites.${role}`, `the ${kit} kit has no part called "${role}"`, 'one of ' + Object.keys(known).join(', ')); continue; }
    if (v == null || typeof v !== 'object' || Array.isArray(v)) { if (v != null) frames(`art.sprites.${role}`, v); continue; }
    for (const [state, f] of Object.entries(v)) {
      if (state === 'fps') { if (!(typeof f === 'number' && f > 0 && f <= 60)) bad(`art.sprites.${role}.fps`, 'fps is a number from 1 to 60'); }
      else if (state === 'size') { if (!isRect(f, 2)) bad(`art.sprites.${role}.size`, 'size is [width, height] in cells', '"size": [1, 1.5]'); }
      else if (known && known[role].length && !known[role].includes(state) && state !== 'idle' && state !== 'frames') bad(`art.sprites.${role}.${state}`, `"${role}" does not do "${state}"`, 'one of ' + known[role].join(', '));
      else frames(`art.sprites.${role}.${state}`, f);
    }
  }
  return out;
}
