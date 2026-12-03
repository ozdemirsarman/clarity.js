/**
 * Rest parameters (1.3): `component Button(variant, ...rest)` takes every attribute that is not a
 * parameter, and `<button {...rest}>` hands them on to an element. This is what lets a component be a
 * thin layer over an element (a library's Button is still a button: id, aria-*, disabled, on:click,
 * class and ref all reach it).
 */

import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { load, render, container, flush, click, input as typeInto, assert, assertEqual, SRC } from './harness.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href;
const HYDRATE_URL = pathToFileURL(path.join(SRC, 'hydrate.js')).href;
const compileOf = async () => (await import(pathToFileURL(path.join(SRC, 'index.js')).href)).compile;

const BTN = `component Btn(variant, ...rest) {
  render { <button type="button" class={ ['btn', 'btn-' + (variant ?? 'solid')] } style="margin:0" {...rest}><slot /></button> }
  style { button { border: 0; } }
}`;

t('RS1: attributes that are not parameters reach the element that spreads the rest; parameters and children do not', async () => {
  const r = await render(`${BTN}
component App() {
  render { <div><Btn variant="ghost" id="go" aria-label="Go on" data-kind="x" disabled title="T">Go</Btn></div> }
}`, { component: 'App' });
  const b = r.$('button');
  assertEqual(b.id, 'go'); assertEqual(b.getAttribute('aria-label'), 'Go on'); assertEqual(b.getAttribute('data-kind'), 'x'); assertEqual(b.getAttribute('title'), 'T');
  assert(b.disabled && b.hasAttribute('disabled'), 'a bare attribute (disabled) arrives as on');
  assert(!b.hasAttribute('variant') && !b.hasAttribute('children'), 'a parameter is not handed on, and neither are the children: ' + b.outerHTML);
  assertEqual(b.textContent, 'Go'); assert(b.classList.contains('btn-ghost'), 'the parameter still does its own work');
  r.unmount();
});

t('RS2: class and style join the element\'s own (strings, arrays, objects), with the scoped class kept, and follow the parent\'s state', async () => {
  const r = await render(`${BTN}
component App() {
  state big = false
  state hue = "red"
  render { <div>
    <Btn id="a" class="mine" style="color: blue">A</Btn>
    <Btn id="b" class={ ['wide', big && 'big'] } style={ { color: hue, fontWeight: 700 } }>B</Btn>
    <Btn id="c" class={ { on: big } }>C</Btn>
    <button id="t" on:click={ big = true, hue = "green" }>toggle</button>
  </div> }
}`, { component: 'App' });
  const a = r.$('#a'), b = r.$('#b'), c = r.$('#c');
  const scope = [...a.classList].find((x) => !['btn', 'btn-solid', 'mine'].includes(x));     // the class the component's own style { } is scoped by
  assert(a.classList.contains('btn') && a.classList.contains('btn-solid') && a.classList.contains('mine'), 'own classes and the caller\'s: ' + a.className);
  assert(scope && b.classList.contains(scope) && c.classList.contains(scope), 'the scoped-style class stays on every one: ' + a.className + ' / ' + b.className);
  assert(/margin:\s*0/.test(a.getAttribute('style')) && /color:\s*blue/.test(a.getAttribute('style')), 'own style and the caller\'s: ' + a.getAttribute('style'));
  assert(b.classList.contains('wide') && !b.classList.contains('big') && !c.classList.contains('on'), 'before: ' + b.className + ' / ' + c.className);
  assert(/color:\s*red/.test(b.getAttribute('style')) && /font-weight:\s*700/.test(b.getAttribute('style')) && /margin:\s*0/.test(b.getAttribute('style')), 'an object style joins a string style: ' + b.getAttribute('style'));
  click(r.$('#t')); await flush();
  assert(b.classList.contains('big') && b.classList.contains('btn') && c.classList.contains('on'), 'after: ' + b.className + ' / ' + c.className);
  assert(/color:\s*green/.test(b.getAttribute('style')), 'the style followed: ' + b.getAttribute('style'));
  r.unmount();
});

