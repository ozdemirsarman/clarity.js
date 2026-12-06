export const W = 320,
  H = 360;
export const clamp = (value, min, max) => Math.max(min, Math.min(value, max));
const TAU = Math.PI * 2;

// Sky, haze, distant cloud, sunlit cloud, turf, turf light, stone and signal colour.
export const routes = [
  {
    name: 'Pearl Passage',
    code: 'PP',
    height: '1.420',
    note: 'Scout wings patrol above the passage. Make your way between the islands.',
    sky: ['#37777c', '#aadab8', '#85b9ae', '#d0e6be', '#4d8d79', '#a1bc76', '#374e58', '#fff0af'],
    waves: ['fan', 'arc', 'escort', 'lace', 'fan', 'arc', 'escort', 'lace']
  },
  {
    name: 'Copper Canyon',
    code: 'CC',
    height: '2.060',
    note: 'Watch for the pincer arms closing in from both sides of the canyon.',
    sky: ['#a45d55', '#e8b983', '#d99577', '#f7d199', '#915e49', '#dbab65', '#503c48', '#ffdfa1'],
    waves: ['cross', 'arc', 'escort', 'cross', 'lace', 'cross', 'escort', 'fan']
  },
  {
    name: 'Lantern Ridge',
    code: 'LR',
    height: '2.730',
    note: 'A sentinel circles above the lantern. Aim for its armour when it opens.',
    sky: ['#40576c', '#c1bba1', '#8e9d9c', '#e2d7ab', '#637c77', '#b3ad7a', '#384757', '#ffd282'],
    waves: ['lace', 'drill', 'cross', 'escort', 'arc', 'lace'],
    boss: 'Sentinel'
  },
  {
    name: 'Violet Line',
    code: 'VL',
    height: '3.180',
    note: 'The fans in the purple mist spread their shots as they come.',
    sky: ['#675077', '#bc9cb3', '#a78ca7', '#debdc0', '#66647e', '#b4a0ab', '#473e5b', '#ffcbaf'],
    waves: ['drill', 'cross', 'lace', 'fan', 'drill', 'escort', 'lace', 'cross']
  },
  {
    name: 'Frost Sea',
    code: 'FS',
    height: '3.860',
    note: 'On the ice line, turn the charged shots back with a gust of wind.',
    sky: ['#426b87', '#bfdae0', '#8dbac7', '#dfedf0', '#6f9da7', '#c0dbce', '#3d5473', '#f8e6ae'],
    waves: ['escort', 'drill', 'cross', 'lace', 'escort', 'drill', 'cross', 'fan']
  },
  {
    name: 'Storm’s Eye',
    code: 'SE',
    height: '4.250',
    note: 'The turbine that feeds the storm is on the horizon. Stop its core.',
    sky: ['#34495f', '#8f9294', '#687c83', '#adaba1', '#536a68', '#999778', '#303f53', '#ffb778'],
    waves: ['drill', 'lace', 'cross', 'escort', 'drill', 'cross'],
    boss: 'Eye Turbine'
  }
];
const stats = {
  wing: { hp: 1, radius: 7, score: 70 },
  kite: { hp: 2, radius: 8, score: 120 },
  dart: { hp: 1, radius: 6, score: 90 },
  carrier: { hp: 5, radius: 12, score: 260 }
};
export function newWorld(best = 0) {
  return {
    mode: 'title',
    stage: 0,
    time: 0,
    worldTime: 0,
    distance: 0,
    wave: 0,
    nextWave: 1.6,
    seed: 197901,
    best,
    score: 0,
    hull: 4,
    player: { x: 160, y: 292, bank: 0 },
    invincible: 0,
    fireWait: 0,
    gustWait: 0,
    gust: null,
    flash: 0,
    shots: [],
    bad: [],
    enemies: [],
    particles: [],
    shards: [],
    events: [],
    phase: 'route',
    phaseTime: 0,
    hitTime: 0,
    killed: 0,
    deflected: 0,
    totalShots: 0,
    lastBossRatio: 0,
    nextId: 1
  };
}
function random(g) {
  g.seed = (Math.imul(g.seed, 1664525) + 1013904223) >>> 0;
  return g.seed / 4294967296;
}
export function begin(g) {
  const best = g.best;
  Object.assign(g, newWorld(best));
  g.mode = 'play';
  startStage(g, 0);
}
export function startStage(g, i) {
  g.stage = clamp(i, 0, routes.length - 1);
  g.time = 0;
  g.wave = 0;
  g.nextWave = 1.45;
  g.phase = 'route';
  g.phaseTime = 0;
  g.bad = [];
  g.shots = [];
  g.enemies = [];
  g.shards = [];
  g.gust = null;
  g.gustWait = 0;
  g.invincible = 1.1;
  g.player.x = 160;
  g.player.y = 292;
  g.events.push('stage');
}
function unit(g, kind, x, y, path, slot = 0, dir = 1) {
  const data = stats[kind];
  g.enemies.push({
    kind,
    x,
    y,
    sx: x,
    sy: y,
    age: 0,
    hp: data.hp,
    maxHp: data.hp,
    r: data.radius,
    value: data.score,
    path,
    slot,
    dir,
    shoot: 1.0 + slot * 0.12 + random(g) * 0.25,
    id: g.nextId++,
    hit: 0
  });
}
function wave(g, pattern) {
  const direction = g.wave % 2 ? 1 : -1;
  switch (pattern) {
    case 'fan':
      for (let i = 0; i < 5; i++)
        unit(g, 'wing', 160 + (i - 2) * 31, -15 - Math.abs(i - 2) * 11, 'swerve', i, direction);
      break;
    case 'arc':
      for (let i = 0; i < 5; i++) unit(g, 'wing', direction > 0 ? 40 : 280, -12 - i * 17, 'arc', i, direction);
      break;
    case 'lace':
      for (let i = 0; i < 4; i++)
        unit(g, i % 2 ? 'kite' : 'wing', 65 + i * 63, -15 - i * 8, 'lace', i, direction);
      break;
    case 'cross':
      for (let i = 0; i < 3; i++)
        for (let d of [-1, 1]) unit(g, 'dart', d === 1 ? -18 : 338, 18 - i * 18, 'cross', i, d);
      break;
    case 'escort':
      unit(g, 'carrier', 160 + direction * 28, -16, 'swerve', 1, direction);
      for (let i of [-1, 1]) unit(g, 'kite', 160 + i * 48 + direction * 28, -28, 'swerve', 2, direction);
      break;
    case 'drill':
      for (let i = 0; i < 4; i++) unit(g, 'kite', 54 + i * 69, -14 - i * 12, 'drill', i, direction);
      break;
  }
}
function spawnBoss(g) {
  const final = g.stage === 5,
    hp = final ? 92 : 48;
  g.phase = 'boss';
  g.enemies.push({
    kind: 'boss',
    x: 160,
    y: -36,
    sx: 160,
    sy: -36,
    age: 0,
    hp,
    maxHp: hp,
    r: 25,
    value: final ? 5800 : 2400,
    shoot: 2.1,
    id: g.nextId++,
    hit: 0,
    cycle: 0
  });
  g.events.push('boss');
}
function fireEnemy(g, e) {
  const a = Math.atan2(g.player.y - e.y, g.player.x - e.x),
    speed = 55 + g.stage * 4;
  const emit = (angle, v, kind = 'aim') =>
    g.bad.push({
      x: e.x,
      y: e.y + 7,
      vx: Math.cos(angle) * v,
      vy: Math.sin(angle) * v,
      age: 0,
      turned: false,
      kind
    });
  if (e.kind === 'boss') {
    const n = g.stage === 5 ? 9 : 7;
    if (e.cycle++ % 3 === 1) for (let i = -1; i <= 1; i++) emit(a + i * 0.15, speed * 1.24);
    else
      for (let i = 0; i < n; i++)
        emit(0.18 + (i * (Math.PI - 0.36)) / (n - 1) + Math.sin(e.age) * 0.11, speed * 0.82, 'fan');
    e.shoot = g.stage === 5 ? 0.82 : 1.1;
  } else {
    if (e.kind === 'dart') {
      emit(Math.PI / 2, speed * 1.06);
    } else if (e.kind === 'carrier' || (e.kind === 'kite' && g.stage >= 3)) {
      for (let i = -1; i <= 1; i++) emit(a + i * 0.24, speed * 0.9, 'fan');
    } else emit(a, speed);
    e.shoot = (e.kind === 'carrier' ? 1.65 : 2.7) - g.stage * 0.12;
  }
}
function burst(g, x, y, n, color) {
  for (let j = 0; j < n; j++) {
    const a = random(g) * TAU,
      k = 16 + random(g) * 75,
      life = 0.22 + random(g) * 0.36;
    g.particles.push({
      x,
      y,
      vx: Math.cos(a) * k,
      vy: Math.sin(a) * k,
      life,
      max: life,
      color,
      size: 1 + random(g) * 2.5
    });
  }
}
function damageEnemy(g, e, amount) {
  if (e.hp <= 0) return;
  e.hp -= amount;
  e.hit = 0.08;
  if (e.hp > 0) {
    burst(g, e.x, e.y + 3, 3, '#fae5a8');
    return;
  }
  g.score += e.value;
  g.killed++;
  g.events.push(e.kind === 'boss' ? 'burst' : 'kill');
  burst(g, e.x, e.y, e.kind === 'boss' ? 90 : 14, '#ffbb66');
  burst(g, e.x, e.y, 6, '#f5eee0');
  if (e.kind === 'boss') {
    g.flash = 0.3;
    g.bad = [];
    g.phase = 'clear';
    g.phaseTime = 0;
  }
  if (e.kind === 'carrier') g.shards.push({ x: e.x, y: e.y, age: 0 });
}
function hurt(g) {
  if (g.invincible > 0 || g.mode !== 'play' || g.phase === 'clear') return;
  g.hull--;
  g.invincible = 1.7;
  g.hitTime = 0.32;
  g.events.push('hurt');
  burst(g, g.player.x, g.player.y, 20, '#ff7f56');
  if (g.hull <= 0) {
    g.mode = 'lost';
    g.best = Math.max(g.score, g.best);
    g.events.push('lost');
  }
}
function moveEnemy(e, dt) {
  e.age += dt;
  const a = e.age;
  if (e.kind === 'boss') {
    e.x = 160 + Math.sin(a * 0.85) * 84;
    e.y = Math.min(60, -36 + 32 * a) + Math.sin(a * 1.4) * 7;
    return;
  }
  switch (e.path) {
    case 'cross':
      e.x = e.sx + e.dir * 54 * a;
      e.y = e.sy + 31 * a + 7 * Math.sin(a * 1.5);
      break;
    case 'arc':
      e.x = e.sx + e.dir * 98 * (1 - Math.cos(a * 0.66));
      e.y = e.sy + 40 * a;
      break;
    case 'lace':
      e.x = e.sx + Math.sin(a * 1.75 + e.slot) * 32;
      e.y = e.sy + 36 * a;
      break;
    case 'drill':
      e.x = e.sx + Math.sin(a * 1.9 + e.slot) * 20;
      e.y = e.sy + 31 * a + Math.max(0, a - 3) * 21;
      break;
    default:
      e.x = e.sx + e.dir * Math.sin(a * 1.05) * 22;
      e.y = e.sy + (e.kind === 'carrier' ? 23 : 34) * a;
  }
}
const near = (a, b, r) => (a.x - b.x) ** 2 + (a.y - b.y) ** 2 < r * r;
function gust(g) {
  const p = g.player;
  g.gust = { x: p.x, y: p.y, age: 0 };
  g.gustWait = 4.8;
  g.events.push('gust');
  burst(g, p.x, p.y, 12, '#b3fae8');
}
export function tick(g, dt, keys = {}) {
  if (g.mode === 'pause') return;
  g.worldTime += dt;
  if (g.mode === 'title') {
    g.distance += 8 * dt;
    return;
  }
  if (g.mode !== 'play') return;
  g.time += dt;
  g.distance += dt * (g.phase === 'clear' ? 46 : 29 + g.stage * 1.8);
  g.invincible = Math.max(0, g.invincible - dt);
  g.fireWait = Math.max(0, g.fireWait - dt);
  g.gustWait = Math.max(0, g.gustWait - dt);
  g.flash = Math.max(0, g.flash - dt);
  g.hitTime = Math.max(0, g.hitTime - dt);
  const dx = keys.x || 0,
    dy = keys.y || 0,
    length = Math.max(1, Math.hypot(dx, dy)),
    p = g.player;
  p.x = clamp(p.x + (dx / length) * 143 * dt, 12, W - 12);
  p.y = clamp(p.y + (dy / length) * 143 * dt, 24, H - 15);
  p.bank += (dx - p.bank) * Math.min(1, dt * 10);
  if (keys.fire && g.fireWait === 0 && g.phase !== 'clear') {
    for (let d of [-1, 1]) g.shots.push({ x: p.x + 4 * d, y: p.y - 10, vy: -240, vx: d * 1.5, age: 0 });
    g.fireWait = 0.145;
    g.totalShots++;
    g.events.push('shot');
  }
  if (keys.pulse && g.gustWait === 0 && g.phase !== 'clear') gust(g);
  if (g.phase === 'route' && g.time >= g.nextWave) {
    const patterns = routes[g.stage].waves;
    if (g.wave < patterns.length) {
      wave(g, patterns[g.wave]);
      g.wave++;
      g.nextWave += 4.15 - g.stage * 0.12;
    } else if (!g.enemies.length) {
      if (routes[g.stage].boss) spawnBoss(g);
      else {
        g.phase = 'clear';
        g.phaseTime = 0;
        g.bad = [];
        g.events.push('clear');
      }
    }
  }
  for (const e of g.enemies) {
    moveEnemy(e, dt);
    e.hit = Math.max(0, e.hit - dt);
    e.shoot -= dt;
    if (e.shoot <= 0 && e.y > 4 && e.y < H - 62 && e.hp > 0) fireEnemy(g, e);
    if (e.hp > 0 && near(e, p, e.r + 3)) hurt(g);
  }
  for (const b of g.shots) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.age += dt;
    const e = g.enemies.find((e) => e.hp > 0 && near(b, e, e.r + 2));
    if (e) {
      damageEnemy(g, e, 1);
      b.spent = true;
    }
  }
  if (g.gust) {
    g.gust.age += dt;
    if (g.gust.age > 0.48) g.gust = null;
  }
  for (const b of g.bad) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    b.age += dt;
    if (g.gust && !b.turned && near(b, g.gust, 12 + g.gust.age * 200)) {
      const side = b.x >= g.gust.x ? 1 : -1;
      b.vx = side * (65 + Math.abs(b.vx) * 0.5);
      b.vy = -Math.max(105, Math.abs(b.vy));
      b.turned = true;
      g.deflected++;
      g.score += 8;
    }
    if (b.turned) {
      const e = g.enemies.find((e) => e.hp > 0 && near(e, b, e.r + 2));
      if (e) {
        damageEnemy(g, e, 3);
        b.spent = true;
      }
    } else if (near(b, p, 5)) {
      hurt(g);
      b.spent = true;
    }
  }
  for (const q of g.shards) {
    q.age += dt;
    q.y += dt * 44;
    if (near(p, q, 13)) {
      g.hull = Math.min(4, g.hull + 1);
      g.score += 110;
      q.spent = true;
      g.events.push('repair');
    }
  }
  for (const s of g.particles) {
    s.x += s.vx * dt;
    s.y += s.vy * dt;
    s.vy += dt * 32;
    s.life -= dt;
  }
  g.particles = g.particles.filter((s) => s.life > 0);
  g.shards = g.shards.filter((q) => !q.spent && q.y < H + 10);
  g.shots = g.shots.filter((b) => !b.spent && b.y > -7);
  g.bad = g.bad.filter((b) => !b.spent && b.age < 11 && b.y > -22 && b.y < H + 16 && b.x > -16 && b.x < W + 16);
  g.enemies = g.enemies.filter(
    (e) => e.hp > 0 && e.y < H + 28 && (e.path !== 'cross' || (e.x > -32 && e.x < W + 32))
  );
  if (g.phase === 'clear' && g.mode === 'play') {
    g.phaseTime += dt;
    if (g.phaseTime > 2.6) {
      g.score += g.hull * 100;
      if (g.stage === routes.length - 1) {
        g.mode = 'won';
        g.best = Math.max(g.best, g.score);
        g.events.push('won');
      } else {
        g.hull = Math.min(4, g.hull + 1);
        startStage(g, g.stage + 1);
      }
    }
  }
}
