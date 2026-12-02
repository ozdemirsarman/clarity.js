/**
 * @clarity-js/ui (1.3): the component library, as it is built for npm, used from Clarity components
 * in jsdom. What a person does with a pointer and a keyboard in a real browser (focus kept inside a
 * modal dialog, a menu in the top layer, placement in the window) is in scripts/check-ui.mjs; here:
 * what each component draws, what it tells a screen reader, what it writes back, the server render,
 * and that the package is whole.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { load, render, container, flush, click, input as typeInto, assert, assertEqual, writeTmp, SRC, RUNTIME_URL } from './harness.js';
import { buildUI, UI_DIR } from '../../scripts/build-ui.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

const SSR_URL = pathToFileURL(path.join(SRC, 'ssr.js')).href;
const HYDRATE_URL = pathToFileURL(path.join(SRC, 'hydrate.js')).href;

/** The library, built against the runtime the tests share, in the harness's folder. Its entry's URL. */
let entry = null;
function ui() {
  if (entry) return entry;
  for (const [name, text] of buildUI({ runtime: RUNTIME_URL })) { const url = writeTmp(name === 'index.js' ? 'ui-index.js' : name, text); if (name === 'index.js') entry = url; }
  return entry;
}
const page = (names, body) => `import { ${names} } from ${JSON.stringify(ui())}\n${body}`;
const key = (el, k, more = {}) => el.dispatchEvent(new window.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true, ...more }));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

t('UI1: the package is whole: dist is what the sources give, every name is exported and typed, and what package.json points at is there', async () => {
  const built = buildUI(), dist = path.join(UI_DIR, 'dist');
  for (const [name, text] of built) assertEqual(fs.existsSync(path.join(dist, name)) && fs.readFileSync(path.join(dist, name), 'utf8') === text, true, `packages/clarity-ui/dist/${name} is up to date (node scripts/build-ui.mjs)`);
  assertEqual(fs.readdirSync(dist).filter((f) => !built.has(f)).join(), '', 'nothing in dist that no source gives');
  for (const [name, text] of built) assert(!/from '[^'.@]/.test(text.replace(/from '@ozsarman\/clarityjs\/runtime'/g, '')), `${name} imports only the runtime and its own files`);
  assert(![...built.values()].some((x) => x.includes(ROOT)), 'no path of the machine it was built on');

  const mod = await import(ui());
  const names = ['Button', 'Input', 'Textarea', 'Select', 'Checkbox', 'Switch', 'Dialog', 'Tabs', 'Tooltip', 'Menu', 'MenuItem', 'MenuSeparator', 'Toaster', 'Table', 'Accordion', 'RadioGroup', 'Slider', 'Progress', 'Popover', 'Drawer', 'Pagination', 'Breadcrumbs', 'DatePicker', 'CommandPalette', 'toast', 'dismiss', 'toasts', 'place'];
  assertEqual(Object.keys(mod).sort().join(), [...names].sort().join());
  const dts = fs.readFileSync(path.join(UI_DIR, 'index.d.ts'), 'utf8');
  for (const n of names) assert(new RegExp(`export declare (function|const|namespace) ${n}\\b`).test(dts), `${n} is declared in index.d.ts`);

  // every parameter of every component is in its typed props (and the other way round)
  const { outline } = await import(pathToFileURL(path.join(SRC, 'language.js')).href);
  const inherited = { Input: ['label', 'hint', 'error', 'id'], Textarea: ['label', 'hint', 'error', 'id'], Select: ['label', 'hint', 'error', 'id'] };
  for (const file of fs.readdirSync(path.join(UI_DIR, 'src')).filter((f) => f.endsWith('.clarity'))) {
    for (const comp of outline(fs.readFileSync(path.join(UI_DIR, 'src', file), 'utf8')).components) {
      const params = comp.members.filter((m) => m.kind === 'prop' && !m.rest).map((m) => m.name).sort();
      const body = new RegExp(`export interface ${comp.name}Props[^{]*\\{([^]*?)\\n\\}`).exec(dts)?.[1];
      if (!params.length && comp.name === 'MenuSeparator') continue;
      assert(body !== undefined, `${comp.name}Props is in index.d.ts`);
      const typed = [...body.matchAll(/^\s{2}(\w+)\??:/gm)].map((m) => m[1]).concat(inherited[comp.name] ?? []).sort();
      assertEqual(typed.join(), params.join(), `${comp.name}: the typed props are its parameters`);
      if (comp.name !== 'MenuSeparator') assert(comp.members.some((m) => m.rest), `${comp.name} hands the rest on`);
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(UI_DIR, 'package.json'), 'utf8'));
  for (const target of [pkg.main, pkg.types, pkg.exports['.'].import, pkg.exports['.'].types, pkg.exports['./styles.css']]) assert(fs.existsSync(path.join(UI_DIR, target)), `${target} exists`);
  for (const f of ['dist/', 'src/', 'styles.css', 'index.d.ts', 'README.md']) assert(pkg.files.includes(f) && fs.existsSync(path.join(UI_DIR, f)), `${f} is published`);
  assert(!pkg.files.some((f) => f.startsWith('demo')), 'the demo page is not published');
  const core = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8')).version.split('.').slice(0, 2).join('.');
  assert(pkg.peerDependencies['@ozsarman/clarityjs'] === '>=1.11.0' && !pkg.dependencies, 'it asks for the first core with deferred values and until-found, and for nothing else');
  assert(Number(core.split('.')[1]) >= 2, 'the core here can build it');
});

