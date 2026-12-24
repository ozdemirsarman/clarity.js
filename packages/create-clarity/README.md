# create-clarity

Scaffold a new [Clarity.js](https://github.com/ozdemirsarman/clarity.js) app in seconds.

```bash
npm create clarity@latest my-app
# or
npx create-clarity my-app
```

Run with no arguments for a fully interactive setup:

```bash
npm create clarity@latest
```

## What you get

An interactive prompt lets you pick:

- **Template** — Basic (client-rendered SPA), SSR (server-side rendering + hydration) or Game (a small 3D game, see below)
- **Add-ons** — TypeScript, Router, i18n, Testing, Mobile (any combination; Mobile is for the single-page template)

The generated project is a ready-to-run Vite app wired to the Clarity compiler,
with a working counter component that demonstrates `state`, `beforeMount` and
`onMount`.

## Non-interactive / CI

Pass flags to skip the prompts:

```bash
npx create-clarity my-app --ssr --ts --router --i18n --testing
npx create-clarity my-app -y          # all defaults, no prompts
```

| Flag | Effect |
|------|--------|
| `--spa` / `--ssr` / `--game` | choose template |
| `--ts`, `--typescript` | add TypeScript |
| `--router` | add the router |
| `--i18n` | add internationalization |
| `--testing` | add tests: Vitest with jsdom, through the project's own Vite config, so a test imports a `.clarity` file |
| `--mobile` | an iOS and Android app of the same code with [Capacitor](https://capacitorjs.com) and `@clarity-js/mobile`: a small market list that works offline and asks for no permission when it opens; the components import `#device`, which is the browser in `npm run build` and the phone in `npm run build:mobile`. `npx cap add ios`/`android` once, then `npm run native`, or `npx clarity mobile doctor\|sync\|build\|verify` |
| `-y`, `--yes` | accept defaults, no prompts |
| `--local <path>` | use a local clarity-js checkout (`file:` dependency) — handy for development |

Every template also gets `AGENTS.md` (and a `CLAUDE.md` that points at it): it tells a coding
agent that the project is written in Clarity.js and that the skill for it came with the
installed package (`node_modules/@ozsarman/clarityjs/skills/clarity/SKILL.md`). You do not have
to have learnt the language to ask for a change.

## After scaffolding

```bash
cd my-app
npm install
npm run dev
```

Zero runtime dependencies — `create-clarity` uses only Node built-ins, so it
starts instantly via `npm create` / `npx`.

## A game

```bash
npm create clarity@latest my-game -- --game
cd my-game && npm install
npm run dev        # play it
npm test           # the rules, played with no browser
npm run balance    # 24 games on 24 seeds: how they went
```

A small 3D game that is whole, to change until it is yours:

- `src/rules.js`: the game itself, as plain numbers and chance from a seed. No page, no clock.
- `src/Game.clarity`: the page. A `<Scene>` from [`@clarity-js/gl`](https://www.npmjs.com/package/@clarity-js/gl)
  bound to state, keys, a gamepad, an on-screen stick and tilt, sounds made from numbers by
  [`@clarity-js/audio`](https://www.npmjs.com/package/@clarity-js/audio), a burst of particles.
- `test/rules.test.js`: six tests that play the rules in Node.
- An `ai:` contract, so an agent can play: `clarity.game().act('steer', 1, 0)`.

Built, the whole game is one script of about 44 KB gzipped. The add-on flags do not apply to it.
