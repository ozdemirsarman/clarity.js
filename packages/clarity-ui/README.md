# @clarity-js/ui

Components for [Clarity.js](https://clarity-js.com): the twenty-two things nearly every app needs, built
on the browser's own elements, usable with the keyboard and a screen reader, themed with CSS custom
properties. No dependencies besides Clarity itself.

Button · Input · Textarea · Select · Checkbox · Switch · RadioGroup · Slider · Progress · Dialog · Drawer ·
Popover · Tabs · Accordion · Tooltip · Menu · Toast · Table · Pagination · Breadcrumbs · DatePicker ·
CommandPalette

Every one is shown live, with its code, at **<https://clarity-js.com/docs/ui>**.

## Install

```bash
npm install @clarity-js/ui
```

It needs `@ozsarman/clarityjs` 1.11 or later (the components use rest parameters, from 1.3;
the accordion's `hidden="until-found"` and the command palette's deferred list, from 1.11).

```js
// main.js: the styles, once
import '@clarity-js/ui/styles.css'
```

```clarity
import { Button, Input, Dialog, Toaster, toast } from '@clarity-js/ui'

component Invite() {
  state mail = ""
  state asking = false

  action send() {
    asking = false
    toast.success("The invitation is on its way.", { title: "Sent" })
  }

  render {
    <main>
      <Button variant="accent" on:click={ asking = true }>Invite someone</Button>

      <Dialog bind:open={ asking } title="Invite a member" description="They get an e-mail with a link.">
        <Input label="E-mail" type="email" bind:value={ mail } placeholder="ada@example.com" required />
        <div slot="footer">
          <Button variant="outline" on:click={ asking = false }>Cancel</Button>
          <Button on:click={ send() }>Send</Button>
        </div>
      </Dialog>

      <Toaster />
    </main>
  }
}
```

The package is plain ES modules that import `@ozsarman/clarityjs/runtime`, so it works with Vite,
webpack, Rollup, or no bundler at all (an import map). The `.clarity` sources are in `src/`, to
read or to copy and change.

## One rule for every component

**What you write on a component that is not one of its own props lands on the element it is made
of.** A `<Button>` is a `<button>`, an `<Input>` is an `<input>` with a label around it, a
`<Dialog>` is a `<dialog>`. So `id`, `class`, `disabled`, `type`, `name`, `placeholder`, `aria-…`,
`data-…`, `on:click` and `ref` all work the way they do on that element, and there is no list of
"supported attributes" to learn.

```clarity
<Button type="submit" class="wide" disabled={ !valid } aria-describedby="terms" on:click={ send() }>Send</Button>
<Input label="Search" type="search" name="q" autocomplete="off" on:keydown.enter={ search() } ref={ box } />
```

Your `class` and `style` are added to the component's own. Two-way values use `bind:` as on an
element: `bind:value` (Input, Textarea, Select, Tabs), `bind:checked` (Checkbox, Switch),
`bind:open` (Dialog).

## The components

| Component | Props of its own | Notes |
|---|---|---|
| `Button` | `variant` (primary, accent, outline, ghost, danger), `size` (sm, md, lg), `loading`, `block` | While `loading` it shows a spinner and holds presses back without losing the focus. |
| `Input` | `value`, `label`, `hint`, `error`, `id` | Label, hint and error are tied to the field; an `error` marks it invalid and is read out. |
| `Textarea` | the same, and `grow` | `grow` follows what is typed where the browser can. |
| `Select` | the same, and `options`, `placeholder` | The browser's own `<select>`. Options are values or `{ value, label, disabled }`; a number stays a number. |
| `Checkbox` | `checked`, `indeterminate` | The label is what is between the tags. |
| `Switch` | `checked` | A checkbox with `role="switch"`. |
| `Dialog` | `open`, `title`, `description`, `size`, `dismissable`, `closeLabel` | The browser's own modal `<dialog>`: focus stays inside, Escape closes, focus returns. `slot="footer"` for its buttons. |
| `Tabs` | `value`, `tabs` (`{ value, label, disabled }`), `label` | Each panel is `slot="<the tab's value>"`. Arrows, Home, End. `on:change`. |
| `Tooltip` | `text`, `side` | Wrap the one thing it describes. Pointer and keyboard; Escape hides it. |
| `Menu`, `MenuItem`, `MenuSeparator` | `label`, `icon`, `variant`, `size`, `align`; items: `danger`, `disabled` | Arrows, Home, End, a letter to jump, Escape. `on:click` on an item is what it does. |
| `Toaster`, `toast()` | `position`, `label`, `closeLabel` | `toast("Saved")`, `toast.success/error/warning(text, { title, duration, action })`, `dismiss(id)`. |
| `Table` | `rows`, `columns`, `caption`, `empty`, `sort`, `rowKey`, `dense`, `striped` | Sortable headers with `aria-sort`; `format` and `compare` per column; a `cell` template for cells of your own. `on:sort`. |
| `Accordion` | `value`, `items` (`{ value, label, disabled }`), `multiple`, `level` | Each part is `slot="<its value>"`, under a real heading. Arrows, Home, End. With `multiple`, `value` is an array. `on:change`. |
| `RadioGroup` | `value`, `options` (`{ value, label, hint, disabled }`), `label`, `name`, `row` | A fieldset of the browser's own radios; the arrows move the choice. `on:change`. |
| `Slider` | `value`, `min`, `max`, `step`, `label`, `format`, `id` | The browser's range input; `format` is what is shown and what is read out. |
| `Progress` | `value`, `max`, `label` | Without a `value` it says something is going on, not how far. |
| `Popover` | `label`, `title`, `open`, `side`, `align`, `variant`, `size` | A panel beside its button in the top layer; it flips when there is no room. Escape or a press outside closes it and the focus goes back. The default slot is its content. |
| `Drawer` | `open`, `title`, `side` (right, left, bottom), `dismissable`, `closeLabel` | A modal `<dialog>` from the side: focus stays inside, Escape closes, focus returns. `slot="footer"` for its buttons. |
| `Pagination` | `page`, `pages`, `siblings`, `label`, `previousLabel`, `nextLabel` | First, last and the pages around yours; a gap only where it hides more than one page. `on:change`. |
| `Breadcrumbs` | `items` (`{ label, href }`), `label` | The last step is this page (`aria-current="page"`). |
| `DatePicker` | `value` ("YYYY-MM-DD"), `label`, `hint`, `min`, `max`, `isDisabled(day)`, `locale`, `weekStart`, `id` | A field that reads the day as the locale writes it in figures (or ISO), and a button that opens a month: arrows a day or a week, Home and End, Page Up/Down a month (Shift: a year), Enter picks, Escape goes back. Days are read out in full; days that may not be picked say so. `bind:value`, `on:change`. |
| `CommandPalette` | `open`, `commands` (`{ id, label, group, hint, keys, keywords, run, disabled }`), `placeholder`, `label`, `empty`, `shortcut`, `limit` | ⌘K (Ctrl+K) anywhere. The best match first (the start of the name, then of a word, then anywhere, then letters in order, then keywords), letters marked; arrows, Page Up/Down, Enter runs, Escape closes. A combobox over a listbox, by group. The list is a deferred value, so typing never waits for it. `bind:open`, `on:run`. |

Types for all of them are in `index.d.ts`.

## Theme

Everything visual is a custom property on `:root`. Set them once and every component follows:

```css
:root {
  --cui-sun: #7c5cff;        /* the chosen thing: a tab, a ticked box, a switch that is on */
  --cui-on-sun: #ffffff;
  --cui-solid: #1d1b3a;      /* the primary button, toasts, tooltips */
  --cui-radius: 8px;
  --cui-font: "Inter", system-ui, sans-serif;
}
```

`data-theme="dark"` on any element turns what is inside it dark. The full list (about thirty
properties) is at the top of `styles.css`. Selectors are a single class wherever possible, so a
rule of your own, written after the import, wins without `!important`.

## What is taken care of

- **Keyboard.** Everything can be reached and used without a pointer, in the order of the page,
  and where the focus is can always be seen.
- **Screen readers.** Roles, names and states follow the WAI-ARIA Authoring Practices: a tab says
  which panel it controls, a field says what describes it, a sorted column says which way, an
  error toast interrupts and the others wait their turn.
- **Motion and contrast.** `prefers-reduced-motion` and forced colours are respected; text and
  the edges of controls meet WCAG AA in both themes.
- **Server rendering.** The ids that tie labels to fields come from `useId()`, so the server's
  HTML and the hydrating client agree.

Each release is tried in a real browser by `node scripts/check-ui.mjs` (in the repository): it
uses every component with the pointer and with the keyboard alone and checks what the page then
is.

## License

MIT
