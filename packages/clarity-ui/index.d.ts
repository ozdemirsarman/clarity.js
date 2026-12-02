/**
 * @clarity-js/ui: components for Clarity.js.
 *
 * In a `.clarity` file a component is used as a tag and its props are attributes:
 * `<Button variant="accent" on:click={ save() }>Save</Button>`. Every component hands the attributes
 * it does not name itself to the element it is made of (a Button's to its `<button>`, an Input's to
 * its `<input>`), so `id`, `class`, `disabled`, `aria-*`, `on:…` and `ref` work as on that element.
 * That is what `[attribute: string]: unknown` says below.
 */

/** A value, or the signal of one (what `bind:` and a live attribute hand over). */
type Live<T> = T | { get(): T };

interface Rest {
  /** Any other attribute lands on the element the component is made of. */
  [attribute: string]: unknown;
  children?: unknown;
}

export interface ButtonProps extends Rest {
  /** The look. Default 'primary'. */
  variant?: Live<'primary' | 'accent' | 'outline' | 'ghost' | 'danger'>;
  /** Default 'md'. */
  size?: Live<'sm' | 'md' | 'lg'>;
  /** Shows a spinner and holds presses back; the button keeps the keyboard focus. */
  loading?: Live<boolean>;
  /** As wide as its container. */
  block?: Live<boolean>;
}
export declare function Button(props?: ButtonProps): HTMLButtonElement;

interface FieldProps extends Rest {
  /** The field's label. */
  label?: Live<string>;
  /** A line of help under the field. */
  hint?: Live<string>;
  /** A message that marks the field invalid; read out when it appears. */
  error?: Live<string | null | false>;
  /** The field's id; one is made when it is not given. */
  id?: Live<string>;
}

export interface InputProps extends FieldProps {
  /** With `bind:value` two-way; as a plain value, where the field starts. */
  value?: Live<string | number>;
}
export declare function Input(props?: InputProps): HTMLDivElement;

export interface TextareaProps extends FieldProps {
  value?: Live<string>;
  /** Grows with what is typed (where the browser supports `field-sizing`). */
  grow?: Live<boolean>;
}
export declare function Textarea(props?: TextareaProps): HTMLDivElement;

export type SelectOption<T = string | number> = T | { value: T; label?: string; disabled?: boolean };
export interface SelectProps<T = string | number> extends FieldProps {
  /** The chosen option's own value (a number stays a number). */
  value?: Live<T | null | undefined>;
  options?: Live<ReadonlyArray<SelectOption<T>>>;
  /** A first line that is no choice. */
  placeholder?: Live<string>;
}
export declare function Select<T = string | number>(props?: SelectProps<T>): HTMLDivElement;

export interface CheckboxProps extends Rest {
  checked?: Live<boolean>;
  /** Neither on nor off: some of a group are chosen. */
  indeterminate?: Live<boolean>;
}
export declare function Checkbox(props?: CheckboxProps): HTMLLabelElement;

export interface SwitchProps extends Rest {
  checked?: Live<boolean>;
}
export declare function Switch(props?: SwitchProps): HTMLLabelElement;

export interface DialogProps extends Rest {
  /** With `bind:open` the dialog closes itself by setting it false. */
  open?: Live<boolean>;
  title?: Live<string>;
  description?: Live<string>;
  /** Default 'md'. */
  size?: Live<'sm' | 'md' | 'lg'>;
  /** `false`: only the dialog's own buttons close it (Escape and a press beside it do not). */
  dismissable?: Live<boolean>;
  /** What the × is called. Default 'Close'. */
  closeLabel?: Live<string>;
}
/** Slots: the default one is the body, `slot="footer"` the row of buttons. */
export declare function Dialog(props?: DialogProps): HTMLDialogElement;

