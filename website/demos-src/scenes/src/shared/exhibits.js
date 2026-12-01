// Where the scenes' own files are served from (website/public/demos/scenes/ on the site).
export const BASE = (import.meta.env && import.meta.env.BASE_URL) || '/'

// `id` is the page on the site (/demos/<id>.html); `visual` is what the styles and the code call the scene.
export const exhibits = [
  {
    id: 'LastFerry', slug: 'last-ferry', name: 'The Last Ferry', first: 'The Last', last: 'Ferry', index: '01',
    place: 'Karaköy, Istanbul', coordinates: '41°01′ N   28°58′ E', type: 'Harbour simulation',
    copy: 'The sun is setting over Karaköy. Bring the last passengers alongside the pier yourself.',
    start: 'Take the helm', visual: 'vapur', plate: 'Bosphorus',
    notes: [
      ['The sea', 'A GLSL wave field reads where the hull is and how fast it moves, and works out the wake on the water and the light it breaks.'],
      ['The air', 'Volumetric fog, GPU particles from the funnel and HDR bloom meet around the pier lamps at sunset.'],
      ['The crossing', 'A fixed-step Clarity simulation works out the wind, the rudder, the engine and the berthing together. The autopilot uses the player\'s own controls, through the component\'s ai: contract.'],
    ],
  },
  {
    id: 'GlassFurnace', slug: 'glass-furnace', name: 'Glass Furnace', first: 'Glass', last: 'Furnace', index: '02',
    place: 'A glass workshop', coordinates: 'FIRE  /  GLASS', type: 'Material workshop',
    copy: 'Turn the molten glass and widen it with your breath. Give your own tulip tea glass its shape.',
    start: 'Light the furnace', visual: 'cam', plate: 'Workshop',
    notes: [
      ['The glass', 'A profile of nine rings changes the inner and outer walls of the 3D glass with every move you make. Light goes through a live refraction pass.'],
      ['The furnace', 'A 3D density field that holds heat paints the inside of the fire. Sparks move on the GPU. The area lights get reflections of their own on the glass.'],
      ['The bench', 'Heat, turning, tongs and breath work together in a Clarity simulation. The shapes of your last three glasses are kept on the shelf in this browser.'],
    ],
  },
  {
    id: 'OrbitalMail', slug: 'orbital-mail', name: 'Orbital Mail', first: 'Orbital', last: 'Mail', index: '03',
    place: 'The mail station', coordinates: 'DEEP  /  SPACE', type: 'Gravity game',
    copy: 'Aim the capsule and give it to gravity. With your last burn, bring the mail to the station in orbit.',
    start: 'Start the run', visual: 'uzay', plate: 'Mail route',
    notes: [
      ['Gravity', 'The planets pull the capsule. The aiming line and the real flight are drawn from the same sums. On your second try, the line of the last flight stays in sight to compare.'],
      ['The planets', 'Every world has its own shader for the edge of its light, its surface and its air. Rings and layers of stars sit at different depths.'],
      ['The flight', 'The engine\'s GPU particles, the capsule\'s glowing trail and the delivery signal follow the events of the flight simulation.'],
    ],
  },
  {
    id: 'LightDesk', slug: 'light-desk', name: 'Light Desk', first: 'Light', last: 'Desk', index: '04',
    place: 'A concert hall', coordinates: 'STAGE  /  CONTROL', type: 'Concert lighting design',
    copy: 'Program four groups of lights to the music and watch your rehearsal on the stage.',
    start: 'Take the desk', visual: 'isik', plate: 'Ultraviolet',
    notes: [
      ['The timeline', 'The timeline, the player and the light settings are Clarity components. When you drag a light cue, the timeline and the stage read the same score. Your edits are kept in this browser.'],
      ['The stage', 'Four channels drive 14 moving fixtures. Eight spots light the surfaces of the stage. The beams in the air are drawn by a shader. Switch the haze and the particles on and off below.'],
      ['The music', 'A 32-second electronic track is synthesized in the browser with Clarity Audio. Where the music is follows the player and every jump on the timeline.'],
    ],
  },
  // two living worlds: a field page each, with its own controls beside the picture
  {
    id: 'EmberGarden', slug: 'ember-garden', name: 'Ember Garden', first: 'Ember', last: 'Garden', index: '05',
    type: 'Volcanic diorama', visual: 'caldera', field: true, effects: [],
    copy: 'Wake the lava front. Change the rain and the heat and follow the flow round the spiral garden.',
    source: { title: 'Yuri Artiukh · Magma', url: 'https://x.com/akella/status/2127705386702803108' },
    notes: [
      ['The spiral', 'Basalt, plants, waterfalls and the lava front sit on one spiral in 3D. Drag the garden to see it from another side.'],
      ['The flow', 'Heat, rain and an eruption change together how fast the lava moves. Pause to look closely at the cracks and the splashes.'],
    ],
  },
  {
    id: 'DewWeb', slug: 'dew-web', name: 'Dew Web', first: 'Dew', last: 'Web', index: '06',
    type: 'Spider web simulation', visual: 'silk', field: true, effects: ['air', 'particles'],
    copy: 'Pull a dewy thread of silk and follow the tremor to the spider. Play your own sequence on different threads.',
    source: { title: 'Adam Chernick · Tension', url: 'https://x.com/ajc_builds/status/2121655458914312436' },
    notes: [
      ['The silk', 'Radial and spiral threads meet at shared knots. The pull you make spreads to the threads next to it, and a thread pulled too far breaks.'],
      ['The tremor', 'The spider turns towards the source of a touch along threads that hold. Where, when and how hard you plucked is recorded and played back.'],
      ['Forest light', 'The dew drops show the forest upside down. The light in the air and the floating motes can each be switched on and off.'],
    ],
  },
  // three studies with a chrome of their own (src/studies): header, field notes, the inspiration they credit
  {
    id: 'Afterglow', slug: 'afterglow', name: 'Afterglow', first: 'After', last: 'glow', index: '07',
    type: 'Interactive light study', visual: 'nocturne', field: true, ownShell: true, effects: [],
    copy: 'Guide a cat made of light with a firefly, then trace a trail for it to follow.',
    source: { title: 'Mohamed · Phosphor', url: 'https://x.com/zavrenn/status/2127696848978932159' },
  },
  {
    id: 'Verdigris', slug: 'verdigris', name: 'Verdigris', first: 'Verdi', last: 'gris', index: '08',
    type: 'Interactive material study', visual: 'verdigris', field: true, ownShell: true, effects: [],
    copy: 'Grow a mineral patina over fluted copper. Burnish the ridges and move the studio light.',
    source: { title: 'frida · Moss', url: 'https://x.com/aqua_ne0n/status/2127785060942086653' },
  },
  {
    id: 'CloudwardIsles', slug: 'cloudward-isles', name: 'The Cloudward Isles', first: 'Cloudward', last: 'Isles', index: '09',
    type: 'Interactive flight study', visual: 'aerie', field: true, ownShell: true, effects: [],
    copy: 'Fly through the cloud sea. Chart a course to three floating islands and follow their waterfalls.',
    source: { title: 'Prasenjit · Sky Islands', url: 'https://x.com/prasenx/status/2125637810011201981' },
  },
]
const page = location.pathname.split('/').pop().replace(/\.html$/, '')
export const current = exhibits.find(item => item.id === page) || exhibits[0]
export const pageOf = (item) => '/demos/' + item.id + '.html'
export const coverOf = (item) => BASE + 'covers/' + item.slug + '.webp'
export { muted, setSound, panel, telemetry, atmosphere, particlesOn } from './signals.js'
