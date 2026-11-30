// Alpine reads its components from the page's markup:
//   <button x-data="{ n: 0 }" @click="n++">Count: <span x-text="n"></span></button>
// so what it ships for a counter is itself.
import Alpine from 'alpinejs';
Alpine.start();
