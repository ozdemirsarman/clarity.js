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
export function applyFills(doc, all) {
  doc = doc || document;
  if (all === undefined) all = true;
  var filled = 0;
  var templates = doc.querySelectorAll('template[data-clarity-fill]');
  for (var i = 0; i < templates.length; i++) {
    var t = templates[i];
    if (!all && !t.nextSibling) continue;
    var id = t.getAttribute('data-clarity-fill');
    var walker = doc.createTreeWalker(doc.body || doc, 128);
    var start = null, end = null;
    for (var c = walker.nextNode(); c; c = walker.nextNode()) {
      if (!start && c.data === 'ppr:' + id) start = c;
      else if (start && c.data === '/ppr:' + id) { end = c; break; }
    }
    if (start && end && start.parentNode === end.parentNode) {
      while (start.nextSibling && start.nextSibling !== end) start.parentNode.removeChild(start.nextSibling);
      end.parentNode.insertBefore(doc.importNode(t.content, true), end);
      filled++;
    }
    t.parentNode.removeChild(t);
  }
  var datas = doc.querySelectorAll('script[type="application/json"][data-clarity-fill-data]');
  for (var j = 0; j < datas.length; j++) {
    var s = datas[j];
    if (!all && !s.nextSibling) continue;
    try {
      var got = JSON.parse(s.textContent || '{}');
      var win = doc.defaultView || window;
      var into = win.__CLARITY_DATA__;
      if (!into) {
        var shell = doc.getElementById('__CLARITY_DATA__');
        into = shell && shell.type === 'application/json' ? JSON.parse(shell.textContent || '{}') : {};
        win.__CLARITY_DATA__ = into;
      }
      for (var k in got) {
        if (got[k] && typeof got[k] === 'object' && !Array.isArray(got[k]) && into[k] && typeof into[k] === 'object') {
          for (var kk in got[k]) into[k][kk] = got[k][kk];
        } else into[k] = got[k];
      }
    } catch (e) { /* not JSON: left alone */ }
    s.parentNode.removeChild(s);
  }
  return filled;
}

/**
 * The text of `/_clarity/fill.js`: fills holes while the response arrives, and once more when it has.
 * @returns {string}
 */
export function fillScript() {
  return '(function(){var applyFills=' + applyFills.toString() + ';' +
    'var go=function(){applyFills(document,false)};go();' +
    'var mo=new MutationObserver(go);mo.observe(document.documentElement,{childList:true,subtree:true});' +
    'var done=function(){mo.disconnect();applyFills(document,true)};' +
    'if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",done);else done();})();\n';
}
