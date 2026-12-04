# eslint-plugin-clarity

[Clarity.js](https://clarity-js.com) `.clarity` files in an ESLint run.

```
npm i -D eslint-plugin-clarity
```

```js
// eslint.config.js
import clarity from 'eslint-plugin-clarity';

export default [
  ...clarity.configs.recommended,
  // … the rest of your configuration
];
```

`npx eslint .` now reports on every `.clarity` file too:

```
src/Cart.clarity
  4:16  error    'total' is a computed: it is worked out from other values and cannot be assigned  clarity/no-assign-computed
  9:31  warning  'cuont' is not declared in Cart, not imported and not a global                    clarity/no-undef
```

## How it works

ESLint cannot parse a `.clarity` file, and it does not have to: Clarity.js has a linter of its
own, which reads the file with the compiler's parser. The plugin's processor hands each
`.clarity` file to that linter and gives ESLint the findings. `npx clarity lint`, the editor and
ESLint therefore always agree.

In a TypeScript project (a `tsconfig.json`, and `typescript` installed; Clarity.js 1.4 or later)
a component is read as TypeScript, as the compiler reads it. The types themselves are checked by
`clarity check`, not by ESLint.

## Rules

The rules are the linter's (`clarity/no-undef`, `clarity/no-assign-computed`,
`clarity/unknown-event-modifier`, `clarity/missing-cleanup`, …; the full list with what each looks
for is in the [docs](https://clarity-js.com/docs/editor)). Their levels are set where the linter
reads them, not in the ESLint configuration: `.clarity-lint.json` in the project (or
`.clarityrc.json`, or `"clarity": { "lint": { "rules": … } }` in package.json), looked for from the
file's folder upward.

```json
{ "rules": { "no-unused-state": "off", "img-alt": "error" } }
```

ESLint's `--fix` leaves `.clarity` files alone; `npx clarity lint --fix` applies the repairs that
cannot change what the program does.

Needs ESLint 9 or later (flat configuration) and an `eslint.config.js` that is an ES module.

MIT. Source: <https://github.com/ozdemirsarman/clarity.js/tree/master/packages/eslint-plugin-clarity>
