// @clarity-js/engine/view — how the kits after the first two are drawn on a canvas and played with keys, a
// pointer, touch and a pad. Each skin is made per game (it may keep a camera) and is given the view's tools:
//   env: { sim, pal, look, style, tileFill, rgba, shade, round, lum, act(name, ...args), canvas }
// A skin has draw(c, w, h, dt), hud(report) → [left, right], and may have keys(e, down) → handled,
// pointer.{ down, move, up }(x, y, e), pad: [{ label, aria, hold: [dx, dy, button] | 'name' }] and params/docs
// for the agent's contract.

const TAU = Math.PI * 2;
const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

/** Held keys as a stick: arrows or WASD give (dx, dy); space (or Enter) the button. */
function stick(env, send) {
  const held = { l: 0, r: 0, u: 0, d: 0, b: false };
  const map = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'u', w: 'u', W: 'u', ArrowDown: 'd', s: 'd', S: 'd' };
  const push = () => send(held.r - held.l, held.d - held.u, held.b);
  return {
    held,
    keys(e, down) {
      if (map[e.key]) held[map[e.key]] = down ? 1 : 0;
      else if (e.key === ' ' || e.key === 'Enter' || e.key === 'j' || e.key === 'J') held.b = down;
      else return false;
      push();
      return true;
    },
    pad(dx, dy, b, on) {
      if (dx < 0) held.l = on ? 1 : 0; if (dx > 0) held.r = on ? 1 : 0; if (dy < 0) held.u = on ? 1 : 0; if (dy > 0) held.d = on ? 1 : 0; if (b) held.b = on;
      push();
    },
  };
}

function face(c, x, y, r, ink, look = 0) {
  c.fillStyle = ink;
  for (const ex of [-0.32, 0.32]) { c.beginPath(); c.arc(x + r * ex + look * r * 0.15, y - r * 0.12, r * 0.14, 0, TAU); c.fill(); }
}

// ─── top-down ────────────────────────────────────────────────────────────────

