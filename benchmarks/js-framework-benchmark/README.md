# The entry for js-framework-benchmark

[`keyed/clarity`](keyed/clarity) is Clarity.js's entry for
[krausest/js-framework-benchmark](https://github.com/krausest/js-framework-benchmark), laid out as that
repository asks: it goes in as `frameworks/keyed/clarity`.

It is one component, [`src/Main.clarity`](keyed/clarity/src/Main.clarity): two pieces of state (`rows` and
`selected`), seven actions, and a keyed `<list>`. No hand-written DOM code, no event delegation of its own, no
`requestAnimationFrame`, and one selected id rather than a flag on every row, so none of the benchmark's notes
(#772, #796, #800, #801) apply to it. It builds with Vite and Clarity's plugin into `dist/main.js`
(17 KB, 6 KB gzipped).

## What is checked here

The e2e test "Benchmark entry" builds this entry from the repository's own source and, in a real browser, runs
the checks the benchmark runs before it accepts an entry (`webdriver-ts/src/isKeyed.ts`):

- the page has the benchmark's six buttons, by id, class and words, its table and the icon loaded ahead;
- a row is `td, td > a, td > a > span, td` with the benchmark's classes and `aria-hidden="true"` on the icon;
- **swap** moves rows and makes none, **run** again replaces all thousand, **remove** takes away the row whose
  cross was clicked: the three things that make an entry keyed;
- update, select, create 10,000, append and clear do what they say.

```bash
CLARITY_E2E_CHROME=/path/to/chrome node tests/e2e/run.mjs "Benchmark entry"
```

## What is not done yet

The entry is not in the benchmark. Two things come first:

1. **A release on npm that has the keyed fix.** The benchmark installs the framework from npm, and
   `package.json` here names `@ozsarman/clarityjs` 1.17.0, the first release in which a list swapped in place
   keeps its rows. Until that version is published, `npm install` in this folder fails. (If the release goes
   out under another number, change it here: the benchmark wants an exact version, not a range.)
2. **A pull request**, which is the owner's to open.

## Sending it

In a clone of the benchmark:

```bash
cp -R <this repository>/benchmarks/js-framework-benchmark/keyed/clarity frameworks/keyed/clarity
cd frameworks/keyed/clarity
npm install            # also writes package-lock.json, where the benchmark reads the framework's version
npm run build-prod     # dist/main.js
cd ../../..
npm ci && npm run install-local
npm start              # the benchmark's server, on localhost:8080 (leave it running)
npm run rebuild-ci keyed/clarity       # builds it and checks it against the benchmark's rules
npm run isKeyed keyed/clarity          # the keyed check alone
npm run bench -- --framework keyed/clarity
npm run results                        # the table, at localhost:8080/webdriver-ts-results/table.html
```

Only files of `frameworks/keyed/clarity` go into the pull request, as the benchmark's README asks; other entries
there show what they keep beside their source (the lock file) and what they leave out.

For how Clarity.js does against other frameworks today, measured here on the same operations, see
[`../speed`](../speed) and [`../../BENCHMARKS.md`](../../BENCHMARKS.md).
