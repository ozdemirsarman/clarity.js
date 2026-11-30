import { mount } from '@ozsarman/clarityjs/runtime';
import { Lab } from './Lab.clarity';
globalThis.__labGone = mount(Lab, document.getElementById('app'));      // (a test takes the lab away with it)
// ?case=reload: the page loads itself again once, a moment after it began (what a dev server does when it meets a dependency for the first time)
if (new URLSearchParams(location.search).get('case') === 'reload' && !sessionStorage.getItem('again')) { sessionStorage.setItem('again', '1'); setTimeout(() => location.reload(), 40); }      // soon: a fast GPU has the whole check done in a quarter of a second
