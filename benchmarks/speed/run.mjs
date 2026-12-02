#!/usr/bin/env node
/**
 * Time the six apps in a real browser.
 *
 *   CHROME=/path/to/chrome RUNS=15 node run.mjs
 *
 * Each measurement is a fresh page. The page is brought to the state the operation needs, the operation is
 * done a few times to warm up, then once more while timed: from the click until the framework's work is
 * done and the result is styled and laid out (paint is the same for every app and is left out). The
 * table is read in the same breath, so an app that did less than asked, or put work off, fails instead
 * of looking fast.
 * The short operations (update, select, swap, remove, clear) are timed with the CPU slowed four times.
 * Memory: the JS heap after a forced garbage collection, when the page is ready and with 1,000 rows.
 */
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import http from 'node:http'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'   // the repository's own devDependency

const HERE = path.dirname(fileURLToPath(import.meta.url))
const DIST = path.join(HERE, 'dist')
const RUNS = Number(process.env.RUNS ?? 15)
const ONLY = process.env.ONLY?.split(',')
const APPS = ['clarity', 'solid', 'svelte', 'vue', 'preact', 'react'].filter((a) => !ONLY || ONLY.includes(a))
const CHROME = process.env.CHROME ?? process.env.CLARITY_E2E_CHROME

const server = http.createServer((req, res) => {
  const file = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname))
  if (!file.startsWith(DIST) || !fs.existsSync(file)) { res.statusCode = 404; return res.end() }
  res.setHeader('content-type', file.endsWith('.js') ? 'text/javascript' : file.endsWith('.json') ? 'application/json' : 'text/html; charset=utf-8')
  fs.createReadStream(file).pipe(res)
})
await new Promise((r) => server.listen(0, '127.0.0.1', r))
const ORIGIN = `http://127.0.0.1:${server.address().port}`

const ids = (page) => page.evaluate(() => [...document.querySelectorAll('#tbody > tr > td:first-child')].map((td) => Number(td.textContent)))
const click = (page, sel) => page.evaluate(async (s) => { document.querySelector(s).click(); await new Promise((r) => requestAnimationFrame(() => setTimeout(r, 0))) }, sel)
// From the click until the framework's work is done and the browser has styled and laid out the result:
// a task after the click (so every microtask a framework queued has run), then a forced layout. Paint is
// left out: it is the same table in every app, and timing it would round every small operation up to
// the next frame (8.3 ms at 120 Hz). The table is read in the same breath, so work put off until later
// would show up as a wrong table, not as a fast one.
const timed = (page, sel) => page.evaluate(async (s) => {
  const el = document.querySelector(s)
  const t0 = performance.now()
  el.click()
  await new Promise((r) => setTimeout(r, 0))
  void document.body.offsetHeight
  const ms = performance.now() - t0
  const trs = document.querySelectorAll('#tbody > tr')
  const id = (i) => Number(trs[i]?.firstElementChild.textContent)
  return { ms, rows: trs.length, first: id(0), id1: id(1), id3: id(3), id998: id(998), label10: trs[10]?.querySelector('a.lbl').textContent ?? '', row2: trs[1]?.className ?? '', danger: document.querySelectorAll('#tbody > tr.danger').length }
}, sel)
const must = (cond, what) => { if (!cond) throw new Error(what) }

// [name, what it does, setup(page), warm(page, i), measured selector, check(snapshot, ids before)]
const OPS = [
  ['create1k', 'create 1,000 rows', null, async (p) => { await click(p, '#run'); await click(p, '#clear') }, '#run', (t) => must(t.rows === 1000, 'not 1,000 rows')],
  ['replace1k', 'replace all 1,000 rows', async (p) => click(p, '#run'), async (p) => click(p, '#run'), '#run', (t, b) => must(t.rows === 1000 && t.first !== b[0], 'rows not replaced')],
  ['update10th', 'update every 10th row of 1,000', async (p) => click(p, '#run'), async (p) => click(p, '#update'), '#update', (t) => must(t.label10.endsWith('!!!') && t.rows === 1000, 'row 11 not updated')],
  ['select', 'select a row of 1,000', async (p) => click(p, '#run'), async (p, i) => click(p, `#tbody > tr:nth-child(${5 + i}) a.lbl`), '#tbody > tr:nth-child(2) a.lbl', (t) => must(t.row2 === 'danger' && t.danger === 1, 'row 2 not the one selected')],
  ['swap', 'swap two rows of 1,000', async (p) => click(p, '#run'), async (p) => click(p, '#swaprows'), '#swaprows', (t, b) => must(t.id1 === b[998] && t.id998 === b[1], 'rows not swapped')],
  ['remove', 'remove one row of 1,000', async (p) => click(p, '#run'), async (p, i) => click(p, `#tbody > tr:nth-child(${10 + i}) a.remove`), '#tbody > tr:nth-child(4) a.remove', (t, b) => must(t.rows === b.length - 1 && t.id3 === b[4], 'row 4 not removed')],
  ['create10k', 'create 10,000 rows', null, null, '#runlots', (t) => must(t.rows === 10000, 'not 10,000 rows')],
  ['append1k', 'append 1,000 rows to 1,000', async (p) => click(p, '#run'), null, '#add', (t) => must(t.rows === 2000, 'not 2,000 rows')],
  ['clear1k', 'clear 1,000 rows', null, async (p) => { await click(p, '#run'); await click(p, '#clear') }, '#clear', (t) => must(t.rows === 0, 'rows left')],
]
const WARM = 5
// The short operations are timed with the CPU slowed four times (Chrome's own throttling), as
// js-framework-benchmark does, so that they are not lost under the clock's resolution.
const SLOWED = new Set(['update10th', 'select', 'swap', 'remove', 'clear1k'])
const SLOWDOWN = 4

