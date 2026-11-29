/**
 * Culling of copies (packages/clarity-gl/src/cull.js): the side that needs no GPU. With WebGL2
 * the page itself looks at every copy; that, the node and its twin, and <Culling> in a scene are
 * tested here. The compute pass, the picture of depth and the count the GPU keeps are tested on
 * a real GPU: tests/e2e/cull-bench.js.
 */

import { assert, assertEqual, flush } from './harness.js';
import { glForTests } from './scene.js';

export const tests = [];
const t = (name, fn) => tests.push({ name, fn });

// copies of a unit box at the given places ([x, y, z] or [x, y, z, scale])
function copiesOf(G, places) {
  const data = new Float32Array(places.length * 16);
  places.forEach((p, i) => { const o = i * 16, s = p[3] ?? 1; data[o] = data[o + 5] = data[o + 10] = s; data[o + 15] = 1; data[o + 12] = p[0]; data[o + 13] = p[1]; data[o + 14] = p[2]; });
  const tri = G.box(1, 1, 1);
  return new G.Geometry({ attributes: { position: { data: tri }, normal: { data: G.normals(tri) }, instanceMatrix: { data, size: 16, instanced: true } }, instances: places.length });
}
const eye = (G, from = [0, 0, 0], to = [0, 0, -1]) => { const c = new G.Camera(); c.perspective(60, 1, 0.1, 100); c.place(from, to); return c; };

t('CU1: with WebGL2 the page leaves out the copies that are outside the picture: by the ball round each, where its copy and its node put it and as large as they make it', async () => {
  const { G } = await glForTests();
  const renderer = { backend: 'webgl2', lost: false }, lights = G.createLights();
  // in front; behind; far left; beyond the far side; just outside the right edge; far left but sixty wide
  const geo = copiesOf(G, [[0, 0, -5], [0, 0, 5], [-50, 0, -5], [0, 0, -150], [4.2, 0, -5], [-50, 0, -5, 60]]);
  const node = new G.Node(geo, G.basic(lights, {})), root = new G.Node(); root.add(node); root.updateWorld(null);
  const cull = G.cullCopies(renderer, node), twin = cull.twin, shown = twin.geometry;
  assert(node.children[0] === twin && twin.material === node.material && twin.pickable === false && twin.cull === false, 'a twin under the node, with its material');
  assertEqual(node.layers + ',' + twin.layers, '0,1', 'the picture shows the twin; the node itself keeps only what else it does (shadows, clicks)');
  assert(shown.attributes.position.shared[0] === geo && shown.count === 36 && shown.instances === 0, 'the same shape, from a list of copies of its own');
  const camera = eye(G);
  cull.update(camera);
  assertEqual(shown.instances, 2); assertEqual(await cull.drawn(), 2); assertEqual(cull.count(), 6);
  const d = shown.attributes.instanceMatrix.data;
  assertEqual([d[12], d[14], d[16 + 12], d[16]].join(), '0,-5,-50,60', 'the one in front and the large one that reaches in, side by side');
  // the edge: a ball's width inside or outside
  const r = Math.hypot(0.5, 0.5, 0.5), edge = 5 * Math.tan(Math.PI / 6);
  const at = (x) => { const g = copiesOf(G, [[x, 0, -5]]), n = new G.Node(g, G.basic(lights, {})); n.updateWorld(null); const c = G.cullCopies(renderer, n); c.update(camera); return c.twin.geometry.instances; };
  assertEqual(at(edge + r * 1.1) + ',' + at(edge + r * 1.3), '1,0', 'a copy is kept while its ball still touches the picture');
  // the node's own place and size count
  node.position = [50, 0, 0]; root.updateWorld(null); cull.update(camera);
  assertEqual(shown.instances, 2, 'moved fifty to the right: the two that were far left are in front now');
  assertEqual([d[12], d[16 + 12]].join(), '-50,-50');
  node.position = [0, 0, 0]; node.scale = [-1, 1, -1]; root.updateWorld(null); cull.update(camera);
  assertEqual(shown.instances + ',' + d[14], '2,5', 'the node turned half round: the copy that was behind is in front (and the large one still reaches in)');
  node.scale = [1, 1, 1]; root.updateWorld(null);
  cull.update(eye(G, [0, 0, 0], [0, 0, 1]));
  assertEqual(shown.instances + ',' + d[14], '2,5', 'the eye turned round: the one that was behind it (and the large one, whose ball still reaches round)');
  // bounds of one's own
  const tight = G.cullCopies(renderer, new G.Node(copiesOf(G, [[edge + r * 1.1, 0, -5]]), G.basic(lights, {})), { bounds: { center: [0, 0, 0], radius: 0.01 } });
  tight.twin.parent.updateWorld(null); tight.update(camera);
  assertEqual(tight.twin.geometry.instances, 0, 'bounds given by hand are used instead of the shape\'s');
  cull.dispose();
  assert(node.children.length === 0 && node.layers === 1, 'disposed: the node is as it was');
  let said = ''; try { G.cullCopies(renderer, new G.Node(new G.Geometry({ attributes: { position: { data: G.box(1, 1, 1) } } }), G.basic(lights, {}))); } catch (e) { said = e.message; }
  assert(/instanceMatrix/.test(said), 'a mesh that is not drawn in copies is refused: ' + said);
  const none = G.occluders(renderer);
  none.draw(root, camera);
  assert(none.ready === false, 'with WebGL2 there is no picture of depth: nothing is taken as hidden');
});

t('CU2: <Culling> in a scene finds the meshes drawn in copies, culls them before every picture, and lets go when it is taken out', async () => {
  const { G, mountWith, find } = await glForTests();
  globalThis.__copies = new G.Node(copiesOf(G, [[0, 0, -5], [0, 0, 500], [-300, 0, -5], [1, 0, -8]]), null);
  globalThis.__copies.name = 'crowd';
  globalThis.__cullRef = null;
  const m = await mountWith(`
    component App() {
      state on = true
      state from = 0
      render {
        <div>
          <button id="off" on:click={ on = false }>{ "off" }</button>
          <button id="turn" on:click={ from = 600 }>{ "turn" }</button>
          <Scene camera={ { position: [0, 0, from], lookAt: [0, 0, from - 1], far: 200 } } onCreated={ globalThis.__created }>
            <when test={ on }><Culling ref={ (h) => { globalThis.__cullRef = h } } /></when>
            <Primitive object={ globalThis.__copies } />
            <Mesh name="wall" geometry="box" position={ [0, 0, -20] } />
          </Scene>
        </div>
      }
    }`, {}, 'Culling');
  const crowd = globalThis.__copies; crowd.material = G.basic(m.api().lights, {});
  m.step();
  const twin = crowd.children.find((n) => n.twinOf === crowd);
  assert(twin && twin.geometry.instances === 2 && crowd.layers === 0, 'the copies in front of the eye are drawn through a twin: ' + (twin && twin.geometry.instances));
  assertEqual(await globalThis.__cullRef.drawn() + '/' + globalThis.__cullRef.count(), '2/4');
  assert(find(m.scene, 'wall').layers === 1, 'what hides things is left as it was after the picture');
  m.app.querySelector('#turn').click(); await flush(); m.step(); m.step();
  assertEqual(twin.geometry.instances, 1, 'the eye moved far back: only the copy that was behind it is near enough to be in the picture');
  m.app.querySelector('#off').click(); await flush(); m.step();
  assert(!crowd.children.includes(twin) && crowd.layers === 1, 'taken out: the mesh draws all its copies again');
  m.unmount(); delete globalThis.__copies; delete globalThis.__cullRef;
});
