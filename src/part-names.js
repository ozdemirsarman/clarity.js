/**
 * Clarity.js — part names: a name for every element of a component's markup, worked out from the markup alone.
 *
 * A tool that carries a page somewhere else (the Godot exporter) has to find the same element in three places: in
 * the source, where its bindings and events are written; in the browser, where it is laid out and photographed;
 * and in what is made from it. The name is the element's place in the markup: the name of each element on the way
 * down from the component's root, joined with `/`, as in `as/foot/console/actions/drive`.
 *
 *   an element's own name   its first class, without a prefix like `as-` (class="as-drive" → `drive`); where the
 *                           class is worked out, the first class written in it (`'as-audio'+(on?' on':'')` → `audio`);
 *                           with no class, its tag (`span`, `button`)
 *   twins                   a second element of the same name beside it is `span2`, a third `span3`
 *   <when>, <list>, …       are not elements: what is inside them is named as if they were not there (every row of a
 *                           <list> has the same name)
 *   a component (<World/>)  is named by its tag; what it draws itself is named in its own markup
 *
 * So the names do not move when a part is added somewhere else in the page, or when a word or a binding changes; they
 * move only with the element's own class or with an element of the same name put before it beside it.
 *
 * The compiler stamps them on the elements (data-part="…") only when asked (`partNames: true`), for an export build:
 * an ordinary build is not changed by a byte.
 */

/** The tags that are not elements: what is inside them belongs to the element around them. */
export const TRANSPARENT_TAGS = new Set([
  'when', 'else', 'list', 'fragment', 'activity', 'Activity', 'catch', 'portal', 'Portal', 'defer', 'Suspense',
  'Provider', 'Route', 'Outlet', 'slot', '',
]);

const bare = (name) => (name.startsWith(':') ? name.slice(1) : name);

/** The first string written in an expression, in the order it is written. */
function firstString(node) {
  if (!node || typeof node !== 'object') return null;
  if (node.type === 'Literal') return typeof node.value === 'string' ? node.value : null;
  if (node.type === 'TemplateLiteral') return node.quasis[0]?.value?.cooked || null;
  for (const key of Object.keys(node)) {
    if (key === 'loc' || key === 'range' || key === 'start' || key === 'end' || key === 'type') continue;
    const v = node[key];
    if (Array.isArray(v)) { for (const x of v) { const s = firstString(x); if (s?.trim()) return s; } }
    else if (v && typeof v === 'object') { const s = firstString(v); if (s?.trim()) return s; }
  }
  return null;
}

/** An element's own name, before twins are counted. */
export function ownName(el) {
  const cls = (el.attrs ?? []).find((a) => a.type === 'Attr' && (bare(a.name) === 'class' || bare(a.name) === 'className'));
  let word = null;
  if (cls?.value) {
    const text = cls.value.type === 'Literal' ? (cls.value.value === true ? '' : String(cls.value.value ?? '')) : firstString(cls.value);
    word = text?.trim().split(/\s+/)[0] || null;
  }
  const name = word ? word.replace(/^[a-z0-9]+-(?=.)/i, '') : el.tag;
  return name.replace(/[^A-Za-z0-9_-]/g, '_') || 'part';
}

/**
 * Name every element under `root` (a render block's root): sets `node.part` on each JSXElement that is an element or
 * a component. Returns the names in document order.
 * @param {object} root
 * @returns {string[]}
 */
export function nameParts(root) {
  const all = [];
  const visit = (node, path, seen) => {
    if (!node || node.type !== 'JSXElement') return;
    if (TRANSPARENT_TAGS.has(node.tag)) { for (const c of node.children ?? []) visit(c, path, seen); return; }
    const own = ownName(node);
    const n = (seen.get(own) ?? 0) + 1;
    seen.set(own, n);
    node.part = (path ? path + '/' : '') + own + (n > 1 ? n : '');
    all.push(node.part);
    const mine = new Map();
    for (const c of node.children ?? []) visit(c, node.part, mine);
  };
  visit(root, '', new Map());
  return all;
}
