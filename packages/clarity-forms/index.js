/**
 * @clarity-js/forms — forms on signals.
 *
 * Every field is a signal you can bind (`bind:value={ form.fields.email.value }`), with its error, whether it
 * was touched or changed, and whether an async rule is still running. The form adds up its fields: values,
 * errors, valid, dirty, and the state of a submit. Rules are plain functions; a schema can be given instead —
 * any Standard Schema (Zod 3.24+, Valibot, ArkType), or Zod and Yup by their own methods.
 *
 *   import { createForm, required, email, minLength } from '@clarity-js/forms'
 *
 *   const form = createForm({
 *     fields: {
 *       email:    { initial: '', rules: [required(), email()] },
 *       password: { initial: '', rules: [required(), minLength(8)] },
 *     },
 *     onSubmit: async (values) => { await login(values) },
 *   })
 *
 *   <form on:submit={ form.submit }>
 *     <input bind:value={ form.fields.email.value } on:blur={ form.fields.email.touch() } />
 *     <when test={ form.fields.email.shownError.get() }><p>{ form.fields.email.shownError.get() }</p></when>
 *     <button disabled={ form.submitting.get() }>Sign in</button>
 *   </form>
 */

import { signal, computed, effect, batch, untrack } from '@ozsarman/clarityjs/runtime';

// ─── Rules ────────────────────────────────────────────────────────────────────
// A rule takes (value, values) and returns an error message, or null when the value is fine.

const empty = (v) => v == null || (typeof v === 'string' && v.trim() === '') || (Array.isArray(v) && v.length === 0);

export const required = (message = 'This field is required') =>
  (v) => (empty(v) || v === false ? message : null);

export const minLength = (n, message) =>
  (v) => (!empty(v) && String(v).length < n ? (message ?? `At least ${n} characters`) : null);

export const maxLength = (n, message) =>
  (v) => (!empty(v) && String(v).length > n ? (message ?? `At most ${n} characters`) : null);

export const email = (message = 'Enter a valid email address') =>
  (v) => (!empty(v) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v)) ? message : null);

export const url = (message = 'Enter a valid web address') =>
  (v) => {
    if (empty(v)) return null;
    try { const u = new URL(String(v)); return u.protocol === 'http:' || u.protocol === 'https:' ? null : message; }
    catch { return message; }
  };

export const pattern = (re, message = 'This does not match the expected format') =>
  (v) => (!empty(v) && !re.test(String(v)) ? message : null);

export const min = (n, message) =>
  (v) => (!empty(v) && Number(v) < n ? (message ?? `At least ${n}`) : null);

export const max = (n, message) =>
  (v) => (!empty(v) && Number(v) > n ? (message ?? `At most ${n}`) : null);

/** The value must equal another field's (a password confirmed, an email typed twice). */
export const matches = (field, message = 'The two values do not match') =>
  (v, values) => (v !== values?.[field] ? message : null);

/** A rule from a test: `custom(v => v % 2 === 0, 'Even numbers only')`. */
export const custom = (test, message = 'This value is not allowed') =>
  (v, values) => (test(v, values) ? null : message);

/**
 * A rule that has to ask someone (is this user name free?). `test` returns true when the value is fine, or an
 * error message. It runs after the plain rules pass, `debounce` ms after the last change; an answer that comes
 * back after the value changed again is thrown away.
 */
export const asyncRule = (test, message = 'This value is not allowed', { debounce = 250 } = {}) =>
  Object.assign((v, values) => test(v, values), { async: true, message, debounce });

/** @deprecated the 0.x name of asyncRule */
export const asyncValidator = (fn, message) => asyncRule(fn, message);

// ─── Schemas ──────────────────────────────────────────────────────────────────

function pathOf(issue) {
  const p = issue?.path;
  if (!p) return null;
  const parts = Array.isArray(p) ? p.map((s) => (typeof s === 'object' && s !== null ? s.key : s)) : String(p).split('.');
  return parts.length ? String(parts[0]) : null;
}

/** Runs a schema over the values and returns { field: message } for the first problem of each field. */
export async function validateSchema(schema, values) {
  const errors = {};
  const note = (issues) => {
    for (const issue of issues ?? []) {
      const name = pathOf(issue);
      if (name != null && !(name in errors)) errors[name] = issue.message;
    }
  };
  if (schema?.['~standard']?.validate) {                        // Standard Schema v1
    const result = await schema['~standard'].validate(values);
    if (result.issues) note(result.issues);
    return errors;
  }
  if (typeof schema?.safeParseAsync === 'function') {           // Zod
    const result = await schema.safeParseAsync(values);
    if (!result.success) note(result.error?.issues ?? result.error?.errors);
    return errors;
  }
  if (typeof schema?.validate === 'function') {                 // Yup
    try { await schema.validate(values, { abortEarly: false }); }
    catch (err) { note(err?.inner?.length ? err.inner : [err]); }
    return errors;
  }
  throw new TypeError('[forms] schema: expected a Standard Schema, a Zod schema or a Yup schema');
}