const median = (xs) => { const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2 }
const mean = (xs) => xs.reduce((a, b) => a + b, 0) / xs.length
const sd = (xs) => { const m = mean(xs); return Math.sqrt(mean(xs.map((x) => (x - m) ** 2))) }

const browser = await chromium.launch({ executablePath: CHROME, headless: true, args: ['--js-flags=--expose-gc', '--disable-renderer-backgrounding', '--disable-background-timer-throttling'] })
const version = browser.version()
const results = { date: new Date().toISOString(), slowed: { operations: [...SLOWED], rate: SLOWDOWN }, browser: `Chrome ${version}`, machine: `${os.cpus()[0].model}, ${os.cpus().length} cores, ${Math.round(os.totalmem() / 2 ** 30)} GB, ${os.platform()} ${os.release()}`, runs: RUNS, warmups: WARM, times: {}, memory: {}, sizes: JSON.parse(fs.readFileSync(path.join(DIST, 'sizes.json'), 'utf8')) }
const context = await browser.newContext({ viewport: { width: 1280, height: 900 } })

async function fresh(app) {
  const page = await context.newPage()
  await page.goto(`${ORIGIN}/${app}.html`)
  await page.waitForSelector('#run')
  return page
}

for (const app of APPS) {
  results.times[app] = {}
  for (const [name, , setup, warm, sel, check] of OPS) {
    const xs = []
    for (let r = 0; r < RUNS; r++) {
      const page = await fresh(app)
      try {
        if (setup) await setup(page)
        if (warm) for (let i = 0; i < WARM; i++) await warm(page, i)
        if (name === 'clear1k') await click(page, '#run')
        await page.evaluate(() => globalThis.gc?.())
        const before = await ids(page)
        const cdp = SLOWED.has(name) ? await context.newCDPSession(page) : null
        if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: SLOWDOWN })
        const t = await timed(page, sel)
        if (cdp) await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 })
        check(t, before)
        xs.push(t.ms)
      } finally { await page.close() }
    }
    results.times[app][name] = { median: median(xs), mean: mean(xs), sd: sd(xs), all: xs }
    process.stdout.write(`${app.padEnd(8)} ${name.padEnd(11)} ${median(xs).toFixed(1).padStart(7)} ms\n`)
  }
  // memory
  const page = await fresh(app)
  const cdp = await context.newCDPSession(page)
  const heap = async () => { await cdp.send('HeapProfiler.collectGarbage'); return (await cdp.send('Runtime.getHeapUsage')).usedSize }
  const ready = await heap()
  await click(page, '#run')
  const thousand = await heap()
  results.memory[app] = { ready, rows1k: thousand }
  process.stdout.write(`${app.padEnd(8)} memory      ${(ready / 2 ** 20).toFixed(2)} MB ready, ${(thousand / 2 ** 20).toFixed(2)} MB with 1,000 rows\n`)
  await page.close()
}
await browser.close()
server.close()

// slowdown against the fastest, per operation, and its geometric mean (as js-framework-benchmark reports it)
for (const app of APPS) {
  const factors = OPS.map(([name]) => results.times[app][name].median / Math.min(...APPS.map((a) => results.times[a][name].median)))
  results.times[app].geomean = Math.exp(mean(factors.map(Math.log)))
}
fs.mkdirSync(path.join(HERE, 'results'), { recursive: true })
fs.writeFileSync(path.join(HERE, 'results', 'latest.json'), JSON.stringify(results, null, 2))
console.log(`\n${results.browser} · ${results.machine} · median of ${RUNS}`)
console.log(['op', ...APPS].join('\t'))
for (const [name, what] of OPS) console.log([what + (SLOWED.has(name) ? ` (CPU ×${SLOWDOWN} slower)` : ''), ...APPS.map((a) => results.times[a][name].median.toFixed(1))].join('\t'))
console.log(['geometric mean of slowdowns', ...APPS.map((a) => results.times[a].geomean.toFixed(2))].join('\t'))
