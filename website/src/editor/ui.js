// What the scene editor's page (pages/editor.clarity) lists and how it writes numbers.
import { SHAPES, LAMPS } from './model.js';

export const KEPT = 'clarity-scene-editor'
export const SHAPE_LIST = Object.entries(SHAPES).map(([kind, s]) => ({ kind, label: s.label }))
export const LAMP_LIST = Object.entries(LAMPS).map(([kind, s]) => ({ kind, label: s.label }))
export const AXES = [{ i: 0, name: "x" }, { i: 1, name: "y" }, { i: 2, name: "z" }]
export const MODES = [{ id: "move", label: "Move", key: "W" }, { id: "turn", label: "Turn", key: "E" }, { id: "scale", label: "Scale", key: "R" }]
/** Point and spot lights together: what one scene can light with. */
export const MAX_LAMPS = 8
export const fixed = (v, d = 2) => String(Math.round(v * 10 ** d) / 10 ** d)
export const typing = (el) => !!el && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable)