t('RS3: a value handed on stays live (state, computed, expression), and an attribute that becomes false or null is taken off', async () => {
  const r = await render(`${BTN}
component App() {
  state busy = false
  state n = 1
  computed label = "Item " + n
  render { <div>
    <Btn disabled={ busy } aria-busy={ busy ? "true" : null } aria-label={ label } data-n={ n * 2 }>x</Btn>
    <button id="t" on:click={ busy = !busy, n++ }>t</button>
  </div> }
}`, { component: 'App' });
  const b = r.$('button');
  assert(!b.disabled && !b.hasAttribute('aria-busy'), 'off at first: ' + b.outerHTML);
  assertEqual(b.getAttribute('aria-label'), 'Item 1'); assertEqual(b.getAttribute('data-n'), '2');
  click(r.$('#t')); await flush();
  assert(b.disabled && b.getAttribute('aria-busy') === 'true', 'on: ' + b.outerHTML);
  assertEqual(b.getAttribute('aria-label'), 'Item 2'); assertEqual(b.getAttribute('data-n'), '4');
  click(r.$('#t')); await flush();
  assert(!b.disabled && !b.hasAttribute('disabled') && !b.hasAttribute('aria-busy'), 'off again: ' + b.outerHTML);
  r.unmount();
});

t('RS4: on: handlers written on the component reach the element, modifiers included, once each however often the rest is applied again', async () => {
  const r = await render(`${BTN}
component App() {
  state clicks = 0
  state keys = 0
  state busy = false
  render { <form on:submit={ clicks = clicks + 100 }>
    <Btn id="b" type="submit" disabled={ busy } on:click.prevent={ clicks++ } on:keydown.enter={ keys++ }>x</Btn>
    <span id="v">{ clicks }/{ keys }</span>
    <button type="button" id="t" on:click={ busy = !busy }>t</button>
  </form> }
}`, { component: 'App' });
  const b = r.$('#b');
  click(b); await flush();
  assertEqual(r.$('#v').textContent, '1/0', 'the handler ran, and .prevent kept the form from submitting');
  b.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'a', bubbles: true })); b.dispatchEvent(new window.KeyboardEvent('keydown', { key: 'Enter', bubbles: true })); await flush();
  assertEqual(r.$('#v').textContent, '1/1', 'the key modifier holds');
  click(r.$('#t')); await flush(); click(r.$('#t')); await flush();          // the rest is applied twice more (a live value changed)
  click(b); await flush();
  assertEqual(r.$('#v').textContent, '2/1', 'one click is still one call');
  r.unmount();
});

t('RS5: ref on the component is the element inside, and bind:value through a parameter is two-way with the rest beside it', async () => {
  const r = await render(`component Field(value, ...rest) {
  action typed(e) { value = e.target.value }
  render { <input class="field" value={ value } on:input={ typed } {...rest} /> }
}
component App() {
  state name = "Ada"
  state seen = ""
  ref box
  action look() { seen = box.tagName + ":" + box.placeholder }
  render { <div>
    <Field bind:value={ name } ref={ box } placeholder="Name" on:input={ seen = "typed" } />
    <Field id="plain" value="fixed" />
    <Field id="none" />
    <p id="v">{ name }|{ seen }</p>
    <button id="look" on:click={ look() }>look</button><button id="set" on:click={ name = "Deniz" }>set</button>
  </div> }
}`, { component: 'App' });
  const f = r.$('.field');
  assertEqual(f.value, 'Ada'); assertEqual(r.$('#plain').value, 'fixed'); assertEqual(r.$('#none').value, '');
  click(r.$('#look')); await flush();
  assertEqual(r.$('#v').textContent, 'Ada|INPUT:Name', 'the parent\'s ref holds the input');
  typeInto(f, 'Deren'); await flush();
  assertEqual(r.$('#v').textContent, 'Deren|typed', 'typing writes the parent\'s state, and the parent\'s own on:input ran too');
  click(r.$('#set')); await flush();
  assertEqual(f.value, 'Deniz', 'and the parent\'s state writes the input');
  typeInto(r.$('#plain'), 'free'); await flush();
  assertEqual(r.$('#plain').value, 'free', 'a field given a plain value is simply typed in');
  r.unmount();
});

