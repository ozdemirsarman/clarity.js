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
