# Clarity.js interactive scenes

Three games and a concert lighting desk, each one a page on the site's showcase. All four run in the browser with Clarity.js. The interfaces are `.clarity` components; the runtime comes from `@ozsarman/clarityjs`, `@clarity-js/gl` and `@clarity-js/audio`, taken straight from this repository's sources.

| Scene | Mouse and touch | Keyboard |
|---|---|---|
| The Last Ferry | Pick a speed on the engine telegraph, turn the rudder to port or starboard, throw the line once you are slow. You can take the helm back from the autopilot. | ↑ ↓ telegraph, ← → rudder, H horn, C camera, Space line |
| Glass Furnace | Hold Blow and Heat. Pick a band and widen or narrow it with the tongs. Cool the glass and it fills with tea and goes onto your shelf. | Space blow, H heat, 1–3 band, ↓/↑ narrow/widen, ←/→ turn |
| Orbital Mail | Drag and release to launch, or use the angle and power sliders. You have one correction burn in flight. | ↑/↓ angle, →/← power, Space launch or burn, R retry |
| Light Desk | Pick a coloured cue and drag it to move its start. Set colour, brightness, beam angle and fade on the right. Touch the ruler or the waveform to jump to any moment of the rehearsal. | Space play/pause, Home back to the start, ← → quarter second, Shift + arrow one second, ⌘/Ctrl + Z undo |

The scene panel shows the drawing backend, draw calls and triangles a frame. You can switch the atmosphere or particles and see the result live, and save the frame the engine drew. In browsers with WebGPU a link opens the scene on the second backend. When a WebXR headset is found, a VR button appears.

## How the picture is made

**The Last Ferry.** The modelled ferry, passengers, pier, quay and gulls are drawn in real time. The sea shader works out the waves, the wake and the broken reflections. Volumetric fog, GPU funnel smoke and spray, pier lamps, shadows and HDR bloom finish the scene. The distant Istanbul skyline is a picture texture. The autopilot reaches the same rudder and telegraph actions as the player through Clarity's agent contract.

**Glass Furnace.** Nine sections shaped by the player set the inner and outer walls of the glass. Refraction, area lights, depth of field, contact shadows, the heated volume, sparks and the light patterns on the bench are all live. The bench's wood grain is a picture texture. Finished glasses keep their profiles and colours in this browser's local storage.

**Orbital Mail.** Every planet's pull changes the capsule's speed and heading. The predicted shot and the real flight use the same physics. Planets, ring and atmosphere layers, stars, ship, receiver and flight trail are drawn with Clarity. The sounds of all three games are synthesised.

**Light Desk.** Ultraviolet is an original 16-bar electronic track at 120 BPM. You can move, delete or add to its 32 light cues. Picking a cue shows what the desk does across its fade. Go back to the start and press Play to hear the rehearsal from the top. Load the original set brings the first score back, and you can undo that too. A score you edit comes back when the page reloads in the same browser. The stage set, beams and fixtures are live 3D; the waveform comes from the track's own samples, synthesised with Clarity Audio.

## Scenes with a page of their own

Twelve scenes bring their whole screen with them: no shell and no shared styles. Their page is `solo.html` and `src/solo.js`; in `src/shared/exhibits.js` they are marked `solo`. Each opens in English and has a TR button for the Turkish it was written with.

| Scene | What you do |
|---|---|
| Vesper Mere | Ring the three chimes of a skiff on an underground lake. When all three have sounded, a luminous ray comes up. Keys 1–3. |
| Afterglow Skate | Watch a rooftop skate line or ride it: ← → carve, Space ollie, X kickflip, land on the rail to grind. C changes the camera. |
| Cloudwake Sushi | Three travellers at an airship terminal each ask for a plate. Pick it from the moving belt. |
| Sunspool Relay | A fennec courier runs a desert observatory. Time three leaps with Space to carry a beam across the valley. |
| Soft Taxonomy, Rose Meridian, Ember Window, Bellwater Dispatch, Sounding Line, Kite Orchard, Tidal Orrery, Mothlight Press | Eight studies on one viewer (`src/exhibit/`): three choices (keys 1–3), one slider, one button (Space), notes (I). Drag to look, scroll or pinch to zoom. |

The pictures these scenes are painted over were made for them; each scene's notes name the work that inspired it. All twelve declare an agent contract with the controls a person has.

## Building

`npm run build:scenes` in `website/` builds every scene's page into `website/public/demos/`. Each scene's rules have their own tests, run from the repository root with the packages taken from its sources: `node --import ./website/demos-src/scenes/test/register.mjs --test website/demos-src/scenes/src/*/rules.test.js` (also `npm run test:scenes`).

Open a page with `?agent` to connect your own local MCP client: the components report their readable state and the game actions you can take with `ai:readable` and `ai:actionable`. Add `?gpu` to draw with WebGPU.

The fonts (DM Sans, Cormorant Garamond, IBM Plex Mono) are under the SIL Open Font License; the licences are in `public/fonts/`.
