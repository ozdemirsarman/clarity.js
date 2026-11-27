// serpentine/sim.js — the living knot. Plain JavaScript, no three.js: it runs (and is
// tested) in Node as well as in the page.
//
// Every snake is a chain of particles. The head is steered (wander, a personal goal in the
// nest, curiosity about your finger) and lays down a trail; each body particle is pulled
// towards the point on that trail at its own distance behind the head, so the body follows
// the head's path — over another snake if the head climbed, under it if the head slid
// beneath. Verlet integration, gravity, chain constraints, a spatial hash for snake–snake
// collisions and a shallow bowl for the nest do the rest. Grab a particle and the snake
// turns into a rope until you let go; then its trail is rebuilt from where its body lies.

const G = 14.0;           // gravity, scene units / s²
const DT = 1 / 60;        // fixed step
const ITER = 3;           // constraint iterations per step
const CELL = 0.34;        // spatial hash cell (≥ 2 × the thickest radius)
const NEST_R = 1.7;       // nest floor radius before the wall rises

// small deterministic PRNG so the knot is the same for a given seed
export function rng(seed = 1) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return (s >>> 0) / 4294967296; };
}

export const floorY = (x, z) => {
  const r = Math.hypot(x, z);
  return 0.07 * r * r + (r > NEST_R ? 0.32 * (r - NEST_R) * (r - NEST_R) : 0);
};