t('UI2: every class the components use is in the stylesheet, and the colours meet their contrast (words 4.5:1, the edge of a control 3:1) in both themes', () => {
  const css = fs.readFileSync(path.join(UI_DIR, 'styles.css'), 'utf8');
  const used = new Set();
  for (const file of fs.readdirSync(path.join(UI_DIR, 'src')).filter((f) => f.endsWith('.clarity'))) {
    const text = fs.readFileSync(path.join(UI_DIR, 'src', file), 'utf8').replace(/^\s*\/\/.*$/gm, '');
    for (const m of text.matchAll(/(?<!-)cui-[a-z0-9-]+/g)) used.add(m[0]);           // (not --cui-… custom properties)
  }
  const made = ['cui-field', 'cui-tip', 'cui-menu', 'cui-tabs', 'cui-dialog', 'cui-acc', 'cui-pop'];                        // (also handed to useId() as what an id starts with)
  const dynamic = ['cui-button-', 'cui-dialog-', 'cui-toaster-', 'cui-toast-', 'cui-drawer-', 'cui-'];               // completed from a prop: those are checked by name below
  const missing = [...used].filter((c) => !css.includes('.' + c) && !made.includes(c) && !dynamic.includes(c));
  assertEqual(missing.join(), '', 'classes with no rule');
  for (const c of ['cui-button-primary', 'cui-button-accent', 'cui-button-outline', 'cui-button-ghost', 'cui-button-danger', 'cui-button-sm', 'cui-button-lg', 'cui-dialog-sm', 'cui-dialog-lg', 'cui-toast-success', 'cui-toast-error', 'cui-toast-warning', 'cui-end', 'cui-center', 'cui-drawer-right', 'cui-drawer-left', 'cui-drawer-bottom',
    ...['bottom-right', 'bottom-left', 'bottom-center', 'top-right', 'top-left', 'top-center'].map((p) => 'cui-toaster-' + p)]) assert(css.includes('.' + c), `.${c} has a rule`);

  const block = (sel) => Object.fromEntries([...new RegExp(sel.replace(/[[\]"]/g, '\\$&') + '\\s*\\{([^}]*)\\}').exec(css)[1].matchAll(/(--cui-[\w-]+):\s*(#[0-9a-f]{6})/gi)].map((m) => [m[1], m[2]]));
  const light = block(':root'), dark = { ...light, ...block('[data-theme="dark"]') };
  const lum = (hex) => { const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
  const ratio = (a, b) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
  for (const [theme, v] of [['light', light], ['dark', dark]]) {
    const words = [['--cui-ink', '--cui-paper'], ['--cui-ink-2', '--cui-paper'], ['--cui-ink-3', '--cui-paper'], ['--cui-ink-2', '--cui-mist'], ['--cui-ink', '--cui-mist'], ['--cui-on-sun', '--cui-sun'], ['--cui-on-solid', '--cui-solid'], ['--cui-danger', '--cui-paper'], ['--cui-danger', '--cui-danger-soft']];
    for (const [fg, bg] of words) assert(ratio(v[fg], v[bg]) >= 4.5, `${theme}: ${fg} on ${bg} is ${ratio(v[fg], v[bg]).toFixed(2)}:1`);
    for (const [fg, bg] of [['--cui-edge', '--cui-paper'], ['--cui-focus', '--cui-paper'], ['--cui-on-sun', '--cui-sun']]) assert(ratio(v[fg], v[bg]) >= 3, `${theme}: the line ${fg} on ${bg} is ${ratio(v[fg], v[bg]).toFixed(2)}:1`);
  }
  assert(/prefers-reduced-motion: reduce/.test(css) && /forced-colors: active/.test(css), 'reduced motion and forced colours are looked after');
});

t('UI3: Button: a <button type="button"> with its look; the rest lands on it; while it waits it says so and holds presses back', async () => {
  const r = await render(page('Button', `component App() {
  state n = 0
  state busy = false
  render { <div>
    <Button id="a" on:click={ n++ }>Save</Button>
    <Button id="b" variant="accent" size="lg" block class="mine" type="submit" disabled={ busy } aria-label="Go">Go</Button>
    <Button id="c" loading={ busy } on:click={ n = n + 10 }>Wait</Button>
    <i id="n">{ n }</i><u id="t" on:click={ busy = !busy }>t</u>
  </div> }
}`), { component: 'App' });
  const [a, b, c] = ['#a', '#b', '#c'].map(r.$);
  assertEqual(a.tagName + a.type + ' ' + a.className, 'BUTTONbutton cui-button cui-button-primary'); assertEqual(a.textContent, 'Save');
  assertEqual(b.className, 'cui-button cui-button-accent cui-button-lg cui-block mine'); assertEqual(b.type, 'submit'); assertEqual(b.getAttribute('aria-label'), 'Go');
  click(a); click(c); await flush(); assertEqual(r.$('#n').textContent, '11');
  click(r.$('#t')); await flush();
  assert(b.disabled, 'a live attribute is followed');
  assertEqual(c.getAttribute('aria-busy') + c.getAttribute('aria-disabled'), 'truetrue'); assert(c.querySelector('.cui-spinner') && !c.disabled, 'a spinner, and it is not disabled (it keeps the focus)');
  click(c); click(c); await flush(); assertEqual(r.$('#n').textContent, '11', 'presses are held back while it waits');
  click(r.$('#t')); await flush(); click(c); await flush();
  assertEqual(r.$('#n').textContent, '21'); assert(!c.hasAttribute('aria-busy') && !c.querySelector('.cui-spinner'), 'and it is itself again');
  r.unmount();
});

t('UI4: Input, Textarea, Select: label, hint and error are tied to the field; bind:value is two-way; a Select hands back the option\'s own value', async () => {
  const r = await render(page('Input, Textarea, Select', `component App() {
  state name = "Ada"
  state note = ""
  state seats = 5
  state plan = ""
  state err = ""
  render { <form>
    <Input id="name" label="Name" bind:value={ name } hint="As on your card" error={ err } required placeholder="Ada" class="mine" />
    <Input label="No id" value="fixed" />
    <Textarea id="note" label="Note" bind:value={ note } rows="5" grow />
    <Select id="seats" label="Seats" bind:value={ seats } options={ [{ value: 1, label: "One" }, { value: 5, label: "Five" }, { value: 9, label: "Nine", disabled: true }] } />
    <Select id="plan" bind:value={ plan } placeholder="Choose" options={ ["Free", "Team"] } aria-label="Plan" />
    <i id="out">{ name }|{ note }|{ typeof seats }{ seats }|{ plan }</i>
    <u id="bad" on:click={ err = err ? "" : "Too short" }>bad</u><u id="set" on:click={ name = "Deniz", seats = 1, plan = "Team" }>set</u>
  </form> }
}`), { component: 'App' });
  const name = r.$('#name'), field = name.closest('.cui-field'), label = field.querySelector('label');
  assertEqual(label.getAttribute('for'), 'name'); assert(label.textContent.includes('Name') && label.querySelector('.cui-required'), 'the label, with the mark of a required field');
  assertEqual(name.value + '|' + name.placeholder + '|' + name.className, 'Ada|Ada|cui-input mine'); assert(name.required, 'required landed on the input');
  assertEqual(name.getAttribute('aria-describedby'), 'name-hint'); assertEqual(field.querySelector('#name-hint').textContent, 'As on your card'); assert(!name.hasAttribute('aria-invalid'), 'valid at first');
  const auto = r.$$('.cui-field')[1], made = auto.querySelector('input').id;
  assert(/^cui-field-/.test(made) && auto.querySelector('label').getAttribute('for') === made, 'a field with no id is given one, and its label points at it: ' + made);
  click(r.$('#bad')); await flush();
  assertEqual(name.getAttribute('aria-invalid'), 'true'); assertEqual(name.getAttribute('aria-describedby'), 'name-hint name-error');
  const error = field.querySelector('#name-error'); assertEqual(error.textContent + error.getAttribute('aria-live'), 'Too shortpolite');
  click(r.$('#bad')); await flush(); assert(!name.hasAttribute('aria-invalid') && error.textContent === '', 'the error goes when it is put right');

  typeInto(name, 'Deren'); typeInto(r.$('#note'), 'two\nlines'); await flush();
  assertEqual(r.$('#out').textContent, 'Deren|two\nlines|number5|');
  assertEqual(r.$('#note').tagName + r.$('#note').rows + ' ' + r.$('#note').className, 'TEXTAREA5 cui-input cui-textarea cui-grow');
  const seats = r.$('#seats'), plan = r.$('#plan');
  assertEqual(seats.value, '5', 'the select shows the state'); assertEqual([...seats.options].map((o) => o.textContent + (o.disabled ? '!' : '')).join(), 'One,Five,Nine!');
  assertEqual(plan.value, '', 'nothing chosen: the placeholder'); assertEqual(plan.options[0].textContent + plan.options[0].disabled, 'Choosetrue'); assertEqual(plan.getAttribute('aria-label'), 'Plan');
  seats.value = '1'; seats.dispatchEvent(new window.Event('change', { bubbles: true })); plan.value = 'Free'; plan.dispatchEvent(new window.Event('change', { bubbles: true })); await flush();
  assertEqual(r.$('#out').textContent, 'Deren|two\nlines|number1|Free', 'a number stays a number');
  click(r.$('#set')); await flush();
  assertEqual(name.value + seats.value + plan.value, 'Deniz1Team', 'the state writes the fields');
  r.unmount();
});

t('UI5: Checkbox, Switch: the browser\'s own checkbox inside its label; bind:checked is two-way; a switch says it is one', async () => {
  const r = await render(page('Checkbox, Switch', `component App() {
  state agreed = false
  state some = true
  state dark = true
  render { <div>
    <Checkbox id="a" bind:checked={ agreed } name="terms">I agree</Checkbox>
    <Checkbox id="s" indeterminate={ some } on:change={ some = false }>All</Checkbox>
    <Switch id="d" bind:checked={ dark }>Dark</Switch>
    <i id="out">{ agreed ? "y" : "n" }{ dark ? "y" : "n" }</i><u id="set" on:click={ agreed = false, dark = true }>set</u>
  </div> }
}`), { component: 'App' });
  const a = r.$('#a'), s = r.$('#s'), d = r.$('#d');
  assertEqual(a.type + a.name + ' ' + a.parentElement.tagName + ' ' + a.parentElement.textContent.trim(), 'checkboxterms LABEL I agree');
  assert(!a.checked && s.indeterminate && d.checked, 'as the state says'); assertEqual(d.getAttribute('role') + d.type, 'switchcheckbox');
  a.click(); d.click(); s.click(); await flush();
  assertEqual(r.$('#out').textContent, 'yn'); assert(!s.indeterminate, 'the caller\'s on:change ran');
  click(r.$('#set')); await flush();
  assert(!a.checked && d.checked, 'the state writes them');
  r.unmount();
});

t('UI6: Dialog: a <dialog> named by its title and described by its description; bind:open opens and closes it; the footer only when there is one', async () => {
  const r = await render(page('Dialog, Button', `component App() {
  state open = false
  state locked = false
  state closes = 0
  render { <div>
    <Dialog id="d" bind:open={ open } title="Delete it?" description="It cannot be brought back." size="sm" dismissable={ !locked } class="mine" on:close={ closes++ }>
      <p id="body">report.pdf</p>
      <div slot="footer"><Button id="keep" on:click={ open = false }>Keep</Button></div>
    </Dialog>
    <Dialog id="bare" open={ false }>Just words</Dialog>
    <i id="out">{ open ? "open" : "closed" }{ closes }</i><u id="o" on:click={ open = true }>o</u><u id="l" on:click={ locked = !locked }>l</u>
  </div> }
}`), { component: 'App' });
  const d = r.$('#d'), bare = r.$('#bare');
  assertEqual(d.tagName + ' ' + d.className, 'DIALOG cui-dialog cui-dialog-sm mine'); assert(!d.open, 'closed at first');
  assertEqual(document.getElementById(d.getAttribute('aria-labelledby')).textContent, 'Delete it?'); assertEqual(document.getElementById(d.getAttribute('aria-describedby')).textContent, 'It cannot be brought back.');
  assertEqual(d.querySelector('.cui-dialog-body').textContent, 'report.pdf'); assert(d.querySelector('.cui-dialog-foot #keep'), 'the footer holds its slot');
  assert(!bare.hasAttribute('aria-labelledby') && !bare.querySelector('.cui-dialog-foot') && !bare.querySelector('h2'), 'no title, no footer: neither is drawn');
  assertEqual(d.querySelector('.cui-dialog-close').getAttribute('aria-label'), 'Close');
  click(r.$('#o')); await flush();
  assert(d.open, 'bind:open opened it');
  click(d.querySelector('.cui-dialog-close')); await flush(); await flush();
  assert(!d.open, 'the × closed it'); assert(r.$('#out').textContent.startsWith('closed'), 'and wrote the state: ' + r.$('#out').textContent);
  click(r.$('#o')); await flush(); click(r.$('#keep')); await flush(); assert(!d.open, 'the state closes it');
  click(r.$('#o')); await flush(); d.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await flush(); assert(!d.open, 'a press on the backdrop closes it');
  click(r.$('#l')); click(r.$('#o')); await flush();
  d.dispatchEvent(new window.MouseEvent('click', { bubbles: true })); await flush(); assert(d.open, 'with dismissable off a press beside it does not');
  const cancel = new window.Event('cancel', { cancelable: true }); d.dispatchEvent(cancel); assert(cancel.defaultPrevented, 'and Escape is refused');
  click(d.querySelector('.cui-dialog-close')); await flush(); assert(!d.open, 'its own × still does');
  r.unmount();
});

t('UI7: Tabs: tabs and panels name each other; one panel shows; the arrows, Home and End choose, past a disabled tab; bind:value and on:change follow', async () => {
  const r = await render(page('Tabs', `component App() {
  state tab = "b"
  state heard = ""
  render { <div>
    <Tabs id="t" bind:value={ tab } label="Account" on:change={ heard = heard + e.detail } tabs={ [{ value: "a", label: "One" }, { value: "b", label: "Two" }, { value: "c", label: "Three", disabled: true }, { value: "d" }] }>
      <p slot="a">first</p><p slot="b">second</p><p slot="c">third</p><p slot="d">fourth</p>
    </Tabs>
    <Tabs id="free" tabs={ [{ value: 1, label: "x" }, { value: 2, label: "y" }] }><b slot="1">x</b><b slot="2">y</b></Tabs>
    <i id="out">{ tab }|{ heard }</i><u id="set" on:click={ tab = "a" }>set</u>
  </div> }
}`), { component: 'App' });
  const root = r.$('#t'), tabs = [...root.querySelectorAll('[role=tab]')], panels = [...root.querySelectorAll('[role=tabpanel]')];
  const shape = () => tabs.map((b) => (b.getAttribute('aria-selected') === 'true' ? 'S' : '-') + b.tabIndex).join(' ') + ' | ' + panels.map((p) => (p.hidden ? '-' : p.textContent)).join('');
  assertEqual(root.querySelector('[role=tablist]').getAttribute('aria-label'), 'Account'); assertEqual(tabs.map((b) => b.textContent).join(), 'One,Two,Three,d');
  assertEqual(shape(), '--1 S0 --1 --1 | -second--');
  for (let i = 0; i < tabs.length; i++) { assertEqual(tabs[i].getAttribute('aria-controls'), panels[i].id); assertEqual(panels[i].getAttribute('aria-labelledby'), tabs[i].id); }
  assertEqual(tabs[2].getAttribute('aria-disabled'), 'true'); assertEqual(panels[0].tabIndex, 0, 'a panel can take the keyboard');
  click(tabs[0]); await flush(); assertEqual(shape(), 'S0 --1 --1 --1 | first---'); assertEqual(r.$('#out').textContent, 'a|a');
  key(tabs[0], 'ArrowLeft'); await flush(); assertEqual(r.$('#out').textContent, 'd|ad', 'round to the last'); assert(document.activeElement === tabs[3], 'the focus goes with the choice');
  key(tabs[3], 'ArrowLeft'); await flush(); assertEqual(r.$('#out').textContent, 'b|adb', 'the disabled tab is passed over');
  key(tabs[1], 'End'); await flush(); key(tabs[3], 'Home'); await flush(); assertEqual(r.$('#out').textContent, 'a|adbda');
  click(tabs[2]); await flush(); assertEqual(r.$('#out').textContent, 'a|adbda', 'a disabled tab is not chosen');
  key(tabs[0], 'ArrowRight'); await flush(); click(r.$('#set')); await flush(); assertEqual(shape(), 'S0 --1 --1 --1 | first---', 'the state chooses too');
  const free = r.$('#free'), ft = [...free.querySelectorAll('[role=tab]')];
  assertEqual(ft[0].getAttribute('aria-selected'), 'true', 'with no value the first tab is chosen'); click(ft[1]); await flush();
  assertEqual(ft[1].getAttribute('aria-selected') + free.querySelectorAll('[role=tabpanel]')[1].hidden, 'truefalse', 'and it works without being bound');
  r.unmount();
});

t('UI8: Menu: the button says what it opens; it opens at the first or last item, the keys move and jump, choosing closes it, a disabled item is not chosen', async () => {
  const r = await render(page('Menu, MenuItem, MenuSeparator', `component App() {
  state did = ""
  state heard = ""
  render { <div>
    <Menu id="m" label="Options" on:open={ heard = heard + "o" } on:close={ heard = heard + "c" }>
      <MenuItem id="rename" on:click={ did = "rename" }>Rename</MenuItem>
      <MenuItem id="copy" on:click={ did = "copy" }>Duplicate</MenuItem>
      <MenuItem id="move" disabled on:click={ did = "move" }>Move</MenuItem>
      <MenuSeparator />
      <MenuItem id="del" danger on:click={ did = "delete" }>Delete</MenuItem>
    </Menu>
    <Menu id="more" label="More" icon="⋯" variant="ghost" size="sm" align="end"><MenuItem>One</MenuItem></Menu>
    <i id="out">{ did }|{ heard }</i><button id="else">else</button>
  </div> }
}`), { component: 'App' });
  const btn = r.$('#m'), list = document.getElementById(btn.getAttribute('aria-controls')), at = () => document.activeElement.id;
  assertEqual(btn.getAttribute('aria-haspopup') + btn.getAttribute('aria-expanded') + ' ' + btn.className, 'menufalse cui-button cui-button-outline'); assertEqual(btn.textContent.trim(), 'Options');
  assertEqual(list.getAttribute('role') + list.getAttribute('aria-label'), 'menuOptions'); assert(!list.hasAttribute('data-open'), 'closed at first');
  assertEqual([...list.querySelectorAll('[role=menuitem]')].map((i) => i.tabIndex + (i.getAttribute('aria-disabled') ?? '')).join(), '-1,-1,-1true,-1'); assert(list.querySelector('[role=separator]'), 'a separator');
  const more = r.$('#more'); assertEqual(more.getAttribute('aria-label') + more.textContent.trim() + ' ' + more.className, 'More⋯ cui-button cui-button-ghost cui-button-sm cui-button-icon');
  btn.focus(); click(btn); await flush();
  assertEqual(btn.getAttribute('aria-expanded'), 'true'); assert(list.hasAttribute('data-open'), 'shown'); assertEqual(at(), 'rename', 'the focus is on the first item');
  key(document.activeElement, 'ArrowDown'); assertEqual(at(), 'copy'); key(document.activeElement, 'ArrowDown'); assertEqual(at(), 'del', 'past the disabled one');
  key(document.activeElement, 'ArrowDown'); assertEqual(at(), 'rename'); key(document.activeElement, 'ArrowUp'); assertEqual(at(), 'del');
  key(document.activeElement, 'Home'); assertEqual(at(), 'rename'); key(document.activeElement, 'End'); assertEqual(at(), 'del');
  key(document.activeElement, 'd'); assertEqual(at(), 'copy', 'a letter jumps'); key(document.activeElement, 'd'); assertEqual(at(), 'del', 'the same letter again goes on');
  key(document.activeElement, 'Escape'); await flush();
  assertEqual(btn.getAttribute('aria-expanded'), 'false'); assert(!list.hasAttribute('data-open')); assertEqual(at(), 'm', 'the focus is back on the button');
  key(btn, 'ArrowUp'); assertEqual(at(), 'del', 'the up arrow opens at the last'); click(r.$('#move')); await flush();
  assertEqual(r.$('#out').textContent.split('|')[0], '', 'a disabled item does nothing'); assertEqual(btn.getAttribute('aria-expanded'), 'true', 'and the menu stays');
  click(r.$('#copy')); await flush(); assertEqual(r.$('#out').textContent, 'copy|ococ', 'chosen, closed, and both events were heard each time');
  click(btn); await flush(); r.$('#else').dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true })); await flush(); assertEqual(btn.getAttribute('aria-expanded'), 'false', 'a press outside closes it');
  r.unmount();
});

t('UI9: Tooltip: its thing is told what describes it; it shows with the keyboard at once and after a moment with the pointer, and goes on Escape', async () => {
  const r = await render(page('Tooltip, Button', `component App() {
  render { <div><Tooltip id="tip" text="Copy the link" side="bottom"><Button id="b" aria-describedby="other">Copy</Button></Tooltip><Tooltip text=""><i id="none">x</i></Tooltip></div> }
}`), { component: 'App' });
  const wrap = r.$('#tip'), b = r.$('#b'), tip = wrap.querySelector('[role=tooltip]');
  assertEqual(tip.textContent, 'Copy the link'); assertEqual(b.getAttribute('aria-describedby'), 'other ' + tip.id, 'added to what already described it');
  assert(!tip.hasAttribute('data-open'), 'hidden at first');
  b.dispatchEvent(new window.FocusEvent('focusin', { bubbles: true })); await wait(20); assert(tip.hasAttribute('data-open'), 'the keyboard shows it at once');
  key(b, 'Escape'); assert(!tip.hasAttribute('data-open'), 'Escape hides it');
  wrap.dispatchEvent(new window.MouseEvent('pointerenter')); await wait(60); assert(!tip.hasAttribute('data-open'), 'the pointer waits a moment');
  await wait(400); assert(tip.hasAttribute('data-open'), 'then it shows'); assertEqual(tip.getAttribute('data-side') !== null, true, 'and it was placed');
  wrap.dispatchEvent(new window.MouseEvent('pointerleave')); assert(!tip.hasAttribute('data-open'), 'and goes with the pointer');
  const none = r.$('#none').closest('.cui-tooltip'); none.dispatchEvent(new window.FocusEvent('focusin', { bubbles: true })); await wait(20);
  assert(!none.querySelector('[role=tooltip]').hasAttribute('data-open'), 'with no words there is nothing to show');
  r.unmount();
});

t('UI10: toast() and <Toaster>: toasts are drawn where they are read out (an error at once); they leave by themselves, wait while held, and can be dismissed', async () => {
  const mod = await import(ui());
  mod.dismiss();
  const r = await render(page('Toaster', `component App() { render { <div><Toaster id="tz" position="top-center" closeLabel="Dismiss" /></div> } }`), { component: 'App' });
  const zone = r.$('#tz');
  assertEqual(zone.getAttribute('aria-label') + ' ' + zone.className, 'Notifications cui-toaster cui-toaster-top-center'); assertEqual(zone.children.length, 0);
  let did = 0;
  const a = mod.toast('Plain'), b = mod.toast.error('Broke', { title: 'Oh', action: { label: 'Retry', onClick: () => { did++; } } }), c = mod.toast.success('Quick', { duration: 40 });
  await flush();
  assert(a < b && b < c, 'ids count up'); assertEqual(mod.toasts.get().map((x) => x.tone + x.duration).join(), 'neutral5000,error8000,success40');
  const rows = () => [...zone.querySelectorAll('.cui-toast')];
  assertEqual(rows().map((x) => x.getAttribute('role') + ':' + x.querySelector('.cui-toast-text').textContent).join(), 'status:Plain,alert:Broke,status:Quick');
  assertEqual(rows()[1].querySelector('.cui-toast-title').textContent + rows()[1].querySelector('.cui-toast-action').textContent, 'OhRetry'); assertEqual(rows()[0].querySelector('.cui-toast-close').getAttribute('aria-label'), 'Dismiss');
  await wait(90); await flush(); assertEqual(rows().length, 2, 'the quick one left by itself');
  mod.toast('Held', { duration: 40 }); zone.dispatchEvent(new window.MouseEvent('pointerenter')); await wait(120); await flush();
  assertEqual(rows().length, 3, 'it waits while the pointer is on the toasts');
  click(rows()[1].querySelector('.cui-toast-action')); await flush(); assertEqual(did, 1); assertEqual(rows().length, 2, 'an action closes its toast');
  click(rows()[0].querySelector('.cui-toast-close')); await flush(); assertEqual(rows().map((x) => x.textContent.trim()).join(), 'Held');
  mod.dismiss(); await flush(); assertEqual(rows().length, 0, 'dismiss() takes all away');
  zone.dispatchEvent(new window.MouseEvent('pointerleave'));
  r.unmount();
});

t('UI11: Table: rows by column; a sortable header sorts up, down and back and says so; format, compare and a cell of your own; an empty table says it', async () => {
  const r = await render(page('Table', `component App() {
  state rows = [{ id: 1, name: "b10", n: 3, when: "2024-03-02" }, { id: 2, name: "b9", n: null, when: "2025-11-19" }, { id: 3, name: "a", n: 12, when: "2023-07-30" }]
  state heard = ""
  render { <div>
    <Table id="t" caption="Things" rows={ rows } rowKey="id" dense striped class="mine" on:sort={ heard = e.detail.key + ":" + e.detail.dir } columns={ [
      { key: "name", label: "Name", sortable: true }, { key: "n", label: "N", sortable: true, align: "end" },
      { key: "when", label: "When", sortable: true, format: (v) => v.slice(0, 4), compare: (a, b) => (a < b ? -1 : a > b ? 1 : 0) }, { key: "id" } ] } />
    <Table id="own" rows={ rows } columns={ [{ key: "name" }, { key: "n" }] } sort={ { key: "n", dir: "desc" } }>
      <template slot="cell" let:value let:row let:column><b data-k={ column.key }>{ row.id }={ value ?? "none" }</b></template>
    </Table>
    <Table id="none" rows={ [] } columns={ [{ key: "a" }, { key: "b" }] } empty="No files" />
    <i id="out">{ heard }</i><u id="add" on:click={ rows = [...rows, { id: 4, name: "c", n: 1, when: "2020-01-01" }] }>add</u>
  </div> }
}`), { component: 'App' });
  const t0 = r.$('#t'), col = (i) => [...t0.querySelectorAll('tbody tr')].map((tr) => tr.children[i].textContent.trim()).join();
  const heads = [...t0.querySelectorAll('thead th')], sorts = () => heads.map((h) => h.getAttribute('aria-sort') ?? '-').join();
  assertEqual(t0.tagName + ' ' + t0.className, 'TABLE cui-table cui-dense cui-striped mine'); assertEqual(t0.querySelector('caption').textContent, 'Things'); assert(t0.parentElement.classList.contains('cui-table-wrap'), 'in a wrap that scrolls sideways');
  assertEqual(heads.map((h) => h.scope + ':' + h.textContent.trim() + (h.querySelector('button') ? '*' : '')).join(), 'col:Name*,col:N*,col:When*,col:id'); assertEqual(sorts(), 'none,none,none,-');
  assertEqual(col(0), 'b10,b9,a'); assertEqual(col(2), '2024,2025,2023', 'format is used'); assert(heads[1].classList.contains('cui-end') && t0.querySelector('tbody td:nth-child(2)').classList.contains('cui-end'), 'a column\'s side');
  click(heads[0].querySelector('button')); await flush(); assertEqual(col(0), 'a,b9,b10', 'numbers inside words count as numbers'); assertEqual(sorts(), 'ascending,none,none,-'); assertEqual(r.$('#out').textContent, 'name:asc');
  click(heads[0].querySelector('button')); await flush(); assertEqual(col(0), 'b10,b9,a'); assertEqual(sorts(), 'descending,none,none,-');
  click(heads[0].querySelector('button')); await flush(); assertEqual(col(0), 'b10,b9,a', 'as given again'); assertEqual(sorts(), 'none,none,none,-'); assertEqual(r.$('#out').textContent, 'name:null');
  click(heads[1].querySelector('button')); await flush(); assertEqual(col(1), '3,12,', 'what is empty goes last'); click(heads[1].querySelector('button')); await flush(); assertEqual(col(1), '12,3,', 'whichever way');
  click(heads[2].querySelector('button')); await flush(); assertEqual(col(2), '2023,2024,2025', 'the column\'s own compare'); assertEqual(sorts(), 'none,none,ascending,-');
  click(r.$('#add')); await flush(); assertEqual(col(2), '2020,2023,2024,2025', 'a new row takes its place in the order');
  assertEqual([...r.$('#own').querySelectorAll('tbody tr')].map((tr) => tr.textContent.replace(/\s+/g, '')).join(), '3=a3=12|1=b101=3|4=c4=1|2=b92=none'.split('|').join(), 'a cell of your own, in a table that starts sorted');
  assertEqual(r.$('#own').querySelector('b').getAttribute('data-k'), 'name');
  const none = r.$('#none'); assertEqual(none.querySelector('tbody').textContent.trim() + none.querySelector('tbody td').getAttribute('colspan'), 'No files2');
  r.unmount();
});

t('UI12: on the server every component is in the HTML with its names and states, and hydrating it finds nothing to change', async () => {
  const { mod } = await load(page('Button, Input, Textarea, Select, Checkbox, Switch, Dialog, Tabs, Tooltip, Menu, MenuItem, MenuSeparator, Toaster, Table, Accordion, RadioGroup, Slider, Progress, Popover, Drawer, Pagination, Breadcrumbs', `component App() {
  state name = "Ada"
  state plan = "Team"
  state on = true
  state tab = "b"
  state open = false
  render { <main>
    <Button variant="accent" loading={ open }>Go</Button>
    <Input label="Name" bind:value={ name } hint="Hint" error="Wrong" required />
    <Textarea label="Note" value="hello" />
    <Select label="Plan" bind:value={ plan } options={ ["Free", "Team"] } />
    <Checkbox bind:checked={ on }>Yes</Checkbox><Switch bind:checked={ on }>On</Switch>
    <Dialog bind:open={ open } title="Sure?"><p>Body</p><div slot="footer"><Button>OK</Button></div></Dialog>
    <Tabs bind:value={ tab } label="T" tabs={ [{ value: "a", label: "A" }, { value: "b", label: "B" }] }><p slot="a">first</p><p slot="b">second</p></Tabs>
    <Tooltip text="Tip"><Button>Hover</Button></Tooltip>
    <Menu label="Options"><MenuItem>One</MenuItem><MenuSeparator /><MenuItem danger>Two</MenuItem></Menu>
    <Table caption="C" rows={ [{ id: 1, n: "x" }] } rowKey="id" columns={ [{ key: "n", label: "N", sortable: true }] } />
    <Toaster />
    <Accordion value="x" items={ [{ value: "x", label: "X" }, { value: "y", label: "Y" }] }><p slot="x">ex</p><p slot="y">why</p></Accordion>
    <RadioGroup label="Size" value="m" options={ [{ value: "s", label: "S" }, { value: "m", label: "M" }] } />
    <Slider label="Volume" value={ 30 } />
    <Progress label="Up" value={ 40 } />
    <Popover label="More"><p>inside</p></Popover>
    <Drawer title="Cart"><p>items</p></Drawer>
    <Pagination page={ 3 } pages={ 9 } />
    <Breadcrumbs items={ [{ label: "Home", href: "/" }, { label: "Here" }] } />
  </main> }
}`));
  const { renderToString } = await import(SSR_URL), { hydrateRoot } = await import(HYDRATE_URL);
  const { html } = renderToString(mod.App);
  const has = (re, what) => assert(re.test(html), `${what}: ${html.slice(0, 3000)}`);
  has(/<button[^>]*class="cui-button cui-button-accent"[^>]*>/, 'the button'); has(/<label class="cui-label" for="(cui-field-s\w+)">[^]*?<input[^>]*id="\1"/, 'a label that points at its input');
  has(/<input[^>]*value="Ada"/, 'the input\'s value'); has(/aria-invalid="true"/, 'the error marks it'); has(/aria-describedby="cui-field-s\w+-hint cui-field-s\w+-error"/, 'hint and error describe it'); has(/<p class="cui-error"[^>]*>(<!--[^>]*-->)*Wrong/, 'the error is written');
  has(/<option value="Team"[^>]*selected/, 'the chosen option'); has(/<input[^>]*type="checkbox"[^>]*checked/, 'the ticked box'); has(/role="switch"/, 'the switch');
  has(/<dialog[^>]*aria-labelledby="(cui-dialog-s\w+-title)"[^>]*class="cui-dialog"[^]*?<h2[^>]*id="\1"[^>]*>Sure\?</, 'the dialog, named by its title'); assert(!/<dialog[^>]*\sopen/.test(html), 'and closed');
  has(/role="tab"[^>]*aria-selected="true"[^>]*>B</, 'the chosen tab'); has(/role="tabpanel"[^>]*hidden[^>]*>(<!--[^>]*-->)*<p[^>]*>first/, 'the other panel is hidden on the server too'); assert(!/role="tabpanel"[^>]*hidden[^>]*>(<!--[^>]*-->)*<p[^>]*>second/.test(html), 'and the chosen one is not');
  has(/role="tooltip"[^>]*>Tip</, 'the tooltip\'s words'); has(/aria-haspopup="menu"[^>]*aria-expanded="false"/, 'the menu button'); has(/role="menuitem"/, 'its items');
  has(/<caption[^>]*>C<\/caption>/, 'the table\'s caption'); has(/<th[^>]*aria-sort="none"/, 'a sortable header'); has(/<section[^>]*class="cui-toaster/, 'the toaster');
  has(/aria-expanded="true"[^>]*>(<!--[^>]*-->)*<span class="cui-accordion-label">(<!--[^>]*-->)*X</, 'the open part of the accordion'); has(/role="region"[^>]*hidden[^>]*>(<!--[^>]*-->)*<p[^>]*>why/, 'and the closed one hidden');
  has(/<input[^>]*type="radio"[^>]*value="m"[^>]*checked/, 'the picked radio'); has(/<legend class="cui-radio-legend">(<!--[^>]*-->)*Size/, 'its question');
  has(/<input[^>]*type="range"[^>]*aria-valuetext="30"/, 'the slider'); has(/<progress[^>]*value="40"/, 'the progress'); has(/aria-haspopup="dialog"[^>]*aria-expanded="false"/, 'the popover button');
  has(/<dialog[^>]*class="cui-drawer cui-drawer-right"/, 'the drawer'); has(/aria-current="page"[^>]*aria-label="Page 3"/, 'the page you are on'); has(/<span class="cui-breadcrumbs-here" aria-current="page">(<!--[^>]*-->)*Here/, 'the last crumb is this page');

  const app = container(); app.innerHTML = html;
  const warnings = [], ow = console.warn; console.warn = (...a) => warnings.push(a.join(' '));
  let h; try { h = hydrateRoot(app, mod.App); } finally { console.warn = ow; }
  await flush();
  assertEqual(JSON.stringify(h.mismatches.slice(0, 4)), '[]', 'the client drew what the server sent'); assertEqual(warnings.join(' | '), '');
  const tabs = [...app.querySelectorAll('[role=tab]')]; click(tabs[0]); await flush();
  assertEqual(tabs[0].getAttribute('aria-selected'), 'true', 'and it is alive');
  typeInto(app.querySelector('input.cui-input'), 'Deren'); await flush();
  h.unmount(); app.innerHTML = '';
});

t('UI14: Accordion: headings and parts name each other; one part open, or several with multiple; the arrows, Home and End move between headings; bind:value and on:change follow', async () => {
  const r = await render(page('Accordion', `component App() {
  state open = "a"
  state many = []
  state heard = ""
  render { <div>
    <Accordion id="one" bind:value={ open } level={ 2 } on:change={ heard = String(e.detail) } items={ [{ value: "a", label: "Alpha" }, { value: "b", label: "Beta" }, { value: "c", label: "Gamma", disabled: true }] }>
      <p slot="a">first</p><p slot="b">second</p><p slot="c">third</p>
    </Accordion>
    <Accordion id="many" multiple bind:value={ many } items={ [{ value: 1, label: "One" }, { value: 2, label: "Two" }] }><p slot="1">x</p><p slot="2">y</p></Accordion>
    <i id="out">{ String(open) }|{ many.join("+") }|{ heard }</i>
  </div> }
}`), { component: 'App' });
  const heads = [...r.$('#one').querySelectorAll('.cui-accordion-trigger')], parts = [...r.$('#one').querySelectorAll('.cui-accordion-part')];
  assertEqual(heads.map((h) => h.getAttribute('aria-expanded')).join(), 'true,false,false');
  assertEqual(parts.map((p) => p.hidden).join(), 'false,true,true');
  assertEqual(document.getElementById(heads[1].getAttribute('aria-controls')), parts[1]); assertEqual(document.getElementById(parts[1].getAttribute('aria-labelledby')), heads[1]);
  assertEqual(r.$('#one .cui-accordion-head').getAttribute('aria-level'), '2');
  click(heads[1]); await flush();
  assertEqual(heads.map((h) => h.getAttribute('aria-expanded')).join() + ' ' + r.$('#out').textContent, 'false,true,false b||b', 'one at a time; bind:value and on:change');
  click(heads[1]); await flush();
  assertEqual(heads[1].getAttribute('aria-expanded') + ' ' + r.$('#out').textContent, 'false null||null', 'open again closes it');
  click(heads[2]); await flush(); assertEqual(heads[2].getAttribute('aria-expanded'), 'false', 'a disabled part does not open');
  heads[0].focus(); key(heads[0], 'ArrowDown'); assertEqual(document.activeElement, heads[1]); key(heads[1], 'ArrowDown'); assertEqual(document.activeElement, heads[0], 'past the disabled one, round to the first');
  key(heads[0], 'End'); assertEqual(document.activeElement, heads[1]); key(heads[1], 'Home'); assertEqual(document.activeElement, heads[0]);
  const [m1, m2] = r.$('#many').querySelectorAll('.cui-accordion-trigger');
  click(m1); await flush(); click(m2); await flush();
  assertEqual(r.$('#out').textContent.split('|')[1], '1+2', 'with multiple, several open');
  r.unmount();
});

t('UI15: RadioGroup, Slider, Progress: the browser\'s own controls with their names; a radio hands back the option\'s own value; the slider says its value in words; progress with and without a value', async () => {
  const r = await render(page('RadioGroup, Slider, Progress', `component App() {
  state size = 2
  state vol = 40
  state heard = ""
  render { <div>
    <RadioGroup id="rg" label="Size" bind:value={ size } on:change={ heard = String(e.detail) } options={ [{ value: 1, label: "Small" }, { value: 2, label: "Medium", hint: "Most pick this" }, { value: 3, label: "Large", disabled: true }] } />
    <Slider id="vol" label="Volume" bind:value={ vol } min={ 0 } max={ 200 } step={ 10 } format={ (v) => v + " %" } />
    <Progress id="p1" label="Uploading" value={ vol } max={ 200 } />
    <Progress id="p2" label="Looking" />
    <i id="out">{ size }/{ typeof size }/{ vol }/{ heard }</i>
  </div> }
}`), { component: 'App' });
  const radios = [...r.$('#rg').querySelectorAll('input[type=radio]')];
  assertEqual(r.$('#rg').tagName + ' ' + r.$('#rg legend').textContent, 'FIELDSET Size');
  assertEqual(radios.map((x) => x.checked).join() + ' ' + radios[2].disabled + ' ' + new Set(radios.map((x) => x.name)).size, 'false,true,false true 1', 'one picked, one disabled, one name');
  assertEqual(document.getElementById(radios[1].getAttribute('aria-describedby')).textContent, 'Most pick this');
  radios[0].checked = true; radios[0].dispatchEvent(new window.Event('change', { bubbles: true })); await flush();
  assertEqual(r.$('#out').textContent, '1/number/40/1', 'the option\'s own value, a number');
  const slider = r.$('#vol').tagName === 'INPUT' ? r.$('#vol') : r.$('.cui-slider-input');
  assertEqual(slider.type + ' ' + slider.min + ' ' + slider.max + ' ' + slider.step + ' ' + slider.getAttribute('aria-valuetext'), 'range 0 200 10 40 %');
  assertEqual(document.querySelector('label[for="' + slider.id + '"]').textContent + ' ' + r.$('.cui-slider-value').textContent, 'Volume 40 %');
  slider.value = '150'; slider.dispatchEvent(new window.Event('input', { bubbles: true })); await flush();
  assertEqual(r.$('#out').textContent.split('/')[2] + ' ' + slider.getAttribute('aria-valuetext') + ' ' + slider.style.getPropertyValue('--cui-fill'), '150 150 % 75%', 'bind:value as a number, said in words, the filled share');
  const p1 = r.$('#p1 progress'), p2 = r.$('#p2 progress');
  assertEqual(p1.getAttribute('value') + ' ' + p1.getAttribute('max') + ' ' + r.$('#p1 .cui-progress-share').textContent + ' ' + document.getElementById(p1.getAttribute('aria-labelledby')).textContent, '150 200 75% Uploading');
  assert(!p2.hasAttribute('value') && !r.$('#p2 .cui-progress-share'), 'no value: going on, not how far');
  r.unmount();
});

t('UI16: Popover and Drawer: the button says what it opens and whether it is open; Escape and a press outside close the popover and the focus goes back; bind:open on both; the drawer is a dialog from its side', async () => {
  const r = await render(page('Popover, Drawer, Button', `component App() {
  state pop = false
  state cart = false
  state opened = 0
  render { <div>
    <Popover id="pb" label="Filters" title="Filter the list" bind:open={ pop } on:open={ opened++ }><input id="first" /><button id="later">x</button></Popover>
    <Drawer id="dr" bind:open={ cart } title="Your cart" side="left"><p>items</p><div slot="footer"><Button id="pay">Pay</Button></div></Drawer>
    <button id="outside">outside</button><u id="o" on:click={ cart = true }>o</u><u id="p" on:click={ pop = true }>p</u>
    <i id="out">{ pop }/{ cart }/{ opened }</i>
  </div> }
}`), { component: 'App' });
  const btn = r.$('#pb'), panel = document.getElementById(btn.getAttribute('aria-controls'));
  assertEqual(btn.getAttribute('aria-haspopup') + ' ' + btn.getAttribute('aria-expanded') + ' ' + panel.getAttribute('role') + ' ' + panel.getAttribute('aria-label'), 'dialog false dialog Filter the list');
  click(btn); await flush();
  assertEqual(btn.getAttribute('aria-expanded') + ' ' + panel.hasAttribute('data-open') + ' ' + document.activeElement.id + ' ' + r.$('#out').textContent, 'true true first true/false/1', 'open: the focus goes to the first thing inside, bind:open and on:open follow');
  key(panel, 'Escape'); await flush();
  assertEqual(btn.getAttribute('aria-expanded') + ' ' + document.activeElement.id + ' ' + r.$('#out').textContent, 'false pb false/false/1', 'Escape closes it and the focus goes back to the button');
  click(r.$('#p')); await flush(); assertEqual(btn.getAttribute('aria-expanded'), 'true', 'bind:open opens it');
  r.$('#outside').dispatchEvent(new window.MouseEvent('pointerdown', { bubbles: true })); await flush();
  assertEqual(btn.getAttribute('aria-expanded') + ' ' + r.$('#out').textContent.split('/')[0], 'false false', 'a press outside closes it');
  const dr = r.$('#dr');
  assertEqual(dr.tagName + ' ' + dr.className + ' ' + document.getElementById(dr.getAttribute('aria-labelledby')).textContent, 'DIALOG cui-drawer cui-drawer-left Your cart');
  click(r.$('#o')); await flush(); assert(dr.open, 'bind:open opened it');
  assert(dr.querySelector('.cui-drawer-foot #pay'), 'its footer');
  click(dr.querySelector('.cui-drawer-close')); await flush(); await flush();
  assert(!dr.open && r.$('#out').textContent.split('/')[1] === 'false', 'the × closed it and wrote the state');
  r.unmount();
});

t('UI17: Pagination and Breadcrumbs: the page you are on and its neighbours, the ends, "…" for the rest; the steps stop at the ends; bind:page; a trail whose last step is this page', async () => {
  const r = await render(page('Pagination, Breadcrumbs', `component App() {
  state page = 5
  state heard = 0
  render { <div>
    <Pagination id="pg" bind:page={ page } pages={ 12 } on:change={ heard = e.detail } />
    <Breadcrumbs id="bc" items={ [{ label: "Home", href: "/" }, { label: "Docs", href: "/docs" }, { label: "Dialog", href: "/docs/dialog" }] } />
    <i id="out">{ page }/{ heard }</i>
  </div> }
}`), { component: 'App' });
  const labels = () => [...r.$('#pg').children].map((c) => (c.classList.contains('cui-page-gap') ? '…' : c.getAttribute('aria-current') ? `[${c.textContent}]` : c.textContent)).join(' ');
  assertEqual(r.$('#pg').tagName + ' ' + r.$('#pg').getAttribute('aria-label'), 'NAV Pages');
  assertEqual(labels(), '‹ 1 … 4 [5] 6 … 12 ›');
  click([...r.$('#pg').querySelectorAll('.cui-page')].find((b) => b.textContent === '6')); await flush();
  assertEqual(labels() + ' ' + r.$('#out').textContent, '‹ 1 … 5 [6] 7 … 12 › 6/6');
  click(r.$('#pg .cui-page-step:last-child')); await flush(); assertEqual(r.$('#out').textContent, '7/7');
  click(r.$('#pg .cui-page')); await flush();
  for (let i = 0; i < 9; i++) { click(r.$('#pg .cui-page-step')); await flush(); }
  assertEqual(r.$('#pg .cui-page-step').disabled + ' ' + labels(), 'true ‹ [1] 2 … 12 ›', 'at the first page: no step back, and the gap closes up');
  const crumbs = [...r.$('#bc').querySelectorAll('li')];
  assertEqual(r.$('#bc').getAttribute('aria-label') + ' ' + crumbs.map((li) => (li.querySelector('a') ? 'a:' : 'here:') + li.textContent).join(' '), 'Breadcrumb a:Home a:Docs here:Dialog', 'the last step is not a link');
  assertEqual(r.$('#bc li:last-child span').getAttribute('aria-current'), 'page');
  r.unmount();
});

t('UI13: place(): on the side asked for when there is room, on the other when there is not, lined up as asked, and never off the window', async () => {
  const { place } = await import(ui());
  const box = (x, y, w, h) => ({ left: x, top: y, right: x + w, bottom: y + h, width: w, height: h });
  const el = (rect) => { const e = document.createElement('div'); e.getBoundingClientRect = () => rect; return e; };
  const doc = document.documentElement; Object.defineProperty(doc, 'clientWidth', { value: 400, configurable: true }); Object.defineProperty(doc, 'clientHeight', { value: 300, configurable: true });
  try {
    const at = (anchor, size, opts) => { const f = el(box(0, 0, ...size)); document.body.appendChild(f); const side = place(f, el(anchor), opts); const out = `${side} ${f.style.left} ${f.style.top} ${f.getAttribute('data-side')}`; f.remove(); return out; };
    assertEqual(at(box(100, 100, 80, 40), [120, 60], {}), 'bottom 100px 148px bottom', 'under, lined up with the start');
    assertEqual(at(box(100, 100, 80, 40), [120, 60], { side: 'top', align: 'center', gap: 4 }), 'top 80px 36px top', 'above, centred');
    assertEqual(at(box(100, 100, 80, 40), [120, 60], { align: 'end' }), 'bottom 60px 148px bottom', 'lined up with the end');
    assertEqual(at(box(100, 250, 80, 40), [120, 60], {}), 'top 100px 182px top', 'no room under: above');
    assertEqual(at(box(100, 10, 80, 40), [120, 60], { side: 'top' }), 'bottom 100px 58px bottom', 'no room above: under');
    assertEqual(at(box(350, 100, 40, 40), [120, 60], {}), 'bottom 272px 148px bottom', 'pushed back inside on the right');
    assertEqual(at(box(2, 100, 40, 40), [120, 60], { align: 'end' }), 'bottom 8px 148px bottom', 'and on the left');
    assertEqual(at(box(100, 100, 80, 40), [120, 60], { side: 'right', align: 'center' }), 'right 188px 90px right'); assertEqual(at(box(300, 100, 80, 40), [120, 60], { side: 'right' }), 'left 172px 100px left');
  } finally { delete doc.clientWidth; delete doc.clientHeight; }
});
