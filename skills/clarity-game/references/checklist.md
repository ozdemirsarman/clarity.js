# Done means

Go through this before calling a game finished. Every line is something to try, not to believe.

## It plays
- [ ] A stranger starts a game within five seconds of seeing it, with no instructions read.
- [ ] One thumb is enough on a phone; keys and a gamepad work on a desk.
- [ ] Something happens in the first three seconds, and the first point comes within ten.
- [ ] Losing is the player's fault and they can say why.
- [ ] "Play again" is one tap from the end, and there is a reason to tap it (a best score at least).
- [ ] It works in portrait and in landscape, or says which it wants.
- [ ] Pause exists (or the game stops when the tab is hidden), and nothing is lost by it.

## It feels
- [ ] Every action is answered within a frame: a sound, a movement, a flash.
- [ ] The state can be read with the sound off, and with the screen in sunlight.
- [ ] There is a mute button, and the first sound waits for the first touch.
- [ ] It holds its frame rate on a three-year-old phone (the quality dial is on the scene).

## It is fair
- [ ] `playtest.mjs` passes on at least 48 seeds with the targets from the design.
- [ ] A worse player than `advise` still scores.
- [ ] No seed ends a game before the player has done anything.

## It stays working
- [ ] `npm test` plays the rules in Node: one test a rule, one a bug found by playing.
- [ ] A recorded game replays to the same end.
- [ ] One browser test starts a game, plays it through the contract and reads the score off the page.
- [ ] The same seed gives the same game (no `Math.random()`, no `Date.now()` in the rules).

## It is open
- [ ] `ai:readable` is what a player can see; `ai:actionable` what a player can do; nothing else.
- [ ] An agent has played it over `clarity mcp` and its confusions were fixed.
- [ ] The scene has a `label`; what happens is announced; every button is a real button.
- [ ] Nothing depends on colour alone.

## It ships
- [ ] `npm run build`, and the page in `dist/` runs from a plain file server.
- [ ] The script is the size you expect (the template game is about 44 KB gzipped).
- [ ] The page has a title, an icon, and says what the game is to someone who shares the link.