function topDown(env) {
  const { pal, look, tileFill, rgba, shade, round, art } = env;
  const st = stick(env, (dx, dy, b) => env.act('input', dx, dy, b));
  let cx = null, cy = null, t = 0;
  return {
    keys: st.keys,
    pad: [{ label: '◀', aria: 'left', stick: [-1, 0, false] }, { label: '▲', aria: 'up', stick: [0, -1, false] }, { label: '▼', aria: 'down', stick: [0, 1, false] }, { label: '▶', aria: 'right', stick: [1, 0, false] }, { label: '⚔', aria: 'attack', stick: [0, 0, true], right: true }],
    padPress: st.pad,
    hud: (r) => `♥ ${r.hp}   ${r.keys ? '⚿ ' + r.keys + '   ' : ''}◆ ${r.gems}${r.needGems ? '/' + r.needGems : ''}`,
    params: { input: ['dx', 'dy', 'attack'], attack: ['dx', 'dy'] },
    docs: { input: 'Hold a direction (dx, dy from -1 to 1; dy -1 is up) and attack (true/false) until the next input', attack: 'Swing once toward (dx, dy)' },
    draw(c, w, h, dt) {
      const s = env.sim.state; t += dt;
      const ts = clamp(Math.floor(Math.min(w, h) / 13), 18, 52);
      cx = cx == null ? s.x : cx + (s.x - cx) * Math.min(1, dt * 8); cy = cy == null ? s.y : cy + (s.y - cy) * Math.min(1, dt * 8);
      const ox = w / 2 - cx * ts, oy = h / 2 + 18 - cy * ts;
      const x0 = Math.max(0, Math.floor(-ox / ts) - 1), x1 = Math.min(s.w, Math.ceil((w - ox) / ts) + 1), y0 = Math.max(0, Math.floor(-oy / ts) - 1), y1 = Math.min(s.h, Math.ceil((h - oy) / ts) + 1);
      for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
        const v = s.walls[y * s.w + x], px = ox + x * ts, py = oy + y * ts;
        if (v === 1) {
          const below = y + 1 < s.h && s.walls[(y + 1) * s.w + x] !== 1;
          if (art?.draw(c, below && art.has('wallFront') ? 'wallFront' : 'wall', px, py, ts + 0.5, ts + 0.5, { t })) continue;
          c.fillStyle = shade(pal[0], -0.05); c.fillRect(px, py, ts + 0.5, ts + 0.5);
          if (below) { c.fillStyle = shade(pal[0], -0.35); c.fillRect(px, py + ts * 0.62, ts + 0.5, ts * 0.38 + 0.5); }
        } else {
          if (!art?.draw(c, 'floor', px, py, ts + 0.5, ts + 0.5, { t, key: (x * 7 + y * 13) % 4 })) { c.fillStyle = (x + y) % 2 ? rgba(look.ink, 0.05) : rgba(look.ink, 0.085); c.fillRect(px, py, ts + 0.5, ts + 0.5); }
          if (v === 2 && art?.draw(c, 'locked', px, py, ts + 0.5, ts + 0.5, { t })) continue;
          if (v === 2) { tileFill(c, px + 2, py + 2, ts - 4, pal[4] ?? pal[2], 'door'); c.fillStyle = look.background; c.beginPath(); c.arc(px + ts / 2, py + ts * 0.42, ts * 0.1, 0, TAU); c.fill(); c.fillRect(px + ts * 0.46, py + ts * 0.45, ts * 0.08, ts * 0.22); }
        }
      }
      const sx = (x) => ox + x * ts, sy = (y) => oy + y * ts;
      // a picture of a part, in the cell it stands in the middle of (false: no picture, the shape is drawn)
      const pic = (role, x, y, o) => !!art && art.draw(c, role, sx(x) - ts / 2, sy(y) - ts / 2, ts, ts, o);
      // the way out: a ring that glows when it is open
      const open = s.gemsGot >= s.needGems;
      if (!pic(open && art?.has('exitOpen') ? 'exitOpen' : 'exit', s.exit.x, s.exit.y, { t })) {
        c.strokeStyle = open ? pal[2] : rgba(look.ink, 0.3); c.lineWidth = ts * 0.12;
        c.beginPath(); c.arc(sx(s.exit.x), sy(s.exit.y), ts * (0.32 + (open ? Math.sin(t * 4) * 0.04 : 0)), 0, TAU); c.stroke();
      }
      for (const k of s.keys) if (!k.got) { if (pic('key', k.x, k.y, { t })) continue; const bob = Math.sin(t * 3 + k.x) * ts * 0.05; c.strokeStyle = pal[4] ?? pal[2]; c.lineWidth = ts * 0.09; c.beginPath(); c.arc(sx(k.x) - ts * 0.12, sy(k.y) + bob, ts * 0.13, 0, TAU); c.stroke(); c.beginPath(); c.moveTo(sx(k.x), sy(k.y) + bob); c.lineTo(sx(k.x) + ts * 0.25, sy(k.y) + bob); c.stroke(); }
      for (const g of s.gems) if (!g.got) { if (pic('gem', g.x, g.y, { t, key: Math.floor(g.x + g.y) })) continue; const gx = sx(g.x), gy = sy(g.y) + Math.sin(t * 3 + g.y) * ts * 0.05, r = ts * 0.18; c.fillStyle = pal[2]; c.beginPath(); c.moveTo(gx, gy - r); c.lineTo(gx + r, gy); c.lineTo(gx, gy + r); c.lineTo(gx - r, gy); c.closePath(); c.fill(); }
      for (const hh of s.hearts) if (!hh.got) { if (pic('heart', hh.x, hh.y, { t })) continue; const hx = sx(hh.x), hy = sy(hh.y), r = ts * 0.12; c.fillStyle = pal[1]; c.beginPath(); c.arc(hx - r * 0.6, hy - r * 0.2, r * 0.7, 0, TAU); c.arc(hx + r * 0.6, hy - r * 0.2, r * 0.7, 0, TAU); c.moveTo(hx - r * 1.3, hy); c.lineTo(hx, hy + r * 1.4); c.lineTo(hx + r * 1.3, hy); c.fill(); }
      for (const e of s.enemies) {
        if (!e.alive) continue;
        if (pic(e.kind === 'chaser' ? 'chaser' : 'sentry', e.x, e.y, { t, flip: s.x < e.x })) continue;
        const ex = sx(e.x), ey = sy(e.y), r = ts * 0.34;
        c.fillStyle = rgba('#000000', 0.15); c.beginPath(); c.ellipse(ex, ey + r * 0.9, r * 0.8, r * 0.25, 0, 0, TAU); c.fill();
        if (e.kind === 'chaser') { c.fillStyle = e.cool > 0.5 ? shade(pal[1], 0.4) : pal[1]; round(c, ex - r, ey - r, r * 2, r * 2, r * 0.8); c.fill(); }
        else { c.fillStyle = pal[3] ?? pal[1]; round(c, ex - r, ey - r * 1.1, r * 2, r * 2.1, r * 0.3); c.fill(); }
        face(c, ex, ey, r, look.background, Math.sign(s.x - e.x));
      }
      for (const sh of s.shots) { if (pic('shot', sh.x, sh.y, { t })) continue; c.fillStyle = pal[1]; c.beginPath(); c.arc(sx(sh.x), sy(sh.y), ts * 0.1, 0, TAU); c.fill(); }
      // the walker, blinking while hurt, its swing an arc in front
      const drawn = !(s.hurt > 0 && Math.floor(t * 12) % 2);
      if (drawn && pic('hero', s.x, s.y, { t, flip: s.fx < 0, state: s.hurt > 0 ? 'hurt' : s.swing > 0 ? 'attack' : s.ix || s.iy ? 'walk' : 'idle' })) { /* its picture stands for it */ }
      else if (drawn) {
        const px = sx(s.x), py = sy(s.y), r = ts * 0.33;
        c.fillStyle = rgba('#000000', 0.18); c.beginPath(); c.ellipse(px, py + r * 0.95, r * 0.8, r * 0.25, 0, 0, TAU); c.fill();
        c.fillStyle = pal[3] ?? pal[2]; c.beginPath(); c.arc(px, py, r, 0, TAU); c.fill();
        c.fillStyle = look.background; c.beginPath(); c.arc(px + s.fx * r * 0.45, py + s.fy * r * 0.45, r * 0.22, 0, TAU); c.fill();
      }
      if (s.swing > 0) { const a = Math.atan2(s.fy, s.fx); c.strokeStyle = rgba(look.ink, 0.6); c.lineWidth = ts * 0.1; c.beginPath(); c.arc(sx(s.x), sy(s.y), ts * s.cfg.reach * 0.9, a - 0.9, a + 0.9); c.stroke(); }
    },
  };
}

// ─── shmup ───────────────────────────────────────────────────────────────────

