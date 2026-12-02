// node --import ./tests/packages/register.mjs --test tests/packages/*.test.js
import { register } from 'node:module'
register('./hooks.mjs', import.meta.url)
