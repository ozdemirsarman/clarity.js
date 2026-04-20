/**
 * Clarity.js Demo — Entry Point
 *
 * Run with:   clarity dev examples/demo
 * Opens at:   http://localhost:3000
 */

import { mount }  from '/clarity-runtime.js';
import { App }    from './App.clarity';

const container = document.getElementById('app');

if (!container) {
  console.error('[Demo] Could not find #app element in HTML');
} else {
  mount(App, container);
  console.log('[Clarity Demo] 🚀 App mounted — navigate with the tabs above.');
}