// ─── Fields ───────────────────────────────────────────────────────────────────

class Field {
  constructor(name, def, form) {
    this.name = name;
    this.label = def.label ?? name;
    this._form = form;
    this._rules = def.rules ?? [];
    this._initial = def.initial ?? '';
    this._run = 0;
    this._timer = null;

    this.value = signal(this._initial);
    this.error = signal(null);
    this.touched = signal(false);
    this.pending = signal(false);
    this.dirty = computed(() => !same(this.value.get(), this._initial));
    /** The error to show: once the field was touched or the form was submitted. */
    this.shownError = computed(() => ((this.touched.get() || form.submitCount.get() > 0) ? this.error.get() : null));
    /** For aria-invalid. */
    this.invalid = computed(() => this.shownError.get() !== null);
  }

  /** Mark it touched (on blur) and check it. */
  touch() {
    this.touched.set(true);
    if (this._form._mode !== 'submit') this.validate();
  }

  /** Back to its first value (or a new one), untouched and without error. */
  reset(initial) {
    if (initial !== undefined) this._initial = initial;
    clearTimeout(this._timer);
    this._run++;
    batch(() => {
      this.value.set(this._initial);
      this.touched.set(false);
      this.pending.set(false);
      this.error.set(this._syncError(this._initial));
    });
  }

  /** Set an error from outside (a server's answer); cleared by the next check. */
  setError(message) { this.error.set(message ?? null); }

  _syncError(value) {
    const values = untrack(() => this._form.values.get());
    for (const rule of this._rules) {
      if (rule.async) continue;
      const out = rule(value, values);
      if (out) return out;
    }
    return null;
  }

  /** Check every rule now; resolves to the error, or null. */
  async validate({ immediate = true } = {}) {
    const value = this.value.peek();
    const run = ++this._run;
    clearTimeout(this._timer);
    const syncError = this._syncError(value);
    const asyncRules = this._rules.filter((r) => r.async);
    if (syncError || !asyncRules.length) {
      batch(() => { this.error.set(syncError); this.pending.set(false); });
      return syncError;
    }
    this.pending.set(true);
    if (!immediate) {
      const wait = Math.max(...asyncRules.map((r) => r.debounce ?? 0));
      if (wait > 0) await new Promise((done) => { this._timer = setTimeout(done, wait); });
      if (run !== this._run) return this.error.peek();
    }
    const values = untrack(() => this._form.values.get());
    let found = null;
    for (const rule of asyncRules) {
      let out;
      try { out = await rule(value, values); } catch { out = false; }
      if (run !== this._run) return this.error.peek();     // the value changed meanwhile
      if (out !== true && out != null) { found = typeof out === 'string' ? out : rule.message; break; }
    }
    batch(() => { this.error.set(found); this.pending.set(false); });
    return found;
  }
}

function same(a, b) {
  if (Object.is(a, b)) return true;
  if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((x, i) => Object.is(x, b[i]));
  return false;
}

// ─── Forms ────────────────────────────────────────────────────────────────────

/**
 * @param {object} opts
 * @param {Record<string, {initial?: any, rules?: Function[], label?: string}>} opts.fields
 * @param {object} [opts.schema] a Standard Schema, Zod or Yup schema, checked with the rules
 * @param {(values: object, form: object) => any} [opts.onSubmit]
 * @param {'blur'|'input'|'submit'} [opts.validateOn='blur'] when a field is first checked; once it has shown an
 *   error it is checked on every change until it is right
 */