t('RS6: order decides who wins: written before the spread is a default, written after it is final; several spreads, the later wins', async () => {
  const r = await render(`component Box(open, ...rest) {
  state tick = 0
  render { <div>
    <a id="a" role="button" data-open={ open ? "yes" : "no" } data-tick={ tick } {...rest} tabindex="0" title={ "t" + tick }><slot /></a>
    <button id="tick" on:click={ tick++ }>tick</button>
  </div> }
}
component Two() {
  state first = { id: "one", title: "first", "data-a": "1" }
  state second = { title: "second", "data-b": "2" }
  render { <p {...first} {...second}>two</p> }
}
component App() {
  state live = "x"
  render { <div>
    <Box open={ true } role="link" data-open="mine" tabindex="5" title={ live } data-live={ live }>go</Box>
    <Two />
    <button id="live" on:click={ live = "y" }>live</button>
  </div> }
}`, { component: 'App' });
  const a = r.$('#a');
  assertEqual(a.getAttribute('role'), 'link', 'a default written before the spread is replaced by the caller\'s');
  assertEqual(a.getAttribute('data-open'), 'mine', 'a live default too');
  assertEqual(a.getAttribute('tabindex'), '0', 'what is written after the spread stays');
  assertEqual(a.getAttribute('title'), 't0'); assertEqual(a.getAttribute('data-tick'), '0'); assertEqual(a.getAttribute('data-live'), 'x');
  click(r.$('#tick')); await flush();
  assertEqual(a.getAttribute('data-tick'), '1', 'a live default nobody replaced follows its own value');
  assertEqual(a.getAttribute('data-open'), 'mine', 'and one the caller replaced does not come back');
  assertEqual(a.getAttribute('title'), 't1');
  click(r.$('#live')); await flush();
  assertEqual(a.getAttribute('data-live'), 'y');
  assertEqual(a.getAttribute('title'), 't1', 'the caller\'s live value does not climb over what was written after the spread');
  assertEqual(a.getAttribute('tabindex'), '0');
  const p = r.$('p');
  assertEqual(p.id, 'one'); assertEqual(p.getAttribute('title'), 'second'); assertEqual(p.getAttribute('data-a'), '1'); assertEqual(p.getAttribute('data-b'), '2');
  r.unmount();
});

t('RS7: the rest is a plain object the component can read; with nothing extra it is empty; a rest handed to another component passes through it', async () => {
  const r = await render(`component Inner(...rest) {
  render { <em {...rest}><slot /></em> }
}
component Outer(tone, ...rest) {
  computed count = Object.keys(rest).length
  render { <span data-tone={ tone ?? "plain" } data-count={ count }><Inner data-from="outer" {...rest}><slot /></Inner></span> }
}
component App() {
  render { <div><Outer id="x" tone="warm" lang="tr" on:click={ window.__hit = (window.__hit || 0) + 1 }>hi</Outer><Outer>bare</Outer></div> }
}`, { component: 'App' });
  const [one, two] = r.$$('span');
  assertEqual(one.getAttribute('data-count'), '3', 'id, lang and the click handler');
  assertEqual(two.getAttribute('data-count'), '0', 'nothing extra: an empty object, not undefined');
  const em = one.querySelector('em');
  assertEqual(em.id, 'x'); assertEqual(em.getAttribute('lang'), 'tr'); assertEqual(em.getAttribute('data-from'), 'outer'); assertEqual(em.textContent, 'hi');
  window.__hit = 0; click(em); await flush();
  assertEqual(window.__hit, 1, 'the handler travelled through two components');
  delete window.__hit;
  r.unmount();
});

