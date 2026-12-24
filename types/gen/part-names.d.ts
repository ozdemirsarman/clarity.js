// Written by scripts/gen-types.mjs from src/part-names.js. Do not edit: edit the source and run the script.
/** An element's own name, before twins are counted. */
export function ownName(el: any): any;
/**
 * Name every element under `root` (a render block's root): sets `node.part` on each JSXElement that is an element or
 * a component. Returns the names in document order.
 * @param {object} root
 * @returns {string[]}
 */
export function nameParts(root: object): string[];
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
export const TRANSPARENT_TAGS: Set<string>;
