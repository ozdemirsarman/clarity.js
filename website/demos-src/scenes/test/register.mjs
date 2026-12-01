// node --import ./website/demos-src/scenes/test/register.mjs --test website/demos-src/scenes/src/*/rules.test.js
import { register } from 'node:module'
register('./hooks.mjs', import.meta.url)