t('RS11: reading rest.name gives the value (a live one is followed), rest.ref stays the ref, and the rest can be written to', async () => {
  const r = await render(`component Field(label, ...rest) {
  computed off = !!rest.disabled
  action hit() { rest.onPick?.(label), rest.count = (rest.count ?? 0) + 1 }
  render { <p class={ { off: off } } data-id={ rest.id ?? "none" } data-opt={ rest?.["data-opt"] ?? "-" } data-count={ Object.keys(rest).length }>
    <label>{ label }{ rest.required ? " *" : "" }</label><input ref={ rest.ref } disabled={ rest.disabled } /><button class="hit" on:click={ hit() }>hit</button></p> }
}
component App() {
  state busy = false
  state picked = ""
  ref box
  render { <div>
    <Field label="One" id="x" disabled={ busy } required data-opt={ busy ? "b" : "a" } ref={ box } onPick={ (l) => { picked = l } } />
    <Field label="Two" />
    <i id="v">{ picked }|{ box ? box.tagName : "no" }</i>
    <button id="t" on:click={ busy = !busy }>t</button>
  </div> }
}`, { component: 'App' });
  const [one, two] = r.$$('p');
  assertEqual(one.getAttribute('data-id'), 'x'); assertEqual(one.getAttribute('data-opt'), 'a'); assertEqual(one.querySelector('label').textContent, 'One *');
  assert(!one.classList.contains('off') && !one.querySelector('input').disabled, 'not disabled at first');
  assertEqual(two.getAttribute('data-id'), 'none'); assertEqual(two.getAttribute('data-opt'), '-'); assertEqual(two.getAttribute('data-count'), '0');
  assertEqual(r.$('#v').textContent, '|INPUT', 'rest.ref was handed to the input as the ref it is');
  click(r.$('#t')); await flush();
  assert(one.classList.contains('off') && one.querySelector('input').disabled, 'a live value read from the rest is followed: ' + one.outerHTML);
  assertEqual(one.getAttribute('data-opt'), 'b');
  click(one.querySelector('.hit')); click(two.querySelector('.hit')); await flush();
  assertEqual(r.$('#v').textContent, 'One|INPUT', 'a function in the rest is called; one that is not there is not');
  r.unmount();
});

t('RS12: useId() gives ids no other element has, the same on the server and on the client that hydrates, also inside <when> and <list>', async () => {
  const { RUNTIME_URL } = await import('./harness.js');
  const { mod } = await load(`import { useId } from ${JSON.stringify(RUNTIME_URL)}
component Field(label, ...rest) {
  const id = useId('field')
  render { <p><label for={ id }>{ label }</label><input id={ id } {...rest} /></p> }
}
component App() {
  state more = true
  state rows = ["a", "b"]
  render { <div>
    <Field label="One" />
    <when test={ more }><Field label="Inside when" /></when>
    <list items={ rows }><Field label={ item } /></list>
    <Field label="Last" />
    <button on:click={ rows = [...rows, "c"] }>add</button>
  </div> }
}`);
  const { renderToString } = await import(SSR_URL), { hydrateRoot } = await import(HYDRATE_URL), R = await import(RUNTIME_URL);
  const ids = (html) => [...html.matchAll(/<input id="([^"]+)"/g)].map((m) => m[1]);
  const first = renderToString(mod.App).html, second = renderToString(mod.App).html;
  assertEqual(ids(first).join(), 'field-s1,field-s2,field-s3,field-s4,field-s5'); assertEqual(ids(second).join(), ids(first).join(), 'every server render counts from one');
  assertEqual(ids(renderToString(mod.App, {}, { idPrefix: 'a-' }).html)[0], 'a-field-s1', 'idPrefix keeps two roots of one page apart');
  for (const m of first.matchAll(/<label for="([^"]+)"[^>]*>[^<]*<\/label><input id="([^"]+)"/g)) assertEqual(m[1], m[2], 'a label points at its own field');
  const app = container(); app.innerHTML = first;
  const warnings = [], ow = console.warn; console.warn = (...a) => warnings.push(a.join(' '));
  let h; try { h = hydrateRoot(app, mod.App); } finally { console.warn = ow; }
  await flush();
  assertEqual(h.mismatches.length, 0, 'the client arrived at the same ids: ' + JSON.stringify(h.mismatches)); assertEqual(warnings.length, 0);
  click(app.querySelector('button')); await flush();
  const after = ids(app.innerHTML);
  assertEqual(after.length, 6); assertEqual(new Set(after).size, 6, 'what is drawn later has an id of its own: ' + after.join());
  h.unmount(); app.innerHTML = '';
  const a = R.useId(), b = R.useId('x');
  assert(a !== b && /^c-/.test(a) && /^x-/.test(b), 'outside a server render: ' + a + ' ' + b);
});

