// streamHelpers.js — token-by-token streaming, like an LLM response.
// Drives a Clarity component via onTick(partial) / onDone(full) callbacks.

let active = null;

const REPLIES = [
  { k: ["what", "clarity", "framework"], t: "Clarity.js is a compiled, signal-based, AI-native UI framework. It updates the real DOM through fine-grained signals — no virtual DOM and no diffing." },
  { k: ["chart", "dashboard", "graph", "visual"], t: "Yes! You can hand-draw SVG charts in pure Clarity, or wrap Chart.js, ApexCharts and ECharts using ref + onMount + effect + onCleanup. Both approaches are in the showcase." },
  { k: ["secure", "security", "forbidden", "secret"], t: "Clarity can strip ai:forbidden values at compile time, so secrets never reach the shipped bundle — a guarantee React and Vue cannot make at build time." },
  { k: ["react", "vue", "compare", "fast"], t: "Same app in Clarity is fewer lines and ships a far smaller runtime — and because it is compiled, there is no virtual-DOM overhead at runtime." },
  { k: ["agent", "ai", "permission"], t: "Components declare ai:readable, ai:actionable and ai:forbidden. An AI agent can read and act only within those bounds, and every move is audited." },
];

function pickReply(p) {
  const low = (p || "").toLowerCase();
  for (const r of REPLIES) { if (r.k.some(k => low.includes(k))) return r.t; }
  return "Good question! Clarity handles that with reactive state and a tiny compiled runtime. Try asking about charts, security, React comparison, or AI agents.";
}

export function streamReply(prompt, onTick, onDone) {
  if (active) clearInterval(active);
  const tokens = pickReply(prompt).split(" ");
  let i = 0;
  let acc = "";
  active = setInterval(() => {
    acc += (i > 0 ? " " : "") + tokens[i];
    i += 1;
    onTick(acc);
    if (i >= tokens.length) { clearInterval(active); active = null; onDone(acc); }
  }, 55);
}
