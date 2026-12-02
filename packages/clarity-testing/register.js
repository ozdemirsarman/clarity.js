// node --import @clarity-js/testing/register --test
// Lets Node import .clarity files (each is compiled by Clarity's own compiler as it is loaded), and gives the
// tests a document (jsdom) with cleanup after each test — everything `node --test` needs.
import { register } from 'node:module'
register('./loader.js', import.meta.url)
await import('./setup.js')
