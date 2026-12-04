#!/usr/bin/env node
// build-scenes.mjs — builds the interactive scenes (website/demos-src/scenes) into the showcase.
//
//   cd website && npm run build:scenes
//
// The scenes are one Vite application with Clarity's plugin: a shell (top bar, collection, scene panel) and a
// scene picked by the page's name. Built once into public/demos/scenes/ (hashed scripts, fonts, covers, textures),
// then each scene gets its page beside the other demos: public/demos/<Id>.html. The packages are this
// repository's own sources, by the names an application imports them with.

import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, '../..');
const SRC = path.join(ROOT, 'website/demos-src/scenes');
const DEMOS = path.join(ROOT, 'website/public/demos');
const OUT = path.join(DEMOS, 'scenes');
const BASE = '/demos/scenes/';

// the pages, by the id the scene reads from its address (src/shared/exhibits.js)
export const SCENES = [
  { id: 'LastFerry', title: 'The Last Ferry — bring the evening ferry alongside Karaköy pier (Clarity.js, own renderer)', about: 'A harbour simulation at sunset: engine telegraph, rudder, horn and line, with an autopilot that plays through the same agent contract.' },
  { id: 'GlassFurnace', title: 'Glass Furnace — blow and shape your own tea glass (Clarity.js, own renderer)', about: 'A glass workshop: heat, blow and shape a tulip tea glass in a refracting, live-lit scene, then put it on your shelf.' },
  { id: 'OrbitalMail', title: 'Orbital Mail — give the mail capsule to gravity (Clarity.js, own renderer)', about: 'A gravity game: aim, launch and make one correction burn to bring the mail to a station in orbit.' },
  { id: 'LightDesk', title: 'Light Desk — light a concert to the music (Clarity.js, own renderer)', about: 'A concert lighting desk: move, add and shape 32 light cues on a timeline and watch the rehearsal on a live 3D stage.' },
  { id: 'EmberGarden', title: 'Ember Garden — wake the lava on a spiral garden (Clarity.js, own renderer)', about: 'A volcanic diorama: start an eruption, bring the monsoon, and follow lava and waterfalls round a spiral of basalt and plants.' },
  { id: 'DewWeb', title: 'Dew Web — pluck a thread and follow the spider (Clarity.js, own renderer)', about: 'A spider web covered in dew: pluck the silk, watch the spider find the tremor, and record a sequence of up to eight notes.' },
  { id: 'Afterglow', title: 'Afterglow — a cat made of light (Clarity.js, own renderer)', about: 'A light study: guide a cat of glowing filaments with a firefly, or sketch a trail for it to follow across a reflective floor.' },
  { id: 'Verdigris', title: 'Verdigris — grow a patina on copper (Clarity.js, own renderer)', about: 'A material study: grow a mineral patina over a fluted copper scallop, burnish the ridges and move the studio light.' },
  { id: 'CloudwardIsles', title: 'The Cloudward Isles — fly above a sea of clouds (Clarity.js, own renderer)', about: 'A flight study: fly between three floating islands above a moving cloud deck, take the guided tour or chart your own approach.' },
  { id: 'DandelionPost', title: 'Dandelion Post — air mail under a dandelion (Clarity.js, own renderer)', about: 'An air mail study: carry three letters between cliff gardens in a basket under a dandelion, and steer past brass bells to stamp them.' },
  { id: 'LanternHarbour', title: 'Little Lantern Harbour — pilot a tug round a lighthouse island (Clarity.js, own renderer)', about: 'A harbour study: pilot a small tug in turquoise shallows, and tow a mail float, a loose skiff and a lost net home to the landing, by day or on night watch.' },
  { id: 'MidnightReplay', title: 'Midnight Replay — a neon arcade street in changing weather (Clarity.js, own renderer)', about: 'A night study: a coupe outside a neon arcade in rain, a thunderstorm, sleet or snow, with puddles that mirror the neon and a racing cabinet you can play.' },
  { id: 'SeaBath', title: 'The Sea Bath — a wooden sea bath cut from the sea, with water you can touch (Clarity.js, own renderer)', about: 'A water study: a bathing house on piles in a block cut from the sea. The water is simulated on the GPU: taps and dives send rings out that come back from the piles and throw moving light on the sand.' },
  { id: 'BreakwaterRun', title: 'Breakwater Run — a one-kilometre night sprint through a working port (Clarity.js, own renderer)', about: 'A night sprint: race a coupe along the wet quays of a working port, shift in the green band and use the rival\'s slipstream to reach the outer light first.' },
  { id: 'BorrowedLight', title: 'Borrowed Light — a shaft of light through a forest canopy, and a butterfly called into it (Clarity.js, own renderer)', about: 'A light study: move a shaft of light through a forest canopy at first light, in the blue hour or at moonrise, and call a monarch, a blue morpho or a luna moth into the opening.' },
  { id: 'CoralPassage', title: 'Coral Passage — swim through a coral reef behind two blue tangs and meet twenty-three kinds of fish (Clarity.js, own renderer)', about: 'A reef dive: follow two blue tangs through five parts of a coral reef, tap any of twenty-three kinds of fish to swim beside it, and browse them in a field guide. The fish are the CC0 Fish Kit of Nachat\'s Aquarium.' },
  { id: 'FoleyRoom', title: 'The Foley Room — lay footsteps, rain and a door on a short film, then hear it again with another mood (Clarity.js, own renderer)', about: 'Foley for a short film: lay footsteps, rain and a door on the picture frame by frame and hear it in three moods.' },
  { id: 'LeadType', title: 'Lead Type — set a headline in metal type, ink the roller and pull a letterpress print (Clarity.js, own renderer)', about: 'A letterpress workshop: set a headline in metal type, ink the roller and pull a print.' },
  { id: 'StainedGlass', title: 'Stained Glass — colour a rose window and turn the sun to move its light across the stone floor (Clarity.js, own renderer)', about: 'A stained-glass workshop: colour a rose window and turn the sun to move its coloured light across the floor.' },
  { id: 'Interchange', title: 'Interchange — send sixteen passengers to the right platform and dispatch the trains on time (Clarity.js, own renderer)', about: 'A metro dispatch game: board sixteen passengers onto two lines and send the trains while their signal is green.' },
  { id: 'WindTunnel', title: 'Wind Tunnel — turn a wing in the airflow and see where the flow leaves it, in smoke or pressure (Clarity.js, own renderer)', about: 'A wind tunnel: change the wing, its angle and the air speed and watch the flow in smoke or pressure.' },
  { id: 'Ebru', title: 'Ebru — drop paint on water, draw the comb through it and lift the pattern onto paper (Clarity.js, own renderer)', about: 'Marbling on water: drop paint, draw the comb through it and lift the pattern onto paper.' },
  { id: 'Darkroom', title: 'Darkroom — expose a print from a negative and stop it in the bath when the shadows are right (Clarity.js, own renderer)', about: 'A darkroom: expose a print from a negative and stop it in the bath when the shadows look right.' },
  { id: 'Puppeteer', title: 'The Puppeteer — pull six strings to pose a marionette, then rehearse its moves on stage (Clarity.js, own renderer)', about: 'A string puppet theatre: pose a marionette with six strings and rehearse its moves on stage.' },
  { id: 'RadioNight', title: 'Radio Night — turn the dial and the aerial to find three stations in the night static (Clarity.js, own renderer)', about: 'A table radio at night: turn the dial and the aerial to find three stations in the static.' },
  { id: 'TileKiln', title: 'Tile Kiln — lay out nine Iznik tiles, choose a glaze and fire the kiln (Clarity.js, own renderer)', about: 'A ceramics workshop: lay out nine Iznik tiles, choose a glaze and fire the kiln.' },
];

