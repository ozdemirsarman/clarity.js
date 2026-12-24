// Clarity → Godot, step 1: what a running scene is made of, written down.
// Opens a built page, waits until it is live and writes out/<name>/scene.json + scene.bin + the pictures it loaded.
//   env: SITE (the scene's own page, tools/build-page.mjs; else the site's public/), VIEW, WAIT (ms after it is live),
//        PAUSE (a selector to click first, so the scene holds still while it is written down)
import fs from 'node:fs'; import path from 'node:path';
const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
const { chromium } = await import(CLARITY + '/node_modules/playwright/index.mjs');
import { serve } from './serve.mjs';
const [page_ = 'AfterglowSkate', outDir = 'out/skate'] = process.argv.slice(2);
const root = CLARITY + '/website/public';
const [W, H] = (process.env.VIEW || '320x200').split('x').map(Number), WAIT = Number(process.env.WAIT || 0), PAUSE = process.env.PAUSE || '';
const s = await serve([process.env.SITE, root].filter(Boolean));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--ignore-gpu-blocklist'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H } });
page.on('pageerror', e => console.log('pageerror', e.message));
await page.goto(s.url + '/demos/' + page_ + '.html');
// live: the page's data-mode says so; or, for a page without one (LIVE="gone:<selector>"), the part that is there only
// while it loads has gone and the scene is drawn
await page.waitForFunction((live) => (live.startsWith('gone:') ? !document.querySelector(live.slice(5)) && !!document.querySelector('.clarity-scene')?.__glscene : document.querySelector('[data-mode]')?.dataset.mode === 'live'), process.env.LIVE || '', { timeout: 240000, polling: 300 });
if (WAIT) await page.waitForTimeout(WAIT);
if (PAUSE) { await page.click(PAUSE); await page.waitForTimeout(400); }
const dump = await page.evaluate(async () => {
  const api = document.querySelector('.clarity-scene').__glscene;
  const b64 = (u8) => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); };
  const chunks = []; let offset = 0;
  const put = (typed) => { const u8 = new Uint8Array(typed.buffer, typed.byteOffset, typed.byteLength); const pad = (4 - (u8.length % 4)) % 4; const at = offset; chunks.push(u8); if (pad) chunks.push(new Uint8Array(pad)); offset += u8.length + pad; return { offset: at, bytes: u8.length, type: typed.constructor.name }; };
  // which picture file became which texture: by size
  const files = {};
  for (const e of performance.getEntriesByType('resource')) if (/\.(webp|png|jpe?g)(\?|$)/.test(e.name)) { try { const bm = await createImageBitmap(await (await fetch(e.name)).blob()); files[bm.width + 'x' + bm.height] = new URL(e.name).pathname; } catch {} }
  const geometries = new Map(), materials = new Map(), textures = new Map();
  const tex = (t) => { if (!textures.has(t)) { const o = { id: textures.size, width: t.width, height: t.height, format: t.format, filter: t.filter, wrap: t.wrap, mipmap: t.mipmap, srgb: t.srgb }; if (ArrayBuffer.isView(t.data)) o.data = put(t.data); else o.file = files[t.width + 'x' + t.height] || null; textures.set(t, o); } return textures.get(t).id; };
  const geo = (g) => { if (!geometries.has(g)) { const o = { id: geometries.size, mode: g.mode, count: g.count, instances: g.instances ?? null, attributes: {}, index: g.index ? put(g.index.data) : null, bounds: g.bounds ? { center: [...g.bounds.center], radius: g.bounds.radius } : null }; for (const [k, a] of Object.entries(g.attributes)) o.attributes[k] = { size: a.size, instanced: !!a.instanced, ...put(a.data) }; geometries.set(g, o); } return geometries.get(g).id; };
  const mat = (m) => { if (!materials.has(m)) { const o = { id: materials.size, vertex: m.vertex, fragment: m.fragment, defines: m.defines, blend: m.blend, depthTest: m.depthTest, depthWrite: m.depthWrite, cull: m.cull, polygonOffset: m.polygonOffset, uniforms: {} }; for (const [k, u] of Object.entries(m.uniforms)) { const v = u.value; o.uniforms[k] = v && typeof v === 'object' && 'width' in v && 'format' in v ? { texture: tex(v) } : { value: ArrayBuffer.isView(v) ? [...v] : v }; } materials.set(m, o); } return materials.get(m).id; };
  const node = (n) => ({ name: n.name || '', position: [...n.position], rotation: [...n.rotation], quaternion: n.quaternion ? [...n.quaternion] : null, scale: [...n.scale], order: n.order, visible: n.visible, geometry: n.geometry ? geo(n.geometry) : null, material: n.material ? mat(n.material) : null, children: n.children.map(node) });
  const tree = node(api.scene);
  const c = api.camera;
  const total = new Uint8Array(offset); let at = 0; for (const u of chunks) { total.set(u, at); at += u.length; }
  api.render();
  const picture = api.canvas.toDataURL('image/png');
  return { picture, json: { format: 'clarity-scene-dump', version: 1, source: location.pathname, backend: api.backend, camera: { position: [...c.position], fov: c.fov, aspect: c.aspect, near: c.near, far: c.far, view: [...c.view], projection: [...c.projection] }, canvas: { width: api.canvas.width, height: api.canvas.height }, textures: [...textures.values()], geometries: [...geometries.values()], materials: [...materials.values()], root: tree }, bin: b64(total) };
});
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, 'scene.bin'), Buffer.from(dump.bin, 'base64'));
for (const t of dump.json.textures) if (t.file) { const name = path.basename(t.file).replace(/-[A-Za-z0-9_-]{8}(\.\w+)$/, '$1'); const dir = [process.env.SITE, root].filter(Boolean).find((d) => fs.existsSync(path.join(d, t.file))); fs.copyFileSync(path.join(dir, t.file), path.join(outDir, name)); t.file = name; }
fs.writeFileSync(path.join(outDir, 'scene.json'), JSON.stringify(dump.json, null, 1));
const j = dump.json;
console.log(`dumped ${page_}: ${j.geometries.length} geometries, ${j.materials.length} materials, ${j.textures.length} textures (${j.textures.map(t => t.file || t.format).join(', ')}), bin ${(fs.statSync(path.join(outDir, 'scene.bin')).size / 1e6).toFixed(1)} MB`);
fs.writeFileSync(path.join(outDir, 'clarity.png'), Buffer.from(dump.picture.split(',')[1], 'base64'));
await page.screenshot({ path: path.join(outDir, 'clarity-page.png') });
await browser.close(); s.close();
