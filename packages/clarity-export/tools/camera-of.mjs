// The camera of a scene's component: its sums, lifted out as a function of plain JavaScript that js2gd can carry.
// (A .clarity file is not plain JavaScript; the lines between `const portrait=` and the one that hands the result to
// the renderer are.)   node tools/camera-of.mjs <World.clarity> <out.js>
import fs from 'node:fs';
const [input, output] = process.argv.slice(2);
const w = fs.readFileSync(input, 'utf8'), from = w.indexOf('const portrait='), to = w.indexOf('if(Math.abs(api.camera.aspect');
if (from < 0 || to < 0) { console.log('camera-of: the camera lines were not found in ' + input); process.exit(2); }
fs.writeFileSync(output, `// the camera of ${input.split('/').slice(-2).join('/')}: its own sums, as a function\nexport function camera(ride,config,aspect,delta,memory){\n let side=memory.side,crane=memory.crane\n ${w.slice(from, to).trim().split('\n').map((l) => l.trim()).join('\n ')}\n memory.side=side;memory.crane=crane\n return {eye,look,fov}\n}\n`);