export interface TabItem<T = string> { value: T; label?: string; disabled?: boolean; }
export interface TabsProps<T = string> extends Rest {
  /** The chosen tab's value; the first tab when none is given. */
  value?: Live<T | null | undefined>;
  tabs?: Live<ReadonlyArray<TabItem<T>>>;
  /** What the row of tabs is called for a screen reader. */
  label?: Live<string>;
}
/** Slots: one per tab, named by the tab's value. Event: `on:change` with `detail` the new value. */
export declare function Tabs<T = string>(props?: TabsProps<T>): HTMLDivElement;

export interface TooltipProps extends Rest {
  text?: Live<string>;
  /** Default 'top'; the opposite side when there is no room. */
  side?: Live<'top' | 'bottom' | 'left' | 'right'>;
}
export declare function Tooltip(props?: TooltipProps): HTMLSpanElement;

export interface MenuProps extends Rest {
  /** The button's words (with `icon`, only read out). */
  label?: Live<string>;
  /** A sign shown in place of the words. */
  icon?: Live<string>;
  /** The button's look. Default 'outline'. */
  variant?: Live<'primary' | 'accent' | 'outline' | 'ghost' | 'danger'>;
  size?: Live<'sm' | 'md' | 'lg'>;
  /** Which edge of the button the list lines up with. Default 'start'. */
  align?: Live<'start' | 'end'>;
}
/** The default slot holds `<MenuItem>`s. Events (on its button): `open`, `close`. */
export declare function Menu(props?: MenuProps): HTMLSpanElement;

export interface MenuItemProps extends Rest {
  /** It destroys something. */
  danger?: Live<boolean>;
  /** Shown, not choosable. */
  disabled?: Live<boolean>;
}
export declare function MenuItem(props?: MenuItemProps): HTMLButtonElement;
export declare function MenuSeparator(): HTMLDivElement;

export interface AccordionItem<T = string> { value: T; label?: string; disabled?: boolean }
export interface AccordionProps<T = string> extends Rest {
  /** The open part's value (null: all closed); with `multiple`, an array of them. */
  value?: Live<T | T[] | null | undefined>;
  items?: Live<ReadonlyArray<AccordionItem<T>>>;
  /** More than one part may be open. */
  multiple?: Live<boolean>;
  /** The heading level of the buttons. Default 3. */
  level?: Live<1 | 2 | 3 | 4 | 5 | 6>;
}
/** Slots: one per part, named by its value. Event: `on:change` with `detail` the open value(s). */
export declare function Accordion<T = string>(props?: AccordionProps<T>): HTMLDivElement;

export interface RadioOption<T = string> { value: T; label?: string; hint?: string; disabled?: boolean }
export interface RadioGroupProps<T = string> extends Rest {
  /** The picked option's value. */
  value?: Live<T | null | undefined>;
  options?: Live<ReadonlyArray<RadioOption<T>>>;
  /** The question (the fieldset's legend). */
  label?: Live<string>;
  /** The radios' name in a form; one is made when it is not given. */
  name?: Live<string>;
  /** Side by side instead of one under another. */
  row?: Live<boolean>;
}
/** Event: `on:change` with `detail` the picked value. */
export declare function RadioGroup<T = string>(props?: RadioGroupProps<T>): HTMLFieldSetElement;

export interface SliderProps extends Rest {
  value?: Live<number>;
  /** Default 0. */
  min?: Live<number>;
  /** Default 100. */
  max?: Live<number>;
  /** Default 1. */
  step?: Live<number>;
  label?: Live<string>;
  /** The words shown beside it and read out. Default: the number. */
  format?: (value: number) => string;
  /** The input's id; one is made when it is not given. */
  id?: Live<string>;
}
export declare function Slider(props?: SliderProps): HTMLDivElement;

export interface ProgressProps extends Rest {
  /** How much is done; left out, it says something is going on and not how far. */
  value?: Live<number | null | undefined>;
  /** Of how much. Default 100. */
  max?: Live<number>;
  label?: Live<string>;
}
export declare function Progress(props?: ProgressProps): HTMLDivElement;

