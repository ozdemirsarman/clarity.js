---
name: clarity-gl-polish
description: Make a Clarity.js 3D scene, effect or game look and feel finished - art direction, lighting and colour, composition for phone and desktop, the capture-and-review loop with stepped headless screenshots, a scorecard, and performance on phones. Use when a @clarity-js/gl scene works but looks flat, amateur, cluttered, too dark, too bright or cheap, before showing it to anyone, and whenever you need to see what you built.
---

# clarity-gl-polish: from "it works" to "it is finished"

Code that draws the right things is the first third of the work. The rest is looking at the
picture, naming what is wrong with it, and fixing the worst thing, again and again. An agent
that never looks at its own output ships the first third.

## The loop

1. **Capture.** Take pictures at the moments that matter, on a phone-shaped and a desktop-shaped
   screen, with `scripts/capture.mjs` (below). Same command, same pictures, every time.
2. **Look**, at the contact sheet first, small. Ask in this order: can I tell what it is in one
   second? Where does my eye go? What is the brightest thing, and should it be? Then open single
   pictures for detail.
3. **Name the single worst thing** in plain words ("the glass disappears into the background",
   "the controls cover the subject on a phone", "everything is the same brightness").
4. **Fix only that.** One change, sometimes two. Not five: you will not know which one helped.
5. **Capture again and compare** with the previous sheet. Better: keep it. Not better: undo it.
6. Stop when the scorecard (`references/scorecard.md`) has no item under 3 and you can no longer
   name a worst thing in one sentence. Expect ten to thirty rounds for something good.

### `scripts/capture.mjs`

```sh
node scripts/capture.mjs http://localhost:5173/ --at 0.5,3,8 --start "clarity.game().act('start')" --name before
node scripts/capture.mjs http://localhost:5173/ --at 3 --each "clarity.game().act('stir', 1, 1)" --size 390x844 --name stirred
```
It opens the page in a headless browser, pauses Clarity's clock, runs `--start` once, steps the
clock to each time in `--at` (running `--each` before every step: hold an input down), and saves
one PNG per moment and screen, plus `<name>-sheet.png` with all of them. It prints draw calls
and triangles a frame, and any page error. It exits non-zero if the page had errors.

