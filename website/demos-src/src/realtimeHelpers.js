// realtimeHelpers.js — multi-tab realtime via BroadcastChannel (no server!).
// Open the same page in two tabs: cursors and the shared counter sync instantly.

const channel = new BroadcastChannel("clarity-realtime");
const NAMES = ["Fox", "Owl", "Bee", "Cat", "Elk", "Jay", "Ant", "Ray"];
const COLORS = ["#6c63ff", "#4ade80", "#f59e0b", "#61dafb", "#f87171", "#a78bfa"];
const pick = (a) => a[Math.floor(Math.random() * a.length)];

const me = {
  id: "u" + Math.random().toString(36).slice(2, 7),
  name: pick(NAMES) + "-" + Math.floor(Math.random() * 90 + 10),
  color: pick(COLORS),
  x: 0.5, y: 0.5,
};

let count = 0;
const peers = {};       // id -> { id, name, color, x, y, t }
let cb = null;

function emit() {
  if (cb) cb({ count, peers: Object.values(peers), me });
}
function touch(p) {
  peers[p.id] = { id: p.id, name: p.name, color: p.color, x: p.x, y: p.y, t: Date.now() };
}

channel.onmessage = (ev) => {
  const m = ev.data;
  if (m.id === me.id) return;
  if (m.type === "cursor" || m.type === "join" || m.type === "presence") { touch(m); emit(); }
  else if (m.type === "count") { count = m.count; emit(); }
  else if (m.type === "leave") { delete peers[m.id]; emit(); }
};

export function joinRealtime(onState) {
  cb = onState;
  channel.postMessage({ type: "join", id: me.id, name: me.name, color: me.color, x: me.x, y: me.y });
  emit();
  setInterval(() => {
    const now = Date.now();
    for (const id of Object.keys(peers)) { if (now - peers[id].t > 6000) delete peers[id]; }
    channel.postMessage({ type: "presence", id: me.id, name: me.name, color: me.color, x: me.x, y: me.y });
    emit();
  }, 2500);
  window.addEventListener("beforeunload", () => channel.postMessage({ type: "leave", id: me.id }));
  return me;
}

export function bumpCounter(delta) {
  count += delta;
  channel.postMessage({ type: "count", count });
  emit();
}

export function trackMove(e) {
  const r = e.currentTarget.getBoundingClientRect();
  me.x = (e.clientX - r.left) / r.width;
  me.y = (e.clientY - r.top) / r.height;
  channel.postMessage({ type: "cursor", id: me.id, name: me.name, color: me.color, x: me.x, y: me.y });
}
