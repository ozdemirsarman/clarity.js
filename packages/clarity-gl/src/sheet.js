// @clarity-js/gl — sheets: one picture cut into frames, and the clips that play them.
//
//   const hero = sheet(picture, { frame: [32, 32], ppu: 16 })              // a grid, read left to right, top to bottom
//   const hero = sheet(picture, { frames: { idle: [0, 0, 32, 32], jump: [32, 0, 32, 48] } })   // rectangles by name
//   const hero = await loadSheet('/hero.json')                             // what TexturePacker or Aseprite wrote, with its picture
//   const hero = await loadSheet('/hero.png', { frame: [32, 32] })         // a picture, cut as a grid
//
//   hero.clip('run', { frames: [4, 5, 6, 7], fps: 12 })                    // a clip: which frames, how fast
//   hero.clip('die', { frames: { from: 20, to: 27 }, loop: false })
//
//   <Sprite sheet={ hero } play="run" flipX={ left } />                    one sprite (sprite.js)
//   <Sprites sheet={ hero } items={ enemies } />                           many, in one draw call (sprites.js)
//
// A frame knows where it is in the picture, how large the drawing was before the packer cut its
// empty edge away, and where its foot is (the pivot). ppu is pixels per unit: with 16, a frame
// 32 pixels high stands two units tall. Nothing here needs a GPU: a sheet is numbers.

import { Texture } from './gl.js';

const number = (v, d = 0) => { const n = Number(v); return Number.isFinite(n) ? n : d; };
const natural = (a, b) => a.localeCompare(b, undefined, { numeric: true, sensitivity: 'base' });

/**
 * A sheet. picture: a Texture (or anything with width and height; none: give `width` and `height`).
 * options:
 *   frame [w, h]            a grid of frames that size; margin (round the whole picture) and spacing (between frames) in pixels;
 *                           count: only the first so many
 *   frames                  rectangles instead: [[x, y, w, h], …] or { name: [x, y, w, h] | { x, y, w, h, pivot, duration, rotated, source: [w, h], offset: [x, y] } }
 *   ppu                     pixels per unit (none: a sprite is `size` units high whatever its frame)
 *   pivot [0.5, 0.5]        the point of a frame that sits on the sprite's place: [0.5, 0] the middle of its lower edge
 *   inset 0                 pixels kept back from a frame's edge when it is read (0.5 with a smooth filter stops its neighbours showing)
 *   clips                   { name: { frames, fps, loop } }: see clip()
 * → { texture, width, height, frames, names, clips, ppu, frame(which), uv(which), clip(name, def), player(options) }
 */
