# @clarity-js/audio

Sound for games on the web: effects made from numbers or loaded from files, music that fades,
sounds that have a place, buses and one volume for all. Web Audio underneath, no dependencies,
and it works with or without [Clarity.js](https://clarity-js.com).

```
npm i @clarity-js/audio
```

```clarity
import { audio, sfx } from '@clarity-js/audio'

component Game() {
  state volume = 0.8
  const coin = audio.sound(sfx.coin())                 // made from numbers: no file to ship
  const jump = audio.sound("/sfx/jump.ogg")            // or a file: it loads in the background
  const theme = audio.music("/music/theme.ogg")

  effect { audio.volume = volume }
  onMount { theme.play({ fade: 1 }) }

  render {
    <button on:click={ coin.play() }>Coin</button>
    <button on:click={ jump.play({ rate: [0.95, 1.05] }) }>Jump</button>
    <input type="range" min="0" max="1" step="0.05" bind:value={ volume } />
  }
}
```

## The first touch

A browser plays nothing until the person has touched the page. That is taken care of:

- The sound system is made the first time something is played, never at import.
- The first tap or key lets sound through. A sound asked for in that same click is heard.
- An effect asked for long before the first touch is let go unheard. (A waiting context keeps no
  time, so without this every sound asked for so far would come out together at the first click.)
- Music asked for early waits, and starts when sound is let through.
- Files are unpacked without the playing context, so they can load before anyone touches anything.

`audio.state` is `'waiting'`, `'running'`, `'paused'` or `'off'` (no sound here: a server, an old
browser); `audio.onState(fn)` hears of changes, for a "tap to start" notice. `audio.unlock()` does
by hand what the first touch does.

## Sounds made from numbers

A recipe is plain data, and `renderSound(recipe)` turns it into samples with no Web Audio at all:
the same recipe gives the same samples anywhere, so a test can listen to a sound by reading it.

```js
audio.sound({ wave: 'square', freq: [880, 1320], time: 0.12, release: 0.08 }).play()
```

| Field | What it does |
|---|---|
| `wave` | `'sine'`, `'square'`, `'saw'`, `'triangle'`, `'noise'` |
| `freq` | Hz, a note (`'A4'`, `'C#5'`), or `[from, to]`: it slides. For noise: how many times a second it changes (left out: hiss) |
| `time`, `attack`, `release` | How long, and the seconds it takes to rise and to fall |
| `volume`, `punch` | 0 … 1 (0.5); `punch` makes the start louder |
| `duty` | How much of a square wave is high |
| `vibrato` | `[semitones, times a second]` |
| `steps`, `stepTime` | Jump by these semitones as it goes: a coin, an arpeggio |
| `filter`, `q`, `highpass` | A low-pass at Hz or `[from, to]` (it sweeps), how much it rings; a high-pass |
| `noise`, `seed` | Hiss mixed in; another run of chance |
| `layers` | Recipes sounding together, each `at` seconds in |

Ready-made: `sfx.coin()`, `jump`, `laser`, `hit`, `explosion`, `powerup`, `hurt`, `blip`, `step`.
Each takes a number and gives another take of the same kind of sound: `sfx.laser(4)`. They return
recipes, so spread one and change what you like. `tune('C5 E5 G5 . C6', { step: 0.1 })` makes a
recipe from notes (`.` a rest, `-` holds the note before it).

## Playing

```js
const v = hit.play({ volume: [0.7, 1], rate: [0.9, 1.1], pan: -0.3 })
v.volume = 0.5; v.stop(0.2)                          // a voice can be changed and stopped; v.ended resolves when it is over
```

`play()` takes `volume`, `rate`, `detune` (each a value or `[least, most]`: a little chance keeps
a repeated sound from sounding like a machine), `pan`, `position`, `loop`, `delay`, `offset`,
`fadeIn`. A sound may play over itself; `voices` (8) is how many at once, the oldest giving way,
and `gap` (0.03 s) is the least time between two starts, so twenty coins picked up in one frame
are one sound and not a bang.

## Music

```js
const theme = audio.music('/music/theme.ogg', { volume: 0.5 })
const boss = audio.music('/music/boss.ogg')
theme.play({ fade: 1 })
boss.play({ fade: 2 })       // the theme goes out over the same two seconds
boss.pause(); boss.play()    // goes on from where it was
```

One piece at a time, looping unless told not to. A file is unpacked whole, so its loop has no
gap; that costs memory (about 20 MB a minute of stereo), so keep long pieces short or mono.

## Volume

```js
audio.volume = 0.6; audio.muted = true
audio.bus('music').volume = 0.4          // 'sfx' and 'music' are there from the start; another name makes another bus
audio.pause(); audio.resume()            // a paused game: every sound stops in place
```

A tab that is not being looked at falls silent by itself (`pauseWhenHidden: false` to stop that).

## A sound that has a place

```js
audio.listener.follow(camera)                         // each frame: the ears are where the camera is
const hum = engine.play({ loop: true, position: [4, 0, -2] })
hum.position = [x, y, z]                              // as it moves
```

`follow` takes anything with a `position` and a `view` matrix, which is what a
[`@clarity-js/gl`](https://www.npmjs.com/package/@clarity-js/gl) camera is. A sound to the right
is louder in the right ear and fades with distance (`refDistance`, `maxDistance`, `rolloff`;
`hrtf: true` for the slower, rounder kind of placing).

## Testing

```js
const audio = createAudio({ context: new OfflineAudioContext(2, 44100, 44100) })
audio.sound(sfx.coin()).play()
const heard = await audio.context.startRendering()    // the samples that would have been heard
```

`audio.played` keeps the last 64 sounds asked for and `audio.heard('coin')` counts them, heard or
not, so a replay test can say "the coin sound played three times" on a machine with no sound card.
Where there is no Web Audio at all, everything is silent and nothing throws.

## Not in it

Streaming long files without unpacking them, effects such as reverb and echo, recording, and
music sequenced from patterns beyond `tune()`.

MIT
