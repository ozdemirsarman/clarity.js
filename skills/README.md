# Clarity.js skills

Eight skills that teach a coding agent (Claude Code, Codex, Cursor, any agent that reads
[Agent Skills](https://agentskills.io)) to build with **Clarity.js**: apps and sites, 3D scenes
and effects with its own renderer `@clarity-js/gl`, and whole games. The person asking does not
have to know Clarity.js: the skill is how the agent does.

A skill is a folder with a `SKILL.md` the agent reads when the task calls for it, plus files it
can use. Nothing in here is taken on trust: every component in these documents is compiled and
every imported name looked up by `scripts/check-skills.mjs`, the examples of the `clarity` skill
are run in the unit tests, and the 3D recipes are real modules, imported unchanged by a page in
this repository and drawn in the end-to-end tests.

| Skill | Use it when | What is inside |
|---|---|---|
| [`clarity`](clarity/SKILL.md) | anything built with Clarity.js: **start here** | the language in one worked component, what goes wrong most often, the `ai:` contract, the order to work in; `references/language.md` (the whole language), `references/recipes.md` (routes, data, a store, server rendering, forms, tests), `references/porting.md` (from React, Vue, Svelte) |
| [`clarity-gl`](clarity-gl/SKILL.md) | anything 3D | the scene as markup and by hand, materials, lights, the camera, the frame clock, the rules that bite |
| [`clarity-gl-shaders`](clarity-gl-shaders/SKILL.md) | a surface needs its own look | how a material is written, lighting your own shader, HDR, `recipes/chunks.js` (noise, voronoi, fresnel, fire, dissolve, triplanar, palette), `recipes/surfaces.js` (a studio, glass, liquid, a force field, a dissolve) |
| [`clarity-gl-vfx`](clarity-gl-vfx/SKILL.md) | something should burn, spark, splash, flash or glow | `particles.js`, `bolt.js`, `flame.js`, `ripples.js`, `lens.js` (bloom, grade, heat haze), `juice.js` (shake, pulse, hit-stop, springs) |
| [`clarity-gl-models`](clarity-gl-models/SKILL.md) | a thing has to be modelled without a model file, or a glTF model loaded and animated | `build.js`: curves, lathes, joining, painting, creases, thousands of copies in one draw call; `loadGLTF`, `<Model>`, bones and clips |
| [`clarity-gl-game`](clarity-gl-game/SKILL.md) | it is a 3D game, or anything with rules, input and an agent | the three-layer layout, a complete template game, `random.js` (seeded chance), `sfx.js` (sound with no files), the AI contract, tests |
| [`clarity-gl-polish`](clarity-gl-polish/SKILL.md) | it works and now has to look and feel finished | art direction, the review loop, `scripts/capture.mjs` (stepped screenshots, phone and desktop), the scorecard |
| [`clarity-game`](clarity-game/SKILL.md) | someone asks for a whole game, or one has to be balanced, tested and shipped | the order to work in and the test for each step: the one-page design, rules first, a first playable, `scripts/playtest.mjs` (hundreds of games with no browser, judged against targets), replays as tests, accessibility, agents over MCP, the checklist |

## For an assistant with no skills folder

Give it one file and say what you want built:

- **https://clarity-js.com/clarity-skill.txt**: the `clarity` skill and its three references.
- **https://clarity-js.com/llms.txt**: the language alone.

In a project made with `npm create clarity`, `AGENTS.md` already points the agent at the skill
that came with the installed package (`node_modules/@ozsarman/clarityjs/skills/clarity/`).

## Install

```sh
npx skills add https://github.com/ozdemirsarman/clarity.js
```

or copy the folders you want into your agent's skills directory (`.claude/skills/`,
`.agents/skills/`, …). `clarity` is the one to start with; the 3D skills assume `clarity-gl`.

The recipes import only from `@clarity-js/gl`. Copy a recipe file next to your code and use it;
change it freely, they are meant to be read.

## Made with it

**Storm in a Tea Glass** (`website/demos-src/src/TeaStorm.clarity`, on clarity-js.com under
Showcase): four kinds of weather in one glass of tea, and a second face for each when the tea is
stirred. Steam and a whirlpool, a thunderstorm and a waterspout, hard frost and a blizzard, a
flambé and a fire whirl. The particles, the lightning, the flames, the ripples on the tea, the
lens and the timing around a strike are this pack's recipes as they are; the glass is turned on
`build.js`'s lathe; the sound is `sfx.js`; an agent brews through the AI contract. No model files,
no textures, no three.js.

**Zoa Garden** (`website/demos-src/src/ZoaGarden.clarity`): the same recipes in a dark room. A reef
tank whose polyps are one instanced shape bent in the vertex shader; `lens.js` blooms what glows
under blue light, `particles.js` is the dust, the bubbles and the sparks, `sfx.js` is the pump and
the patter of food, and the rules are a seeded sim that a Node test plays to the end.

**The Lagoon Wakes** (`website/demos-src/src/Lagoon.clarity`): the same recipes in daylight. A
reef lagoon seen from the air where feeding the water brings corals, fish, a manta, a turtle,
sharks and at last a pod of orcas. `ripples.js` bends the sea bed and carries the wakes,
`particles.js` is the spray, the whale's breath and the plankton, `build.js` models every animal
from lathes and plates and draws the fish, the corals and their shadows as instanced copies,
`lens.js` photographs it and `sfx.js` is the surf.

## What the pack does not cover yet

The 3D recipes draw with WebGL2 and do not use what the renderer has gained since 0.15: voxels,
Gaussian splats, volumes, light from an environment, text, particles on the GPU, glass, mirrors,
area lights, packed models and pictures, WebGPU and WebXR. Those are described in the
renderer's README (`packages/clarity-gl/README.md`) and in `references/language.md` §15 to §18.
