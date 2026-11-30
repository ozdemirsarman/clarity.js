import { h, render } from 'preact';
import { useState } from 'preact/hooks';
function Counter() { const [n, set] = useState(0); return h('button', { onClick: () => set(n + 1) }, 'Count: ', n); }
render(h(Counter), document.body);
