/**
 * @clarity-js/forms — Reactive Form Management
 *
 * Signal-based form state with validation, dirty/touched tracking,
 * and optional Zod / Yup schema integration.
 *
 * ── Quick start ──────────────────────────────────────────────────────────────
 *
 *   import { createForm } from '@clarity-js/forms';
 *
 *   component LoginForm() {
 *     const form = createForm({
 *       fields: {
 *         email:    { initial: '', rules: [required(), email()] },
 *         password: { initial: '', rules: [required(), minLength(8)] },
 *       },
 *       onSubmit: async (values) => {
 *         await api.login(values);
 *       },
 *     });
 *
 *     render {
 *       <form on:submit={ form.handleSubmit() }>
 *         <input bind:value={ form.fields.email.value }
 *                on:blur={ form.fields.email.touch() } />
 *         <when cond={ form.fields.email.error }>
 *           <p class="error">{ form.fields.email.error }</p>
 *         </when>
 *
 *         <button type="submit" disabled={ !form.isValid || form.isSubmitting }>
 *           Login
 *         </button>
 *       </form>
 *     }
 *   }
 *
 * ── Zod schema ───────────────────────────────────────────────────────────────
 *
 *   import { z } from 'zod';
 *
 *   const form = createForm({
 *     schema: z.object({
 *       email:    z.string().email(),
 *       password: z.string().min(8),
 *     }),
 *     fields: {
 *       email:    { initial: '' },
 *       password: { initial: '' },
 *     },
 *     onSubmit: (values) => { ... },
 *   });
 *
 * Author: Claude (Anthropic) + Özdemir Sarman
 */

import { signal, computed, effect, batch } from '@ozsarman/clarityjs/runtime';

// ─── createForm ───────────────────────────────────────────────────────────────

/**
 * Create a reactive form controller.
 *
 * @param {object} opts
 * @param {object} opts.fields       – field definitions: { name: { initial, rules, label } }
 * @param {object} [opts.schema]     – Zod/Yup schema (auto-infers validation from it)
 * @param {Function} [opts.onSubmit] – async submit handler: (values) => Promise
 * @param {object} [opts.options]    – { validateOnChange: bool, validateOnBlur: bool, revalidateOnChange: bool }
 *
 * @returns {FormController}
 */
export function createForm(opts = {}) {
  return new FormController(opts);
}

// ─── Built-in validation rules ────────────────────────────────────────────────

export const required = (msg = 'This field is required') =>
  (v) => (v == null || String(v).trim() === '') ? msg : null;

export const minLength = (n, msg) =>
  (v) => String(v ?? '').length < n ? (msg ?? `Minimum ${n} characters`) : null;

export const maxLength = (n, msg) =>
  (v) => String(v ?? '').length > n ? (msg ?? `Maximum ${n} characters`) : null;

export const email = (msg = 'Invalid email address') =>
  (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(v ?? '')) ? null : msg;

export const pattern = (re, msg = 'Invalid format') =>
  (v) => re.test(String(v ?? '')) ? null : msg;

export const min = (n, msg) =>
  (v) => Number(v) < n ? (msg ?? `Minimum value is ${n}`) : null;

export const max = (n, msg) =>
  (v) => Number(v) > n ? (msg ?? `Maximum value is ${n}`) : null;

export const custom = (fn, msg = 'Invalid value') =>
  (v) => fn(v) ? null : msg;

export const asyncValidator = (fn, msg = 'Validation failed') =>
  Object.assign(fn, { _async: true, _msg: msg });

// ─── FormController ───────────────────────────────────────────────────────────

class FormController {
  constructor({
    fields = {},
    schema  = null,
    onSubmit = null,
    options = {},
  }) {
    const {
      validateOnChange   = true,
      validateOnBlur     = true,
      revalidateOnChange = true,
    } = options;

    this._onSubmit          = onSubmit;
    this._schema            = schema;
    this._validateOnChange  = validateOnChange;
    this._validateOnBlur    = validateOnBlur;
    this._revalidateOnChange = revalidateOnChange;

    // Build field controllers
    this.fields = {};
    for (const [name, def] of Object.entries(fields)) {
      this.fields[name] = new FieldController(name, def, this);
    }

    // ── Form-level signals ────────────────────────────────────────────────────
    this.isSubmitting  = signal(false);
    this.submitCount   = signal(0);
    this.submitError   = signal(null);

    // Computed form-level state
    this.isValid = computed(() =>
      Object.values(this.fields).every(f => f.error.get() === null && !f._pendingValidation.get())
    );

    this.isDirty = computed(() =>
      Object.values(this.fields).some(f => f.isDirty.get())
    );

    this.isTouched = computed(() =>
      Object.values(this.fields).some(f => f.isTouched.get())
    );

    this.errors = computed(() => {
      const result = {};
      for (const [name, field] of Object.entries(this.fields)) {
        const err = field.error.get();
        if (err) result[name] = err;
      }
      return result;
    });

    this.values = computed(() => {
      const result = {};
      for (const [name, field] of Object.entries(this.fields)) {
        result[name] = field.value.get();
      }
      return result;
    });
  }

