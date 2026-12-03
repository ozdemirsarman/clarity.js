import { createHandler } from '@clarity-js/ssr'
import Shop from './Shop.clarity'
import About from './About.clarity'
export const routes = [{ pattern: '/', component: Shop }, { pattern: '/about', component: About }]
export const ppr = true
export default createHandler({ routes, document: { title: 'Tea' } })
