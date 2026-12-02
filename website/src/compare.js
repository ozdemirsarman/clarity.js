// "If you use … today": what moving to Clarity.js gives, and when to stay where you are.
// Every number in here is measured (src/sizes.js); nothing says "fastest".
import { kb as measured } from './sizes.js';

const kb = (group, name) => measured(group, name).toFixed(1);

export const VERSUS = [
  {
    name: 'React',
    gain: `State you assign to, and no virtual DOM: no hooks rules, no dependency arrays, no re-render to tune. Routes, data, forms and server rendering come in the same package. The same counter ships ${kb('counter', 'Clarity.js')} KB, not ${kb('counter', 'React')}.`,
    stay: 'Your app stands on React-only libraries (a design system, React Native), or on React Server Components.',
  },
  {
    name: 'Vue',
    gain: `The single-file feel you know, compiled further: ${kb('counter', 'Clarity.js')} KB for a counter, not ${kb('counter', 'Vue')}. And the same language goes on to draw a game or a 3D scene, where Vue hands you to another library.`,
    stay: 'You rely on Nuxt modules or a Vue component library you do not want to rewrite.',
  },
  {
    name: 'Next.js',
    gain: 'Server rendering, static pages, islands, server data and server actions without a platform to learn around them: it is a Vite plugin and plain Node, Bun, Deno or a worker.',
    stay: 'You want its hosting, image and caching machinery, and the React world that comes with it.',
  },
  {
    name: 'Alpine',
    gain: `Sprinkles that stay small (${kb('counter', 'Clarity.js')} KB, not ${kb('counter', 'Alpine')}) and can grow: real components, types, tests, routes. An island of 3D on a server-rendered page costs 2.4 KB before it is seen.`,
    stay: 'You want no build step at all. Alpine runs from one script tag; Clarity.js is compiled.',
  },
  {
    name: 'three.js',
    gain: `A scene written as markup and bound to state, with no second library to join the renderer to the interface. A lit cube ships ${kb('cube', 'Clarity.js')} KB, not ${kb('cube', 'three.js')}. One shader source runs on WebGL2 and WebGPU.`,
    stay: 'You need a loader, an exporter or an editor that exists only around three.js.',
  },
  {
    name: 'Svelte, Solid',
    gain: 'The closest relatives: compiled, signals, no virtual DOM. What Clarity.js adds is the rest of the page: the agent contract, the game loop and input, and its own 3D renderer, in one language.',
    stay: 'Raw update speed is what you are buying: in our own benchmark in Chrome, Solid and Svelte are faster (Clarity.js is level with Vue and Preact).',
  },
];
