// The page in six states, photographed in the browser with the scene left out (only the interface, over the colour
// behind the scene), and what the ride had told it at that moment, so the page Godot runs can be put in the same
// states with the same ride and photographed too (page_capture.gd): the two pictures are then compared.
//   node tools/shoot-page.mjs <Page> <outDir> <rootSelector>
//   env: CLARITY_REPO, CHROME, SITE (the export build), VIEW=1280x800
import fs from 'node:fs'; import path from 'node:path';
const CLARITY = process.env.CLARITY_REPO || '/home/claude/clarity-dev';
const { chromium } = await import(CLARITY + '/node_modules/playwright/index.mjs');
import { serve } from './serve.mjs';
const [page_ = 'AfterglowSkate', outDir = 'out/compare', rootSel = '.as'] = process.argv.slice(2);
const [W, H] = (process.env.VIEW || '1280x800').split('x').map(Number);
const s = await serve([process.env.SITE, CLARITY + '/website/public'].filter(Boolean));
const browser = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME, args: ['--ignore-gpu-blocklist'] } : { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: 1 });
await page.clock.install();       // the page's clock: held still while a picture is taken and the ride read
await page.goto(s.url + '/demos/' + page_ + '.html');
// live: the page's data-mode says so; or, for a page without one (LIVE="gone:<selector>"), the part that is there only
// while it loads has gone and the scene is drawn
await page.waitForFunction((live) => (live.startsWith('gone:') ? !document.querySelector(live.slice(5)) && !!document.querySelector('.clarity-scene')?.__glscene : document.querySelector('[data-mode]')?.dataset.mode === 'live'), process.env.LIVE || '', { timeout: 240000, polling: 300 });
await page.evaluate(() => document.fonts.ready);
const behind = await page.evaluate((q) => getComputedStyle(document.querySelector(q)).backgroundColor, rootSel);
await page.addStyleTag({ content: `.as-world,.as-poster{visibility:hidden!important} *{transition:none!important;animation:none!important;caret-color:transparent!important}` });
fs.mkdirSync(outDir, { recursive: true });
// what the ride had told the page, read from the page: its data-… and the words its bindings wrote
const read = () => page.evaluate((q) => {
  const r = document.querySelector(q), d = r.dataset, words = (sel) => document.querySelector(sel)?.textContent.trim() ?? '';
  const [next, meters] = words('.as-readout span').split(' ');
  return { distance: Number(d.distance), score: Number(d.score), trick: d.trick, auto: d.auto === 'yes', grind: d.grind === 'yes', bail: d.bail === 'yes',
    next: /RAIL|KORKULUK/.test(next) ? 'rail' : 'gap', meters: Number(meters), caption: getComputedStyle(document.querySelector('.as-caption')).display !== 'none' ? words('.as-caption span') : '', lap: 1 };
}, rootSel);
const act = async (how) => { const [verb, ...rest] = how.split(' '); if (verb === 'key') await page.keyboard.press(rest.join(' ')); else await page.click(rest.join(' ')); await page.mouse.move(1, H - 1); };   // a hover is not a state
const STATES = [['opening', null, null], ['paused', 'click .as-pause', 'click .as-pause'], ['sound', 'click .as-sound', 'click .as-sound'],
  ['cinema', 'key f', 'key Escape'], ['notes', 'click .as-help', 'click .as-notes button'], ['tr', 'click .as-locale', 'click .as-locale']];
const told = {};
for (const [name, go, back] of STATES) {
  if (go) { await act(go); await page.waitForTimeout(500); }
  // the ride holds still while it is read and photographed
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1);
  told[name] = await read();
  await page.screenshot({ path: path.join(outDir, `browser-${name}.png`) });
  await page.clock.resume();
  if (back) { await act(back); await page.waitForTimeout(500); }
}
fs.writeFileSync(path.join(outDir, 'states.json'), JSON.stringify({ view: [W, H], behind, states: STATES.map(([name, go]) => ({ name, go, run: told[name] })) }, null, 1));
console.log(`page photographed in ${STATES.length} states, the scene left out (behind it: ${behind})`);
await browser.close(); s.close();