export function createSim(species, { seed = 7, spacing = 0.06 } = {}) {
  const rand = rng(seed);
  const snakes = [];
  let total = 0;
  for (const sp of species) {
    const n = Math.max(12, Math.round(sp.length / spacing) + 1);
    snakes.push({
      sp, start: total, n, spacing: sp.length / (n - 1),
      heading: rand() * Math.PI * 2, goalA: rand() * Math.PI * 2, goalR: 0.15 + rand() * 0.6,
      speedMul: 1, pause: 0, nextPause: 3 + rand() * 9, lift: 0, liftTarget: 0,
      wander: rand() * 100, curious: 0, flick: 0, nextFlick: 0.5 + rand() * 3, flickRate: 1,
      held: -1, trail: null, trailHead: 0, trailLen: 0, moved: 0, look: 0,
      block: 0, climb: 0, hx0: 0, hz0: 0, want: 0, stuck: 0, adv: sp.speed, bias: 0, biasT: 0,
    });
    total += n;
  }

  const pos = new Float32Array(total * 3);
  const prev = new Float32Array(total * 3);
  const rad = new Float32Array(total);
  const inv = new Float32Array(total);      // inverse mass (bigger snakes push harder)
  const owner = new Uint16Array(total);
  const index = new Uint16Array(total);
  const contact = new Uint8Array(total);

  // radius along the body: thin neck behind the head, tapering tail
  const radiusAt = (sp, t) => {
    const R = sp.radius;
    if (t > 0.78) return R * (0.18 + 0.82 * Math.pow((1 - t) / 0.22, 0.85));
    const h = (sp.headLen * R) / sp.length;
    if (t < h) return R * (0.82 + 0.25 * Math.sin(Math.PI * Math.min(1, t / h)));
    if (t < h * 1.6) return R * 0.86;
    return R * (0.9 + 0.1 * Math.sin(Math.PI * Math.min(1, (t - h) / 0.6)));
  };

  snakes.forEach((s, k) => {
    s.bendMax = new Float32Array(s.n);
    s.strut = [new Float32Array(s.n), new Float32Array(s.n)];
    const R0 = s.sp.radius;
    s.nHead = Math.max(2, Math.round((s.sp.headLen * R0) / s.spacing));           // the rigid skull
    s.trailTurn = s.spacing / (2.2 * R0);                                          // sharpest turn of the path, per spacing
    // the neck that arches when the head rises: long enough that the S-bend stays gentle
    s.neck = Math.min(s.n - 2, Math.max(s.nHead + 6, Math.round(Math.sqrt(15 * (2.4 * R0 + 0.06) * R0) / s.spacing)));
    for (let i = 0; i < s.n; i++) {
      const p = s.start + i;
      owner[p] = k; index[p] = i;
      const r = radiusAt(s.sp, i / (s.n - 1));
      rad[p] = r;
      inv[p] = 1 / (0.4 + (s.sp.radius / 0.1) ** 2);
      const nh0 = Math.max(2, Math.round((s.sp.headLen * s.sp.radius) / s.spacing));
      const rr = i <= nh0 + 3 ? s.sp.radius * 1.25 : Math.max(r, s.sp.radius * 0.6);
      const theta = Math.min(1.1, s.spacing / (rr * 2.3));
      s.bendMax[i] = s.spacing * Math.sin(theta / 2);
      // chord of an arc of `gap` spacings at the tightest radius (ρ = spacing / theta)
      const rho = s.spacing / theta;
      s.strut[0][i] = 2 * rho * Math.sin(Math.min(Math.PI / 2, (2 * s.spacing) / (2 * rho))) * 0.98;
      s.strut[1][i] = 2 * rho * Math.sin(Math.min(Math.PI / 2, (3 * s.spacing) / (2 * rho))) * 0.98;
    }
  });

  // ── initial lay-out: loose coils stacked in layers; they fall and tangle ────────────
  snakes.forEach((s, k) => {
    const cx = (rand() - 0.5) * 0.5, cz = (rand() - 0.5) * 0.5;
    let a = rand() * Math.PI * 2;
    let r = Math.max(0.25 + rand() * 0.3, s.sp.radius * 2.6);
    const dir = rand() < 0.5 ? 1 : -1;
    const y0 = 0.25 + k * 0.22;
    for (let i = 0; i < s.n; i++) {
      const p = (s.start + i) * 3;
      const step = s.spacing / Math.max(0.2, r);
      a += dir * step;
      r = Math.min(1.0, r + 0.0035 + (rand() - 0.5) * 0.004);
      pos[p] = cx + Math.cos(a) * r;
      pos[p + 2] = cz + Math.sin(a) * r;
      pos[p + 1] = y0 + Math.sin(i * 0.11 + k) * 0.06;
    }
    // heading continues the coil backwards from the head (node 0)
    const p0 = s.start * 3, p1 = (s.start + 1) * 3;
    s.heading = Math.atan2(pos[p0 + 2] - pos[p1 + 2], pos[p0] - pos[p1]);
    rebuildTrail(s);
  });
  prev.set(pos);

  // ── trail: ring buffer of head positions spaced `spacing` apart ───────────────────
  function rebuildTrail(s) {
    const cap = s.n + 16;
    if (!s.trail) s.trail = new Float32Array(cap * 3);
    // oldest = tail … newest = node 1 (the head itself is the live end)
    s.trailLen = 0; s.trailHead = 0; s.tp = null;
    for (let i = s.n - 1; i >= 1; i--) layTrail(s, pos[(s.start + i) * 3], pos[(s.start + i) * 3 + 1], pos[(s.start + i) * 3 + 2], true);
  }
  // The trail is the path the whole body will crawl along, so it is laid as a path a body
  // can take: each new point continues from the last two, turning no more sharply than
  // the snake can bend. A target the path cannot reach yet (behind it, or inside its
  // turning circle) is not laid at all — the path waits for the head to move on. That is
  // what keeps a head that is being jostled on the spot from scribbling a tangle that its
  // neck would then be told to follow.
  function layTrail(s, x, y, z, force = false) {
    if (!Number.isFinite(x + y + z)) return false;
    if (!force && s.trailLen >= 2) {
      const o1 = trailAt(s, 0), o0 = trailAt(s, 1), T = s.trail;
      let dx = T[o1] - T[o0], dy = T[o1 + 1] - T[o0 + 1], dz = T[o1 + 2] - T[o0 + 2];
      const l = Math.hypot(dx, dy, dz);
      let vx = x - T[o1], vy = y - T[o1 + 1], vz = z - T[o1 + 2];
      const vl = Math.hypot(vx, vy, vz);
      if (l > 1e-6 && vl > 1e-6) {
        dx /= l; dy /= l; dz /= l; vx /= vl; vy /= vl; vz /= vl;
        const c = Math.max(-1, Math.min(1, dx * vx + dy * vy + dz * vz));
        const ang = Math.acos(c), st = Math.min(vl, s.spacing * 1.25), lim = s.trailTurn * (st / s.spacing);
        if (ang > lim) {
          if (ang > 1.75) return false;                                  // behind the path
          let px = vx - dx * c, py = vy - dy * c, pz = vz - dz * c;      // sideways, towards the target
          const pl = Math.hypot(px, py, pz) || 1; px /= pl; py /= pl; pz /= pl;
          // inside the turning circle on that side? then it cannot be reached by turning
          const rho = s.spacing / s.trailTurn;
          const cx = T[o1] + px * rho - x, cy = T[o1 + 1] + py * rho - y, cz = T[o1 + 2] + pz * rho - z;
          if (cx * cx + cy * cy + cz * cz < rho * rho * 0.96) return false;
          const cs = Math.cos(lim), sn = Math.sin(lim);
          x = T[o1] + (dx * cs + px * sn) * st; y = T[o1 + 1] + (dy * cs + py * sn) * st; z = T[o1 + 2] + (dz * cs + pz * sn) * st;
        } else if (vl > st) { x = T[o1] + vx * st; y = T[o1 + 1] + vy * st; z = T[o1 + 2] + vz * st; }
      }
    }
    pushTrail(s, x, y, z);
    return true;
  }
  function pushTrail(s, x, y, z) {
    const cap = s.trail.length / 3;
    s.trailHead = (s.trailHead + 1) % cap;
    const o = s.trailHead * 3;
    s.trail[o] = x; s.trail[o + 1] = y; s.trail[o + 2] = z;
    s.trailLen = Math.min(cap, s.trailLen + 1);
  }
  function trailAt(s, back) {         // back = 0 → newest
    const cap = s.trail.length / 3;
    const j = ((s.trailHead - Math.min(back, s.trailLen - 1)) % cap + cap) % cap;
    return j * 3;
  }

  // ── spatial hash (counting sort into a fixed grid) ────────────────────────────────
  const GX = 16, GY = 10, GZ = 16, X0 = -GX * CELL / 2, Y0 = -0.6, Z0 = -GZ * CELL / 2;
  const cells = GX * GY * GZ;
  const cellStart = new Int32Array(cells + 1);
  const cellOf = new Int32Array(total);
  const sorted = new Int32Array(total);
  const cellIx = (v, o, n) => Math.max(0, Math.min(n - 1, Math.floor((v - o) / CELL)));
  function buildGrid() {
    cellStart.fill(0);
    for (let p = 0; p < total; p++) {
      const c = (cellIx(pos[p * 3 + 1], Y0, GY) * GZ + cellIx(pos[p * 3 + 2], Z0, GZ)) * GX + cellIx(pos[p * 3], X0, GX);
      cellOf[p] = c; cellStart[c + 1]++;
    }
    for (let c = 0; c < cells; c++) cellStart[c + 1] += cellStart[c];
    const fill = cellStart.slice(0, cells);
    for (let p = 0; p < total; p++) sorted[fill[cellOf[p]]++] = p;
  }

  function collide() {
    buildGrid();
    contact.fill(0);
    for (let a = 0; a < total; a++) {
      const ax = pos[a * 3], ay = pos[a * 3 + 1], az = pos[a * 3 + 2];
      const cx = cellIx(ax, X0, GX), cy = cellIx(ay, Y0, GY), cz = cellIx(az, Z0, GZ);
      const sa = owner[a], ia = index[a];
      for (let dy = -1; dy <= 1; dy++) {
        const yy = cy + dy; if (yy < 0 || yy >= GY) continue;
        for (let dz = -1; dz <= 1; dz++) {
          const zz = cz + dz; if (zz < 0 || zz >= GZ) continue;
          for (let dx = -1; dx <= 1; dx++) {
            const xx = cx + dx; if (xx < 0 || xx >= GX) continue;
            const c = (yy * GZ + zz) * GX + xx;
            for (let q = cellStart[c]; q < cellStart[c + 1]; q++) {
              const b = sorted[q];
              if (b <= a) continue;
              const rr = rad[a] + rad[b];
              if (owner[b] === sa) {
                const gap = Math.abs(index[b] - ia);
                if (gap * snakes[sa].spacing < rr * 1.6 + 0.02) continue;   // neighbours along the same body
              }
              const bx = pos[b * 3] - ax, by = pos[b * 3 + 1] - ay, bz = pos[b * 3 + 2] - az;
              const d2 = bx * bx + by * by + bz * bz;
              if (d2 >= rr * rr || d2 < 1e-12) continue;
              const d = Math.sqrt(d2);
              const over = (rr - d) / d;
              let wa = inv[a] / (inv[a] + inv[b]);
              // a crawling head shoulders its way through: the body it meets yields
              if (ia === 0 && snakes[sa].held < 0) wa *= 0.5;
              else if (index[b] === 0 && snakes[owner[b]].held < 0) wa = 1 - (1 - wa) * 0.5;
              const wb = 1 - wa;
              pos[a * 3] -= bx * over * wa; pos[a * 3 + 1] -= by * over * wa; pos[a * 3 + 2] -= bz * over * wa;
              pos[b * 3] += bx * over * wb; pos[b * 3 + 1] += by * over * wb; pos[b * 3 + 2] += bz * over * wb;
              contact[a] = 1; contact[b] = 1;
              // a head that bumps into a body climbs it
              if (ia === 0) pos[a * 3 + 1] += (rr - d) * 0.3;
              if (index[b] === 0) pos[b * 3 + 1] += (rr - d) * 0.3;
            }
          }
        }
      }
    }
  }

  function chain() {
    for (const s of snakes) {
      for (let jj = 0; jj < 2 * (s.n - 1); jj++) {
        const i = jj < s.n - 1 ? jj : 2 * (s.n - 1) - 1 - jj;
        const a = (s.start + i) * 3, b = a + 3;
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        const k = (d - s.spacing) / d;
        // the head end is "heavier" while crawling: the body follows the head, not the reverse
        const wa = s.held >= 0 ? 0.5 : i === 0 ? 0.0 : 0.5, wb = 1 - wa;
        pos[a] += dx * k * wa; pos[a + 1] += dy * k * wa; pos[a + 2] += dz * k * wa;
        pos[b] -= dx * k * wb; pos[b + 1] -= dy * k * wb; pos[b + 2] -= dz * k * wb;
      }
    }
  }

  // bending stiffness: a body of radius r cannot bend tighter than ~1.3 r without folding
  // into itself. Each particle may stray from the midpoint of its neighbours by at most
  // the sagitta of that arc; beyond it, it is pulled back and the neighbours give a little.
  function bend() {
    for (const s of snakes) {
      // the skull: head particles are drawn towards the line from the snout to the head's
      // base (the drawn body makes it exactly straight — see snake.js)
      {
        const nh = s.nHead, a0 = s.start * 3, b0 = (s.start + nh) * 3;
        for (let i = 1; i < nh; i++) {
          const f = i / nh, p = (s.start + i) * 3;
          for (let c = 0; c < 3; c++) pos[p + c] += (pos[a0 + c] + (pos[b0 + c] - pos[a0 + c]) * f - pos[p + c]) * 0.6;
        }
      }
      // struts: particles two and three apart may not come closer than the chord of the
      // tightest allowed arc. Unlike the sagitta rule below, this also UNFOLDS a body that
      // has been knocked into a hairpin.
      for (let gap = 2; gap <= 3; gap++) {
        for (let i = 0; i < s.n - gap; i++) {
          const a = (s.start + i) * 3, b = a + gap * 3;
          const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
          const d = Math.hypot(dx, dy, dz);
          const min = s.strut[gap - 2][i];
          if (d >= min || d < 1e-7) continue;
          const k = ((d - min) / d) * 0.5;
          const wa = i === 0 && s.held < 0 ? 0 : 0.5, wb = 1 - wa;
          pos[a] += dx * k * wa * 2; pos[a + 1] += dy * k * wa * 2; pos[a + 2] += dz * k * wa * 2;
          pos[b] -= dx * k * wb * 2; pos[b + 1] -= dy * k * wb * 2; pos[b + 2] -= dz * k * wb * 2;
        }
      }
      for (let sweep = 0; sweep < 2; sweep++) {
        for (let jj = 1; jj < s.n - 1; jj++) {
          const i = sweep === 0 ? jj : s.n - 1 - jj;
          const a = (s.start + i - 1) * 3, b = a + 3, c = a + 6;
          const mx = (pos[a] + pos[c]) * 0.5, my = (pos[a + 1] + pos[c + 1]) * 0.5, mz = (pos[a + 2] + pos[c + 2]) * 0.5;
          const ex = pos[b] - mx, ey = pos[b + 1] - my, ez = pos[b + 2] - mz;
          const e = Math.hypot(ex, ey, ez);
          const max = s.bendMax[i];
          if (e <= max) continue;
          const k = (e - max) / e;
          const wa = i - 1 === 0 && s.held < 0 ? 0 : 0.25;
          pos[b] -= ex * k * 0.5; pos[b + 1] -= ey * k * 0.5; pos[b + 2] -= ez * k * 0.5;
          pos[a] += ex * k * wa; pos[a + 1] += ey * k * wa; pos[a + 2] += ez * k * wa;
          pos[c] += ex * k * 0.25; pos[c + 1] += ey * k * 0.25; pos[c + 2] += ez * k * 0.25;
        }
      }
    }
  }

  // chain pass for a held snake: the grabbed particle is pinned, the rest hangs from it
  function chainOne(s, pin) {
    for (let pass = 0; pass < 2; pass++) {
      const from = pass === 0 ? pin : pin, dir = pass === 0 ? 1 : -1;
      for (let i = from; i >= 0 && i < s.n - 1 && i + dir >= 0 && i + dir < s.n; i += dir) {
        const a = (s.start + i) * 3, b = (s.start + i + dir) * 3;
        const dx = pos[b] - pos[a], dy = pos[b + 1] - pos[a + 1], dz = pos[b + 2] - pos[a + 2];
        const d = Math.hypot(dx, dy, dz) || 1e-6;
        if (d <= s.spacing * 1.02) continue;
        const k = (d - s.spacing) / d;
        pos[b] -= dx * k; pos[b + 1] -= dy * k; pos[b + 2] -= dz * k;
      }
    }
  }

  function ground() {
    for (let p = 0; p < total; p++) {
      const o = p * 3;
      const x = pos[o], z = pos[o + 2];
      const f = floorY(x, z) + rad[p] * 0.72;    // the belly is flat: sit a bit low
      if (pos[o + 1] < f) {
        pos[o + 1] = f;
        // friction: kill most of the sliding
        prev[o] += (pos[o] - prev[o]) * 0.35;
        prev[o + 2] += (pos[o + 2] - prev[o + 2]) * 0.35;
        contact[p] = 1;
      }
      const r = Math.hypot(x, z);
      if (r > 2.3) { pos[o] *= 2.3 / r; pos[o + 2] *= 2.3 / r; }
    }
  }

  // ── public state ─────────────────────────────────────────────────────────────────
  const pointer = { active: false, x: 0, y: 0, z: 0 };
  const grab = { snake: -1, node: -1, x: 0, y: 0, z: 0 };
  let time = 0;

  function steer(s, k, dt) {
    if (s.held >= 0) return;
    const h = s.start * 3;
    const hx = pos[h], hz = pos[h + 2];
    s.wander += dt * 0.35;
    // personal goal drifts around the nest
    s.goalA += dt * 0.05 * (k % 2 ? 1 : -1);
    const gx = Math.cos(s.goalA) * s.goalR, gz = Math.sin(s.goalA) * s.goalR;
    let want = Math.atan2(gz - hz, gx - hx);
    let wGoal = 0.6;
    const r = Math.hypot(hx, hz);
    if (r > 0.95) { want = Math.atan2(-hz, -hx); wGoal = 2.4 * (r - 0.95) / 0.4 + 0.6; }
    // curiosity: heads turn towards a nearby finger (the viper doesn't care)
    s.curious = 0;
    if (pointer.active && s.sp.id !== 'gaboon') {
      const d = Math.hypot(pointer.x - hx, pointer.z - hz);
      if (d < 1.1) {
        s.curious = 1 - d / 1.1;
        want = Math.atan2(pointer.z - hz, pointer.x - hx);
        wGoal = 1.6 * s.curious;
      }
    }
    let diff = want - s.heading;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));
    const noise = Math.sin(s.wander * 1.7 + k) * 0.8 + Math.sin(s.wander * 0.63 + k * 3.1) * 0.6;
    // A body cannot pivot on the spot: the head may only turn as fast as it really advances
    // (turn radius ≥ 2.4 body radii), plus a slow sweep of the neck when it is held up.
    const wMax = Math.min(1.6, Math.max(0.18, s.adv / (2.4 * s.sp.radius)));
    if (s.biasT > 0) s.biasT -= dt;
    s.heading += Math.max(-wMax, Math.min(wMax, diff * wGoal + noise * 0.9 + (s.biasT > 0 ? s.bias * 2.5 : 0))) * dt;

    // pauses: stop, raise the head, taste the air
    s.nextPause -= dt;
    if (s.pause > 0) { s.pause -= dt; if (s.pause <= 0) s.nextPause = 4 + rand() * 10; }
    else if (s.nextPause <= 0) s.pause = 1.5 + rand() * 3.5;
    const moving = s.pause > 0 ? 0 : 1;
    s.speedMul += (moving - s.speedMul) * Math.min(1, dt * 2.5);
    s.liftTarget = s.pause > 0 ? 0.6 : s.curious > 0.2 ? 0.8 * s.curious : 0.08;
    s.lift += (s.liftTarget - s.lift) * Math.min(1, dt * 1.5);

    const v = s.sp.speed * s.speedMul * (1 + s.curious * 0.4);
    s.want = v * dt;
    // kinematic: move position and previous position together, so crawling never turns
    // into Verlet velocity (otherwise the head would accelerate step after step)
    const mx = Math.cos(s.heading) * v * dt, mz = Math.sin(s.heading) * v * dt;
    pos[h] += mx; prev[h] += mx;
    pos[h + 2] += mz; prev[h + 2] += mz;
    s.moved += v * dt;

    // lay trail — from a low-passed head position, so shoves and bumps don't become
    // kinks that the whole body would then faithfully copy
    if (!s.tp) s.tp = [pos[h], pos[h + 1], pos[h + 2]];
    const a = Math.min(1, (v * dt + 0.002) / (s.sp.radius * 0.9));
    s.tp[0] += (pos[h] - s.tp[0]) * a; s.tp[1] += (pos[h + 1] - s.tp[1]) * a; s.tp[2] += (pos[h + 2] - s.tp[2]) * a;
    const t = trailAt(s, 0);
    const dx = s.tp[0] - s.trail[t], dy = s.tp[1] - s.trail[t + 1], dz = s.tp[2] - s.trail[t + 2];
    const d2 = dx * dx + dy * dy + dz * dz;
    if (d2 >= s.spacing * s.spacing) {
      const laid = layTrail(s, s.tp[0], s.tp[1], s.tp[2]);
      // a head that has ended up far from a path it cannot rejoin gets a fresh one from its body
      if (!laid && d2 > s.spacing * s.spacing * 36) { const keep = s.tp; rebuildTrail(s); s.tp = keep; }
    }

    // tongue
    s.flickRate = 1 + s.curious * 3 + (s.pause > 0 ? 1 : 0);
    s.nextFlick -= dt * s.flickRate;
    if (s.flick > 0) s.flick = Math.max(0, s.flick - dt * 2.2);
    if (s.nextFlick <= 0) { s.flick = 1; s.nextFlick = 1.2 + rand() * 3; }
  }

  function follow(s) {
    if (s.held >= 0) return;
    // walk back along head → newest trail point → older points
    let ax = pos[s.start * 3], ay = pos[s.start * 3 + 1], az = pos[s.start * 3 + 2];
    // …starting at the newest trail point that really lies behind the head. (A head that
    // was shoved back would otherwise sit behind its own newest points, and the neck,
    // told to follow them, would fold into a hairpin.)
    let back = 0;
    let o = trailAt(s, 0);
    const hx = Math.cos(s.heading), hz = Math.sin(s.heading);
    while (back < s.trailLen - 2 && back < 12 && (ax - s.trail[o]) * hx + (az - s.trail[o + 2]) * hz < s.spacing * 0.35) { back++; o = trailAt(s, back); }
    let bx = s.trail[o], by = s.trail[o + 1], bz = s.trail[o + 2];
    let seg = Math.hypot(bx - ax, by - ay, bz - az);
    let along = 0;   // distance consumed on the current segment
    for (let i = 1; i < s.n; i++) {
      let need = s.spacing;
      while (seg - along < need && back < s.trailLen - 1) {
        need -= seg - along;
        ax = bx; ay = by; az = bz;
        back++;
        o = trailAt(s, back);
        bx = s.trail[o]; by = s.trail[o + 1]; bz = s.trail[o + 2];
        seg = Math.hypot(bx - ax, by - ay, bz - az);
        along = 0;
      }
      along += need;
      const f = seg > 1e-6 ? Math.min(1, along / seg) : 0;
      const tx = ax + (bx - ax) * f, ty = ay + (by - ay) * f, tz = az + (bz - az) * f;
      const p = (s.start + i) * 3;
      const kxz = 0.22, ky = 0.08;
      const ex = (tx - pos[p]) * kxz, ez = (tz - pos[p + 2]) * kxz, ey = (ty - pos[p + 1]) * ky;
      pos[p] += ex; prev[p] += ex;
      pos[p + 2] += ez; prev[p + 2] += ez;
      pos[p + 1] += ey; prev[p + 1] += ey;
    }
    // a raised head: the front of the body arches up from the particle NECK behind it.
    // Position-only (prev moves too), so lifting never turns into upward velocity.
    const NECK = s.neck;
    const base = pos[(s.start + NECK) * 3 + 1];
    const R = s.sp.radius;
    const rise = s.lift * R * (s.sp.id === 'gaboon' ? 0 : 1.2) + s.climb * (0.06 + R * 1.2);
    for (let i = 0; i < NECK; i++) {
      const p = (s.start + i) * 3 + 1;
      const u = 1 - i / NECK;
      const want = base + rise * u * u * (3 - 2 * u);
      if (pos[p] < want) { const d = (want - pos[p]) * 0.12; pos[p] += d; prev[p] += d; }
    }
  }

  function step(dt = DT) {
    time += dt;
    const damp = 0.985;
    for (const s of snakes) { const h = s.start * 3; s.hx0 = pos[h]; s.hz0 = pos[h + 2]; }
    for (let p = 0; p < total; p++) {
      const o = p * 3;
      // crawling snakes grip the ground: little horizontal inertia (the head none at all);
      // a held snake swings freely
      const sn = snakes[owner[p]];
      const dxz = sn.held >= 0 ? damp : index[p] === 0 ? 0 : 0.55;
      const vx = (pos[o] - prev[o]) * dxz, vy = (pos[o + 1] - prev[o + 1]) * damp, vz = (pos[o + 2] - prev[o + 2]) * dxz;
      prev[o] = pos[o]; prev[o + 1] = pos[o + 1]; prev[o + 2] = pos[o + 2];
      pos[o] += vx; pos[o + 1] += vy - G * dt * dt; pos[o + 2] += vz;
    }
    snakes.forEach((s, k) => steer(s, k, dt));
    for (const s of snakes) follow(s);
    if (grab.snake >= 0) {
      const p = (snakes[grab.snake].start + grab.node) * 3;
      pos[p] += (grab.x - pos[p]) * 0.6; pos[p + 1] += (grab.y - pos[p + 1]) * 0.6; pos[p + 2] += (grab.z - pos[p + 2]) * 0.6;
    }
    // bending limits are applied last in every round: a body that is a little too deep in
    // its neighbour is invisible, a body folded tighter than its own thickness is not
    for (let it = 0; it < ITER; it++) {
      chain();
      collide();
      ground();
      chain();
      bend();
    }
    chain();
    if (grab.snake >= 0) {
      const s = snakes[grab.snake];
      const p = (s.start + grab.node) * 3;
      // pull, don't teleport: the grabbed particle moves a bounded distance per step,
      // and the held body gets extra chain passes so it hangs instead of stretching
      const gy = Math.max(grab.y, floorY(grab.x, grab.z) + rad[p / 3]);
      let dx = grab.x - pos[p], dy = gy - pos[p + 1], dz = grab.z - pos[p + 2];
      const d = Math.hypot(dx, dy, dz), max = 0.05;
      if (d > max) { dx *= max / d; dy *= max / d; dz *= max / d; }
      pos[p] += dx; pos[p + 1] += dy; pos[p + 2] += dz;
      for (let k = 0; k < 6; k++) { chainOne(s, grab.node); }
    }
    // no particle may gain more than a small vertical speed per step (keeps heads from
    // rocketing off the pile when several corrections stack up), and nothing jumps more
    // than a few centimetres in one step — a body knocked by a snake you are dragging
    // gets shoved, not teleported (a teleported head would also flip its eyes)
    for (let p = 0; p < total; p++) {
      const o = p * 3;
      const max = snakes[owner[p]].held >= 0 ? 0.06 : 0.022;
      const dx = pos[o] - prev[o], dy = pos[o + 1] - prev[o + 1], dz = pos[o + 2] - prev[o + 2];
      const d = Math.hypot(dx, dy, dz);
      if (d > max) { const k = max / d; pos[o] = prev[o] + dx * k; pos[o + 1] = prev[o + 1] + dy * k; pos[o + 2] = prev[o + 2] + dz * k; }
      if (pos[o + 1] - prev[o + 1] > 0.012) prev[o + 1] = pos[o + 1] - 0.012;
    }
    // blocked heads climb: if the head made little of the progress it wanted, arch the
    // neck up so it can crawl over whatever is in the way; stuck for long → turn aside
    for (const s of snakes) {
      if (s.held >= 0 || s.want < 1e-5) { s.climb *= 0.97; continue; }
      const h = s.start * 3;
      const prog = ((pos[h] - s.hx0) * Math.cos(s.heading) + (pos[h + 2] - s.hz0) * Math.sin(s.heading)) / s.want;
      s.block += ((prog < 0.45 ? 1 : 0) - s.block) * 0.06;
      s.climb += ((s.block > 0.35 ? 1 : 0) - s.climb) * (s.block > 0.35 ? 0.05 : 0.015);
      s.adv += (Math.max(0, prog) * s.want / dt - s.adv) * 0.08;          // real forward speed, smoothed
      s.stuck = s.block > 0.8 ? s.stuck + dt : 0;
      if (s.stuck > 2.5) { s.bias = rand() < 0.5 ? -1 : 1; s.biasT = 3; s.stuck = 0; }   // try the other way round
    }
    // heading follows where the head really went (after collisions)
    for (const s of snakes) {
      if (s.held >= 0) {
        const a = s.start * 3, b = a + 3;
        s.heading = Math.atan2(pos[a + 2] - pos[b + 2], pos[a] - pos[b]);
      }
    }
  }

  let acc = 0;
  function update(dt) {
    acc += Math.min(dt, 0.1);
    let n = 0;
    while (acc >= DT && n < 4) { step(DT); acc -= DT; n++; }
    if (n === 4) acc = 0;
    return n;
  }

  // ── picking & grabbing ───────────────────────────────────────────────────────────
  // ray: origin o, normalised direction d → nearest particle the ray passes through
  function pick(ox, oy, oz, dx, dy, dz, slack = 1.25) {
    let best = null;
    for (let p = 0; p < total; p++) {
      const px = pos[p * 3] - ox, py = pos[p * 3 + 1] - oy, pz = pos[p * 3 + 2] - oz;
      const t = px * dx + py * dy + pz * dz;
      if (t <= 0) continue;
      const qx = px - dx * t, qy = py - dy * t, qz = pz - dz * t;
      const r = rad[p] * slack;
      const d2 = qx * qx + qy * qy + qz * qz;
      if (d2 > r * r) continue;
      const th = t - Math.sqrt(r * r - d2) / slack;
      if (!best || th < best.t) best = { t: th, snake: owner[p], node: index[p], x: ox + dx * th, y: oy + dy * th, z: oz + dz * th };
    }
    return best;
  }

  function startGrab(snake, node, x, y, z) {
    const s = snakes[snake];
    s.held = node; s.pause = 0;
    grab.snake = snake; grab.node = node; grab.x = x; grab.y = y; grab.z = z;
  }
  function moveGrab(x, y, z) { grab.x = x; grab.y = y; grab.z = z; }
  function endGrab() {
    if (grab.snake < 0) return;
    const s = snakes[grab.snake];
    s.held = -1;
    const a = s.start * 3, b = a + 3;
    s.heading = Math.atan2(pos[a + 2] - pos[b + 2], pos[a] - pos[b]);
    s.pause = 0.6; s.liftTarget = 0.5;   // startled: stops, lifts its head
    rebuildTrail(s);
    grab.snake = -1; grab.node = -1;
  }

  function setPointer(active, x = 0, y = 0, z = 0) { pointer.active = active; pointer.x = x; pointer.y = y; pointer.z = z; }

  /** Particle positions as a compact array (millimetre precision) — and back. */
  function save() { return Array.from(pos, (v) => Math.round(v * 1000)); }
  function restore(q) {
    if (!q || q.length !== pos.length) return false;
    for (let i = 0; i < pos.length; i++) pos[i] = q[i] / 1000;
    prev.set(pos);
    for (const s of snakes) {
      const a = s.start * 3, b = a + 3;
      s.heading = Math.atan2(pos[a + 2] - pos[b + 2], pos[a] - pos[b]);
      s.held = -1; s.pause = 0; s.lift = 0; s.climb = 0; s.block = 0; s.stuck = 0;
      rebuildTrail(s);
    }
    return true;
  }

  function warmup(seconds) { const n = Math.round(seconds / DT); for (let i = 0; i < n; i++) step(DT); }

  function headOf(k) {
    const s = snakes[k], o = s.start * 3;
    return { x: pos[o], y: pos[o + 1], z: pos[o + 2] };
  }

  function bounds() {
    let minY = Infinity, maxY = -Infinity, maxR = 0;
    for (let p = 0; p < total; p++) {
      minY = Math.min(minY, pos[p * 3 + 1]); maxY = Math.max(maxY, pos[p * 3 + 1]);
      maxR = Math.max(maxR, Math.hypot(pos[p * 3], pos[p * 3 + 2]));
    }
    return { minY, maxY, maxR };
  }

  return {
    snakes, pos, rad, owner, index, total, pointer, grab,
    get time() { return time; },
    step, update, warmup, save, restore, pick, startGrab, moveGrab, endGrab, setPointer, headOf, bounds, radiusAt,
  };
}