const VITE = path.join(ROOT, 'website/node_modules/vite/dist/node/index.js');
const ALIAS = [
  { find: '@clarity-js/gl/hot', replacement: path.join(ROOT, 'packages/clarity-gl/src/hot.js') },
  { find: '@clarity-js/gl/webgpu', replacement: path.join(ROOT, 'packages/clarity-gl/src/webgpu.js') },
  { find: '@clarity-js/gl', replacement: path.join(ROOT, 'packages/clarity-gl/src/index.js') },
  { find: '@clarity-js/audio', replacement: path.join(ROOT, 'packages/clarity-audio/src/index.js') },
  { find: /^@ozsarman\/clarityjs\/(.+)$/, replacement: path.join(ROOT, 'src') + '/$1.js' },
];

const escapeHtml = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export async function buildScenes() {
  const { build } = await import(pathToFileURL(VITE).href);
  const clarity = (await import(pathToFileURL(path.join(ROOT, 'src/vite-plugin.js')).href)).default;
  await build({
    configFile: false, root: SRC, base: BASE, logLevel: 'warn', clearScreen: false,
    plugins: [clarity()],
    resolve: { alias: ALIAS },
    build: { outDir: OUT, emptyOutDir: true, target: 'es2022', reportCompressedSize: false, chunkSizeWarningLimit: 2048, manifest: true },
  });
  const shell = fs.readFileSync(path.join(OUT, 'index.html'), 'utf8');
  fs.rmSync(path.join(OUT, 'index.html'));
  // what each page loads of its own (the shell, then its scene), gzipped: the `kb` of website/src/demos.js
  const manifest = JSON.parse(fs.readFileSync(path.join(OUT, '.vite/manifest.json'), 'utf8'));
  fs.rmSync(path.join(OUT, '.vite'), { recursive: true });
  const reach = (key, seen) => { if (seen.has(key)) return seen; seen.add(key); for (const k of manifest[key].imports ?? []) reach(k, seen); return seen; };
  const gz = (keys) => Math.round([...keys].reduce((n, k) => n + zlib.gzipSync(fs.readFileSync(path.join(OUT, manifest[k].file)), { level: 9 }).length, 0) / 1024);
  const shellKeys = reach('index.html', new Set());
  const sizes = {};
  for (const [folder, id] of [['ferry', 'LastFerry'], ['glass', 'GlassFurnace'], ['orbit', 'OrbitalMail'], ['lightdesk', 'LightDesk'], ['caldera', 'EmberGarden'], ['silk', 'DewWeb'], ['nocturne', 'Afterglow'], ['verdigris', 'Verdigris'], ['aerie', 'CloudwardIsles'], ['seedpost', 'DandelionPost'], ['lantern', 'LanternHarbour'], ['coinop', 'MidnightReplay'], ['seabath', 'SeaBath'], ['breakwater', 'BreakwaterRun'], ['borrowed', 'BorrowedLight'], ['passage', 'CoralPassage'], ['foley', 'FoleyRoom'], ['press', 'LeadType'], ['stained', 'StainedGlass'], ['transit', 'Interchange'], ['wind', 'WindTunnel'], ['marble', 'Ebru'], ['darkroom', 'Darkroom'], ['puppet', 'Puppeteer'], ['radio', 'RadioNight'], ['tile', 'TileKiln']]) {
    sizes[id] = gz(reach(`src/${folder}/Experience.clarity`, new Set(shellKeys)));
  }
  if (!shell.includes(BASE + 'assets/')) throw new Error('the built page does not load its script from ' + BASE + 'assets/');
  for (const scene of SCENES) {
    const page = shell
      .replace(/<title>[^<]*<\/title>/, `<title>${escapeHtml(scene.title)}</title><meta name="description" content="${escapeHtml(scene.about)}">`)
      .replace('</body>', `<!-- Built by website/scripts/build-scenes.mjs. Source: website/demos-src/scenes/ -->\n</body>`);
    fs.writeFileSync(path.join(DEMOS, `${scene.id}.html`), page);
  }
  const files = fs.readdirSync(path.join(OUT, 'assets'));
  return { files, scenes: SCENES.map((s) => s.id), sizes };
}

if (process.argv[1] && fs.realpathSync(path.resolve(process.argv[1])) === fs.realpathSync(fileURLToPath(import.meta.url))) {
  if (!fs.existsSync(VITE)) { console.error('Vite is not installed in website/ (npm install there)'); process.exit(1); }
  const { files, sizes } = await buildScenes();
  for (const [id, kb] of Object.entries(sizes)) console.log(`  ${id.padEnd(14)} ${String(kb).padStart(4)} KB of JavaScript, gzipped`);
  console.log(`  (${files.length} files in public/demos/scenes/assets)`);
}