  // ── handleSubmit ────────────────────────────────────────────────────────────

  /**
   * Returns an event handler for form's on:submit.
   * Validates all fields, then calls onSubmit if valid.
   *
   * Usage: <form on:submit={ form.handleSubmit() }>
   * Or:    <form on:submit={ form.handleSubmit(customFn) }>
   */
  handleSubmit(overrideFn) {
    return async (e) => {
      if (e?.preventDefault) e.preventDefault();

      // Touch all fields so errors become visible
      for (const field of Object.values(this.fields)) {
        field.touch();
      }

      // Run all validations
      await this.validate();

      this.submitCount.update(n => n + 1);

      if (!this.isValid.get()) return;

      const submitFn = overrideFn ?? this._onSubmit;
      if (!submitFn) return;

      batch(() => {
        this.isSubmitting.set(true);
        this.submitError.set(null);
      });

      try {
        await submitFn(this.values.get());
      } catch (err) {
        this.submitError.set(err?.message ?? String(err));
      } finally {
        this.isSubmitting.set(false);
      }
    };
  }

  // ── validate ────────────────────────────────────────────────────────────────

  /** Run validation on all fields. Returns true if form is valid. */
  async validate() {
    if (this._schema) {
      await this._validateWithSchema();
    } else {
      await Promise.all(Object.values(this.fields).map(f => f._runValidation()));
    }
    return this.isValid.get();
  }

  async _validateWithSchema() {
    const values = this.values.get();

    try {
      // Zod: schema.parseAsync(values)
      if (typeof this._schema.parseAsync === 'function') {
        await this._schema.parseAsync(values);
        // Clear all errors
        for (const field of Object.values(this.fields)) field.error.set(null);
      }
      // Yup: schema.validate(values, { abortEarly: false })
      else if (typeof this._schema.validate === 'function') {
        await this._schema.validate(values, { abortEarly: false });
        for (const field of Object.values(this.fields)) field.error.set(null);
      }
    } catch (err) {
      // Zod errors: err.errors is ZodIssue[]
      if (Array.isArray(err.errors)) {
        // Zod ZodError
        const fieldErrors = {};
        for (const issue of err.errors) {
          const path = issue.path?.[0];
          if (path && !fieldErrors[path]) fieldErrors[path] = issue.message;
        }
        // Yup ValidationError (has .inner[])
        if (err.inner?.length) {
          for (const e of err.inner) {
            const path = e.path;
            if (path && !fieldErrors[path]) fieldErrors[path] = e.message;
          }
        }
        for (const [name, field] of Object.entries(this.fields)) {
          field.error.set(fieldErrors[name] ?? null);
        }
      }
    }
  }

  // ── reset ───────────────────────────────────────────────────────────────────

  /** Reset all fields to their initial values */
  reset(newValues = {}) {
    batch(() => {
      for (const [name, field] of Object.entries(this.fields)) {
        field._reset(newValues[name]);
      }
      this.submitCount.set(0);
      this.submitError.set(null);
      this.isSubmitting.set(false);
    });
  }

  /** Programmatically set field values */
  setValues(values = {}) {
    batch(() => {
      for (const [name, value] of Object.entries(values)) {
        if (this.fields[name]) this.fields[name].value.set(value);
      }
    });
  }

  /** Programmatically set field errors */
  setErrors(errors = {}) {
    batch(() => {
      for (const [name, msg] of Object.entries(errors)) {
        if (this.fields[name]) this.fields[name].error.set(msg);
      }
    });
  }

  // ── getFieldProps ───────────────────────────────────────────────────────────

  /**
   * Get spread-able HTML input props for a field.
   *
   *   <input {...form.getFieldProps('email')} />
   *
   * Returns { value, onInput, onBlur, id, name, 'aria-invalid', 'aria-describedby' }
   */
  getFieldProps(name) {
    const field = this.fields[name];
    if (!field) return {};
    return {
      value:              field.value,         // signal
      id:                 name,
      name:               name,
      'aria-invalid':     computed(() => field.error.get() !== null),
      'aria-describedby': `${name}-error`,
      onInput:            (e) => { field.value.set(e.target.value); },
      onBlur:             () => field.touch(),
    };
  }
}

