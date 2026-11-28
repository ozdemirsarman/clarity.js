# Clarity.js 3D skill pack

Six skills that teach a coding agent (Claude Code, Codex, Cursor, any agent that reads
[Agent Skills](https://agentskills.io)) to build 3D scenes, effects and small games with
**Clarity.js and its own renderer, `@clarity-js/gl`**: WebGL2, no dependencies, no three.js.

A skill is a folder with a `SKILL.md` the agent reads when the task calls for it, plus files it
can use. The recipes in here are real modules, not snippets in a document: every one of them is
imported, unchanged, by a page in this repository and drawn in the end-to-end tests.

| Skill | Use it when | What is inside |
|---|---|---|
| [`clarity-gl`](clarity-gl/SKILL.md) | anything 3D with Clarity.js: start here | the scene as markup and by hand, materials, lights, the camera, the frame clock, the rules that bite |
| [`clarity-gl-shaders`](clarity-gl-shaders/SKILL.md) | a surface needs its own look | how a material is written, lighting your own shader, HDR, `recipes/chunks.js` (noise, voronoi, fresnel, fire, dissolve, triplanar, palette), `recipes/surfaces.js` (a studio, glass, liquid, a force field, a dissolve) |
| [`clarity-gl-vfx`](clarity-gl-vfx/SKILL.md) | something should burn, spark, splash, flash or glow | `particles.js`, `bolt.js`, `flame.js`, `ripples.js`, `lens.js` (bloom, grade, heat haze), `juice.js` (shake, pulse, hit-stop, springs) |
| [`clarity-gl-models`](clarity-gl-models/SKILL.md) | a thing has to be modelled without a model file | `build.js`: curves, lathes, joining, painting, creases, thousands of copies in one draw call |
| [`clarity-gl-game`](clarity-gl-game/SKILL.md) | it is a game, or anything with rules, input and an agent | the three-layer layout, a complete template game, `random.js` (seeded chance), `sfx.js` (sound with no files), the AI contract, tests |
| [`clarity-gl-polish`](clarity-gl-polish/SKILL.md) | it works and now has to look and feel finished | art direction, the review loop, `scripts/capture.mjs` (stepped screenshots, phone and desktop), the scorecard |

## Install

```sh
npx skills add https://gitlab.com/ozsarman/clarity.js
```

or copy the folders you want into your agent's skills directory (`.claude/skills/`,
`.agents/skills/`, …). Each skill stands on its own; `clarity-gl` is the one the others assume.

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

## What the pack does not cover yet

glTF models and skeletal animation (the renderer does not load them yet), image-based lighting
from a photograph, picking a mesh by clicking on it, WebGPU.