t('RS13: a component can read what it was given between its tags: children.name, <slot name={ expression } />, and a frame drawn only when its slot was filled', async () => {
  const r = await render(`component Tabs(value, tabs) {
  action pick(v) { value = v }
  render { <section>
    <div role="tablist"><list items={ tabs } key="value"><button role="tab" aria-selected={ item.value === value ? "true" : "false" } on:click={ pick(item.value) }>{ item.label }</button></list></div>
    <list items={ tabs } key="value"><div role="tabpanel" hidden={ item.value !== value }><slot name={ item.value } /></div></list>
    <when test={ children?.footer }><footer><slot name="footer" /></footer></when>
    <aside><slot /></aside>
  </section> }
}
component App() {
  state tab = "a"
  state n = 0
  render { <div>
    <Tabs bind:value={ tab } tabs={ [{ value: "a", label: "One" }, { value: "b", label: "Two" }] }>
      <div slot="a">first { n } <button id="inc" on:click={ n++ }>+</button></div>
      <div slot="b">second</div>
      <em>loose</em>
    </Tabs>
    <Tabs value="a" tabs={ [{ value: "a", label: "Only" }] }><p slot="a">alone</p><small slot="footer">foot</small></Tabs>
  </div> }
}`, { component: 'App' });
  const [one, two] = r.$$('section'), panels = [...one.querySelectorAll('[role=tabpanel]')];
  assertEqual(panels.length, 2); assert(/first 0/.test(panels[0].textContent) && panels[1].textContent === 'second', 'each panel holds the slot of its name: ' + one.innerHTML);
  assert(!panels[0].hidden && panels[1].hidden, 'the first is shown');
  assertEqual(one.querySelector('aside').textContent.trim(), 'loose', 'the default slot holds only what has no slot name');
  assert(!one.querySelector('footer') && two.querySelector('footer')?.textContent === 'foot', 'a frame only where its slot was filled');
  click(one.querySelectorAll('[role=tab]')[1]); await flush();
  assert(panels[0].hidden && !panels[1].hidden, 'the second is shown');
  click(r.$('#inc')); await flush();
  assert(/first 1/.test(panels[0].textContent), 'what is in a slot stays live');
  r.unmount();
});