function shmup(env) {
  const { pal, look, rgba, shade, round, style, art } = env;
  const st = stick(env, (dx, dy, b) => env.act('input', dx, dy, b));
  const stars = Array.from({ length: 70 }, (_, i) => ({ x: ((i * 7919) % 1000) / 1000, y: ((i * 104729) % 1000) / 1000, z: 0.3 + ((i * 31) % 10) / 14 }));
  let geo = null, drag = null;
  return {
    keys: st.keys,
    hud: (r) => `${'♥'.repeat(Math.max(0, r.lives))}   ${r.boss?.on ? 'boss ' + Math.round((r.boss.hp / r.boss.max) * 100) + '%' : r.killed + ' down'}`,
    params: { input: ['dx', 'dy', 'focus'] },
    docs: { input: 'Hold a direction (dx, dy from -1 to 1; dy -1 is up) and focus (true: slow, for threading between shots) until the next input. The ship fires by itself.' },
    pointer: {
      // a finger drags the ship: it follows where the finger moves, at the ship's own speed
      down(x, y) { drag = { x, y }; },
      move(x, y) { if (!drag || !geo) return; const s = env.sim.state, tx = (x - geo.ox) / geo.u, ty = (y - geo.oy) / geo.u - 1.2; const dx = tx - s.x, dy = ty - s.y; env.act('input', clamp(dx * 2, -1, 1), clamp(dy * 2, -1, 1), false); },
      up() { drag = null; env.act('input', 0, 0, false); },
    },
    draw(c, w, h, dt) {
      const s = env.sim.state, u = Math.min(h / 16, w / s.W), fw = s.W * u, ox = (w - fw) / 2, oy = (h - 16 * u) / 2;
      geo = { u, ox, oy };
      c.fillStyle = shade(look.background, look.glow ? 0.04 : -0.04); c.fillRect(ox, oy, fw, 16 * u);
      for (const p of stars) { const y = ((p.y + s.scroll * 0.06 * p.z) % 1) * 16 * u + oy; c.fillStyle = rgba(look.ink, 0.12 + p.z * 0.25); c.fillRect(ox + p.x * fw, y, Math.max(1, p.z * 2.2), Math.max(1, p.z * 2.2 * (look.glow ? 3 : 1))); }
      const X = (x) => ox + x * u, Y = (y) => oy + y * u;
      for (const it of s.items) { if (art?.draw(c, 'item', X(it.x) - u * 0.4, Y(it.y) - u * 0.4, u * 0.8, u * 0.8, { t: s.t })) continue; c.fillStyle = pal[2]; round(c, X(it.x) - u * 0.3, Y(it.y) - u * 0.2, u * 0.6, u * 0.4, u * 0.2); c.fill(); c.fillStyle = look.background; c.font = `800 ${Math.round(u * 0.3)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('P', X(it.x), Y(it.y) + 1); }
      for (const f of s.foes) {
        const fx = X(f.x), fy = Y(f.y), r = u * 0.42;
        if (art?.draw(c, 'foe', fx - u / 2, fy - u / 2, u, u, { t: s.t, state: f.kind })) continue;
        c.fillStyle = f.hp < f.max ? shade(pal[1], 0.35) : f.kind === 'dive' ? (pal[4] ?? pal[1]) : f.kind === 'sine' ? (pal[3] ?? pal[1]) : pal[1];
        if (look.glow) { c.shadowColor = c.fillStyle; c.shadowBlur = u * look.glow; }
        c.beginPath();
        if (f.kind === 'dive') { c.moveTo(fx, fy + r); c.lineTo(fx + r, fy - r * 0.6); c.lineTo(fx - r, fy - r * 0.6); }
        else if (f.kind === 'column') { c.rect(fx - r * 0.8, fy - r * 0.8, r * 1.6, r * 1.6); }
        else { c.moveTo(fx, fy - r); c.lineTo(fx + r, fy); c.lineTo(fx, fy + r); c.lineTo(fx - r, fy); }
        c.closePath(); c.fill(); c.shadowBlur = 0;
      }
      const b = s.boss;
      if (b && b.on && b.hp > 0) {
        const bx = X(b.x), by = Y(b.y), r = u * 1.4;
        if (!art?.draw(c, 'boss', bx - r, by - r * 0.7, r * 2, r * 1.4, { t: s.t })) {
          c.fillStyle = pal[1]; if (look.glow) { c.shadowColor = pal[1]; c.shadowBlur = u * look.glow * 2.5; }
          round(c, bx - r, by - r * 0.7, r * 2, r * 1.4, r * 0.5); c.fill(); c.shadowBlur = 0;
          c.fillStyle = pal[4] ?? pal[2]; c.beginPath(); c.arc(bx, by, r * 0.35, 0, TAU); c.fill();
        }
        c.fillStyle = rgba(look.ink, 0.2); c.fillRect(ox + u, oy + u * 0.6, fw - 2 * u, u * 0.18);
        c.fillStyle = pal[1]; c.fillRect(ox + u, oy + u * 0.6, (fw - 2 * u) * (b.hp / b.max), u * 0.18);
      }
      c.strokeStyle = pal[2]; c.lineWidth = Math.max(2, u * 0.1);
      for (const sh of s.shots) { if (art?.draw(c, 'shot', X(sh.x) - u * 0.15, Y(sh.y) - u * 0.1, u * 0.3, u * 0.6, { t: s.t })) continue; c.beginPath(); c.moveTo(X(sh.x), Y(sh.y)); c.lineTo(X(sh.x), Y(sh.y) + u * 0.45); c.stroke(); }
      for (const bl of s.bullets) { const br = bl.r * u * 1.2; if (art?.draw(c, 'bullet', X(bl.x) - br, Y(bl.y) - br, br * 2, br * 2, { t: s.t })) continue; c.fillStyle = pal[4] ?? pal[1]; if (look.glow) { c.shadowColor = c.fillStyle; c.shadowBlur = u * look.glow * 1.2; } c.beginPath(); c.arc(X(bl.x), Y(bl.y), bl.r * u * 1.2, 0, TAU); c.fill(); c.shadowBlur = 0; c.fillStyle = look.background; c.beginPath(); c.arc(X(bl.x), Y(bl.y), bl.r * u * 0.5, 0, TAU); c.fill(); }
      const drawn = !(s.hurt > 0 && Math.floor(s.t * 12) % 2);
      if (drawn && art?.draw(c, 'ship', X(s.x) - u / 2, Y(s.y) - u / 2, u, u, { t: s.t })) { if (s.focus) { c.fillStyle = look.ink; c.beginPath(); c.arc(X(s.x), Y(s.y), s.cfg.hitbox * u, 0, TAU); c.fill(); } }
      else if (drawn) {
        const px = X(s.x), py = Y(s.y), r = u * 0.5;
        c.fillStyle = pal[3] ?? pal[2]; c.beginPath(); c.moveTo(px, py - r * 1.2); c.lineTo(px + r, py + r * 0.8); c.lineTo(px, py + r * 0.4); c.lineTo(px - r, py + r * 0.8); c.closePath(); c.fill();
        c.fillStyle = pal[4] ?? pal[2]; c.beginPath(); c.arc(px, py + r * 0.9 + Math.random() * r * 0.2, r * 0.18, 0, TAU); c.fill();
        if (s.focus) { c.fillStyle = look.ink; c.beginPath(); c.arc(px, py, s.cfg.hitbox * u, 0, TAU); c.fill(); }
      }
      // outside the field: the page's own background
      c.fillStyle = rgba(look.background, 0.85); c.fillRect(0, 0, ox, h); c.fillRect(ox + fw, 0, w - ox - fw, h);
    },
  };
}

// ─── racing ──────────────────────────────────────────────────────────────────

function racing(env) {
  const { pal, look, rgba, shade, round } = env;
  const held = { l: 0, r: 0, up: 0, down: 0 };
  const send = (touch) => env.act('input', held.r - held.l, held.down ? -1 : held.up || touch ? 1 : 0);
  let touching = false;
  const pointAt = (s, d) => { const tr = s.track, k = ((d % tr.total) + tr.total) % tr.total / tr.total * tr.n, i = Math.floor(k), f = k - i, a = tr.pts[i % tr.n], b = tr.pts[(i + 1) % tr.n]; return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, h: Math.atan2(b.y - a.y, b.x - a.x) }; };
  let cam = null;
  const car = (c, x, y, h, color, scale) => { c.save(); c.translate(x, y); c.rotate(h); c.fillStyle = rgba('#000000', 0.25); round(c, -1.15 * scale, -0.62 * scale + 0.15 * scale, 2.3 * scale, 1.24 * scale, 0.4 * scale); c.fill(); c.fillStyle = color; round(c, -1.1 * scale, -0.6 * scale, 2.2 * scale, 1.2 * scale, 0.4 * scale); c.fill(); c.fillStyle = rgba('#ffffff', 0.55); round(c, 0.1 * scale, -0.45 * scale, 0.55 * scale, 0.9 * scale, 0.2 * scale); c.fill(); c.restore(); };
  return {
    keys(e, down) {
      const k = { ArrowLeft: 'l', a: 'l', A: 'l', ArrowRight: 'r', d: 'r', D: 'r', ArrowUp: 'up', w: 'up', W: 'up', ArrowDown: 'down', s: 'down', S: 'down', ' ': 'down' }[e.key];
      if (!k) return false; held[k] = down ? 1 : 0; send(touching); return true;
    },
    pad: [{ label: '◀', aria: 'steer left', key: 'l' }, { label: '▶', aria: 'steer right', key: 'r' }, { label: '■', aria: 'brake', key: 'down', right: true }],
    padPress(btn, on) { touching = true; held[btn.key] = on ? 1 : 0; send(true); },
    hud: (r) => `lap ${r.lap}/${r.laps}   place ${r.place}/${r.of}${r.want < r.of ? ' (top ' + r.want + ')' : ''}   ${r.t.toFixed(1)} s`,
    params: { input: ['steer', 'throttle'] },
    docs: { input: 'Hold the wheel (steer -1 left … 1 right) and the pedals (throttle 1, brake -1) until the next input' },
    draw(c, w, h, dt) {
      const s = env.sim.state, tr = s.track, scale = Math.min(w, h) / 46;
      cam = cam ?? { x: s.x, y: s.y, h: s.h };
      cam.x += (s.x - cam.x) * Math.min(1, dt * 10); cam.y += (s.y - cam.y) * Math.min(1, dt * 10);
      let dh = s.h - cam.h; dh = Math.atan2(Math.sin(dh), Math.cos(dh)); cam.h += dh * Math.min(1, dt * 4);
      c.fillStyle = shade(pal[3] ?? '#8ab17d', -0.25); c.fillRect(0, 0, w, h);
      c.save(); c.translate(w / 2, h * 0.68); c.scale(scale, scale); c.rotate(-cam.h - Math.PI / 2); c.translate(-cam.x, -cam.y);
      const path = () => { c.beginPath(); tr.pts.forEach((p, i) => (i ? c.lineTo(p.x, p.y) : c.moveTo(p.x, p.y))); c.closePath(); };
      c.lineJoin = 'round';
      path(); c.strokeStyle = '#ffffff'; c.lineWidth = s.width + 1.6; c.stroke();
      path(); c.strokeStyle = pal[1]; c.setLineDash([2, 2]); c.lineWidth = s.width + 1.6; c.stroke(); c.setLineDash([]);
      path(); c.strokeStyle = '#3b3f46'; c.lineWidth = s.width; c.stroke();
      path(); c.strokeStyle = rgba('#ffffff', 0.35); c.lineWidth = 0.25; c.setLineDash([2.5, 3]); c.stroke(); c.setLineDash([]);
      // the start: a checked line across
      const p0 = tr.pts[0];
      for (let k = -4; k < 4; k++) for (let j = 0; j < 2; j++) { c.fillStyle = (k + j) % 2 ? '#ffffff' : '#111111'; const ax = p0.x + Math.cos(p0.h + Math.PI / 2) * (k + 0.5) * s.width / 8 + Math.cos(p0.h) * (j - 1) * 0.6, ay = p0.y + Math.sin(p0.h + Math.PI / 2) * (k + 0.5) * s.width / 8 + Math.sin(p0.h) * (j - 1) * 0.6; c.fillRect(ax - 0.3, ay - 0.3, 0.6, 0.6); }
      s.rivals.forEach((r, i) => { const p = pointAt(s, r.d), lane = ((i % 3) - 1) * s.width * 0.25; car(c, p.x + Math.cos(p.h + Math.PI / 2) * lane, p.y + Math.sin(p.h + Math.PI / 2) * lane, p.h, [pal[1], pal[4] ?? pal[0], pal[0], pal[3]][i % 4], 1); });
      car(c, s.x, s.y, s.h, pal[2], 1);
      c.restore();
      // a map of the track in a corner
      const xs = tr.pts.map((p) => p.x), ys = tr.pts.map((p) => p.y), mx = Math.min(...xs), my = Math.min(...ys), sz = Math.min(110, w * 0.22) / Math.max(Math.max(...xs) - mx, Math.max(...ys) - my);
      const MX = (x) => 14 + (x - mx) * sz, MY = (y) => h - 14 - (Math.max(...ys) - my) * sz + (y - my) * sz;
      c.beginPath(); tr.pts.forEach((p, i) => (i ? c.lineTo(MX(p.x), MY(p.y)) : c.moveTo(MX(p.x), MY(p.y)))); c.closePath(); c.strokeStyle = rgba('#ffffff', 0.7); c.lineWidth = 3; c.stroke();
      for (const r of s.rivals) { const p = pointAt(s, r.d); c.fillStyle = pal[1]; c.beginPath(); c.arc(MX(p.x), MY(p.y), 3, 0, TAU); c.fill(); }
      c.fillStyle = pal[2]; c.beginPath(); c.arc(MX(s.x), MY(s.y), 4, 0, TAU); c.fill();
    },
  };
}

// ─── cards and boards ────────────────────────────────────────────────────────

function cardBoard(env) {
  const { pal, look, rgba, shade, round, lum } = env;
  let hits = [], hover = -1, t = 0;
  const cardColor = (k) => (k.c < 0 ? look.ink : pal[[1, 2, 3, 4, 0, 5][k.c] ?? 0] ?? pal[0]);
  const drawCard = (c, x, y, cw, ch, k, faceUp, lifted) => {
    c.save(); c.translate(x, y - (lifted ? ch * 0.12 : 0));
    c.fillStyle = rgba('#000000', 0.18); round(c, 2, 3, cw, ch, cw * 0.12); c.fill();
    if (!faceUp) { c.fillStyle = shade(pal[0], -0.1); round(c, 0, 0, cw, ch, cw * 0.12); c.fill(); c.strokeStyle = rgba('#ffffff', 0.35); c.lineWidth = 2; round(c, cw * 0.12, cw * 0.12, cw * 0.76, ch - cw * 0.24, cw * 0.08); c.stroke(); c.restore(); return; }
    c.fillStyle = '#fbfaf7'; round(c, 0, 0, cw, ch, cw * 0.12); c.fill();
    const col = cardColor(k);
    c.fillStyle = col; round(c, cw * 0.1, cw * 0.1, cw * 0.8, ch - cw * 0.2, cw * 0.08); c.fill();
    c.fillStyle = /^#/.test(col) && lum(col) > 0.45 ? '#1d1d24' : '#ffffff';
    c.font = `800 ${Math.round(cw * 0.5)}px system-ui,sans-serif`; c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(k.c < 0 ? '★' : String(k.r), cw / 2, ch / 2 + 1);
    c.restore();
  };
  return {
    keys(e, down) {
      if (!down) return false;
      const s = env.sim.state;
      if (s.goal === 'line') { const n = Number(e.key); if (n >= 1 && n <= s.board.w) { env.act('drop', n - 1); return true; } if (e.key === 'ArrowLeft') { hover = Math.max(0, (hover < 0 ? 0 : hover) - 1); return true; } if (e.key === 'ArrowRight') { hover = Math.min(s.board.w - 1, hover + 1); return true; } if ((e.key === ' ' || e.key === 'Enter') && hover >= 0) { env.act('drop', hover); return true; } return false; }
      const n = Number(e.key); if (n >= 1 && n <= 9) { env.act('play', n - 1); return true; }
      if (e.key === 'd' || e.key === 'D' || e.key === ' ') { env.act('draw'); return true; }
      return false;
    },
    pointer: {
      move(x) { const s = env.sim.state; if (s.goal === 'line') { const h = hits.find((k) => x >= k.x && x < k.x + k.w); hover = h ? h.col : -1; } },
      down(x, y) { const h = hits.find((k) => x >= k.x && x < k.x + k.w && y >= k.y && y < k.y + k.h); if (!h) return; if (h.act === 'drop') env.act('drop', h.col); else if (h.act === 'play') env.act('play', h.i); else env.act('draw'); },
    },
    hud: (r) => (r.goal === 'line' ? `${r.inRow} in a row wins` : `${r.hand.length} in hand · rival ${r.rivals.join(', ')}`),
    params: { play: ['i', 'color'], draw: [], drop: ['col'] },
    docs: { play: 'Play the i-th card of your hand (0 first); a wild (c -1) names a colour', draw: 'Draw a card; the turn passes', drop: 'Drop a token into a column (0 is the left)' },
    draw(c, w, h, dt) {
      const s = env.sim.state; t += dt; hits = [];
      if (s.goal === 'line') {
        const b = s.board, cs = Math.floor(Math.min((w - 40) / b.w, (h - 90) / (b.h + 0.6))), bw = cs * b.w, bh = cs * b.h, ox = (w - bw) / 2, oy = 56 + cs * 0.6;
        if (hover >= 0) { c.fillStyle = rgba(pal[1], 0.5); c.beginPath(); c.arc(ox + (hover + 0.5) * cs, oy - cs * 0.45, cs * 0.32, 0, TAU); c.fill(); }
        c.fillStyle = pal[0]; round(c, ox - 8, oy - 8, bw + 16, bh + 16, 14); c.fill();
        for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) {
          const v = b.cells[y * b.w + x], px = ox + (x + 0.5) * cs, py = oy + (y + 0.5) * cs;
          c.fillStyle = v === 1 ? pal[1] : v === 2 ? (pal[4] ?? pal[2]) : look.background;
          c.beginPath(); c.arc(px, py, cs * 0.38, 0, TAU); c.fill();
          if (b.last === y * b.w + x) { c.strokeStyle = rgba('#ffffff', 0.8); c.lineWidth = 3; c.stroke(); }
        }
        for (let x = 0; x < b.w; x++) hits.push({ act: 'drop', col: x, x: ox + x * cs, y: 0, w: cs, h });
        return;
      }
      const g = s.cards, cw = clamp(Math.floor(w / 9), 44, 86), ch = Math.round(cw * 1.4);
      // rivals' hands, face down, along the top
      g.hands.slice(1).forEach((hand, p) => { const n = hand.length, span = Math.min(w * 0.6, n * cw * 0.35), x0 = w / 2 - span / 2 + (p - (g.hands.length - 2) / 2) * w * 0.3; hand.forEach((_, i) => drawCard(c, x0 + (i / Math.max(1, n - 1)) * (span - cw * 0.5), 48, cw * 0.7, ch * 0.7, null, false)); });
      // the pile and the deck in the middle
      const top = g.pile[g.pile.length - 1], cy = h * 0.42 - ch / 2;
      drawCard(c, w / 2 + 8, cy, cw, ch, top.c < 0 ? { c: g.color, r: '★' } : top, true);
      if (top.c < 0) { c.fillStyle = cardColor({ c: g.color }); c.beginPath(); c.arc(w / 2 + 8 + cw / 2, cy - 12, 7, 0, TAU); c.fill(); }
      drawCard(c, w / 2 - cw - 8, cy, cw, ch, null, false);
      c.fillStyle = look.ink; c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'center'; c.fillText(`${g.deck.length} left · draw`, w / 2 - cw / 2 - 8, cy + ch + 16);
      hits.push({ act: 'draw', x: w / 2 - cw - 8, y: cy, w: cw, h: ch });
      // your hand, the cards you can play raised
      const hand = g.hands[0], n = hand.length, gap = Math.min(cw + 8, (w - 40 - cw) / Math.max(1, n - 1)), x0 = w / 2 - ((n - 1) * gap + cw) / 2, hy = h - ch - 22;
      hand.forEach((k, i) => { const ok = k.c < 0 || k.c === g.color || k.r === top.r; drawCard(c, x0 + i * gap, hy, cw, ch, k, true, ok); hits.push({ act: 'play', i, x: x0 + i * gap, y: hy - ch * 0.12, w: i === n - 1 ? cw : gap, h: ch * 1.12 }); });
      hits.reverse();
    },
  };
}

// ─── explore-3d: a small world, drawn as a diorama from above and to the side ─

function explore(env) {
  const { pal, look, rgba, shade } = env;
  const st = stick(env, (dx, dy, b) => env.act('input', dx, dy, b));
  let cx = null, cy = null, t = 0, saidAt = -9, lastSaid = null;
  const ground = (hgt, x, y) => { const k = clamp(hgt / 6, 0, 1); const base = k < 0.18 ? (pal[2] ?? '#f2cc8f') : k < 0.6 ? (pal[3] ?? pal[0]) : k < 0.85 ? pal[0] : shade(pal[5] ?? pal[0], 0.3); return shade(base, ((x * 7 + y * 13) % 5) * 0.012 - 0.02); };
  return {
    keys: st.keys,
    pad: [{ label: '◀', aria: 'west', stick: [-1, 0, false] }, { label: '▲', aria: 'north', stick: [0, -1, false] }, { label: '▼', aria: 'south', stick: [0, 1, false] }, { label: '▶', aria: 'east', stick: [1, 0, false] }, { label: '💬', aria: 'talk', stick: [0, 0, true], right: true }],
    padPress: st.pad,
    hud: (r) => `found ${r.delivered + r.carrying}/${r.items}${r.carrying ? ' · bring it home' : ''}`,
    params: { input: ['dx', 'dy', 'talk'], talk: [] },
    docs: { input: 'Hold a direction (dx east, dy south, each -1 … 1) and talk (true) until the next input', talk: 'Talk to whoever stands next to you: they say where something lost is' },
    draw(c, w, h, dt) {
      const s = env.sim.state; t += dt;
      if (s.said !== lastSaid) { lastSaid = s.said; saidAt = t; }
      const a = clamp(Math.min(w, h) / 20, 14, 34), b = a * 0.5, hz = a * 0.55;
      cx = cx == null ? s.x : cx + (s.x - cx) * Math.min(1, dt * 6); cy = cy == null ? s.y : cy + (s.y - cy) * Math.min(1, dt * 6);
      const P = (x, y, z) => [w / 2 + (x - cx - (y - cy)) * a, h * 0.52 + (x - cx + (y - cy)) * b - z * hz];
      const sky = c.createLinearGradient(0, 0, 0, h); sky.addColorStop(0, shade(look.background, 0.15)); sky.addColorStop(1, shade(look.background, -0.08)); c.fillStyle = sky; c.fillRect(0, 0, w, h);
      const R = Math.ceil(Math.max(w / a, h / b) / 2) + 2, fx = Math.floor(cx), fy = Math.floor(cy);
      const things = new Map();
      for (const o of [...s.props.map((p) => ({ ...p, t: 'prop' })), ...s.items.filter((i) => !i.got).map((i) => ({ ...i, t: 'item' })), ...s.npcs.map((n) => ({ ...n, t: 'npc' }))]) things.set(Math.floor(o.y) * s.w + Math.floor(o.x), o);
      const H = (x, y) => (x < 0 || y < 0 || x >= s.w || y >= s.h ? -1 : s.water[y * s.w + x] ? -0.3 : s.height[y * s.w + x]);
      for (let d = -2 * R; d <= 2 * R; d++) for (let x = fx - R; x <= fx + R; x++) {
        const y = fx + fy + d - x; if (y < fy - R || y > fy + R) continue;
        const inside = x >= 0 && y >= 0 && x < s.w && y < s.h;
        const seen = inside && s.seen[y * s.w + x], z = inside ? H(x, y) : -0.3, far = Math.hypot(x + 0.5 - s.x, y + 0.5 - s.y) > s.fog;
        const top = [P(x, y, z), P(x + 1, y, z), P(x + 1, y + 1, z), P(x, y + 1, z)];
        if (!inside || (inside && s.water[y * s.w + x])) {
          c.fillStyle = shade('#4f8fb5', Math.sin(t * 1.5 + x * 0.7 + y * 0.4) * 0.03 + (inside && !seen ? -0.35 : 0));
          c.beginPath(); top.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill();
          continue;
        }
        const col = ground(z, x, y);
        // the sides that face the eye, where the neighbour is lower
        const zs = H(x, y + 1), ze = H(x + 1, y);
        if (zs < z) { const q = [P(x, y + 1, z), P(x + 1, y + 1, z), P(x + 1, y + 1, Math.max(zs, -0.3)), P(x, y + 1, Math.max(zs, -0.3))]; c.fillStyle = shade(col, -0.22); c.beginPath(); q.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill(); }
        if (ze < z) { const q = [P(x + 1, y, z), P(x + 1, y + 1, z), P(x + 1, y + 1, Math.max(ze, -0.3)), P(x + 1, y, Math.max(ze, -0.3))]; c.fillStyle = shade(col, -0.34); c.beginPath(); q.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill(); }
        c.fillStyle = seen ? col : shade(col, -0.45); c.beginPath(); top.forEach(([px, py], i) => (i ? c.lineTo(px, py) : c.moveTo(px, py))); c.closePath(); c.fill();
        if (seen && far) { c.fillStyle = rgba(look.background, 0.35); c.fill(); }
        // what stands on the cell
        const o = things.get(y * s.w + x), [mx, my] = P(x + 0.5, y + 0.5, z);
        if (x === Math.floor(s.goal.x) && y === Math.floor(s.goal.y)) {
          c.fillStyle = '#f4f1de'; c.fillRect(mx - a * 0.18, my - a * 1.5, a * 0.36, a * 1.5); c.fillStyle = pal[1]; c.fillRect(mx - a * 0.22, my - a * 1.62, a * 0.44, a * 0.2);
          const lit = s.delivered / Math.max(1, s.items.length); c.fillStyle = lit ? rgba('#ffe28a', 0.4 + lit * 0.6) : rgba(look.ink, 0.4); c.beginPath(); c.arc(mx, my - a * 1.75, a * (0.14 + lit * 0.1), 0, TAU); c.fill();
        }
        if (o && (seen || o.t === 'prop')) {
          if (o.t === 'prop' && o.kind === 'tree') { const sz = a * (o.s ?? 1); c.fillStyle = shade(pal[5] ?? '#6b4f3a', -0.3); c.fillRect(mx - sz * 0.06, my - sz * 0.4, sz * 0.12, sz * 0.4); c.fillStyle = shade(pal[0], seen ? 0 : -0.4); c.beginPath(); c.moveTo(mx, my - sz * 1.5); c.lineTo(mx + sz * 0.42, my - sz * 0.3); c.lineTo(mx - sz * 0.42, my - sz * 0.3); c.closePath(); c.fill(); c.fillStyle = rgba('#ffffff', 0.12); c.beginPath(); c.moveTo(mx, my - sz * 1.5); c.lineTo(mx - sz * 0.42, my - sz * 0.3); c.lineTo(mx - sz * 0.1, my - sz * 0.3); c.closePath(); c.fill(); }
          else if (o.t === 'prop') { const sz = a * (o.s ?? 1) * 0.5; c.fillStyle = shade('#9a9a9a', seen ? 0 : -0.4); c.beginPath(); c.moveTo(mx - sz, my); c.lineTo(mx - sz * 0.6, my - sz * 0.9); c.lineTo(mx + sz * 0.5, my - sz); c.lineTo(mx + sz, my - sz * 0.1); c.closePath(); c.fill(); }
          else if (o.t === 'item') { const bob = Math.sin(t * 3 + x) * a * 0.08; c.fillStyle = rgba('#ffe28a', 0.35); c.beginPath(); c.arc(mx, my - a * 0.5 + bob, a * 0.42, 0, TAU); c.fill(); c.fillStyle = pal[4] ?? '#f4a261'; c.beginPath(); c.moveTo(mx, my - a * 0.85 + bob); c.lineTo(mx + a * 0.2, my - a * 0.5 + bob); c.lineTo(mx, my - a * 0.15 + bob); c.lineTo(mx - a * 0.2, my - a * 0.5 + bob); c.closePath(); c.fill(); }
          else if (o.t === 'npc') { c.fillStyle = pal[1]; c.beginPath(); c.ellipse(mx, my - a * 0.4, a * 0.22, a * 0.4, 0, 0, TAU); c.fill(); c.fillStyle = '#f2cc8f'; c.beginPath(); c.arc(mx, my - a * 0.95, a * 0.18, 0, TAU); c.fill(); if (!o.told) { c.fillStyle = look.ink; c.font = `800 ${Math.round(a * 0.5)}px system-ui,sans-serif`; c.textAlign = 'center'; c.fillText('!', mx, my - a * 1.3); } }
        }
        if (x === Math.floor(s.x) && y === Math.floor(s.y)) {
          const [px, py] = P(s.x, s.y, z);
          c.fillStyle = rgba('#000000', 0.22); c.beginPath(); c.ellipse(px, py, a * 0.25, a * 0.12, 0, 0, TAU); c.fill();
          c.fillStyle = pal[2] === look.background ? pal[1] : (pal[4] ?? pal[1]); c.beginPath(); c.ellipse(px, py - a * 0.38, a * 0.2, a * 0.36, 0, 0, TAU); c.fill();
          c.fillStyle = '#f2cc8f'; c.beginPath(); c.arc(px, py - a * 0.85, a * 0.16, 0, TAU); c.fill();
          if (s.carrying) { c.fillStyle = pal[4] ?? '#f4a261'; c.beginPath(); c.arc(px + a * 0.2, py - a * 1.15, a * 0.1, 0, TAU); c.fill(); }
        }
      }
      if (s.said && t - saidAt < 5) {
        c.fillStyle = rgba(look.background, 0.92); env.round(c, 16, h - 76, w - 32, 56, 12); c.fill();
        c.fillStyle = look.ink; c.font = '600 15px system-ui,sans-serif'; c.textAlign = 'left'; c.textBaseline = 'middle'; c.fillText(s.said, 32, h - 48, w - 64);
      }
    },
  };
}

// ─── physics toy ─────────────────────────────────────────────────────────────

function physicsToy(env) {
  const { pal, look, rgba, shade, round } = env;
  let aim = { angle: 40, power: 0.75 }, dragging = false, ghost = null, geo = null;
  const L = { x: 1.5, y: 1.2 };
  return {
    keys(e, down) {
      if (!down) return false;
      const s = env.sim.state;
      if (s.goal === 'topple') {
        if (e.key === 'ArrowUp') aim.angle = clamp(aim.angle + 2, 0, 89); else if (e.key === 'ArrowDown') aim.angle = clamp(aim.angle - 2, 0, 89);
        else if (e.key === 'ArrowRight') aim.power = clamp(aim.power + 0.03, 0.05, 1); else if (e.key === 'ArrowLeft') aim.power = clamp(aim.power - 0.03, 0.05, 1);
        else if (e.key === ' ' || e.key === 'Enter') env.act('throw', aim.angle, aim.power); else return false;
        return true;
      }
      ghost = ghost ?? s.px;
      if (e.key === 'ArrowLeft') ghost -= 0.1; else if (e.key === 'ArrowRight') ghost += 0.1; else if (e.key === ' ' || e.key === 'Enter') env.act('drop', ghost); else return false;
      return true;
    },
    pointer: {
      down(x, y) { dragging = true; this.move(x, y); },
      move(x, y) {
        if (!geo) return;
        const s = env.sim.state, wx = (x - geo.ox) / geo.k, wy = (geo.oy - y) / geo.k;
        if (s.goal === 'stack') { ghost = clamp(wx, s.px - 6, s.px + 6); return; }
        if (!dragging) return;
        const dx = wx - L.x, dy = wy - L.y;
        aim.angle = clamp(Math.atan2(dy, dx) * 180 / Math.PI, 0, 89); aim.power = clamp(Math.hypot(dx, dy) / 7, 0.05, 1);
      },
      up() { const s = env.sim.state; if (s.goal === 'topple' && dragging) env.act('throw', aim.angle, aim.power); else if (s.goal === 'stack' && ghost != null) env.act('drop', ghost); dragging = false; },
    },
    hud: (r) => (r.goal === 'topple' ? `${r.down}/${r.targets} down · ${r.shots} throws left` : `${Math.max(0, r.top - 1).toFixed(1)} of ${r.height} m · ${r.pieces - r.next} pieces`),
    params: { throw: ['angle', 'power'], drop: ['x'] },
    docs: { throw: 'Throw the ball: angle in degrees above the ground (0 … 89), power 0 … 1; wait for it to settle', drop: 'Drop the next piece with its middle at x (the platform\'s middle is x 8)' },
    draw(c, w, h, dt) {
      const s = env.sim.state, world = env.sim.world.world;
      const span = s.goal === 'topple' ? Math.max(18, ...s.blocks.map((b) => b[0] + 3)) : 16, k = Math.min(w / span, (h - 70) / 8), ox = s.goal === 'topple' ? 10 : w / 2 - s.px * k, oy = h - 26;
      geo = { k, ox, oy };
      const X = (x) => ox + x * k, Y = (y) => oy - y * k;
      c.fillStyle = rgba(look.ink, 0.12); c.fillRect(0, oy, w, h - oy);
      c.fillStyle = rgba(look.ink, 0.35); c.fillRect(0, oy, w, 3);
      if (s.goal === 'stack') {
        c.fillStyle = pal[0]; c.fillRect(X(s.px - s.platform / 2), Y(1), s.platform * k, k);
        c.strokeStyle = rgba(look.ink, 0.5); c.setLineDash([6, 6]); c.lineWidth = 2; c.beginPath(); c.moveTo(0, Y(1 + s.height)); c.lineTo(w, Y(1 + s.height)); c.stroke(); c.setLineDash([]);
        c.fillStyle = look.ink; c.font = '600 12px system-ui,sans-serif'; c.textAlign = 'left'; c.fillText(`${s.height} m`, 12, Y(1 + s.height) - 6);
      } else {
        c.fillStyle = shade(pal[0], -0.2); c.fillRect(X(L.x) - 5, Y(L.y), 10, L.y * k);
        if (!s.busy && s.shots > 0) {
          const a = aim.angle * Math.PI / 180, v = aim.power * s.cfg.launch, g = s.cfg.gravity;
          c.fillStyle = rgba(look.ink, 0.45);
          for (let tt = 0.06; tt < 1.6; tt += 0.06) { const x = L.x + Math.cos(a) * v * tt, y = L.y + Math.sin(a) * v * tt - 0.5 * g * tt * tt; if (y < 0) break; c.beginPath(); c.arc(X(x), Y(y), 2.2, 0, TAU); c.fill(); }
          c.fillStyle = pal[2]; c.beginPath(); c.arc(X(L.x), Y(L.y), s.cfg.ball * k, 0, TAU); c.fill();
        }
      }
      for (const b of world.bodies) {
        if (!b.invMass) continue;
        const ang = 2 * Math.atan2(b.quaternion[2], b.quaternion[3]);
        c.save(); c.translate(X(b.position[0]), Y(b.position[1])); c.rotate(-ang);
        if (b.shape.type === 'sphere') { c.fillStyle = pal[2]; c.beginPath(); c.arc(0, 0, b.shape.radius * k, 0, TAU); c.fill(); }
        else {
          const hw = b.shape.half[0] * k, hh = b.shape.half[1] * k;
          c.fillStyle = b.name === 'target' ? pal[1] : b.name === 'piece' ? (pal[4] ?? pal[0]) : pal[0];
          round(c, -hw, -hh, hw * 2, hh * 2, Math.min(hw, hh) * 0.25); c.fill();
          c.fillStyle = rgba('#ffffff', 0.18); c.fillRect(-hw + 2, -hh + 2, hw * 2 - 4, Math.max(2, hh * 0.3));
          if (b.name === 'target') face(c, 0, 0, hw, look.background);
        }
        c.restore();
      }
      if (s.goal === 'stack' && !s.busy && s.next < s.pieces.length) {
        const [pw, ph] = s.pieces[s.next], gx = ghost ?? s.px;
        let top = 1; for (const b of world.bodies) if (b.invMass) top = Math.max(top, b.position[1] + b.shape.half[1]);
        c.fillStyle = rgba(pal[4] ?? pal[0], 0.45); round(c, X(gx - pw / 2), Y(top + ph + 0.4), pw * k, ph * k, 4); c.fill();
      }
    },
  };
}

export const SKINS = { 'top-down': topDown, shmup, racing, 'card-board': cardBoard, 'explore-3d': explore, 'physics-toy': physicsToy };
