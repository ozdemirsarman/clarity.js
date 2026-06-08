import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
import html from 'solid-js/h';
render(() => {
  const [c, setC] = createSignal(0);
  return html('button', { onClick: () => setC(c() + 1) }, () => 'count ' + c());
}, document.getElementById('app'));
