import { createSignal } from 'solid-js';
import { render } from 'solid-js/web';
function Counter() { const [n, set] = createSignal(0); return <button onClick={() => set(n() + 1)}>Count: {n()}</button>; }
render(() => <Counter />, document.body);
