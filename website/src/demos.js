// The 3D pages of the showcase, as the home page lists them. `kb` is each page's own
// JavaScript, gzipped; `id` is its file under /demos. `tag` is the one line the home page
// shows, `long` what the showcase says.
export const DEMOS = [
  { id: 'LanternNight', icon: '🏮', name: 'Lantern Night', kb: 34, tag: 'Two hundred paper lanterns afloat on a lake, and every one a real light on the water.',
    long: 'Two hundred paper lanterns set afloat on a lake at night, and every one of them a real light: each lights its own pool of water. A switch draws the same scene with eight lamps, the way it was before manyLamps.' },
  { id: 'LastFerry', icon: '⛴️', name: 'The Last Ferry', kb: 92, tag: 'Sunset over Karaköy: bring the last ferry of the evening alongside the pier yourself.',
    long: 'Sunset over Karaköy, and the last ferry of the evening is yours. Work the engine telegraph and the rudder, sound the horn and throw the line. A sea shader with a wake, volumetric fog, funnel smoke and bloom; the autopilot berths through the same agent contract.' },
  { id: 'GlassFurnace', icon: '🔥', name: 'Glass Furnace', kb: 101, tag: 'Turn the molten glass, widen it with your breath, and shape your own tea glass.',
    long: 'A glass workshop by the furnace. Heat and blow the molten glass, widen or narrow its foot, waist and rim, and shape your own tulip tea glass. Refraction, area lights, depth of field, sparks and the light the glass throws on the bench.' },
  { id: 'OrbitalMail', icon: '🛰️', name: 'Orbital Mail', kb: 87, tag: 'Aim the capsule, give it to gravity, and bring the mail to the station with one burn.',
    long: 'Aim the mail capsule and give it to gravity. Every planet pulls it, and you have one correction burn to bring the mail to a station in orbit. The predicted shot and the real flight use the same physics, across five delivery routes.' },
  { id: 'LightDesk', icon: '🎛️', name: 'Light Desk', kb: 87, tag: 'Program four groups of lights to an original track and watch the rehearsal on stage.',
    long: 'A concert lighting desk on an original 120 BPM track. Move, add and shape 32 light cues for four groups of fixtures on a timeline, and watch your rehearsal on a live 3D stage. Your score is kept in this browser.' },
  { id: 'EffectsLab', icon: '🔬', name: 'Effects Lab', kb: 57, tag: 'A glass ball under a lens of effects, with the devtools open: switch each one off and measure it.',
    long: 'A glass ball, two area lights, a lamp, sparks and a lens with glow, refraction, ambient occlusion and depth of field, with the devtools open on their 3D tab. Switch any effect off, hold the picture, compare and measure on your GPU what it costs.' },
  { id: 'MorningCatch', icon: '🐟', name: 'Morning Catch', kb: 45, tag: 'A Hong Kong fish market before the city wakes, in pixel art. Walk the aisles; stop at a stall for a closer look.',
    long: 'A Hong Kong fish market before the city wakes, drawn live in pixel art: a world of blocks, thirty-four shoppers, lobsters walking their tanks, steam over the pots, and one palette of forty colours. Walk the aisles, or let it stroll.' },
  { id: 'TeaStorm', icon: '🍵', name: 'Storm in a Tea Glass', kb: 48, tag: 'Four kinds of weather in one glass of tea, and a second face for each when you stir.',
    long: 'Four kinds of weather in one glass of tea, and each has a second face when you stir: steam and a whirlpool, a thunderstorm and a waterspout, hard frost and a blizzard, a flambé and a fire whirl.' },
  { id: 'Dustup', icon: '🏜️', name: 'Dustup', kb: 44, tag: 'A one-thumb desert chase: put a wall of dust between you and the riders.',
    long: 'A one-thumb desert chase. The riders are faster than you, but a rider can only chase what he can see: throw the car sideways and put a wall of dust between you. Golden hour to moonlight.' },
  { id: 'Lightkeeper', icon: '🗼', name: 'Lightkeeper', kb: 45, tag: 'Tonight you keep the light. Boats come home through the rocks by what your beam has touched.',
    long: 'Tonight you keep the light. Boats are coming home through the rocks, and a skipper only sees what your beam has touched. A ray-marched beam with shadow shafts, fog, a storm and a sunrise.' },
  { id: 'Serpentine', icon: '🐍', name: 'Serpentine', kb: 57, tag: 'Eight snakes in one living knot, with live physics. Pick one up.',
    long: 'Eight snakes in one living knot. Every body follows its own head over and under the others, and you can pick one up. Procedural skin on every scale, thin-film iridescence, a studio written as a function.' },
  { id: 'CoralLight', icon: '🐢', name: 'Coral Light', kb: 53, tag: 'A young sea turtle brings a bleached reef back to colour.',
    long: 'You are a young sea turtle bringing a bleached reef back to colour. Thousands of instanced corals, caustics, god rays and bloom.' },
  { id: 'OrbRun', icon: '🟡', name: 'Orb Run', kb: 31, tag: 'A 3D arcade game written as markup: meshes and lights are components bound to state.',
    long: 'A 3D arcade game written as markup: meshes and lights are components bound to state. Play it yourself, or let the AI pilot play it through the game\'s contract.' },
  { id: 'Lagoon', icon: '🐋', name: 'The Lagoon Wakes', kb: 59, tag: 'The lagoon further up this page, in your hands: feed it, look closely at the corals, dive, change the hour.',
    long: 'A reef lagoon seen from the air, and a food web you start from the bottom. Feed the water: corals open, fish come for the plankton, then a manta, a turtle, reef sharks, and at last a pod of orcas.' },
  { id: 'ZoaGarden', icon: '🪸', name: 'Zoa Garden', kb: 47, tag: 'A reef tank in a dark room. Feed the mats, touch a polyp, and turn the light blue to see them glow.',
    long: 'A small reef tank in a dark room. Drop a pinch of food and open polyps catch it; tap a polyp and its whole colony shuts; turn the light blue and everything that fluoresces glows.' },
];

// The app pages of the showcase.
export const APPS = [
  { id: 'AIAgentConsole', icon: '🤖', name: 'AI Agent Console', tag: 'A live agent reads, acts, and is refused at ai:forbidden.' },
  { id: 'OpsDashboard', icon: '📊', name: 'Ops Dashboard', tag: 'Realtime sparklines and gauges in plain SVG, with no chart library.' },
  { id: 'AnalyticsDashboard', icon: '📈', name: 'Analytics Dashboard', tag: 'Chart.js, ApexCharts and ECharts wrapped in Clarity components (needs the internet).' },
  { id: 'ShopCart', icon: '🛒', name: 'Shopping Cart', tag: 'Add to the cart: totals, discounts and shipping follow at once.' },
  { id: 'ChatStream', icon: '💬', name: 'Chat, streaming', tag: 'Answers that arrive token by token, like an LLM chat.' },
  { id: 'FormBuilder', icon: '🧩', name: 'Form Builder', tag: 'Drag to build a form; a live preview and its JSON schema beside it.' },
  { id: 'KanbanBoard', icon: '📋', name: 'Kanban Board', tag: 'Drag and drop between Todo, Doing and Done.' },
  { id: 'RealtimeBoard', icon: '🛰️', name: 'Realtime Board', tag: 'Live cursors and a shared counter between tabs. Open it in two.' },
  { id: 'UIKit', icon: '🧰', name: 'UI Kit', tag: 'A sortable table, a searchable combobox, a validated form.' },
];
