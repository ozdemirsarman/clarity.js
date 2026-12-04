// What each framework ships, gzipped. The numbers are not typed in here: they are read from
// the file the measurement writes (benchmarks/sizes: npm install && npm run measure -- --json).
import results from '../../benchmarks/sizes/results.json';

const rows = (group) => results.rows.filter((r) => r.group === group).map((r) => ({
  name: r.name.replace(/ \d[\d.]*$/, '').replace('Clarity.js + @clarity-js/gl', 'Clarity.js'),
  version: /(\d[\d.]*)$/.exec(r.name)?.[1] ?? '',
  kb: r.gzKB,
  us: r.name.startsWith('Clarity.js'),
}));

export const MEASURED = results.measured;
export const COUNTER = rows('counter');
export const CUBE = rows('cube');
/** One number by name: kb('counter', 'React') → 66.8 */
export const kb = (group, name) => (group === 'counter' ? COUNTER : CUBE).find((r) => r.name === name)?.kb;
export const HOW = 'https://github.com/ozdemirsarman/clarity.js/tree/master/benchmarks/sizes';