// ─── FieldController ──────────────────────────────────────────────────────────

class FieldController {
  constructor(name, def, form) {
    this._name          = name;
    this._form          = form;
    this._rules         = def.rules ?? [];
    this._initial       = def.initial ?? '';
    this._label         = def.label ?? name;

    this.value          = signal(this._initial);
    this.error          = signal(null);
    this.isTouched      = signal(false);
    this.isDirty        = computed(() => this.value.get() !== this._initial);
    this._pendingValidation = signal(false);

    // Set up reactive validation
    if (form._validateOnChange) {
      effect(() => {
        const v = this.value.get();
        // Only validate if touched OR on revalidate
        if (this.isTouched.get() || form._revalidateOnChange) {
          this._runValidation(v);
        }
      });
    }
  }

  /** Mark the field as touched (e.g. on blur) and trigger validation */
  touch() {
    this.isTouched.set(true);
    if (this._form._validateOnBlur) {
      this._runValidation();
    }
  }

  /** Reset to initial value */
  _reset(newInitial) {
    const init = newInitial !== undefined ? newInitial : this._initial;
    batch(() => {
      this.value.set(init);
      this.error.set(null);
      this.isTouched.set(false);
    });
  }

  /** Run all rules against the current value. Returns error message or null. */
  async _runValidation(v) {
    const value = v !== undefined ? v : this.value.get();
    this._pendingValidation.set(false);

    for (const rule of this._rules) {
      if (rule._async) {
        // Async validator function
        this._pendingValidation.set(true);
        try {
          const result = await rule(value);
          if (result != null && result !== true) {
            this.error.set(typeof result === 'string' ? result : rule._msg);
            this._pendingValidation.set(false);
            return this.error.get();
          }
        } catch {
          this.error.set(rule._msg);
          this._pendingValidation.set(false);
          return this.error.get();
        }
        this._pendingValidation.set(false);
      } else {
        // Sync validator
        const result = rule(value);
        if (result != null) {
          this.error.set(result);
          return result;
        }
      }
    }

    this.error.set(null);
    return null;
  }
}

// ─── useForm ──────────────────────────────────────────────────────────────────

/**
 * Alias for createForm — idiomatic React Hooks-like name.
 * @type {typeof createForm}
 */
export const useForm = createForm;

// ─── useField ─────────────────────────────────────────────────────────────────

/**
 * Get a single field controller from a form (for use in sub-components).
 *
 * @param {FormController} form
 * @param {string} name
 * @returns {FieldController}
 */
export function useField(form, name) {
  const field = form.fields[name];
  if (!field) throw new Error(`[clarity/forms] Field "${name}" not found in form`);
  return field;
}

// ─── FormArray ────────────────────────────────────────────────────────────────

/**
 * Manage a dynamic list of sub-forms (e.g. repeating address rows).
 *
 *   const addressList = createFormArray({
 *     factory: () => createForm({ fields: { street: { initial: '' }, city: { initial: '' } } }),
 *   });
 *
 *   addressList.append();       // add empty row
 *   addressList.remove(0);      // remove row at index 0
 *   addressList.forms.get();    // reactive array of FormControllers
 */
export function createFormArray({ factory, initial = 0 } = {}) {
  const forms = signal([]);

  // Populate initial rows
  for (let i = 0; i < initial; i++) {
    forms.update(arr => [...arr, factory()]);
  }

  return {
    forms,

    append(initialValues = {}) {
      const f = factory();
      if (Object.keys(initialValues).length) f.setValues(initialValues);
      forms.update(arr => [...arr, f]);
      return f;
    },

    remove(index) {
      forms.update(arr => arr.filter((_, i) => i !== index));
    },

    move(from, to) {
      forms.update(arr => {
        const copy = [...arr];
        const [item] = copy.splice(from, 1);
        copy.splice(to, 0, item);
        return copy;
      });
    },

    async validate() {
      const results = await Promise.all(forms.get().map(f => f.validate()));
      return results.every(Boolean);
    },

    getValues() {
      return forms.get().map(f => f.values.get());
    },

    reset() {
      forms.get().forEach(f => f.reset());
    },

    isValid: computed(() => forms.get().every(f => f.isValid.get())),
    isDirty: computed(() => forms.get().some(f => f.isDirty.get())),
  };
}