export interface PopoverProps extends Rest {
  /** The button's words. */
  label?: Live<string>;
  /** What the panel is called. Default: the label. */
  title?: Live<string>;
  /** With `bind:open` it follows, and opens and closes the panel. */
  open?: Live<boolean>;
  /** Default 'bottom'; the opposite side when there is no room. */
  side?: Live<'top' | 'bottom' | 'left' | 'right'>;
  /** Default 'start'. */
  align?: Live<'start' | 'center' | 'end'>;
  /** The button's look. Default 'outline'. */
  variant?: Live<'primary' | 'accent' | 'outline' | 'ghost' | 'danger'>;
  size?: Live<'sm' | 'md' | 'lg'>;
}
/** The default slot is the panel's content. Events (on its button): `open`, `close`. */
export declare function Popover(props?: PopoverProps): HTMLSpanElement;

export interface DrawerProps extends Rest {
  /** With `bind:open` it closes itself (Escape, the ×, a press beside it). */
  open?: Live<boolean>;
  title?: Live<string>;
  /** Default 'right'. */
  side?: Live<'right' | 'left' | 'bottom'>;
  /** false: only its own buttons close it. */
  dismissable?: Live<boolean>;
  /** What the × is called. Default 'Close'. */
  closeLabel?: Live<string>;
}
/** Slots: the default one (the body) and `footer`. */
export declare function Drawer(props?: DrawerProps): HTMLDialogElement;

export interface PaginationProps extends Rest {
  /** The page you are on, from 1. */
  page?: Live<number>;
  /** How many pages there are. */
  pages?: Live<number>;
  /** Pages shown on each side of the one you are on. Default 1. */
  siblings?: Live<number>;
  /** What the row is called for a screen reader. Default 'Pages'. */
  label?: Live<string>;
  previousLabel?: Live<string>;
  nextLabel?: Live<string>;
}
/** Event: `on:change` with `detail` the new page. */
export declare function Pagination(props?: PaginationProps): HTMLElement;

export interface BreadcrumbItem { label: string; href?: string }
export interface BreadcrumbsProps extends Rest {
  items?: Live<ReadonlyArray<BreadcrumbItem>>;
  /** What the trail is called for a screen reader. Default 'Breadcrumb'. */
  label?: Live<string>;
}
export declare function Breadcrumbs(props?: BreadcrumbsProps): HTMLElement;

export interface DatePickerProps extends Rest {
  /** The day as "YYYY-MM-DD", or null. With `bind:value` it follows. */
  value?: Live<string | null>;
  label?: Live<string>;
  hint?: Live<string>;
  /** The first day that may be picked, "YYYY-MM-DD". */
  min?: Live<string>;
  /** The last day that may be picked, "YYYY-MM-DD". */
  max?: Live<string>;
  /** True for a day that may not be picked. */
  isDisabled?: Live<(day: string) => boolean>;
  /** How dates are written and which day a week starts on. Default: the page's `lang`. */
  locale?: Live<string>;
  /** 0 Sunday … 6 Saturday. Default: the locale's. */
  weekStart?: Live<0 | 1 | 2 | 3 | 4 | 5 | 6>;
  id?: Live<string>;
}
/** A field and a month to pick from. Events (on its input): `change` (typed; `detail.value` when a day was picked). */
export declare function DatePicker(props?: DatePickerProps): HTMLDivElement;

export interface Command {
  id: string;
  label?: string;
  /** Commands with the same group are shown together under its name. */
  group?: string;
  /** Shown on the right in quiet words. */
  hint?: string;
  /** A shortcut shown as keys, e.g. "⌘N". */
  keys?: string;
  /** Other words it is found by. */
  keywords?: string[];
  run?: () => void;
  disabled?: boolean;
}
export interface CommandPaletteProps extends Rest {
  /** With `bind:open` it follows, and opens and closes the palette. */
  open?: Live<boolean>;
  commands?: Live<ReadonlyArray<Command>>;
  /** Default 'Type a command or search'. */
  placeholder?: Live<string>;
  /** What it is called for a screen reader. Default 'Commands'. */
  label?: Live<string>;
  /** Shown when nothing matches. Default 'No matching commands'. */
  empty?: Live<string>;
  /** "mod+k" (default; ⌘ on a Mac, Ctrl elsewhere), "ctrl+shift+p" and so on, or false for none. */
  shortcut?: Live<string | false>;
  /** How many are shown at once. Default 100. */
  limit?: Live<number>;
}
/** A command palette in a modal. Events (on its dialog): `run` (`detail.command`), `close`. */
export declare function CommandPalette(props?: CommandPaletteProps): HTMLDialogElement;

