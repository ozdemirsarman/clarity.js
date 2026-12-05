/**
 * eslint-plugin-clarity: `.clarity` files in an ESLint run.
 *
 *   // eslint.config.js
 *   import clarity from 'eslint-plugin-clarity';
 *   export default [...clarity.configs.recommended];
 *
 * ESLint cannot parse a `.clarity` file (it is not JavaScript), and it does not need to: Clarity.js
 * has a linter of its own, which reads the file with the compiler's parser. This plugin is the
 * bridge. Its processor hands every `.clarity` file to that linter and gives ESLint the findings,
 * so they appear in the same report, with the same exit code, as the rest of the project's.
 *
 * The rules and their levels are the linter's (`npx clarity lint` shows the same findings), and
 * they are set where the linter reads them: `.clarity-lint.json` (or `.clarityrc.json`, or
 * package.json "clarity": { "lint": … }), looked for from the file's folder upward.
 */

import fs from 'node:fs';
import path from 'node:path';
import { lintCode, RULES } from '@ozsarman/clarityjs/linter';

// A component is read by its project: as TypeScript where there is a tsconfig.json and `typescript`
// is installed (Clarity.js 1.4 and later), as JavaScript anywhere else.
let typescriptFor = () => null;
try { const found = (await import('@ozsarman/clarityjs/bundler')).typescriptFor; if (typeof found === 'function') typescriptFor = found; } catch { /* an older Clarity.js: every component is JavaScript */ }

const VERSION = '1.4.1';

// the lint settings that apply to a file: the nearest one above it (read once per folder)
const settings = new Map();
function rulesFor(filename) {
  let dir = path.dirname(path.resolve(filename));
  const walked = [];
  for (;;) {
    if (settings.has(dir)) { for (const d of walked) settings.set(d, settings.get(dir)); return settings.get(dir); }
    walked.push(dir);
    let found;
    for (const name of ['.clarity-lint.json', '.clarityrc.json', '.clarityrc']) {
      try { found = JSON.parse(fs.readFileSync(path.join(dir, name), 'utf8')).rules ?? {}; break; } catch { /* not there, or not JSON */ }
    }
    if (found === undefined) { try { found = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8')).clarity?.lint?.rules; } catch { /* no package.json here */ } }
    const parent = path.dirname(dir);
    if (found !== undefined || parent === dir) { for (const d of walked) settings.set(d, found); return found; }
    dir = parent;
  }
}

const waiting = new Map();          // a file → what the linter found in it, between the two halves of the processor

const processor = {
  meta: { name: 'eslint-plugin-clarity/clarity', version: VERSION },
  /** The Clarity linter reads the file; ESLint's own parser is given nothing to read. */
  preprocess(text, filename) {
    let issues;
    try { issues = lintCode(text, { rules: rulesFor(filename), filename, typescript: typescriptFor(filename) ?? undefined }).issues; }
    catch (e) { issues = [{ severity: 'error', rule: 'syntax', message: String(e?.message ?? e).split('\n')[0], line: 1, column: 1, endLine: 1, endColumn: 2 }]; }
    waiting.set(filename, issues.map((i) => ({
      ruleId: `clarity/${i.rule}`, severity: i.severity === 'error' ? 2 : 1, message: i.message,
      line: i.line, column: i.column, endLine: i.endLine, endColumn: i.endColumn,
    })));
    return [];
  },
  postprocess(_messages, filename) {
    const found = waiting.get(filename) ?? [];
    waiting.delete(filename);
    return found;
  },
  supportsAutofix: false,           // `npx clarity lint --fix` repairs what can be repaired safely
};

const plugin = {
  meta: { name: 'eslint-plugin-clarity', version: VERSION },
  processors: { clarity: processor },
  /** The linter's rules, by name, with what each looks for (they are configured in .clarity-lint.json, not in ESLint). */
  ruleDocs: Object.fromEntries(Object.entries(RULES).map(([name, r]) => [`clarity/${name}`, { default: r.level, about: r.about }])),
  configs: {},
};

/** Every `.clarity` file of the project goes through the Clarity linter. */
plugin.configs.recommended = [
  { name: 'clarity/recommended', files: ['**/*.clarity'], plugins: { clarity: plugin }, processor: 'clarity/clarity' },
];

export default plugin;
export { processor };
