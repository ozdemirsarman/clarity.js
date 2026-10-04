// agentHelpers.js — plain-JS glue that drives Clarity's REAL AI runtime bridge.
// Uses aiDiscover() to find a mounted component's AI contract, then read()/act()
// through it — exactly what an external AI agent would do. Forbidden reads and
// unknown actions throw; we catch them and report them as "blocked".

import { aiDiscover, getAIAuditLog } from './clarity-runtime.js'

let _seq = 0;

function bridgeFor(name) {
  const all = aiDiscover();
  return all.find(c => c.component === name) || null;
}

function fmt(v) {
  if (v === null || v === undefined) return String(v);
  if (typeof v === "object") { try { return JSON.stringify(v); } catch (e) { return "[object]"; } }
  return String(v);
}

export function agentRead(field) {
  _seq += 1;
  const b = bridgeFor("UserAccount");
  if (!b) return { id: _seq, kind: "error", label: "read " + field, value: "no component", blocked: true };
  try {
    const v = b.read(field);
    return { id: _seq, kind: "read", label: "read." + field, value: fmt(v), blocked: false };
  } catch (e) {
    return { id: _seq, kind: "blocked", label: "read." + field, value: "⛔ " + e.message, blocked: true };
  }
}

export function agentAct(action) {
  _seq += 1;
  const b = bridgeFor("UserAccount");
  if (!b) return { id: _seq, kind: "error", label: "act " + action, value: "no component", blocked: true };
  try {
    b.act(action);
    return { id: _seq, kind: "act", label: "act." + action + "()", value: "✓ executed", blocked: false };
  } catch (e) {
    return { id: _seq, kind: "blocked", label: "act." + action + "()", value: "⛔ " + e.message, blocked: true };
  }
}

export function runCommand(cmd) {
  const parts = cmd.split(":");
  if (parts[0] === "act") return agentAct(parts[1]);
  return agentRead(parts[1]);
}

export function readAudit() {
  const log = getAIAuditLog();
  const out = [];
  const start = Math.max(0, log.length - 9);
  for (let i = log.length - 1; i >= start; i--) {
    const e = log[i];
    const target = e.field || e.action || "";
    out.push({
      id: i,
      type: e.type,
      text: e.type + (target ? (" · " + target) : ""),
      // The runtime records blocked access as forbidden_read / forbidden_act.
      bad: e.type.startsWith("forbidden") || e.type === "unknown_action",
    });
  }
  return out;
}