export interface ToasterProps extends Rest {
  /** Default 'bottom-right'. */
  position?: Live<'bottom-right' | 'bottom-left' | 'bottom-center' | 'top-right' | 'top-left' | 'top-center'>;
  /** What the corner is called for a screen reader. Default 'Notifications'. */
  label?: Live<string>;
  /** What a toast's × is called. Default 'Close'. */
  closeLabel?: Live<string>;
}
export declare function Toaster(props?: ToasterProps): HTMLElement;

export type ToastTone = 'neutral' | 'success' | 'error' | 'warning';
export interface ToastOptions {
  /** A first line in heavier type. */
  title?: string;
  tone?: ToastTone;
  /** Milliseconds before it leaves; 0 keeps it until it is closed. Default 5000 (an error 8000). */
  duration?: number;
  /** One button inside the toast; pressing it also closes the toast. */
  action?: { label: string; onClick: () => void };
}
export interface Toast extends Required<Pick<ToastOptions, 'tone' | 'duration'>> { id: number; message: string; title?: string; action?: ToastOptions['action']; }
/** Shows a toast and gives back its id. */
export declare function toast(message: string, options?: ToastOptions): number;
export declare namespace toast {
  function success(message: string, options?: Omit<ToastOptions, 'tone'>): number;
  function error(message: string, options?: Omit<ToastOptions, 'tone'>): number;
  function warning(message: string, options?: Omit<ToastOptions, 'tone'>): number;
}
/** Takes one toast away, or all of them when no id is given. */
export declare function dismiss(id?: number): void;
/** The toasts on the page now, oldest first (a signal). */
export declare const toasts: { get(): Toast[]; peek(): Toast[]; subscribe(fn: (value: Toast[]) => void): () => void };

export interface TableColumn<Row = Record<string, unknown>> {
  /** The field of a row this column shows. */
  key: keyof Row & string;
  label?: string;
  /** Its header sorts the table by it. */
  sortable?: boolean;
  align?: 'start' | 'end' | 'center';
  /** What is written in the cell. */
  format?: (value: any, row: Row) => string | number | Node | null | undefined;
  /** How two values of this column are ordered (ascending). */
  compare?: (a: any, b: any) => number;
}
export interface TableSort { key: string; dir: 'asc' | 'desc'; }
export interface TableProps<Row = Record<string, unknown>> extends Rest {
  rows?: Live<ReadonlyArray<Row>>;
  columns?: Live<ReadonlyArray<TableColumn<Row>>>;
  /** The table's name: read out, and shown above it. */
  caption?: Live<string>;
  /** What to say when there are no rows. Default 'Nothing to show'. */
  empty?: Live<string>;
  /** Start sorted. */
  sort?: Live<TableSort | null>;
  /** The field that tells rows apart. */
  rowKey?: Live<keyof Row & string>;
  dense?: Live<boolean>;
  striped?: Live<boolean>;
}
/**
 * Slot `cell`: `<template slot="cell" let:value let:row let:column>` draws every cell.
 * Event: `on:sort` with `detail: { key, dir }` (`dir` null: back to the given order).
 */
export declare function Table<Row = Record<string, unknown>>(props?: TableProps<Row>): HTMLDivElement;

/** Puts a floating element next to its anchor, inside the viewport. Returns the side it ended up on. */
export declare function place(
  floating: HTMLElement,
  anchor: Element,
  options?: { side?: 'top' | 'bottom' | 'left' | 'right'; align?: 'start' | 'center' | 'end'; gap?: number; margin?: number },
): 'top' | 'bottom' | 'left' | 'right';
