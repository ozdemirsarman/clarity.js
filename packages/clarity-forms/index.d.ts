// @clarity-js/forms — types
export interface ReadSignal<T> { get(): T; peek(): T }
export interface Signal<T> extends ReadSignal<T> { set(value: T): T; update(fn: (value: T) => T): T }

/** A rule: an error message for a value, or null when it is fine. It sees the other values too. */
export type Rule<V = any, Values = Record<string, any>> = ((value: V, values: Values) => string | null | undefined)
export interface AsyncRule<V = any, Values = Record<string, any>> {
  (value: V, values: Values): Promise<true | string | null | undefined | false>
  async: true; message: string; debounce: number
}

export interface FieldDefinition<V = any> { initial?: V; rules?: Array<Rule<V> | AsyncRule<V>>; label?: string }

export interface Field<V = any> {
  readonly name: string
  readonly label: string
  value: Signal<V>
  error: Signal<string | null>
  touched: Signal<boolean>
  pending: Signal<boolean>
  dirty: ReadSignal<boolean>
  /** The error to show: once the field was touched or the form submitted. */
  shownError: ReadSignal<string | null>
  invalid: ReadSignal<boolean>
  touch(): void
  reset(initial?: V): void
  setError(message: string | null): void
  validate(options?: { immediate?: boolean }): Promise<string | null>
}

/** Anything Standard Schema v1, a Zod schema (safeParseAsync) or a Yup schema (validate). */
export type Schema = { '~standard': { validate(value: unknown): any } } | { safeParseAsync(value: unknown): Promise<any> } | { validate(value: unknown, options?: any): Promise<any> }

export interface FormOptions<F extends Record<string, FieldDefinition>> {
  fields: F
  schema?: Schema
  onSubmit?: (values: Values<F>, form: Form<F>) => unknown
  validateOn?: 'blur' | 'input' | 'submit'
}
export type Values<F extends Record<string, FieldDefinition>> = { [K in keyof F]: F[K] extends FieldDefinition<infer V> ? V : any }

export interface Form<F extends Record<string, FieldDefinition> = Record<string, FieldDefinition>> {
  fields: { [K in keyof F]: Field<F[K] extends FieldDefinition<infer V> ? V : any> }
  values: ReadSignal<Values<F>>
  errors: ReadSignal<Partial<Record<keyof F, string>>>
  valid: ReadSignal<boolean>
  dirty: ReadSignal<boolean>
  touched: ReadSignal<boolean>
  pending: ReadSignal<boolean>
  submitting: Signal<boolean>
  submitCount: Signal<number>
  submitError: Signal<string | null>
  /** on:submit={ form.submit } */
  submit(event?: Event): Promise<boolean>
  handleSubmit(handler?: (values: Values<F>, form: Form<F>) => unknown): (event?: Event) => Promise<boolean>
  validate(): Promise<boolean>
  reset(values?: Partial<Values<F>>): void
  setValues(values: Partial<Values<F>>): void
  setErrors(errors: Partial<Record<keyof F, string | null>>): void
  field<K extends keyof F>(name: K): Form<F>['fields'][K]
  attrs(name: keyof F): { id: string; name: string; 'aria-invalid': ReadSignal<boolean>; 'aria-describedby': string }
}

export function createForm<F extends Record<string, FieldDefinition>>(options: FormOptions<F>): Form<F>
export function useField<F extends Record<string, FieldDefinition>, K extends keyof F>(form: Form<F>, name: K): Form<F>['fields'][K]
export function validateSchema(schema: Schema, values: unknown): Promise<Record<string, string>>

export function required(message?: string): Rule
export function minLength(n: number, message?: string): Rule
export function maxLength(n: number, message?: string): Rule
export function email(message?: string): Rule
export function url(message?: string): Rule
export function pattern(re: RegExp, message?: string): Rule
export function min(n: number, message?: string): Rule
export function max(n: number, message?: string): Rule
export function matches(field: string, message?: string): Rule
export function custom<V = any>(test: (value: V, values: Record<string, any>) => boolean, message?: string): Rule<V>
export function asyncRule<V = any>(test: (value: V, values: Record<string, any>) => Promise<boolean | string>, message?: string, options?: { debounce?: number }): AsyncRule<V>

export interface FormArray<F extends Record<string, FieldDefinition>> {
  forms: Signal<Form<F>[]>
  values: ReadSignal<Values<F>[]>
  valid: ReadSignal<boolean>
  dirty: ReadSignal<boolean>
  append(values?: Partial<Values<F>>): Form<F>
  remove(index: number): void
  move(from: number, to: number): void
  validate(): Promise<boolean>
  getValues(): Values<F>[]
  reset(): void
}
export function createFormArray<F extends Record<string, FieldDefinition>>(options: { factory: () => Form<F>; initial?: number }): FormArray<F>
