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
  // ten studies with a chrome of their own (src/studies): header, field notes, the inspiration they credit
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
  {
    id: 'DandelionPost', slug: 'dandelion-post', name: 'Dandelion Post', first: 'Dandelion', last: 'Post', index: '10',
    type: 'Interactive air mail study', visual: 'seedpost', field: true, ownShell: true, effects: [],
    copy: 'Carry a letter between cliff gardens under a dandelion. Steer past the brass bells to stamp it.',
    source: { title: 'Kevin · The dandelion flight', url: 'https://x.com/threejs/status/2127898909305651636' },
  },
  {
    id: 'LanternHarbour', slug: 'lantern-harbour', name: 'Little Lantern Harbour', first: 'Little Lantern', last: 'Harbour', index: '11',
    type: 'Interactive harbour study', visual: 'lantern', field: true, ownShell: true, effects: [],
    copy: 'Pilot a small tug round a lighthouse island. Tow the mail float, a loose skiff and a lost net home.',
    source: { title: 'Thommie · The WebGPU tugboat', url: 'https://x.com/thommie99/status/2127764092320637128' },
  },
  {
    id: 'MidnightReplay', slug: 'midnight-replay', name: 'Midnight Replay', first: 'Midnight', last: 'Replay', index: '12',
    type: 'Interactive weather study', visual: 'coinop', field: true, ownShell: true, effects: [],
    copy: 'A coupe waits outside a neon arcade at two in the morning. Change the weather or slip a coin into the racing cabinet.',
    source: { title: 'Eddie Lee · Heavy rain in LA', url: 'https://x.com/eddietree/status/2127925348516176049' },
  },
  {
    id: 'SeaBath', slug: 'sea-bath', name: 'The Sea Bath', first: 'The Sea', last: 'Bath', index: '13',
    type: 'Interactive water study', visual: 'seabath', field: true, ownShell: true, effects: [],
    copy: 'A wooden sea bath on piles, cut from the sea. Tap the water or send the diver off the board and watch the rings run.',
    source: { title: 'SolutionB2u · a quarry pool in a cube', url: 'https://x.com/SolutionB2u/status/2127910838048559254' },
  },
  {
    id: 'BreakwaterRun', slug: 'breakwater-run', name: 'Breakwater Run', first: 'Breakwater', last: 'Run', index: '14',
    type: 'Night sprint', visual: 'breakwater', field: true, ownShell: true, effects: [],
    copy: 'Race a coupe along the wet quays of a working port. Time your shifts and use the rival’s slipstream on the way to the outer light.',
    source: { title: '@trbdrk · Night drive', url: 'https://x.com/threejs/status/2128293361866231903' },
  },
  {
    id: 'BorrowedLight', slug: 'borrowed-light', name: 'Borrowed Light', first: 'Borrowed', last: 'Light', index: '15',
    type: 'Canopy light study', visual: 'borrowed', field: true, ownShell: true, effects: [],
    copy: 'Move a shaft of light through a forest canopy. Call a monarch, a blue morpho or a luna moth into the opening.',
    source: { title: 'Yuri Artiukh · Forest light', url: 'https://x.com/threejs/status/2128478520854896650' },
  },
  {
    id: 'CoralPassage', slug: 'coral-passage', name: 'Coral Passage', first: 'Coral', last: 'Passage', index: '16',
    type: 'Reef dive', visual: 'passage', field: true, ownShell: true, effects: [],
    copy: 'Swim through a coral reef behind two blue tangs. Meet twenty-three kinds of fish, each in its own part of the reef.',
    source: { title: 'Nachat’s Aquarium · Fish Kit (CC0)', url: 'https://cda-social.github.io/aquarium/models-gallery.html#reef' },
  },
  // ten workshops on one bench of their own (src/atelier/Studio.clarity), below the shell
  {
    id: 'FoleyRoom', slug: 'foley-room', name: 'The Foley Room', first: 'The Foley', last: 'Room', index: '17',
    type: 'Foley for film', visual: 'foley', atelier: true, effects: ['air', 'particles'],
    copy: 'Lay footsteps, rain and a door on a short film. Hear the same picture with another mood.',
    notes: [
      ['The short film', 'The three shots of The Last Key are drawn by one Clarity GL shader. The playhead sets where the door and the walker are.'],
      ['Sound design', 'Nine ready sounds are synthesized with Clarity Audio. You can add a sound file of your own to a track; its waveform is read from the recording. Three separate mixes are kept in this browser.'],
    ],
  },
  {
    id: 'LeadType', slug: 'lead-type', name: 'Lead Type', first: 'Lead', last: 'Type', index: '18',
    type: 'Letterpress workshop', visual: 'press', atelier: true, effects: [],
    copy: 'Set the letters, choose the ink and bring the press down. Pull a letterpress print of your own.',
    notes: [
      ['Composing', 'The letters are set and their glyph pixels go into a Clarity texture. The GPU prints the text on the paper straight from that setting.'],
      ['Printing', 'The ink on the roller and the pressure on the forme change both the impression you see and how the print is judged.'],
    ],
  },
  {
    id: 'StainedGlass', slug: 'stained-glass', name: 'Stained Glass', first: 'Stained', last: 'Glass', index: '19',
    type: 'Coloured glass workshop', visual: 'stained', atelier: true, effects: ['air', 'particles'],
    copy: 'Colour the pieces of glass. Turn the sun and watch the coloured light travel over the floor.',
    notes: [
      ['Rose window', 'Each of the twelve panes can be chosen and painted on its own. A ray from the Clarity camera finds the pane you touch.'],
      ['Coloured light', 'The sun’s angle and the glass palette set the direction and colour of the light on the stone floor. Volumetric light shows the colours in the air; the atmosphere and the dust can each be switched on and off.'],
    ],
  },
  {
    id: 'Interchange', slug: 'interchange', name: 'Interchange', first: 'Inter', last: 'change', index: '20',
    type: 'Metro operations', visual: 'transit', atelier: true, effects: [],
    copy: 'Send the passengers to the right platform and dispatch the trains on time.',
    notes: [
      ['Dispatch', 'The arrival time, direction and size of eight groups of passengers are known. You send the four-seat trains in their own signal windows.'],
      ['The station', 'The queue, the seats taken and the trains follow the state of the simulation. Clarity Audio makes the departure and boarding bells.'],
    ],
  },
  {
    id: 'WindTunnel', slug: 'wind-tunnel', name: 'Wind Tunnel', first: 'Wind', last: 'Tunnel', index: '21',
    type: 'Flow experiments', visual: 'wind', atelier: true, effects: [],
    copy: 'Change the wing section, the angle of attack and the air speed. See where the flow leaves the wing.',
    notes: [
      ['Wing section', 'For each of three sections, lift, drag and flow separation are worked out as the angle of attack changes. It is a qualitative teaching model.'],
      ['The experiment', 'Dynamic pressure comes from the air speed. Two settings and their measurements can be kept as A and B.'],
    ],
  },
  {
    id: 'Ebru', slug: 'ebru', name: 'Ebru', first: 'Eb', last: 'ru', index: '22',
    type: 'Marbling on water', visual: 'marble', atelier: true, effects: [],
    copy: 'Drop paint into the tray, draw the comb through the water and lift your pattern onto paper.',
    notes: [
      ['Paint and comb', 'Each drop pushes the colours already there aside. The GPU follows the strokes of the awl and the comb backwards to find where every earlier colour went.'],
      ['Paper', 'Up to 72 drops and strokes in six pigments build up. Lay the paper and the reflection of the water gives way to the fibres of dry paper.'],
    ],
  },
  {
    id: 'Darkroom', slug: 'darkroom', name: 'Darkroom', first: 'Dark', last: 'room', index: '23',
    type: 'Analogue photography', visual: 'darkroom', atelier: true, effects: [],
    copy: 'Choose a negative, expose the paper and bring your own print out of the bath.',
    notes: [
      ['Test strip', 'Five exposures are printed side by side. Pick a band and the enlarger is set to that time.'],
      ['The bath', 'Once the paper has seen the light, its density grows with time. Stop and fix it, and the print goes into the archive with its negative, contrast, exposure and bath time.'],
    ],
  },
  {
    id: 'Puppeteer', slug: 'puppeteer', name: 'The Puppeteer', first: 'The', last: 'Puppeteer', index: '24',
    type: 'String puppet theatre', visual: 'puppet', atelier: true, effects: ['particles'],
    copy: 'Pull the strings to pose the puppet. Record its moves and play them on the little stage.',
    notes: [
      ['The marionette', 'Every movement of a hand, knee, the head or the body moves the puppet’s joints and strings. The string you pull is found by a ray sent into the scene from the Clarity camera.'],
      ['Pose strip', 'Keep between two and eight poses; each little silhouette shows a pose you saved. In rehearsal the six moves blend smoothly from one pose to the next.'],
    ],
  },
  {
    id: 'RadioNight', slug: 'radio-night', name: 'Radio Night', first: 'Radio', last: 'Night', index: '25',
    type: 'Night frequencies', visual: 'radio', atelier: true, effects: [],
    copy: 'Turn the dial, find the stations in the static and listen to the night’s broadcasts.',
    notes: [
      ['The stations', 'Quay Jazz plays an eight-bar jazz trio, Telegraph strings in 2+2+3, Moonlight long chords and glass bells. All three are synthesized in the browser with Clarity Audio.'],
      ['The receiver', 'The dial and the aerial together set the signal strength. A weak station loses its treble and the static rises. Each station’s setting can be stored.'],
    ],
  },
  {
    id: 'TileKiln', slug: 'tile-kiln', name: 'Tile Kiln', first: 'Tile', last: 'Kiln', index: '26',
    type: 'Ceramics and glaze', visual: 'tile', atelier: true, effects: ['particles'],
    copy: 'Choose motifs and a glaze, run the kiln and see your finished tiles.',
    notes: [
      ['Iznik panel', 'Tulip, carnation and rumi patterns are drawn on the surface of each tile. Every one of the nine tiles has its own colour, motif and turn.'],
      ['Glaze', 'Heating, soaking and cooling change the maturity, shine and colour of the glaze you chose. Move the inspection light to read the surface.'],
    ],
  },
  // twelve scenes that bring their whole screen with them: a page of their own (solo.html, src/solo.js), no shell
  {
    id: 'VesperMere', slug: 'vesper-mere', name: 'Vesper Mere', first: 'Vesper', last: 'Mere', index: '27',
    type: 'Bioluminescent soundscape', visual: 'vesper', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Play three brass chimes across a blackwater lake. An opaline ray answers from beneath the skiff.',
    source: { title: 'Shanef3d · Look, something’s down there', url: 'https://x.com/shanef3d/status/2128947322759561479' },
  },
  {
    id: 'AfterglowSkate', slug: 'afterglow-skate', name: 'Afterglow Skate', first: 'Afterglow', last: 'Skate', index: '28',
    type: 'Rooftop skate session', visual: 'skate', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Skate a golden rooftop line above a cobalt cloud sea. Clear the gaps and catch the sunset rail.',
    source: { title: 'Personality · Rooftop ride', url: 'https://x.com/hi_personality/status/2128998388284977491' },
  },
  {
    id: 'SoftTaxonomy', slug: 'soft-taxonomy', name: 'Soft Taxonomy', first: 'Soft', last: 'Taxonomy', index: '29',
    type: 'Specimen table', visual: 'bestiary', field: true, ownShell: true, solo: true, effects: [],
    copy: 'A living cabinet of imaginary specimens. Turn one over, then grow another of its family from a new seed.',
    source: { title: 'Visual inspiration', url: 'https://x.com/_florianbaumann/status/2128806626711027799' },
  },
  {
    id: 'RoseMeridian', slug: 'rose-meridian', name: 'Rose Meridian', first: 'Rose', last: 'Meridian', index: '30',
    type: 'Aurora controls', visual: 'boreal', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Pink light above a northern lake. Shape the aurora, raise the solar activity and send a pulse over the water.',
    source: { title: 'Visual inspiration', url: 'https://x.com/naturevisuais/status/2129012176203702480' },
  },
  {
    id: 'EmberWindow', slug: 'ember-window', name: 'Ember Window', first: 'Ember', last: 'Window', index: '31',
    type: 'Listening room', visual: 'ember', field: true, ownShell: true, solo: true, effects: [],
    copy: 'An evening above the last tram. Play the record, switch the lamp and let the snow fall behind the window.',
    source: { title: 'Visual inspiration', url: 'https://x.com/NegativeVibrat1/status/2128819667989037273' },
  },
  {
    id: 'BellwaterDispatch', slug: 'bellwater-dispatch', name: 'Bellwater Dispatch', first: 'Bellwater', last: 'Dispatch', index: '32',
    type: 'Canal dispatch', visual: 'bellwater', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Carry the evening light to three glasshouses. Send a courier boat round the canal bends with each lantern.',
    source: { title: 'Visual inspiration', url: 'https://x.com/threejs/status/2129010140510879855' },
  },
  {
    id: 'SoundingLine', slug: 'sounding-line', name: 'Sounding Line', first: 'Sounding', last: 'Line', index: '33',
    type: 'Sea state', visual: 'sounding', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Read the swell by the motion of a buoy. Change the wind and cast a drifter to see the wave from a second point.',
    source: { title: 'Visual inspiration', url: 'https://x.com/t_e_t_s_u_o/status/2128702956522586162' },
  },
  {
    id: 'KiteOrchard', slug: 'kite-orchard', name: 'Kite Orchard', first: 'Kite', last: 'Orchard', index: '34',
    type: 'Orchard wind', visual: 'orchard', field: true, ownShell: true, solo: true, effects: [],
    copy: 'A paper garden carried on the wind. Guide the paper moths to a branch and send pollen to wake its lantern fruit.',
    source: { title: 'Visual inspiration', url: 'https://x.com/windwavegreen2/status/2129095499940868255' },
  },
  {
    id: 'TidalOrrery', slug: 'tidal-orrery', name: 'Tidal Orrery', first: 'Tidal', last: 'Orrery', index: '35',
    type: 'Kreisel instrument', visual: 'orrery', field: true, ownShell: true, solo: true, effects: [],
    copy: 'A brass observatory for drifting lives. Change the current and send a pressure pulse through the jellyfish.',
    source: { title: 'Visual inspiration', url: 'https://x.com/KioweSama/status/2128951570469454127' },
  },
  {
    id: 'MothlightPress', slug: 'mothlight-press', name: 'Mothlight Press', first: 'Mothlight', last: 'Press', index: '36',
    type: 'Press controls', visual: 'pixel', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Print a sky chart before the night shift ends. Send the clockwork wren to a station and run the press.',
    source: { title: 'Visual inspiration', url: 'https://x.com/s21walker/status/2128876287607636374' },
  },
  {
    id: 'CloudwakeSushi', slug: 'cloudwake-sushi', name: 'Cloudwake Sushi', first: 'Cloudwake', last: 'Sushi', index: '37',
    type: 'Skyport sushi counter', visual: 'cloudwake', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Pick sushi from the moving belt for three travellers at a floating airship terminal.',
    source: { title: 'mimincyu · Otherworld conveyor-belt sushi', url: 'https://x.com/wan_nwan_n2351/status/2129127154537689294' },
  },
  {
    id: 'SunspoolRelay', slug: 'sunspool-relay', name: 'Sunspool Relay', first: 'Sunspool', last: 'Relay', index: '38',
    type: 'Acrobatic light relay', visual: 'sunspool', field: true, ownShell: true, solo: true, effects: [],
    copy: 'Cross a desert observatory with a fennec courier. Time three rooftop leaps to carry a beam across the valley.',
    source: { title: 'みおこんぼ · Moonlit container run', url: 'https://x.com/miokonbodaysai/status/2129233209955328418' },
  },
]
const page = location.pathname.split('/').pop().replace(/\.html$/, '')
export const current = exhibits.find(item => item.id === page) || exhibits[0]
export const pageOf = (item) => '/demos/' + item.id + '.html'
export const coverOf = (item) => BASE + 'covers/' + item.slug + '.webp'
export { muted, setSound, panel, telemetry, atmosphere, particlesOn } from './signals.js'
