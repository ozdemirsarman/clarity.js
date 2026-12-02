# @clarity-js/forms

Forms on signals for [Clarity.js](https://clarity-js.com). Each field is a signal you bind to an input, with
its error, whether it was touched or changed, and whether an async rule is still checking. The form adds them
up: values, errors, valid, dirty, and the state of a submit. No dependencies.

```sh
npm install @clarity-js/forms
```

```clarity
import { createForm, required, email, minLength } from '@clarity-js/forms'

component SignIn() {
  const form = createForm({
    fields: {
      email:    { initial: '', rules: [required(), email()] },
      password: { initial: '', rules: [required(), minLength(8)] },
    },
    onSubmit: (values) => signIn(values),
  })
  const mail = form.fields.email
  render {
    <form on:submit={ form.submit }>
      <label for="email">Email</label>
      <input id="email" type="email" bind:value={ mail.value } on:blur={ mail.touch() } aria-invalid={ mail.invalid.get() } />
      <when test={ mail.shownError.get() }><p id="email-error">{ mail.shownError.get() }</p></when>
      <button disabled={ form.submitting.get() }>Sign in</button>
    </form>
  }
}
```

- **Errors show when they should.** A field is checked from the start, so `form.valid` is always true to
  the values, but its `shownError` stays empty until the field was touched or the form submitted. After a
  field has shown an error it is checked on every change, so the message goes away as soon as it is right.
  `validateOn: 'input' | 'blur' | 'submit'` sets when a field is first checked.
- **Rules are functions** of the value and the other values: `required`, `minLength`, `maxLength`, `email`,
  `url`, `pattern`, `min`, `max`, `matches('password')`, `custom(test, message)`.
- **Async rules without races.** `asyncRule(test, message, { debounce })` runs after the plain rules pass;
  an answer that comes back after the value changed again is thrown away. `field.pending` says it is running.
- **Schemas.** `schema:` takes any [Standard Schema](https://standardschema.dev) (Zod 3.24+, Valibot, ArkType),
  or a Zod or Yup schema by their own methods. `validateSchema(schema, values)` on its own gives
  `{ field: message }`.
- **Server answers.** If `onSubmit` returns `{ errors: { field: message } }` (a server action's answer), the
  messages land on the fields at once. `form.setErrors()` does the same by hand.
- **Lists of forms:** `createFormArray({ factory, initial })` with `append`, `remove`, `move`, `values`, `valid`.

Docs: <https://clarity-js.com/docs/packages#forms>. MIT.
