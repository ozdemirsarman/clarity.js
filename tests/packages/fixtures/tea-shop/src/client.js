import { hydrateRoot } from '@ozsarman/clarityjs/hydrate'
import Shop from './Shop.clarity'
import About from './About.clarity'
const app = document.getElementById('app')
hydrateRoot(app, location.pathname === '/about' ? About : Shop)
