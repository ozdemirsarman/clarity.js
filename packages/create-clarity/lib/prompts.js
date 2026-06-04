/**
 * Tiny zero-dependency interactive prompts built on Node's readline.
 *
 * Why no dependencies: `create-*` packages run via `npm create` / `npx`, which
 * fetches the package and runs its bin with nothing installed. Keeping this
 * dependency-free means instant, reliable scaffolding.
 *
 * Supports: text(), select(), multiselect(), confirm().
 * Falls back gracefully to defaults when stdin is not a TTY (CI / piped input).
 */

'use strict';

const readline = require('node:readline');

const c = {
  reset:  '\x1b[0m',
  dim:    '\x1b[2m',
  bold:   '\x1b[1m',
  cyan:   '\x1b[36m',
  green:  '\x1b[32m',
  yellow: '\x1b[33m',
  gray:   '\x1b[90m',
};

const isTTY = process.stdin.isTTY && process.stdout.isTTY;

function question(query) {
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  return new Promise(resolve => rl.question(query, answer => { rl.close(); resolve(answer); }));
}

/** Free-text prompt with a default value. */
async function text(message, defaultValue = '') {
  if (!isTTY) return defaultValue;
  const hint = defaultValue ? c.gray + ` (${defaultValue})` + c.reset : '';
  const ans = (await question(`${c.cyan}?${c.reset} ${message}${hint} ${c.gray}›${c.reset} `)).trim();
  return ans || defaultValue;
}

/** Single-choice list. `choices`: [{ value, label, hint }]. Returns a value. */
async function select(message, choices, defaultIndex = 0) {
  if (!isTTY) return choices[defaultIndex].value;
  console.log(`${c.cyan}?${c.reset} ${c.bold}${message}${c.reset}`);
  choices.forEach((ch, i) => {
    const num = c.cyan + (i + 1) + c.reset;
    const hint = ch.hint ? c.gray + ' — ' + ch.hint + c.reset : '';
    const def  = i === defaultIndex ? c.green + ' (default)' + c.reset : '';
    console.log(`  ${num}. ${ch.label}${hint}${def}`);
  });
  const raw = (await question(`  ${c.gray}Choose 1-${choices.length} ›${c.reset} `)).trim();
  const idx = raw === '' ? defaultIndex : parseInt(raw, 10) - 1;
  if (Number.isNaN(idx) || idx < 0 || idx >= choices.length) return choices[defaultIndex].value;
  return choices[idx].value;
}

/**
 * Multi-choice list. `choices`: [{ value, label, hint, selected }].
 * Accepts comma/space separated numbers, e.g. "1,3 4". Returns array of values.
 */
async function multiselect(message, choices) {
  const defaults = choices.filter(ch => ch.selected).map(ch => ch.value);
  if (!isTTY) return defaults;
  console.log(`${c.cyan}?${c.reset} ${c.bold}${message}${c.reset} ${c.gray}(comma-separated numbers, empty for none)${c.reset}`);
  choices.forEach((ch, i) => {
    const num = c.cyan + (i + 1) + c.reset;
    const hint = ch.hint ? c.gray + ' — ' + ch.hint + c.reset : '';
    const def  = ch.selected ? c.green + ' (default on)' + c.reset : '';
    console.log(`  ${num}. ${ch.label}${hint}${def}`);
  });
  const raw = (await question(`  ${c.gray}Select ›${c.reset} `)).trim();
  if (raw === '') return defaults;
  const picked = new Set(
    raw.split(/[\s,]+/).map(s => parseInt(s, 10) - 1).filter(i => i >= 0 && i < choices.length)
  );
  return [...picked].map(i => choices[i].value);
}

/** Yes/no prompt. */
async function confirm(message, defaultValue = true) {
  if (!isTTY) return defaultValue;
  const hint = defaultValue ? 'Y/n' : 'y/N';
  const ans = (await question(`${c.cyan}?${c.reset} ${message} ${c.gray}(${hint})${c.reset} ${c.gray}›${c.reset} `)).trim().toLowerCase();
  if (ans === '') return defaultValue;
  return ans === 'y' || ans === 'yes';
}

module.exports = { text, select, multiselect, confirm, colors: c, isTTY };