t('RS14: what a form control holds is in the server\'s HTML (a textarea\'s text, a chosen option), and hydration compares it with what the client\'s control holds', async () => {
  const src = (name, note, pick, on) => `component App() {
  state name = ${JSON.stringify(name)}
  state note = ${JSON.stringify(note)}
  state pick = ${JSON.stringify(pick)}
  state on = ${on}
  render { <form>
    <input id="n" bind:value={ name } /><input id="plain" value="fixed" /><input id="live" value={ name + "!" } />
    <textarea id="t" bind:value={ note }></textarea><textarea id="t2" value={ note }></textarea>
    <select id="s" bind:value={ pick }><option value="a">A</option><option value="b">B</option></select>
    <select id="s2"><option value="a" selected={ pick === "a" }>A</option><option value="b" selected={ pick === "b" }>B</option></select>
    <input id="c" type="checkbox" bind:checked={ on } /><input id="c2" type="checkbox" checked={ on } />
  </form> }
}`;
  const { renderToString } = await import(SSR_URL), { hydrateRoot } = await import(HYDRATE_URL);
  const server = (await load(src('Ada', 'two <b>\nlines', 'b', true))).mod.App, { html } = renderToString(server);
  assert(/<textarea id="t2">two &lt;b&gt;\nlines<\/textarea>/.test(html) && !/<textarea[^>]*value=/.test(html), 'a textarea\'s value is its text, escaped: ' + html);
  assert(/<option value="b" selected>B<\/option>/.test(html), 'the chosen option is chosen in the HTML: ' + html);
  assert(/<input id="live" value="Ada!">/.test(html) && /<input id="c2" type="checkbox" checked>/.test(html), 'values and ticks are attributes: ' + html);
  const hydrate = async (App) => { const app = container(); app.innerHTML = html; const ow = console.warn; console.warn = () => {}; let h; try { h = hydrateRoot(app, App); } finally { console.warn = ow; } await flush(); const found = h.mismatches.map((m) => `${m.path.split(' > ').pop().split(':')[0]} ${m.name} ${JSON.stringify(m.server)}→${JSON.stringify(m.client)}`); const held = app.querySelector('#t2').value + '|' + app.querySelector('#s2').value; h.unmount(); app.innerHTML = ''; return { found, held }; };
  const same = await hydrate(server);
  assertEqual(same.found.join('; '), '', 'the same state: nothing differs, though the client keeps it in properties'); assertEqual(same.held, 'two <b>\nlines|b');
  const other = await hydrate((await load(src('Deniz', 'other', 'a', false))).mod.App);
  for (const want of ['input#live value "Ada!"→"Deniz!"', 'textarea#t2 value "two <b>\\nlines"→"other"', 'select#s2 selected "1"→"0"', 'input#c2 checked true→false']) assert(other.found.includes(want), `a real difference is still found (${want}): ${other.found.join('; ')}`);
});

