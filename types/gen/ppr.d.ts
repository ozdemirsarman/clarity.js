// Written by scripts/gen-types.mjs from src/ppr.js. Do not edit: edit the source and run the script.
/**
 * Clarity.js — partial prerendering in the browser (1.14)
 *
 * A page made with partial prerendering arrives in one response: first its shell (made at build, each
 * `<defer>` a hole showing its fallback between `<!--ppr:id-->` and `<!--/ppr:id-->`), then, as the server
 * has them, the holes' contents as `<template data-clarity-fill="id">…</template>`, and the data they add
 * as `<script type="application/json" data-clarity-fill-data>`. Nothing in the response is a script that
 * runs inline, so a strict Content-Security-Policy needs no exception for it.
 *
 * applyFills() puts each content in its hole (hydrateRoot() calls it first). `/_clarity/fill.js`, a small
 * script the shell loads with `async`, does the same while the response is still arriving, so a hole is
 * filled as soon as its content is there, before the page's own code has run.
 */
/**
 * Put every content that has arrived in its hole, and add the data that came with them to the page's data.
 * A template whose end the parser may not have reached yet (nothing after it) is left for later unless
 * `all` is set. Safe to call any number of times.
 * @param {Document} [doc=document]
 * @param {boolean}  [all=true]
 * @returns {number} how many holes were filled
 */
export function applyFills(doc?: Document, all?: boolean): number;
/**
 * The text of `/_clarity/fill.js`: fills holes while the response arrives, and once more when it has.
 * @returns {string}
 */
export function fillScript(): string;