export function sheet(picture, { frame = null, frames = null, margin = 0, spacing = 0, count = null, ppu = null, pivot = [0.5, 0.5], inset = 0, clips = null, width, height } = {}) {
  const W = number(width ?? picture?.width), H = number(height ?? picture?.height);
  if (!(W > 0 && H > 0)) throw new Error('[clarity-gl] sheet(): the picture has no size (give width and height)');
  const list = [], names = {};
  let columns, rows;
  const add = (name, r) => {
    const a = Array.isArray(r) ? { x: r[0], y: r[1], w: r[2], h: r[3] } : r;
    const w = number(a.w), h = number(a.h), x = number(a.x), y = number(a.y), side = !!a.rotated;
    if (!(w > 0 && h > 0)) throw new Error(`[clarity-gl] sheet(): frame ${name ?? list.length} has no size`);
    // on its side (a packer turned it a quarter clockwise to fit): it takes h × w of the picture
    const aw = side ? h : w, ah = side ? w : h;
    const sw = number(a.source?.[0], w), sh = number(a.source?.[1], h), ox = number(a.offset?.[0]), oy = number(a.offset?.[1]);
    const p = a.pivot ?? pivot;
    const f = {
      index: list.length, name: name ?? null, x, y, w, h, rotated: side, sw, sh, ox, oy,
      u0: (x + inset) / W, v0: (y + inset) / H, u1: (x + aw - inset) / W, v1: (y + ah - inset) / H,
      pivot: [number(p[0], 0.5), number(p[1], 0.5)], duration: a.duration != null ? number(a.duration) : null,
    };
    list.push(f);
    if (name != null) names[name] = f.index;
    return f;
  };
  if (frames) {
    if (Array.isArray(frames)) frames.forEach((r, i) => add(r && !Array.isArray(r) && r.name != null ? String(r.name) : null, r, i));
    else for (const [name, r] of Object.entries(frames)) add(name, r);
  } else {
    const fw = number(frame?.[0] ?? frame, W), fh = number(frame?.[1] ?? frame, H);
    if (!(fw > 0 && fh > 0)) throw new Error('[clarity-gl] sheet(): frame: [width, height] in pixels');
    columns = Math.floor((W - 2 * margin + spacing) / (fw + spacing)); rows = Math.floor((H - 2 * margin + spacing) / (fh + spacing));
    const n = Math.min(count ?? Infinity, Math.max(0, columns * rows));
    for (let i = 0; i < n; i++) add(null, [margin + (i % columns) * (fw + spacing), margin + Math.floor(i / columns) * (fh + spacing), fw, fh]);
  }
  if (!list.length) throw new Error('[clarity-gl] sheet(): no frames (the picture is smaller than one frame?)');

  const which = (v) => {
    if (typeof v === 'number') { const f = list[v]; if (!f) throw new Error(`[clarity-gl] this sheet has no frame ${v} (it has ${list.length})`); return f; }
    if (v && typeof v === 'object') return v;
    const i = names[v];
    if (i === undefined) throw new Error(`[clarity-gl] this sheet has no frame "${v}"` + (Object.keys(names).length ? `: it has ${Object.keys(names).slice(0, 12).join(', ')}${Object.keys(names).length > 12 ? ', …' : ''}` : ' (its frames have numbers, not names)'));
    return list[i];
  };
  // "run" → the frames named run0, run_1, run-02.png …, in the order a person would count them
  const called = (prefix) => {
    const hit = Object.keys(names).filter((n) => n === prefix || (n.startsWith(prefix) && /^[\s_\-./#()]*\d*(\.\w+)?$/.test(n.slice(prefix.length)))).sort(natural);
    return hit.map((n) => names[n]);
  };
  const out = {
    texture: picture ?? null, width: W, height: H, frames: list, names, clips: {}, ppu: ppu ? number(ppu) : null,
    /** For a grid: how many frames across and down. */
    columns, rows,
    /** A frame by number or by name. */
    frame: which,
    /** Where a frame is in the picture: [u0, v0, u1, v1], the first row of the picture at v = 0. */
    uv(v) { const f = which(v); return [f.u0, f.v0, f.u1, f.v1]; },
    /**
     * A sprite of this frame: how large its drawn part is and where the pivot sits in it, for a drawing `size` units
     * high (or [w, h]; none: what ppu makes it, or one unit). center: a pivot in place of the frame's own.
     * → [width, height, pivot x, pivot y]: the quad that is drawn, and the point of it (0 … 1 across, 0 … 1 up) on the sprite's place.
     */
    place(v, size = null, center = null, into = [0, 0, 0, 0]) {
      const f = which(v), p = center ?? f.pivot;
      let bw, bh;                                                     // the whole drawing, before its empty edge was cut away
      if (Array.isArray(size)) { bw = size[0]; bh = size[1]; }
      else { bh = size != null ? Number(size) : out.ppu ? f.sh / out.ppu : 1; bw = bh * f.sw / f.sh; }
      const kx = bw / f.sw, ky = bh / f.sh;
      into[0] = f.w * kx; into[1] = f.h * ky;
      into[2] = (p[0] * f.sw - f.ox) / f.w; into[3] = (p[1] * f.sh - (f.sh - f.oy - f.h)) / f.h;
      return into;
    },
    /**
     * Name a clip. frames: numbers or names in order, { from, to } (to may be less than from: backwards), or the
     * start of the frames' names ("run" plays run0, run1 …; no def at all means the same with the clip's own name).
     * fps (10), or durations: seconds for each frame (a frame's own duration, from a file, comes first);
     * loop (true) | false | 'pingpong' (there and back).
     */
    clip(name, def = {}) {
      let fr = def.frames ?? name;
      if (typeof fr === 'string') { const got = called(fr); if (!got.length) throw new Error(`[clarity-gl] clip "${name}": no frame's name starts with "${fr}"`); fr = got; }
      else if (!Array.isArray(fr)) { const a = which(fr.from).index, b = which(fr.to).index, step = b >= a ? 1 : -1; fr = []; for (let i = a; i !== b + step; i += step) fr.push(i); }
      else fr = fr.map((v) => which(v).index);
      if (!fr.length) throw new Error(`[clarity-gl] clip "${name}" has no frames`);
      const each = 1 / (number(def.fps, 10) || 10);
      const durations = fr.map((i, k) => (def.durations ? number(def.durations[k], each) : list[i].duration ?? each));
      const c = { name, frames: fr, durations, loop: def.loop === 'pingpong' ? 'pingpong' : def.loop !== false, total: durations.reduce((a, b) => a + b, 0) };
      out.clips[name] = c;
      return out;
    },
    /** Something that plays this sheet's clips: see player(). */
    player: (options) => player(out, options),
  };
  if (clips) for (const [name, def] of Object.entries(clips)) out.clip(name, def);
  return out;
}

/**
 * Plays clips: play(name), then update(dt) each frame; `frame` is the sheet's frame to show now.
 * options: clip (the one to start with), speed (1), onEnd(name): a clip that does not loop has reached its last frame,
 * onFrame(frame, name): the frame changed.
 * → { clip, frame, time, speed, playing, done, play(name, { restart, speed, from }), stop(), update(dt) → whether the frame changed }
 */
export function player(of, { clip = null, speed = 1, onEnd = null, onFrame = null } = {}) {
  let now = null, at = 0, k = 0;                       // the clip, seconds into it, which of its frames
  const find = (name) => {
    let c = of.clips[name];
    if (!c) { try { of.clip(name); } catch { /* no frames by that name */ } c = of.clips[name]; }
    if (!c) throw new Error(`[clarity-gl] this sheet has no clip "${name}"` + (Object.keys(of.clips).length ? `: it has ${Object.keys(of.clips).join(', ')}` : ' (name one with sheet.clip(name, { frames }))'));
    return c;
  };
  // seconds into a clip → which of its frames (a time that lands on the line between two frames is the later one's,
  // whatever the last bit of the sum says)
  const EPS = 1e-9;
  const walk = (c, u, from, to, step) => { for (let i = from; i !== to; i += step) { u -= c.durations[i]; if (u < -EPS) return i; } return to - step; };
  const frameAt = (c, t) => {
    const n = c.frames.length;
    if (n === 1) return 0;
    if (c.loop === 'pingpong') {
      // there and back without showing either end twice: the way back is the frames between
      const back = c.total - c.durations[0] - c.durations[n - 1], period = c.total + back;
      let u = period > 0 ? t % period : 0;
      if (period - u < EPS) u = 0;
      if (u < c.total - EPS) return walk(c, u, 0, n, 1);
      return n > 2 ? walk(c, u - c.total, n - 2, 0, -1) : 0;
    }
    let u = c.loop ? t % c.total : t;
    if (c.loop && c.total - u < EPS) u = 0;
    return walk(c, u, 0, n, 1);
  };
  const api = {
    speed, playing: false, done: false,
    get clip() { return now ? now.name : null; },
    /** The sheet's frame to show (its number). */
    get frame() { return now ? now.frames[k] : 0; },
    get time() { return at; },
    set time(t) { at = Math.max(0, number(t)); if (now) k = frameAt(now, at); },
    /** Start a clip. The one already playing carries on unless restart; from: seconds into it. */
    play(name, { restart = false, speed: s, from = 0 } = {}) {
      if (s != null) api.speed = s;
      if (now && now.name === name && !restart && !api.done) { api.playing = true; return api; }
      now = find(name); at = Math.max(0, number(from)); k = frameAt(now, at); api.playing = true; api.done = false;
      onFrame?.(now.frames[k], now.name);
      return api;
    },
    stop() { api.playing = false; return api; },
    /** Move time on. → true when another frame is to be shown. */
    update(dt) {
      if (!now || !api.playing || api.done) return false;
      at += dt * api.speed;
      const was = k;
      if (now.loop === true || now.loop === 'pingpong') k = frameAt(now, at);
      else if (at >= now.total) { k = now.frames.length - 1; at = now.total; api.done = true; api.playing = false; if (k !== was) onFrame?.(now.frames[k], now.name); onEnd?.(now.name); return k !== was; }
      else k = frameAt(now, at);
      if (k !== was) { onFrame?.(now.frames[k], now.name); return true; }
      return false;
    },
  };
  if (clip) api.play(clip);
  return api;
}

/**
 * What a packer wrote beside its picture → a sheet. Read: TexturePacker's JSON (hash and array: trimmed and
 * turned frames, pivots) and Aseprite's (each frame's duration, and its tags as clips: forward, reverse, pingpong).
 * picture: the Texture the file speaks of (none: a sheet of numbers, its size from the file). options as sheet() takes.
 */
export function parseSheet(json, picture = null, options = {}) {
  const data = typeof json === 'string' ? JSON.parse(json) : json;
  if (!data || !data.frames) throw new Error('[clarity-gl] parseSheet(): not a sheet (no "frames")');
  const rows = Array.isArray(data.frames) ? data.frames.map((f, i) => [f.filename ?? String(i), f]) : Object.entries(data.frames);
  const frames = {}, order = [];
  for (const [name, f] of rows) {
    const r = f.frame ?? f;
    const src = f.sourceSize ? [f.sourceSize.w, f.sourceSize.h] : null, off = f.spriteSourceSize ? [f.spriteSourceSize.x, f.spriteSourceSize.y] : null;
    // a trimmed frame keeps the size it is drawn at in spriteSourceSize (a turned one's `frame` may be written either way round)
    const w = f.spriteSourceSize?.w ?? r.w, h = f.spriteSourceSize?.h ?? r.h;
    frames[name] = { x: r.x, y: r.y, w, h, rotated: !!f.rotated, source: src ?? undefined, offset: off ?? undefined, pivot: f.pivot ? [f.pivot.x, 1 - f.pivot.y] : undefined, duration: f.duration != null ? f.duration / 1000 : undefined };
    order.push(name);
  }
  const size = data.meta?.size;
  const out = sheet(picture, { width: picture?.width ?? size?.w, height: picture?.height ?? size?.h, ...options, frames });
  for (const tag of data.meta?.frameTags ?? []) {
    const list = [];
    for (let i = tag.from; i <= tag.to; i++) list.push(order[i]);
    const dir = String(tag.direction ?? 'forward');
    if (dir === 'reverse' || dir === 'pingpong_reverse') list.reverse();
    out.clip(tag.name, { frames: list, loop: dir.startsWith('pingpong') ? 'pingpong' : tag.repeat ? Number(tag.repeat) !== 1 : true });
  }
  out.image = data.meta?.image ?? null;
  return out;
}

/**
 * A picture for sprites and tiles: no smaller copies (they would mix neighbouring frames), its edge not repeated.
 * filter: 'nearest' (drawn pixel for pixel: pixel art) | 'linear'. → a Texture
 */
export async function loadPicture(url, { filter = 'nearest', wrap = 'clamp', srgb = true, fetch: get = globalThis.fetch } = {}) {
  const res = await get(url);
  if (!res.ok) throw new Error(`[clarity-gl] could not load ${url}: ${res.status}`);
  const picture = await createImageBitmap(await res.blob(), { premultiplyAlpha: 'none', colorSpaceConversion: 'none' });
  return new Texture({ width: picture.width, height: picture.height, data: picture, format: srgb ? 'srgb8' : 'rgba8', filter, wrap, mipmap: false });
}

/**
 * Fetch a sheet. url: a .json a packer wrote (its picture is fetched from beside it), or a picture, cut by
 * `frame`/`frames`. options: what sheet() takes, and filter ('nearest': pixel art, the default; 'linear').
 */
export async function loadSheet(url, { filter = 'nearest', fetch: get = globalThis.fetch, ...options } = {}) {
  if (/\.json(\?|#|$)/i.test(url)) {
    const res = await get(url);
    if (!res.ok) throw new Error(`[clarity-gl] could not load ${url}: ${res.status}`);
    const data = await res.json(), image = options.image ?? data.meta?.image;
    if (!image) throw new Error(`[clarity-gl] ${url} does not say which picture it cuts (meta.image): give { image }`);
    const picture = await loadPicture(new URL(image, new URL(url, globalThis.location?.href ?? 'http://localhost/')).href, { filter, fetch: get });
    return parseSheet(data, picture, options);
  }
  return sheet(await loadPicture(url, { filter, fetch: get }), options);
}
