// opsHelpers.js — plain-JS math for the ops dashboard (SVG sparklines + gauges).
// Called from computeds with LOCAL state arrays (which Clarity unwraps correctly).

export function sparkPoints(arr, max) {
  const n = arr.length;
  return arr.map((v, i) => `${i * (260 / (n - 1))},${48 - (v / max) * 44 - 2}`).join(" ");
}
export function sparkArea(arr, max) {
  return `0,48 ${sparkPoints(arr, max)} 260,48`;
}
export function gaugeDash(pct) { return Math.round((326.7 * pct) / 100); }
export function gaugeGap(pct) { return Math.round(326.7 - (326.7 * pct) / 100); }