export function createForm({ fields = {}, schema = null, onSubmit = null, validateOn = 'blur', options } = {}) {
  if (options && options.validateOnChange === false) validateOn = options.validateOnBlur === false ? 'submit' : 'blur';
  const form = {
    _mode: validateOn,
    _schema: schema,
    fields: {},
    submitting: signal(false),
    submitCount: signal(0),
    submitError: signal(null),
  };
  for (const [name, def] of Object.entries(fields)) form.fields[name] = new Field(name, def, form);
  const list = Object.values(form.fields);

  form.values = computed(() => Object.fromEntries(list.map((f) => [f.name, f.value.get()])));
  form.errors = computed(() => Object.fromEntries(list.filter((f) => f.error.get()).map((f) => [f.name, f.error.get()])));
  form.valid = computed(() => list.every((f) => f.error.get() === null && !f.pending.get()));
  form.dirty = computed(() => list.some((f) => f.dirty.get()));
  form.touched = computed(() => list.some((f) => f.touched.get()));
  form.pending = computed(() => list.some((f) => f.pending.get()));

  // Each field: checked silently at first (so `valid` is true only when it is), then as `validateOn` says.
  for (const field of list) {
    field.error.set(field._syncError(field.value.peek()));
    let first = true;
    effect(() => {
      field.value.get();
      if (first) { first = false; return; }
      untrack(() => {
        const shown = field.shownError.peek() !== null || field.error.peek() !== null && field.touched.peek();
        if (form._mode === 'input' || shown || (form._mode === 'blur' && field.touched.peek())) field.validate({ immediate: false });
        else field.error.set(field._syncError(field.value.peek()));
      });
    });
  }

  /** Check every field (and the schema); resolves to true when the form is valid. */
  form.validate = async () => {
    await Promise.all(list.map((f) => f.validate()));
    if (schema) {
      const errors = await validateSchema(schema, form.values.peek());
      batch(() => { for (const f of list) if (errors[f.name] && !f.error.peek()) f.error.set(errors[f.name]); });
    }
    return form.valid.peek();
  };

  /** A submit handler; `on:submit={ form.submit }`. Checks everything, then calls onSubmit with the values. */
  form.handleSubmit = (handler = onSubmit) => async (event) => {
    event?.preventDefault?.();
    batch(() => { for (const f of list) f.touched.set(true); form.submitCount.update((n) => n + 1); });
    if (!(await form.validate()) || !handler) return false;
    batch(() => { form.submitting.set(true); form.submitError.set(null); });
    try {
      const result = await handler(form.values.peek(), form);
      if (result && typeof result === 'object' && result.errors && typeof result.errors === 'object') {
        form.setErrors(result.errors);                         // a server action's answer
        return false;
      }
      return true;
    } catch (err) {
      form.submitError.set(err?.message ?? String(err));
      return false;
    } finally {
      form.submitting.set(false);
    }
  };
  form.submit = form.handleSubmit();

  /** Back to the first values (or new ones). */
  form.reset = (values = {}) => batch(() => {
    for (const f of list) f.reset(values[f.name]);
    form.submitCount.set(0);
    form.submitError.set(null);
    form.submitting.set(false);
  });

  form.setValues = (values = {}) => batch(() => {
    for (const [name, value] of Object.entries(values)) form.fields[name]?.value.set(value);
  });

  /** Errors from outside, e.g. a server: { email: 'This address is taken' }. They show at once. */
  form.setErrors = (errors = {}) => batch(() => {
    for (const [name, message] of Object.entries(errors)) {
      const f = form.fields[name];
      if (!f) continue;
      f.touched.set(true);
      f.error.set(message ?? null);
    }
  });

  form.field = (name) => {
    const f = form.fields[name];
    if (!f) throw new Error(`[forms] no field "${name}"`);
    return f;
  };

  /** Attributes for an input, to spread: `<input {...form.attrs('email')} />` (id, name, aria-*). */
  form.attrs = (name) => {
    const f = form.field(name);
    return { id: name, name, 'aria-invalid': f.invalid, 'aria-describedby': name + '-error' };
  };

  // 0.x names, kept working
  form.isValid = form.valid;
  form.isDirty = form.dirty;
  form.isTouched = form.touched;
  form.isSubmitting = form.submitting;
  for (const f of list) { f.isTouched = f.touched; f.isDirty = f.dirty; }
  return form;
}

/** @deprecated the 0.x name of createForm */
export const useForm = createForm;

/** A field of a form, for a child component. */
export function useField(form, name) { return form.field(name); }

// ─── Lists of forms ───────────────────────────────────────────────────────────

/**
 * A list of sub-forms (rows of an invoice, addresses):
 *   const rows = createFormArray({ factory: () => createForm({ fields: { item: { initial: '' } } }), initial: 1 })
 *   rows.append(); rows.remove(0); rows.forms.get()
 */
export function createFormArray({ factory, initial = 0 } = {}) {
  if (typeof factory !== 'function') throw new TypeError('[forms] createFormArray needs a factory');
  const forms = signal(Array.from({ length: initial }, () => factory()));
  return {
    forms,
    append(values = {}) { const f = factory(); f.setValues(values); forms.update((a) => [...a, f]); return f; },
    remove(index) { forms.update((a) => a.filter((_, i) => i !== index)); },
    move(from, to) { forms.update((a) => { const c = [...a]; const [x] = c.splice(from, 1); c.splice(to, 0, x); return c; }); },
    async validate() { return (await Promise.all(forms.peek().map((f) => f.validate()))).every(Boolean); },
    values: computed(() => forms.get().map((f) => f.values.get())),
    getValues() { return forms.peek().map((f) => f.values.peek()); },
    reset() { for (const f of forms.peek()) f.reset(); },
    valid: computed(() => forms.get().every((f) => f.valid.get())),
    dirty: computed(() => forms.get().some((f) => f.dirty.get())),
    get isValid() { return this.valid; },
    get isDirty() { return this.dirty; },
  };
}
