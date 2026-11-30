import { createElement as h, useState } from 'react';
import { createRoot } from 'react-dom/client';
function Counter() { const [n, set] = useState(0); return h('button', { onClick: () => set(n + 1) }, 'Count: ', n); }
createRoot(document.body).render(h(Counter));
