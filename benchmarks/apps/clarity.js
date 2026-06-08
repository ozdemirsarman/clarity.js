import { signal, effect, h, mount } from '@ozsarman/clarityjs/runtime';
function Counter() {
  const count = signal(0);
  const txt = document.createTextNode('');
  effect(() => { txt.data = 'count ' + count.get(); });
  return h('button', { onclick: () => count.set(count.get() + 1) }, [txt]);
}
mount(Counter, document.getElementById('app'));
