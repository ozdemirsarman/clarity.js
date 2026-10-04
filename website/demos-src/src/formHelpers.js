// formHelpers.js — plain-JS array utilities for the form builder.
// (Immutable updates with spread/computed keys are trivial in JS; kept out of .clarity.)

export function updateField(arr, id, key, val) {
  return arr.map(f => (f.id === id ? { ...f, [key]: val } : f));
}

export function moveUp(arr, id) {
  const i = arr.findIndex(f => f.id === id);
  if (i <= 0) return arr;
  const c = arr.slice();
  const t = c[i - 1]; c[i - 1] = c[i]; c[i] = t;
  return c;
}

export function moveDown(arr, id) {
  const i = arr.findIndex(f => f.id === id);
  if (i < 0 || i >= arr.length - 1) return arr;
  const c = arr.slice();
  const t = c[i + 1]; c[i + 1] = c[i]; c[i] = t;
  return c;
}

export function exportSchema(arr) {
  const clean = arr.map(f => ({ type: f.type, label: f.label, required: f.required, placeholder: f.placeholder }));
  return JSON.stringify(clean, null, 2);
}
