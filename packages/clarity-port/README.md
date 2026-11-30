# @clarity-js/port

Ports React components, React Three Fiber scenes and three.js scripts to
[Clarity.js](https://clarity-js.com), by rule.

```bash
npx @clarity-js/port src/
```

Run it in the project you are porting. It reads every `.jsx` and `.tsx` file under the folder,
and every script there that builds a three.js scene, and writes a `.clarity` file beside each.
Your own files are not changed.

Every file it writes is compiled and linted, and the report says, per file, what is left for
you, with the line of the file it came from:

```
✓ src/Cart.jsx → src/Cart.clarity: compiles, nothing left to do
✓ src/Showcase.jsx → src/Showcase.clarity: compiles, nothing left to do
✓ src/Stepper.jsx → src/Stepper.clarity: compiles, nothing left to do
~ src/field.js → src/Field.clarity: compiles; 5 things left for you
    line 30: `for (let i = 0; i < 40; i++) {…`: objects made in a loop: here that is a
             <list> over data (an array of places), with one <Mesh> per row. The
             statement is kept in the component as a comment
    line 44: `const raycaster = new Raycaster();`: picking with a Raycaster: here a
             <Mesh> hears `on:click` and the pointer events (the <Scene> already has
             `events={ pointerEvents }`). The statement is kept in the component as a
             comment
    line 45: `const pointer = new Vector2();`: it uses three.js's `Vector2`, for which
             there is no rule (the math and the helpers of @clarity-js/gl are in the
             clarity-gl skill). The statement is kept in the component as a comment
    line 46: `window.addEventListener('pointermove', (e) => {…`: it uses `pointer`,
             which is not in the ported scene (made by a statement that is kept as a
             comment, or not an object a rule could place). The statement is kept in the
             component as a comment
    line 54: `hub.material.emissiveIntensity = Math.sin(time * 0.002);`: it uses
             `hub.material`: a node here is told its position, rotation, scale and
             whether it is seen. A colour or a material's setting is a prop of the
             <Mesh>, bound to a state. The statement is kept as a comment
    lint src/Field.clarity:43:5 missing-cleanup: A listener on window is started here
                                and nothing in Field stops it (removeEventListener), so
                                it lives on after the component is gone. Stop it in
                                onCleanup { }, or return a function from onMount.
✓ src/spin-top.js → src/SpinTop.clarity: compiles, nothing left to do

5 files: 4 ported, 1 with things left for you.
A port is by rule: read each file once, and use the page.
The lines above say where a rule did not reach.
```

A port is by rule: a rule either applies or it does not, and where none does the tool says so
and leaves a `// TODO(port):` remark in the file. It does not guess. Read each file once and
use the page before you delete the original.

The whole of it, with a React component and a scene before and after: [clarity-js.com/docs/porting](https://clarity-js.com/docs/porting).

## Options

| | |
|---|---|
| `clarity-port <file or folder>…` | Port these. A script you name on its own is always tried; in a folder a `.js`, `.mjs` or `.ts` file is taken only when it imports `three` and makes a `Scene`. Tests and stories are left out. |
| `--out <folder>` | Write there instead of beside each source. The files keep their places under the folder you gave. |
| `--dry` | Write nothing: only the report. |
| `--verbose` | Also say which rules were applied (an early return became a `<when>`, a model loader became `<Model>`). |
| `--json` | The report as JSON. |

It reads the files with TypeScript's JavaScript API: your project's `typescript` when it has
one with that API (TypeScript 5 or 6, or the 6.0 API as `@typescript/typescript6` beside
TypeScript 7, which has none yet), otherwise the one it came with. It compiles and lints what it
writes with your project's `@ozsarman/clarityjs` when it has one, otherwise its own.

## A React component

| React | Clarity |
|---|---|
| `function Card({ title, tone = 'plain', ...rest })`, or `props` taken apart at the top of the body | `component Card(title, tone = 'plain', ...rest)`; with TypeScript the props interface becomes the parameters' types, and a generic component keeps its type parameters |
| `useState` | `state`; `setN(n + 1)` and `setN((n) => n + 1)` become `n = n + 1`; a setter handed on as a value (`onOpen={setOpen}`) is a function that sets |
| `useMemo`, and a `const` worked out from state or props in the body | `computed` |
| `useCallback`, `useEffectEvent`, a function in the body | `action`, or a `const` |
| `useRef` on an element | `ref` (`.current` goes); any other `useRef` is a plain `let` |
| `useEffect(…, [])` | `onMount`; what it returns still cleans up |
| `useEffect(…, [a, b])` | `effect on (a, b)`; with no plain list, `effect { }`, which follows what it reads |
| `useReducer` | a `state` and an `action dispatch` |
| `useContext`, `useId` | the same names from `@ozsarman/clarityjs` |
| an early `return <p>…</p>` | `<when>` around what follows |
| `className`, `htmlFor`, `onClick`, `style={{ width: 8 }}` | `class`, `for`, `on:click`, `style={ { width: '8px' } }` (React adds `px` to a bare number; here it is written out) |
| `value={v} onChange={(e) => setV(e.target.value)}` | `bind:value={ v }` |
| `{ ok && <A /> }`, `{ ok ? <A /> : <B /> }` | `<when test={ ok }>`, with `<else>` |
| `items.map((it) => <li key={it.id}>…</li>)` | `<list items={ items } as="it" key={ it.id }>` |
| `{children}`, a prop that takes markup | `<slot />`, a named slot |
| helpers and constants beside the component | a module of their own, `Card.shared.js`, that the component imports |

Three places where the same words mean something else, and what the tool does about them:

- **A function that reads a state after setting it.** In React that read gives the value from
  before the change. Where a function does that, the port reads a `<name>Before` taken when the
  function starts, and says so. If you meant the new value, read the state itself.
- **A prop with another name inside.** `{ rows: rawRows }`, in a component that has its own
  `rows`. A Clarity parameter is called what the prop is called, so the component's own name
  moves out of its way (`ownRows`), and the report says so.
- **Text.** In JSX a line break beside a piece of text is dropped; in Clarity, as in HTML, it
  is a space. An element that holds text is written on one line so that nothing moves apart.

What has no rule, and is said: class components, your own hooks, render props,
`useImperativeHandle`, `forwardRef`, `dangerouslySetInnerHTML`, JSX kept in a variable or made
by a function, `flushSync` and `createPortal`, a props type that is imported (the parameters are
written without types), CSS-in-JS.

An import the port no longer uses is left out, name by name; one your file never used stays.

## A React Three Fiber scene

A file that imports from `@react-three/fiber` comes out as
[`@clarity-js/gl`](https://clarity-js.com/docs/graphics) markup.

| React Three Fiber | @clarity-js/gl |
|---|---|
| `<Canvas camera shadows>` | `<Scene camera shadows>`; `<color attach="background">` and `<fog>` become its `background` and `fog` |
| `<mesh>` with `<boxGeometry args={[1, 1, 1]} />` and `<meshStandardMaterial color="tomato" />` | one `<Mesh geometry="box" args={ [1, 1, 1] } color="#ff6347" />` |
| arguments that differ (a cylinder's, a torus's, a sphere's segments) | reordered, or left out and said |
| a colour name, `0xff6347` | `"#ff6347"` |
| `<ambientLight>`, `<directionalLight>`, `<pointLight>`, `<spotLight>`, `<hemisphereLight>` | the same with a capital; a spot light's angle in degrees |
| `<group>`, `<OrbitControls>` | `<Group>`, `<Orbit>` |
| `onClick`, `onPointerOver` on a mesh | `on:click`, `on:pointerover`; the scene gets `events={ pointerEvents }` |
| `useFrame((state, delta) => { ref.current.rotation.y += delta })` | `onMount { frame((delta) => { ref.rotation[1] += delta }) }` |

What has no rule, and is said: `useThree`, `useLoader` and `useTexture`, `<primitive>`, drei's
`<Html>`, `<Text>`, `<Environment>` and the like, a material of your own.

## A three.js script

A script is followed at its top level and through the function that builds its scene (the usual
`init()`, with the names declared above it). What it makes with `new` and adds to the scene becomes
markup; where each thing stands comes from `position.set(…)`, `rotation.y = …` and the like; the
camera, the background, the fog and the shadows go to `<Scene>`; `OrbitControls` is `<Orbit>`;
a model loaded with `GLTFLoader` and added to the scene is `<Model src>`. The function that ran
every frame becomes `frame()` with the same statements, and the renderer's housekeeping (its
size, the resize listener and its function, a `render()` that only draws, the frame-rate meter)
is gone, because `<Scene>` does that.

```js
// src/spin-top.js
import * as THREE from 'three';

const scene = new THREE.Scene();
scene.background = new THREE.Color('#202830');
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.1, 50);
camera.position.set(0, 2, 5);

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);

scene.add(new THREE.HemisphereLight('white', 'slategray', 1.5));

const top = new THREE.Mesh(
  new THREE.ConeGeometry(1, 2, 24),
  new THREE.MeshStandardMaterial({ color: 'gold', roughness: 0.3 }),
);
top.rotation.x = Math.PI;
scene.add(top);

const clock = new THREE.Clock();
function animate() {
  requestAnimationFrame(animate);
  top.rotation.y += clock.getDelta() * 3;
  renderer.render(scene, camera);
}
animate();
```

```clarity
// src/SpinTop.clarity, as the tool wrote it
import { HemisphereLight, Mesh, Scene, pointerEvents } from '@clarity-js/gl'
import { frame } from '@ozsarman/clarityjs/game-loop'

component SpinTop() {
  ref top
  onMount {
    frame((delta) => {
      top.rotation[1] += delta * 3;
    })
  }

  render {
    <div style={ { height: '100vh' } }>
      <Scene
        camera={ { fov: 60, near: 0.1, far: 50, position: [0, 2, 5] } }
        background="#202830"
        events={ pointerEvents }
        antialias
      >
        <HemisphereLight color="#ffffff" groundColor="#708090" intensity={ 1.5 } />
        <Mesh
          geometry="cone"
          args={ [1, 2, 24] }
          color="#ffd700"
          roughness={ 0.3 }
          ref={ top }
          rotation-x={ Math.PI }
        />
      </Scene>
    </div>
  }
}
```

What a rule cannot follow is kept in the component as a comment, with its line, and listed:
objects made in a loop or by a function of the script, a texture, a raycaster, post-processing,
and a statement that tells an object something a node here is not told (its material's colour,
say: that is a prop of the `<Mesh>`, bound to a state). The rest of the script is still ported.

Light strengths are not on the same scale in the two renderers. Look at the picture.

## How far it gets on real code

It was run over published code while it was written, and the rules above are what that taught it.
On 60 files of three React libraries (react-hot-toast, leva, react-data-grid): none stopped the
tool, every file it wrote compiles, 3 needed nothing more, 46 came out with a list (178 things in
all, most of them the library's own hooks and props types that live in another file), and 11 held
no function component. On the scripts of 15 of three.js's own examples: none stopped it, all
compile, and every one came out with a list (textures, helpers, instancing, a GUI), from 3 things
to 37. In no file did it write a name that is not there without saying so.

So: on a component or a scene that uses what the tables above name, it finishes the job. On a
large code base it does the mechanical part and hands you an exact list of the rest.

## From code

```js
import ts from 'typescript';
import { portReact, portThree, portFiles, formatReport } from '@clarity-js/port';

const { clarity, shared, components, notes } = portReact(source, { typescript: ts, filename: 'Card.tsx' });
const scene = portThree(script, { typescript: ts, filename: 'spin-top.js' });

// files and folders on disk, compiled and linted as the command does
import { compile } from '@ozsarman/clarityjs';
import { lintCode } from '@ozsarman/clarityjs/linter';
const results = portFiles(['src'], { typescript: ts, compile, lint: lintCode, write: false });
console.log(formatReport(results));
```

`notes` is a list of `{ line, level, text }`: `level` is `'done'` for a rule that was applied
and is worth knowing about, `'todo'` for what is left for a person.

## With an AI agent

What the tool leaves is the part that needs reading: a custom hook, a render prop, objects made
in a loop. The [Clarity skill](https://clarity-js.com/ai) has a porting reference
an agent follows for exactly those. Port by rule first, then hand the `TODO(port)` remarks to
the agent.

MIT © Özdemir Şarman
