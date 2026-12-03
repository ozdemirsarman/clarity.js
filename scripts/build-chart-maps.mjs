// Builds the map data of @clarity-js/charts (packages/clarity-charts/maps/*.js) from Natural Earth
// (public domain, https://www.naturalearthdata.com), simplified and quantized:
//
//   curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_50m_admin_0_countries.geojson
//   curl -LO https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces.geojson
//   node scripts/build-chart-maps.mjs <countries.geojson> <admin1.geojson>
//
// A map module: { name, source, scale, projection, features: [{ id, name, nameTr, …, label: [lon, lat], rings }] },
// each ring a flat list of whole numbers (longitude, latitude × scale), each pair the change from the one before.

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const OUT = path.join(path.dirname(fileURLToPath(import.meta.url)), '../packages/clarity-charts/maps');
const [countriesFile, admin1File] = process.argv.slice(2);
if (!countriesFile || !admin1File) { console.error('usage: node scripts/build-chart-maps.mjs <countries.geojson> <admin1.geojson>'); process.exit(1); }

// Douglas–Peucker on one ring, keeping its first and last point
function simplify(pts, tol) {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack = [[0, pts.length - 1]];
  while (stack.length) {
    const [a, b] = stack.pop(); let best = -1, at = -1;
    const [x1, y1] = pts[a], [x2, y2] = pts[b], dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy);
    // a closed ring starts and ends at one point: distances from that point, then from the segments
    for (let i = a + 1; i < b; i++) { const d = len < 1e-12 ? Math.hypot(pts[i][0] - x1, pts[i][1] - y1) : Math.abs(dy * pts[i][0] - dx * pts[i][1] + x2 * y1 - y2 * x1) / len; if (d > best) { best = d; at = i; } }
    if (best > tol) { keep[at] = 1; stack.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]);
}
const area = (r) => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += (r[j][0] - r[i][0]) * (r[j][1] + r[i][1]); return Math.abs(s / 2); };
function encode(ring, scale) {
  const out = []; let px = 0, py = 0;
  for (const [x, y] of ring) { const qx = Math.round(x * scale), qy = Math.round(y * scale); if (out.length && qx === px && qy === py) continue; out.push(qx - px, qy - py); px = qx; py = qy; }
  return out;
}
function ringsOf(geom, tol, minArea, scale) {
  const polys = geom.type === 'Polygon' ? [geom.coordinates] : geom.type === 'MultiPolygon' ? geom.coordinates : [];
  const out = [];
  for (const poly of polys) poly.forEach((ring, k) => { if (k === 0 && area(ring) < minArea) return; if (k > 0 && area(ring) < minArea * 4) return; const s = simplify(ring, tol); if (s.length >= 4) out.push(encode(s, scale)); });
  return out;
}
const write = (name, data, note) => {
  const text = `// ${note}\n// Natural Earth (public domain), simplified by scripts/build-chart-maps.mjs. Do not edit by hand.\nexport default ${JSON.stringify(data)};\n`;
  fs.writeFileSync(path.join(OUT, name), text);
  console.log(name, (text.length / 1024).toFixed(1) + ' kB', data.features.length, 'features', data.features.reduce((s, f) => s + f.rings.reduce((t, r) => t + r.length / 2, 0), 0), 'points');
};
fs.mkdirSync(OUT, { recursive: true });

// the world: a country each, ISO codes as ids
const world = JSON.parse(fs.readFileSync(countriesFile, 'utf8'));
// Antarctica is left out, as most world maps of data do
const wf = world.features.filter((f) => f.properties.ADM0_A3 !== 'ATA').map((f) => {
  const p = f.properties, a2 = p.ISO_A2 !== '-99' ? p.ISO_A2 : p.ISO_A2_EH !== '-99' ? p.ISO_A2_EH : p.ADM0_A3, a3 = p.ISO_A3 !== '-99' ? p.ISO_A3 : p.ISO_A3_EH !== '-99' ? p.ISO_A3_EH : p.ADM0_A3;
  return { id: a2, iso3: a3, name: p.NAME, nameTr: p.NAME_TR, continent: p.CONTINENT, label: [+p.LABEL_X.toFixed(2), +p.LABEL_Y.toFixed(2)], rings: ringsOf(f.geometry, 0.12, 0.05, 10) };
}).filter((f) => f.rings.length).sort((a, b) => a.name.localeCompare(b.name));
write('world.js', { name: 'world', source: 'Natural Earth 1:50m admin 0 countries', scale: 10, projection: 'equalEarth', features: wf }, 'The countries of the world: id is the ISO 3166-1 alpha-2 code, iso3 the alpha-3 code.');

// Turkey: its 81 provinces, ISO 3166-2 codes (TR-01 … TR-81) and plate numbers
const adm = JSON.parse(fs.readFileSync(admin1File, 'utf8'));
const tf = adm.features.filter((f) => f.properties.adm0_a3 === 'TUR').map((f) => {
  const p = f.properties, code = p.iso_3166_2;
  return { id: code, plate: Number(code.slice(3)), name: p.name_tr || p.name, nameEn: p.name_en || p.name, region: p.region || undefined, label: [+(+p.longitude).toFixed(3), +(+p.latitude).toFixed(3)], rings: ringsOf(f.geometry, 0.006, 0.0005, 1000) };
}).sort((a, b) => a.plate - b.plate);
write('turkey.js', { name: 'turkey', source: 'Natural Earth 1:10m admin 1 states and provinces', scale: 1000, projection: 'mercator', features: tf }, 'The 81 provinces of Turkey: id is the ISO 3166-2 code (TR-34), plate the licence-plate number (34).');