The page must expose its clock: `window.clarity = { clock, … }` (the game skill's bridge), and
`scene: () => api` if you want the numbers. It needs Playwright (`npm i -D playwright`); it draws
with a software GPU, so it works on a server, slowly: a few seconds a frame for a heavy scene.
Step straight to the moments you need. To get to a late moment fast, give the page a way to step
its simulation without drawing and call it from `--start`.

Look at the pictures themselves, not at their file sizes or at numbers about them.

## What makes a picture look finished

**One subject.** Decide what the picture is of. Everything else is quieter than it: darker,
less saturated, less sharp, or simply not there. If you cannot say what the subject is, neither
can the viewer.

**Light from one main side.** A key light from the front-left or front-right, 30–50° up; a
weaker fill or rim from behind on the other side, in a different colour temperature (warm key,
cool rim, or the reverse); a dim ambient. Flat lighting from the camera is the commonest reason a
scene looks like a default scene. Lit sides of the subject land at 0.4–0.8 linear; shadows stay
above 0.02 (pure black holes read as errors).

**A background that is not empty and not busy.** A gradient, a horizon, a far wall falling into
darkness, soft out-of-focus lights. The subject must separate from it in brightness: light on
dark, or dark on light, at the silhouette. A vignette (`lens.look.vignette` 0.5–0.8) holds the
eye in.

**A palette of three.** One dominant colour (most of the frame, usually dark or neutral), one
secondary, one accent used on under a tenth of the frame for what matters (the thing to collect,
the danger, the button). Warm against cool is the safe contrast. Saturation goes on the accent,
not on everything.

**Brightness with headroom.** Only light sources and their glints go over 1 and bloom. If half
the frame blooms, nothing does: raise the bloom threshold or lower the lights. Bloom strength
0.4–0.7. Then tone-map (the lens does) and check that white things are not burnt flat: you
should still see shape in the brightest object.

**Materials that differ.** Rough next to smooth, matte next to shiny. Give every object one
readable property: glass has a bright edge, metal a streak, wood a grain, liquid a glow from
behind. Three materials that all look like the same grey plastic are one material.

**Contact.** Things sit on things: a shadow or a dark patch under every object, a reflection or
glow where light would spill. Floating objects are the second commonest "default scene" tell.

**Motion at rest.** Something small always moves: steam, dust in the light, a slow camera drift
(a few degrees over ten seconds), a flicker. A perfectly still 3D scene looks like a still.

**Type and UI that belong.** One typeface family, two or three sizes, the HUD in the corners or
the bottom third, never across the subject. Buttons at least 44 px. The palette's accent for the
primary action only. Text contrast at least 4.5 : 1 against whatever can be behind it (give
floating text a soft dark backing).

## Phone first

Most people will open it on a phone held upright. Capture at 390×844 every round.

- The subject is centred and fills 40–60 % of the height. An upright screen shows less to the
  sides: move the camera back 15–20 % and look a little lower than on a desktop
  (`aspect < 1` → adjust; see `step()` in `website/demos-src/src/teastorm/engine.js`).
- Controls live in the bottom third, reachable by one thumb, and never cover the subject:
  frame the subject in the upper two thirds.
- Detail finer than two pixels shimmers. Fine noise, thin lines and small sparks need to be
  bigger on a phone than feels right on a desktop.
- Cap `dpr` at 1.5. Offer a low-quality switch (`#low`) that halves particles and drops MSAA,
  or hand `<Scene>` a dial: `createQuality()` lowers resolution, shadows and the lens together,
  steps down by itself when frames run long, and `quality.use('steps')` feeds shader loops.

## Feel

- Every input has an answer within one frame: a sound, a movement, a highlight.
- Every important event has several layers and three beats (`clarity-gl-vfx`).
- Camera moves ease in and out (`damp`), and never snap except on a cut.
- The first screen is the picture itself with a title over it and one obvious button, not a
  menu. The first ten seconds show what the thing does without a paragraph of text.
- Sound: a bed, events, a reward (`clarity-gl-game`, `sfx.js`). Silence reads as broken.

## Performance is part of polish

A beautiful scene at 20 frames a second is not finished. Budgets for a mid-range phone: under
about 100 draw calls and 300 000 triangles a frame, 2 000 particles, one lens, `dpr` ≤ 1.5.
`capture.mjs` prints the first two. Then check on a real phone: the lens recipe lowers its own
resolution when frames run long (`effects.scale` tells you how far it went; under 0.8 means the
scene is too heavy). Cheapest wins, in order: fewer full-screen blended layers, lower `dpr`,
fewer and bigger particles, instancing, smaller shadow map, half-size passes.

## Common "it looks cheap" causes, and the fix

| Symptom | Cause | Fix |
|---|---|---|
| grey, flat, "default 3D" | light from the camera, ambient too high | one key from the side, ambient under 0.05, a coloured rim |
| washed out | everything near white, bloom on half the frame | darken the background, albedo ≤ 0.8, bloom threshold 1 |
| muddy, too dark | no fill, shadows at zero, exposure low | a dim cool fill, a floor bounce, `lens.look.exposure` 1.1–1.3 |
| plastic toys | every surface the same roughness, no variation | vary roughness 0.2–0.9, add a little noise to colour and roughness |
| busy, tiring | too many saturated colours, sharp everywhere | a palette of three, darken or blur what is not the subject |
| pasted-on effects | fire, sparks and lightning light nothing | drive a light and the lens flash from the effect |
| floating objects | no contact shadow | a shadow map, or a soft dark blended disc underneath |
| jagged edges | no multisampling, thin geometry | the lens recipe's MSAA (high quality), thicker shapes, `antialias` on `<Scene>` without a lens |
| shimmering | detail under two pixels | bigger features, fade fine noise with distance |
| a stiff camera | linear moves, no drift | `damp` towards targets, a slow orbit of a few degrees |

## Before showing it

- [ ] Contact sheets for phone and desktop at the three most important moments, looked at.
- [ ] `references/scorecard.md` filled in honestly; nothing under 3.
- [ ] No page errors, no warnings from Clarity in the console.
- [ ] Draw calls and triangles within budget; checked on a real phone if one is at hand.
- [ ] Text on screen read once for spelling, and for whether a stranger would understand it.
- [ ] Someone who has not seen it can tell what it is, and what to do, within five seconds.
