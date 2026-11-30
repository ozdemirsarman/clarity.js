import { createApp, ref, h } from 'vue';
createApp({ setup() { const n = ref(0); return () => h('button', { onClick: () => n.value++ }, 'Count: ' + n.value); } }).mount(document.body);