t('RS8: on the server the rest is in the HTML, and hydrating it finds nothing to change and leaves a working element', async () => {
  const { mod } = await load(`${BTN}
component App() {
  state n = 0
  render { <div><Btn id="go" class="mine" aria-label="Go" data-n={ n } on:click={ n++ }>Go { n }</Btn></div> }
}`);
  const { renderToString } = await import(SSR_URL), { hydrateRoot } = await import(HYDRATE_URL);
  const { html } = renderToString(mod.App);
  assert(/<button[^>]*id="go"/.test(html) && /aria-label="Go"/.test(html) && /data-n="0"/.test(html), 'the attributes are in the server HTML: ' + html);
  assert(/class="[^"]*\bbtn\b[^"]*\bmine\b/.test(html) && /type="button"/.test(html), 'own and given classes: ' + html);
  const app = container(); app.innerHTML = html;
  const before = app.querySelector('button'), warnings = [], ow = console.warn;
  console.warn = (...a) => warnings.push(a.join(' '));
  let h; try { h = hydrateRoot(app, mod.App); } finally { console.warn = ow; }
  await flush();
  assertEqual(warnings.length, 0, 'no hydration warnings: ' + warnings.join(' | '));
  assertEqual(h.mismatches.length, 0, 'what the client drew is what the server sent: ' + JSON.stringify(h.mismatches));
  const now = app.querySelector('button');
  // (the client writes style through the CSSOM, in the CSSOM's own words: the same declarations)
  const bare = (el) => el.outerHTML.replace(/ style="[^"]*"/, '');
  assertEqual(bare(now), bare(before));
  assertEqual(now.style.cssText, before.style.cssText);
  click(now); await flush();
  assertEqual(now.getAttribute('data-n'), '1'); assertEqual(now.textContent.replace(/\s+/g, ' ').trim(), 'Go 1');
  h?.unmount?.(); app.innerHTML = '';
});

t('RS9: wrong forms are refused with their place: a rest that is not last, two of them, one with no name', async () => {
  const compile = await compileOf();
  const fails = (src) => { try { compile(src, { filename: 'W.clarity' }); return null; } catch (e) { return e; } };
  const notLast = fails('component A(...rest, b) {\n  render { <p {...rest}>{ b }</p> }\n}');
  assert(notLast && /must be the last/.test(notLast.message) && notLast.line === 1, 'not last: ' + notLast?.message);
  assert(fails('component A(...a, ...b) {\n  render { <p {...a} {...b} /> }\n}'), 'two rests');
  assert(fails('component A(...) {\n  render { <p /> }\n}'), 'a rest with no name');
  assert(!fails('component A(a: string, ...rest) {\n  render { <p {...rest}>{ a }</p> }\n}'), 'a typed parameter before the rest is fine');
});

t('RS10: the tools know the rest: types allow any other attribute, the linter says when it is never spread, the editor explains it and does not offer it as an attribute', async () => {
  const compile = await compileOf();
  const { lintCode } = await import(pathToFileURL(path.join(SRC, 'linter.js')).href);
  const L = await import(pathToFileURL(path.join(SRC, 'language.js')).href);
  const { dts } = compile(BTN, { filename: '/x/Btn.clarity', types: true });
  assert(/variant\??:/.test(dts) && /\[attribute: string\]: unknown/.test(dts) && !/\brest\??:/.test(dts), 'the props type: ' + dts);
  const rules = (src) => (lintCode(src).issues ?? lintCode(src)).map((i) => i.rule + ':' + i.message);
  assertEqual(rules(BTN).join(), '', 'a rest that is spread is used');
  const unused = rules('component B(v, ...rest) {\n  render { <b class={ v }><slot /></b> }\n}');
  assert(unused.length === 1 && /^no-unused-prop:The rest parameter '\.\.\.rest' of B is never used/.test(unused[0]), 'unused: ' + unused.join());
  const src = BTN + '\ncomponent App() {\n  render { <Btn  /> }\n}';
  const lines = src.split('\n'), at = lines[1].indexOf('{...rest}') + 5;
  const hover = L.hover(src, { line: 2, column: at });
  assert(hover && /rest parameter/.test(hover.contents) && /\{\.\.\.rest\}/.test(hover.contents), 'hover: ' + hover?.contents);
  assertEqual(L.definition(src, { line: 2, column: at })?.line, 1);
  assertEqual(L.symbols(src)[0].detail, '(variant, ...rest)');
  const row = lines.findIndex((l) => l.includes('<Btn  />')) + 1, offered = L.complete(src, { line: row, column: lines[row - 1].indexOf('<Btn ') + 6 }).map((i) => i.label);
  assert(offered.includes('variant') && !offered.includes('rest'), 'offered on <Btn: ' + offered.join());
  // a file the parser cannot read yet (being typed) is still understood
  const half = 'component Btn(variant, ...rest) {\n  render { <button {...rest}>\n';
  assertEqual(L.symbols(half)[0]?.detail, '(variant, ...rest)');
});

t('RS15: a ref holds an element, and an element is not data: an effect that reads a ref and changes its element (a property, its style, its class list) runs when the element arrives and when what it reads changes, and does not run itself again; a state\'s own parts still tell who reads them', async () => {
  const page = await render(`component Box(...rest) {
  ref box
  state n = 0
  state user = { name: 'a' }
  let runs = 0
  effect { if (!box) return; runs++; box.title = 't' + n; box.style.width = (n + 1) + 'px'; box.classList.add('seen'); box.dataset.runs = runs }
  action more() { n++; user.name = user.name + 'b' }
  render { <div ref={ box } class="a" on:click={ more } {...rest}>{ user.name }</div> }
}`, { props: { id: 'x' } });
  const el = page.$('#x');
  assertEqual(`${el.title}|${el.style.width}|${el.className}|${el.dataset.runs}`, 't0|1px|a seen|1', 'it ran once, when the element was there (it used to end in "an effect keeps re-triggering itself")');
  click(el); await flush();
  assertEqual(`${el.title}|${el.style.width}|${el.dataset.runs}|${el.textContent}`, 't1|2px|2|ab', 'once more for the state it reads; and a state changed in place is still followed');
  const { compile } = await import(pathToFileURL(path.join(SRC, 'index.js')).href);
  const { code } = compile('component A() {\n  ref box\n  state user = { name: "a" }\n  action f() { box.scrollTop = 0; user.name = "b" }\n  render { <div ref={ box } on:click={ f }>{ user.name }</div> }\n}');
  assert(/box\.get\(\)\.scrollTop = 0/.test(code) && /_mutated\(user, _mutRoot\(user\)\.name = "b"\)/.test(code), 'the element is changed as it is; the state says that it changed:\n' + code);
  page.unmount();
});

t('RS16: an ARIA state says "true" or "false": aria-pressed={ on } is aria-pressed="true" or aria-pressed="false" (an empty or missing one means something else to a screen reader), in the page, through ...rest and from the server; draggable and spellcheck the same; null takes it away; other attributes are still there or not there', async () => {
  const SRC_ = `component Chip(...rest) { render { <i id="chip" {...rest}>c</i> } }
component App(on) {
  state pressed = on
  state label = null
  render {
    <div>
      <button id="b" aria-pressed={ pressed } aria-expanded={ !pressed } aria-label={ label } draggable={ pressed } spellcheck={ !pressed } hidden={ !pressed } data-on={ pressed } on:click={ pressed = !pressed, label = 'x' }>b</button>
      <Chip aria-selected={ pressed } aria-busy={ false } />
    </div>
  }
}`;
  const page = await render(SRC_, { component: 'App', props: { on: true } });
  const b = page.$('#b'), chip = page.$('#chip');
  const says = (el, ...names) => names.map((n) => `${n}=${JSON.stringify(el.getAttribute(n))}`).join(' ');
  assertEqual(says(b, 'aria-pressed', 'aria-expanded', 'aria-label', 'draggable', 'spellcheck', 'hidden', 'data-on'), 'aria-pressed="true" aria-expanded="false" aria-label=null draggable="true" spellcheck="false" hidden=null data-on=""');
  assertEqual(says(chip, 'aria-selected', 'aria-busy'), 'aria-selected="true" aria-busy="false"', 'through ...rest');
  click(b); await flush();
  assertEqual(says(b, 'aria-pressed', 'aria-expanded', 'aria-label', 'draggable', 'hidden', 'data-on'), 'aria-pressed="false" aria-expanded="true" aria-label="x" draggable="false" hidden="" data-on=null');
  assertEqual(says(chip, 'aria-selected'), 'aria-selected="false"');
  page.unmount();
  const { renderToString } = await import(SSR_URL);
  const { mod } = await load(SRC_);
  const html = renderToString(mod.App, { on: false }).html;
  assert(/aria-pressed="false"/.test(html) && /aria-expanded="true"/.test(html) && /aria-selected="false"/.test(html) && /aria-busy="false"/.test(html) && !/aria-label/.test(html), 'the server writes the same: ' + html);
});

t('RS17 (1.12): rows swapped in place in a keyed list keep their own elements: `rows[1] = rows[3]; rows[3] = a` moves two rows and makes none; a row taken out in place and not put back is disposed when the task ends', async () => {
  const page = await render(`component Rows() {
  state rows = [{ id: 1, t: 'a' }, { id: 2, t: 'b' }, { id: 3, t: 'c' }, { id: 4, t: 'd' }]
  action swap() { const a = rows[1]; rows[1] = rows[3]; rows[3] = a }
  action drop() { rows.splice(0, 1) }
  render {
    <ul>
      <list items={ rows } key="id">
        <li>{ item.t }</li>
      </list>
      <button id="swap" on:click={ swap() }>swap</button><button id="drop" on:click={ drop() }>drop</button>
    </ul>
  }
}`);
  const lis = () => [...page.app.querySelectorAll('li')];
  const before = lis();
  click(page.$('#swap')); await flush(); await Promise.resolve();
  const after = lis();
  assertEqual(after.map((li) => li.textContent).join(''), 'adcb', 'the rows are swapped');
  assert(after[1] === before[3] && after[3] === before[1] && after[0] === before[0] && after[2] === before[2], 'with their own elements');
  assertEqual(lis().filter((li) => !before.includes(li)).length, 0, 'and no new one is on the page');
  click(page.$('#drop')); await flush(); await new Promise((r) => setTimeout(r, 0));
  assertEqual(lis().map((li) => li.textContent).join(''), 'dcb', 'a row taken out is gone');
  page.unmount();
});
