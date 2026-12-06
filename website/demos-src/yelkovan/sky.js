import { W, H, routes, clamp } from './world.js';
const TAU = Math.PI * 2;
const frac = (n) => n - Math.floor(n);
const noise = (seed, n = 0) => frac(Math.sin(seed * 78.233 + n * 12.9898) * 43758.5453);
function shape(c, coords, fill, stroke = null, sw = 0.75) {
  c.beginPath();
  c.moveTo(coords[0], coords[1]);
  for (let i = 2; i < coords.length; i += 2) c.lineTo(coords[i], coords[i + 1]);
  c.closePath();
  if (fill) {
    c.fillStyle = fill;
    c.fill();
  }
  if (stroke) {
    c.lineWidth = sw;
    c.strokeStyle = stroke;
    c.stroke();
  }
}
function line(c, xy, color, w = 0.7) {
  c.beginPath();
  c.moveTo(xy[0], xy[1]);
  for (let i = 2; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.stroke();
}
function ellipse(c, x, y, rx, ry, fill, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, 0, TAU);
  c.fillStyle = fill;
  c.fill();
}
function ring(c, x, y, rx, ry, start, end, color, width = 1, angle = 0) {
  c.beginPath();
  c.ellipse(x, y, rx, ry, angle, start, end);
  c.strokeStyle = color;
  c.lineWidth = width;
  c.stroke();
}
function cloud(c, x, y, size, p, seed, opacity) {
  c.save();
  c.translate(x, y);
  c.scale(size, size);
  c.globalAlpha = opacity;
  const low = p[2],
    high = p[3];
  c.beginPath();
  c.moveTo(-65, 6);
  c.bezierCurveTo(-65, 1, -49, 2, -43, -1);
  c.bezierCurveTo(-40, -8, -27, -9, -21, -7);
  c.bezierCurveTo(-14, -22, 4, -17, 10, -12);
  c.bezierCurveTo(19, -19, 30, -12, 32, -7);
  c.bezierCurveTo(40, -8, 46, -6, 48, -2);
  c.bezierCurveTo(63, -1, 67, 4, 58, 8);
  c.bezierCurveTo(39, 15, -53, 16, -65, 6);
  c.fillStyle = low;
  c.fill();
  c.beginPath();
  c.moveTo(-61, 5);
  c.bezierCurveTo(-56, 0, -47, 3, -41, -2);
  c.bezierCurveTo(-36, -7, -26, -9, -20, -6);
  c.bezierCurveTo(-11, -20, 5, -16, 10, -10);
  c.bezierCurveTo(22, -16, 28, -11, 32, -6);
  c.bezierCurveTo(39, -8, 44, -4, 45, -2);
  c.bezierCurveTo(30, -6, 23, -5, 18, -2);
  c.bezierCurveTo(0, -7, -11, -5, -19, -2);
  c.bezierCurveTo(-33, -4, -47, 5, -61, 5);
  c.fillStyle = high;
  c.fill();
  for (let i = 0; i < 5; i++) {
    const wx = noise(seed, i) * 75 - 48,
      wy = 3 + noise(seed + 2, i) * 9;
    line(c, [wx, wy, wx + 5 + i * 2, wy], high, 0.6);
  }
  c.restore();
}
function pine(c, x, y, k, p, ice) {
  c.save();
  c.translate(x, y);
  c.scale(k, k);
  shape(c, [-0.7, 0, 0.8, 0, 1, -5, -0.6, -5], p[6]);
  shape(c, [0, -11, -3.5, -3, -1.7, -3, -4.2, -1, 0, -2, 3.6, -2, 2.2, -4, 3.2, -4], p[6]);
  shape(c, [0, -11, -3.5, -3, -1.4, -3, -2.7, -2, 0.2, -3], ice ? '#d0e2d8' : p[4]);
  c.restore();
}
function beacon(c, x, y, seed, p, clock) {
  c.save();
  c.translate(x, y);
  shape(c, [-7, 0, -1, -3, 6, -1, 4, 1, -4, 2], p[6]);
  shape(c, [-3, -1, -1.5, -23, 1.5, -23, 3, 0], '#d7c694');
  shape(c, [0, -23, 1.5, -23, 3, 0, 0.7, 0], p[6]);
  shape(c, [-4, -19, 4, -19, 2, -17, -3, -17], p[6]);
  shape(c, [-3, -22, -3, -26, 2, -27, 4, -23, 2, -22], '#ffd77d');
  line(c, [0, -26, 0, -34], p[6], 0.7);
  shape(c, [0.4, -32, 9, -33 + Math.sin(clock * 3 + seed) * 1.2, 0.4, -29], '#d85f42');
  line(c, [-1, -17, -8, 0], p[6], 0.6);
  line(c, [1, -15, 9, 0], p[6], 0.6);
  c.restore();
}
function landmark(c, stage, seed, p, clock) {
  c.save();
  c.translate(11, -2);
  if (stage === 1) {
    // Wind-carved sandstone windows open over the Copper Canyon.
    c.beginPath();
    c.moveTo(-13, 1);
    c.lineTo(-10, -14);
    c.lineTo(-5, -18);
    c.lineTo(6, -16);
    c.lineTo(10, -10);
    c.lineTo(12, 1);
    c.lineTo(6, 1);
    c.lineTo(5, -9);
    c.quadraticCurveTo(0, -16, -5, -9);
    c.lineTo(-7, 1);
    c.closePath();
    c.fillStyle = p[5];
    c.fill();
    shape(c, [-13, 1, -10, -14, -6, -15, -8, -9, -8, 1], p[6]);
    line(c, [-7, -15, -1, -17, 6, -15], p[7], 0.7);
  } else if (stage === 2) {
    // Stacked lantern chambers and their slowly rotating search light.
    shape(c, [-5, 0, -3.5, -23, 3, -23, 5, 0], p[3], p[6], 0.8);
    shape(c, [1, -23, 3, -23, 5, 0, 1, 0], p[4]);
    for (let j = 0; j < 3; j++) {
      line(c, [-3.7 + j * 0.35, -5 - j * 5, 3.5 - j * 0.35, -5 - j * 5], p[6], 1);
    }
    shape(c, [-5, -23, -4, -29, 0, -32, 4, -29, 5, -23], p[6]);
    shape(c, [-3, -24, -2.5, -28, 2.4, -28, 3, -24], p[7]);
    const beam = Math.sin(clock * 0.9 + seed);
    shape(c, [0, -26, beam * 30, -30, beam * 31, -24], '#ffdd8c36');
  } else if (stage === 3 || stage === 4) {
    for (let j = 0; j < 4; j++) {
      const x = j * 4 - 6,
        y = 1 - (j % 2),
        h = 7 + noise(seed + 9, j) * 11;
      shape(
        c,
        [x - 2.5, y, x - 2, y - h * 0.63, x + 0.6, y - h, x + 2, y - h * 0.62, x + 2.5, y - 0.4],
        stage === 4 ? '#cbe6df' : '#bca4c1'
      );
      shape(
        c,
        [x + 0.6, y - h, x + 2, y - h * 0.62, x + 2.5, y - 0.4, x + 0.2, y],
        stage === 4 ? '#89bec8' : '#78688e'
      );
    }
  } else if (stage === 5) {
    // A vacant storm collector, echoed by the spinning final guardian.
    shape(c, [-4, 1, -1, -14, 1, -14, 5, 1], p[6]);
    c.save();
    c.translate(0, -13);
    c.rotate(clock * 0.85 + seed);
    ring(c, 0, 0, 8, 8, 0, TAU, p[5], 1);
    for (let j = 0; j < 3; j++) {
      c.rotate(TAU / 3);
      shape(c, [0, -1, 3, -7, 6, -5, 2, 0], p[5]);
    }
    ellipse(c, 0, 0, 1.7, 1.7, p[7]);
    c.restore();
  }
  c.restore();
}
function island(c, x, y, s, seed, p, stage, clock) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  let rim = [];
  const count = 14;
  for (let j = 0; j < count; j++) {
    const a = (TAU * j) / count + 0.04,
      rad = 0.84 + noise(seed, j) * 0.23;
    rim.push([Math.cos(a) * 58 * rad, Math.sin(a) * 15 * rad]);
  }
  // Ring of unequal rock buttresses narrows towards the keel beneath each island.
  const keel = 40 + noise(seed, 2) * 27;
  for (let j = 0; j <= 6; j++) {
    const a = rim[j],
      b = rim[(j + 1) % count],
      ax = a[0],
      bx = b[0],
      d1 = keel * (1 - Math.abs(ax) / 77) * (0.7 + noise(seed, j + 19) * 0.34),
      d2 = keel * (1 - Math.abs(bx) / 77) * (0.7 + noise(seed, j + 20) * 0.34);
    shape(c, [ax, a[1] - 1, bx, b[1] - 1, bx * 0.68, b[1] + d2, ax * 0.68, a[1] + d1], j % 3 ? p[6] : p[4]);
    shape(c, [ax, a[1] + 2, bx, b[1], ax * 0.68, a[1] + d1], j % 3 === 0 ? '#ffffff1d' : '#101d304c');
    line(c, [ax * 0.98, a[1] + 2, ax * 0.84 + 1, a[1] + d1 * 0.48, ax * 0.68, a[1] + d1], '#18283d63', 0.6);
  }
  shape(c, rim.flat(), p[4]);
  shape(c, [-50, -1, -30, -9, 4, -13, 25, -8, 41, -5, 16, -3, 5, 0, -20, -1, -35, 2], p[5]);
  shape(c, [-32, 5, -12, 2, 17, 3, 40, -4, 31, 2, 13, 6, -12, 7], p[5]);
  for (let j = 0; j < 20; j++) {
    const a = noise(seed + 5, j) * TAU,
      r = Math.sqrt(noise(seed + 7, j));
    const gx = Math.cos(a) * r * 47,
      gy = Math.sin(a) * r * 11;
    line(c, [gx, gy, gx + 1, gy - 1, gx + 3.5, gy - 1.2], j % 3 === 0 ? p[5] : p[4], 0.65);
  }
  if (stage === 1 || stage === 5) {
    for (let j = 0; j < 5; j++) {
      let gx = (noise(seed + 4, j) - 0.5) * 61,
        gy = (noise(seed + 7, j) - 0.5) * 13,
        h = 5 + noise(seed + 3, j) * 11;
      shape(c, [gx - 4, gy, gx - 1, gy - h, gx + 1.6, gy - h - 1, gx + 4, gy - 1], p[5]);
      shape(c, [gx + 1.6, gy - h - 1, gx + 4, gy - 1, gx + 0.3, gy + 0.7], p[6]);
    }
  } else {
    for (let j = 0; j < 10; j++) {
      let gx = (noise(seed + 4, j) - 0.5) * 75,
        gy = (j - 4) * 1.2;
      pine(c, gx, gy, 0.4 + noise(seed, j + 77) * 0.51, p, stage === 4);
    }
  }
  if (stage > 0 && (seed % 2 === 0 || stage === 2)) landmark(c, stage, seed, p, clock);
  if (seed % 3 === 0 || stage === 2) beacon(c, -8, -4, seed, p, clock);
  if (seed % 3 !== 1) {
    const wx = 16,
      wy = 10,
      len = 24 + noise(seed, 34) * 25;
    shape(
      c,
      [wx - 2, wy, wx + 2.6, wy - 0.6, wx + 1.4, wy + len, wx - 0.8, wy + len - 2],
      stage === 1 ? '#efbe82c9' : '#baefdae0'
    );
    line(c, [wx + 0.3, wy, wx - 0.3, wy + len + 2], '#fff0c9b0', 0.75);
    for (let j = 0; j < 3; j++) {
      const off = (clock * 25 + j * 9) % 13;
      line(c, [wx + j - 1, wy + len + off, wx + j - 1, wy + len + off + 2], p[3], 0.8);
    }
  }
  c.restore();
}
function sky(c, g) {
  const p = routes[g.stage].sky,
    t = g.worldTime,
    dist = g.distance;
  const grad = c.createLinearGradient(0, 0, 200, H);
  grad.addColorStop(0, p[0]);
  grad.addColorStop(1, p[1]);
  c.fillStyle = grad;
  c.fillRect(0, 0, W, H);
  c.save();
  c.globalAlpha = 0.2;
  const glow = c.createRadialGradient(260, 45, 0, 260, 45, 155);
  glow.addColorStop(0, p[7]);
  glow.addColorStop(1, '#ffffff00');
  c.fillStyle = glow;
  c.fillRect(0, 0, W, H);
  c.restore();
  // Two cloud altitudes and three island distances are drawn from world coordinates.
  for (let row = -1; row <= 4; row++) {
    const index = Math.floor((dist * 0.2) / 117) - row;
    let y = ((dist * 0.2) % 117) + row * 117;
    for (let j = 0; j < 2; j++) {
      const seed = index * 13 + j * 5 + 71;
      let x = (j ? 220 : 50) + (noise(seed) - 0.5) * 98 + Math.sin(t * 0.05 + seed) * 5;
      cloud(c, x, y + noise(seed, 3) * 36, 1.32 + noise(seed, 2) * 0.45, p, seed, 0.43);
    }
  }
  for (let row = -1; row <= 4; row++) {
    const index = Math.floor((dist * 0.45) / 112) - row,
      seed = index + 3001,
      y = ((dist * 0.45) % 112) + row * 112;
    const x = noise(seed, 3) * W;
    c.save();
    c.globalAlpha = 0.4;
    island(c, x, y, 0.23 + noise(seed, 9) * 0.22, seed, p, g.stage, t);
    c.restore();
  }
  for (let row = -1; row <= 4; row++) {
    const index = Math.floor(dist / 133) - row,
      seed = index + 14236,
      y = (dist % 133) + row * 133 + 12;
    const parity = ((index % 2) + 2) % 2;
    const x = (parity ? 230 : 66) + (noise(seed, 42) - 0.5) * 86;
    island(c, x, y, 0.68 + noise(seed, 15) * 0.36, seed, p, g.stage, t);
  }
  for (let i = 0; i < 24; i++) {
    const y = ((noise(17, i) * 422 + dist * (0.55 + (i % 3) * 0.17)) % 422) - 24,
      x = noise(89, i) * W;
    line(c, [x, y, x - 1.2, y + 3.8], i % 4 === 0 ? '#fcf6cc67' : '#e8ffe82d', 0.6);
  }
  if (g.stage === 4) {
    for (let i = 0; i < 32; i++) {
      const y = ((noise(59, i) * 410 + dist * 1.2) % 410) - 24,
        x = noise(30, i) * W + Math.sin(t + i) * 4;
      ellipse(c, x, y, i % 4 === 0 ? 1 : 0.5, 0.7, '#eefcf1aa');
    }
  }
  if (g.stage === 5) {
    for (let i = 0; i < 27; i++) {
      const y = ((noise(42, i) * 415 + dist * 2.4) % 415) - 25,
        x = (noise(14, i) * W + 32 - y * 0.11 + W) % W;
      line(c, [x, y, x - 2.4, y + 7], '#d4e9dc42', 0.65);
    }
    const phase = (t + 1.25) % 8.4;
    if (phase < 0.16 || (phase > 0.24 && phase < 0.3)) {
      c.save();
      c.globalAlpha = 0.32;
      const bolt = 160 + noise(Math.floor((t + 1.25) / 8.4), 3) * 135;
      line(
        c,
        [bolt, -2, bolt - 3, 12, bolt + 2, 12.4, bolt - 6, 31, bolt - 3, 21, bolt - 8, 21, bolt - 14, 37],
        p[7],
        1.1
      );
      c.restore();
    }
  }
  // Wisps move faster near the viewer; their openings keep the playfield legible.
  for (let i = 0; i < 4; i++) {
    const y = ((i * 123 + dist * 1.32) % 492) - 55;
    cloud(c, i % 2 === 0 ? -22 : 343, y, 0.85, p, 31 + i, 0.56);
  }
}
function glider(c, x, y, bank, clock, scale = 1) {
  c.save();
  c.translate(x, y);
  c.scale(scale, scale);
  c.rotate(bank * 0.09);
  const ink = '#18323a',
    mint = '#a4dfcb',
    dark = '#31575a',
    ivory = '#eeddb6',
    brass = '#e5a25e';
  for (const d of [-1, 1]) {
    c.save();
    c.scale(d, 1);
    const flame = 7 + 1.8 * Math.sin(clock * 30);
    shape(c, [5, 8, 8, 7, 6.3, 8 + flame], '#7bead6b0');
    shape(c, [5.5, 8, 7.5, 8, 6.4, 12], '#f8ebac');
    shape(c, [1, -6, 7, -2, 14, 5, 15, 8, 7, 6, 5, 8, 1, 5], ivory, ink, 1.25);
    shape(c, [5, -1, 7, -0.4, 13.2, 5.6, 10.4, 4.7], brass);
    shape(c, [5, 3, 11, 6, 8.2, 6.2, 6.2, 5.7, 4.6, 8], dark);
    shape(c, [5.2, 3, 7, 2.4, 8.4, 8.7, 7, 10.4, 5.7, 9], dark, ink, 0.8);
    shape(c, [1, 5, 4, 6, 8.2, 11.6, 4.5, 11, 1.1, 9], mint, ink, 0.8);
    c.restore();
  }
  shape(c, [0, -15, 2, -12, 3.1, -5, 2.7, 5, 1.6, 11, -1.6, 11, -2.7, 5, -3.1, -5, -2, -12], ivory, ink, 1);
  shape(c, [0, -15, 1.7, -10, 2.5, 4, 0.4, 8], '#b9b5a1');
  shape(c, [0, -9, 1.6, -6, 1.4, -2, -1.5, -2, -1.6, -6], dark);
  line(c, [-0.8, -7, -0.7, -5], mint, 0.8);
  line(c, [0, 2, 0, 9], brass, 1.2);
  c.restore();
}
function hostile(c, e, t) {
  c.save();
  c.translate(e.x, e.y);
  c.rotate(e.kind === 'dart' ? e.dir * -0.28 : Math.sin(e.age * 1.8 + e.id) * 0.08);
  const ink = '#322e38',
    base = e.hit ? '#fff4d8' : '#b4544a',
    light = e.hit ? '#ffffdf' : '#ef9d64',
    red = '#773e49',
    metal = '#ead7af';
  if (e.kind === 'boss') {
    c.rotate(-Math.sin(e.age) * 0.08);
    if (e.maxHp > 70) {
      // The final weather engine has an exposed induction ring and four vane tips.
      ring(c, 0, 0, 32, 22, 0, TAU, ink, 3.6);
      ring(c, 0, 0, 32, 22, 0, TAU, '#c39164', 1.25);
      for (let j = 0; j < 4; j++) {
        const a = (j * TAU) / 4 + t * 0.62;
        ring(c, 0, 0, 34, 23, a, a + 0.78, '#ffd185', 1.6);
        const xx = Math.cos(a) * 33,
          yy = Math.sin(a) * 23;
        shape(c, [xx - 2, yy - 3, xx + 3, yy, xx, yy + 3, xx - 3, yy], light, ink, 0.9);
      }
      for (let d of [-1, 1]) {
        c.save();
        c.scale(d, 1);
        shape(c, [18, -6, 31, -23, 37, -24, 33, -13, 26, -3], red, ink, 1.2);
        line(c, [27, -12, 35, -22], light, 1);
        shape(c, [12, 7, 23, 17, 21, 24, 11, 14], base, ink, 1);
        c.restore();
      }
    }
    for (let d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      shape(c, [3, -14, 12, -19, 22, -16, 32, -5, 34, 5, 29, 12, 19, 14, 8, 8, 1, 5], base, ink, 1.5);
      shape(c, [11, -14, 20, -13, 30, -2, 30, 2, 20, -6, 11, -4], light);
      shape(c, [10, 0, 21, 3, 31, 1, 30, 8, 22, 14, 9, 8], red, ink, 0.5);
      ellipse(c, 19, 0, 7, 8, ink);
      ring(c, 19, 0, 6, 7, 0, TAU, metal, 0.8);
      for (let j = 0; j < 4; j++) {
        const a = t * 7 + (j * TAU) / 4;
        line(c, [19, 0, 19 + Math.cos(a) * 4.8, Math.sin(a) * 5.5], light, 1.5);
      }
      shape(c, [8, 6, 12, 8, 13, 19, 9, 21, 7, 12], metal, ink, 1);
      c.restore();
    }
    shape(c, [-7, -12, 0, -20, 7, -12, 8, 4, 4, 14, 0, 18, -5, 12, -8, 4], red, ink, 1.1);
    ellipse(c, 0, -2, 6, 7, ink);
    ellipse(c, 0, -2, 3.3, 4.4, '#ffd07a');
    line(c, [-1, -4, 1, -3], '#fff9ce', 1.3);
  } else {
    const type = e.kind;
    for (const d of [-1, 1]) {
      c.save();
      c.scale(d, 1);
      if (type === 'dart') {
        shape(c, [0, -7, 4, -7, 9, -13, 8, -3, 4, 3, 2, 8], base, ink, 1);
        shape(c, [5, -4, 8, -10, 6, 0, 3, 4], light);
      } else if (type === 'carrier') {
        shape(c, [1, -9, 7, -11, 13, -7, 15, 2, 12, 8, 6, 8, 1, 4], base, ink, 1.15);
        shape(c, [4, -7, 9, -8, 12, -5, 13, -2, 7, -2], light);
        ellipse(c, 9, 2, 3.1, 4, ink);
        line(c, [9, 0, 9, 4], metal, 1.25);
      } else if (type === 'kite') {
        shape(c, [1, -9, 7, -5, 10, 0, 8, 3, 3, 7, 0, 9], base, ink, 1);
        shape(c, [2, -7, 7, -4, 8, -1, 4, -2], light);
        line(c, [5, 0, 8, 1, 3, 5], red, 1.3);
      } else {
        shape(c, [1, -4, 4, -7, 10, -8, 8, -3, 5, 1, 2, 4], base, ink, 0.9);
        shape(c, [4, -5, 9, -7, 7, -4, 4, -2], light);
      }
      c.restore();
    }
    shape(c, [0, -7, 2.6, -4, 2.3, 3, 0, 9, -2.3, 3, -2.6, -4], metal, ink, 0.9);
    ellipse(c, 0, 1, 1.25, 2.2, red);
  }
  c.restore();
}
function titleFlight(c, g) {
  const t = g.worldTime;
  const x = 160 + Math.sin(t * 0.5) * 7,
    y = 98 + Math.sin(t * 0.8) * 4;
  for (let d of [-1, 1]) {
    line(c, [x + 8 * d, y + 8, x + 10 * d, y + 20, x + 17 * d + Math.sin(t) * 2, y + 39], '#f8efbc5e', 1.15);
  }
  glider(c, x, y, Math.sin(t * 0.5) * 0.5, t, 1.28);
}
function flight(c, g) {
  const t = g.worldTime;
  for (const q of g.shards) {
    c.save();
    c.translate(q.x, q.y);
    ring(c, 0, 0, 6, 6, t * 2, t * 2 + 5, '#e1ffe3', 1);
    shape(c, [0, -4, 4, 0, 0, 4, -4, 0], '#167e70', '#d4ffe1', 0.9);
    line(c, [-1.7, 0, 1.7, 0], '#fff3c0', 1.1);
    line(c, [0, -1.7, 0, 1.7], '#fff3c0', 1.1);
    c.restore();
  }
  for (const s of g.shots) {
    line(c, [s.x, s.y + 6, s.x, s.y], '#318c85', 2.4);
    line(c, [s.x, s.y + 5, s.x, s.y], '#dbffe7', 1.2);
  }
  for (const e of g.enemies) hostile(c, e, t);
  for (const b of g.bad) {
    const color = b.turned ? '#8affd4' : '#ffae59';
    ellipse(c, b.x, b.y, 3.1, 3.1, b.turned ? '#236e67' : '#692d48');
    ellipse(c, b.x, b.y, 2, 2, color);
    ellipse(c, b.x - 0.3, b.y - 0.4, 0.75, 0.75, '#ffebba');
  }
  if (g.hull > 0 && (!g.invincible || Math.floor(t * 15) % 3 !== 0))
    glider(c, g.player.x, g.player.y, g.player.bank, t);
  for (const s of g.particles) {
    c.globalAlpha = clamp(s.life / s.max, 0, 1);
    ellipse(c, s.x, s.y, s.size, s.size * 0.72, s.color);
  }
  c.globalAlpha = 1;
  if (g.gust) {
    const z = g.gust,
      a = z.age,
      r = 10 + a * 200;
    c.save();
    c.globalAlpha = 1 - a / 0.5;
    ring(c, z.x, z.y, r, r, 0, TAU, '#dcffe9', 1.7);
    for (let i = 0; i < 5; i++)
      ring(
        c,
        z.x,
        z.y,
        r + 3 + (i % 2) * 3,
        r + 1,
        (i * TAU) / 5 + a * 1.9,
        (i * TAU) / 5 + 0.66 + a * 1.9,
        '#84e7cd',
        2
      );
    c.restore();
  }
  if (g.flash > 0) {
    c.fillStyle = 'rgba(255,223,170,' + g.flash + ')';
    c.fillRect(0, 0, W, H);
  }
  if (g.hitTime > 0) {
    c.strokeStyle = 'rgba(245,105,68,' + g.hitTime * 1.6 + ')';
    c.lineWidth = 4;
    c.strokeRect(1, 1, W - 2, H - 2);
  }
}
export function drawGliderSpec(canvas) {
  const c = canvas.getContext('2d');
  c.setTransform(2, 0, 0, 2, 0, 0);
  c.clearRect(0, 0, 152, 75);
  line(c, [4, 37, 147, 37], '#a7d3ba26', 0.5);
  line(c, [76, 4, 76, 72], '#a7d3ba26', 0.5);
  for (let i = 0; i < 3; i++) ring(c, 76, 37, 18 + i * 7, 18 + i * 7, -0.75, 0.75, '#acc9b130', 0.5);
  c.save();
  c.translate(76, 36);
  c.rotate(-0.27);
  glider(c, 0, 0, 0, 0, 1.65);
  c.restore();
  line(c, [90, 29, 106, 20, 139, 20], '#bbd8bc65', 0.7);
  line(c, [61, 44, 45, 53, 18, 53], '#bbd8bc65', 0.7);
  for (let i = 0; i < 5; i++) line(c, [5 + i * 3.4, 9, 5 + i * 3.4, 13 + (i % 2) * 2], '#eab97c6b', 0.8);
}
export function paint(canvas, g) {
  const c = canvas.getContext('2d');
  const actual = Math.min(2, window.devicePixelRatio || 1) * Math.min(2, Math.max(1, canvas.clientWidth / W));
  const w = Math.round(W * actual),
    h = Math.round(H * actual);
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  c.setTransform(w / W, 0, 0, h / H, 0, 0);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  sky(c, g);
  if (g.mode === 'title') titleFlight(c, g);
  else flight(c, g);
}
