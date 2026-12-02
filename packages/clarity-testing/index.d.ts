// @clarity-js/testing — types
type Matcher = string | RegExp | ((text: string, element: Element) => boolean)
interface TextOptions { exact?: boolean; normalize?: boolean }
interface RoleOptions extends TextOptions { name?: Matcher; hidden?: boolean; level?: number; checked?: boolean; selected?: boolean; pressed?: boolean; expanded?: boolean }
interface WaitOptions { timeout?: number; interval?: number }

type Kinds = {
  Role: [role: string, options?: RoleOptions]
  Text: [text: Matcher, options?: TextOptions & { selector?: string; ignore?: string }]
  LabelText: [text: Matcher, options?: TextOptions]
  PlaceholderText: [text: Matcher, options?: TextOptions]
  DisplayValue: [value: Matcher, options?: TextOptions]
  AltText: [text: Matcher, options?: TextOptions]
  Title: [text: Matcher, options?: TextOptions]
  TestId: [id: Matcher, options?: TextOptions]
}
export type Queries = {
  [K in keyof Kinds as `getBy${K}`]: (...args: Kinds[K]) => HTMLElement } & {
  [K in keyof Kinds as `queryBy${K}`]: (...args: Kinds[K]) => HTMLElement | null } & {
  [K in keyof Kinds as `getAllBy${K}`]: (...args: Kinds[K]) => HTMLElement[] } & {
  [K in keyof Kinds as `queryAllBy${K}`]: (...args: Kinds[K]) => HTMLElement[] } & {
  [K in keyof Kinds as `findBy${K}`]: (a: Kinds[K][0], b?: Kinds[K][1], wait?: WaitOptions) => Promise<HTMLElement> } & {
  [K in keyof Kinds as `findAllBy${K}`]: (a: Kinds[K][0], b?: Kinds[K][1], wait?: WaitOptions) => Promise<HTMLElement[]> }

export interface RenderResult extends Queries {
  container: HTMLElement
  element: Node
  unmount(): void
  rerender(props?: Record<string, any>): RenderResult
  debug(element?: Element): void
}
export function render(component: (props?: any) => any, props?: Record<string, any>, options?: { container?: HTMLElement }): RenderResult
export function cleanup(): void
export const screen: Queries & { debug(element?: Element): void }
export function within(element: Element): Queries
export function queriesFor(element: Element): Queries
export function waitFor<T>(callback: () => T | Promise<T>, options?: WaitOptions): Promise<T>
export function waitForElementToBeRemoved(callback: () => Element | Element[] | null, options?: WaitOptions): Promise<void>
export function configure(options: { asyncTimeout?: number; interval?: number }): void
export function getConfig(): { asyncTimeout: number; interval: number }
export function prettyDOM(element?: Element, max?: number): string
export function roleOf(element: Element): string | null
export function nameOf(element: Element): string

export interface User {
  click(element: Element): Promise<void>
  dblClick(element: Element): Promise<void>
  hover(element: Element): Promise<void>
  unhover(element: Element): Promise<void>
  /** Keys in braces: {Enter}, {Backspace}, {Tab}, {Escape}, {ArrowLeft}… */
  type(element: Element, text: string, options?: { click?: boolean }): Promise<void>
  clear(element: Element): Promise<void>
  selectOptions(select: Element, values: string | string[]): Promise<void>
  keyboard(text: string): Promise<void>
  tab(options?: { shift?: boolean }): Promise<void>
  upload(input: Element, files: File | File[]): Promise<void>
}
export const user: User
export const userEvent: User
export const fireEvent: ((element: Element, event: Event) => boolean) & Record<'click' | 'dblClick' | 'mouseDown' | 'mouseUp' | 'mouseEnter' | 'mouseLeave' | 'pointerDown' | 'pointerUp' | 'focus' | 'blur' | 'keyDown' | 'keyUp' | 'input' | 'change' | 'submit' | 'reset' | 'scroll', (element: Element, init?: Record<string, any> & { target?: Record<string, any> }) => boolean>

export function compileComponent(source: string, options?: { filename?: string }): Promise<Record<string, any>>
export function setupDOM(html?: string, options?: Record<string, any>): Promise<void>
export function act(fn: () => any): Promise<void>
export function spySignal<T>(signal: { get(): T }): { values: T[]; stop(): void; [k: string]: any }
export function mockSignal<T>(initial: T): any
export function mockComponent(component: Function, implementation: Function): void
export function getMockedComponent(component: Function): Function | undefined
export function clearComponentMocks(): void
export function toMatchSnapshot(element: Element, name: string, options?: Record<string, any>): any
export function updateSnapshot(name: string, testFile?: string): void
export function pruneSnapshots(testFile?: string): void
export function toHTML(element: Element): string
export function getText(element: Element): string
