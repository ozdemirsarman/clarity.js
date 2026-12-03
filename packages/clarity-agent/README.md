# @clarity-js/agent — Clarity Agent

An open-source coding agent that builds **websites, web apps, dashboards and games** with [Clarity.js](https://clarity-js.com),
on **your own model**. It knows Clarity before it starts: it looks things up in the language reference, checks every
component with the compiler, renders it as a server would, looks at the page in a headless browser, and makes games with
Clarity's engine and its bots. **Dream Engine** turns one sentence into a design. **Connectors** make the images, 3D models,
video, voice and music the project needs, priced and asked first.

```sh
npm install -D @clarity-js/agent
npx clarity keys set anthropic            # or deepseek, kimi, minimax, qwen, glm, mistral, gemini, openai … (kept on this computer)
npx clarity dream "A booking app for hairdressers: clients pick a time, the salon sees its day, an SMS reminder goes out"
npx clarity agent "Build the first version from dream.md"
```

## Your model

Any of these, with your key (`--model provider:model`):

| Provider | Id | Key |
| --- | --- | --- |
| Anthropic | `anthropic` | `ANTHROPIC_API_KEY` |
| OpenAI | `openai` | `OPENAI_API_KEY` |
| Google Gemini | `gemini` | `GEMINI_API_KEY` |
| DeepSeek | `deepseek` | `DEEPSEEK_API_KEY` |
| Kimi (Moonshot) | `moonshot`, `kimi` | `MOONSHOT_API_KEY` |
| MiniMax | `minimax` | `MINIMAX_API_KEY` |
| Qwen (Alibaba Cloud) | `qwen` | `DASHSCOPE_API_KEY` |
| GLM (Z.ai) | `zhipu`, `glm` | `ZAI_API_KEY` |
| Mistral | `mistral` | `MISTRAL_API_KEY` |
| xAI | `xai` | `XAI_API_KEY` |
| Meta Model API (Muse) | `meta`, `llama` | `META_API_KEY` |
| Groq, Together, Fireworks, Cerebras, DeepInfra | `groq`, `together`, `fireworks`, `cerebras`, `deepinfra` | their `*_API_KEY` |
| NVIDIA (build.nvidia.com) | `nvidia` | `NVIDIA_API_KEY` |
| Ollama Cloud | `ollama-cloud` | `OLLAMA_API_KEY` |
| On this computer | `ollama`, `lmstudio`, `vllm`, `llamacpp` (port 9931; older builds 8080), `mlx`, `jan` | none |
| Any OpenAI-compatible server | `custom` with `providers.custom.baseUrl` | yours |

`clarity models <provider>` lists the models your key can use. A local model that cannot call tools gets them in words
(`"providers": { "ollama": { "toolMode": "text" } }` in `.clarity/agent.json`). A server on another port or host:
`"providers": { "llamacpp": { "baseUrl": "http://127.0.0.1:8080/v1" } }`. A reasoning model's thinking (DeepSeek,
MiniMax) is sent back with its tool calls, as they ask.

## What it asks first

| Risk | Example | Asked |
| --- | --- | --- |
| read | read a file, search, the reference, look at a page | never |
| run | render a component, let bots play | in `ask` mode |
| write | write or edit a file | in `ask` mode (`--mode edits` lets it edit) |
| exec | run a command | unless allowed (`--allow "npm test"`; `--mode auto` allows a few safe ones) |
| spend | a paid generation | always, with its price |
| publish | anything that leaves this computer | always |

It never reads or writes outside the project's folder (a `..` or a link that leads out is refused), and it asks before
reading a file that may hold secrets (`.env`, keys). Every session is written to `.clarity/agent/`.

## Dream Engine

`clarity dream "<idea>"` asks at most three questions, proposes three original concepts, and writes the chosen one:

- `dream.md` — for an app: roles, screens, data, flows and the API; for a site: pages, content and search text; for a game:
  the loop, controls, levels, obstacles and progression; then the first minutes and the store text;
- `style.json` — the palette, type, light, lines and mood, and the words every image prompt starts with, so everything made
  for the project looks alike;
- `assets.yaml` — each asset with its kind, size, prompt and price.

When the idea names an existing product, Dream Engine takes its kind and its mechanics, never its names, characters, art
or music.

## Connectors

`clarity gen <kind> "<prompt>"` (or the agent's `generate_asset`): `image`, `sprite`, `texture`, `vector` (SVG: icons,
logos), `video`, `model3d`, `voice`, `sfx`, `music`. `clarity gen --list` shows which have keys.

| Connector | Makes | Key |
| --- | --- | --- |
| `comfyui` | images and video, on this computer (its first checkpoint, or a workflow of your own with `{{prompt}}`) | none |
| `comfy-cloud` | the same workflows on Comfy's GPUs | `COMFY_CLOUD_API_KEY` |
| `higgsfield` | images and video from its catalogue (Seedance, Kling, MiniMax, Soul …) | `HIGGSFIELD_API_KEY` as `id:secret` |
| `minimax` | images, Hailuo video, voice | `MINIMAX_API_KEY` |
| `elevenlabs` | voice, sound effects, music | `ELEVENLABS_API_KEY` |
| `cartesia` | voice (Sonic) | `CARTESIA_API_KEY` |
| `tripo` | 3D models (glb, PBR) | `TRIPO_API_KEY` |
| `meshy` | 3D models (a preview, then its textures) | `MESHY_API_KEY` |
| `bfl` | FLUX.2 images from Black Forest Labs | `BFL_API_KEY` |
| `recraft` | SVG vectors (icons, logos) and images | `RECRAFT_API_TOKEN` |
| `pixellab` | pixel-art sprites and tiles | `PIXELLAB_API_KEY` |
| `retrodiffusion` | pixel art (RD Lite, Core, Pro styles) | `RETRODIFFUSION_API_KEY` |
| `stability` | Stable Image Core and Ultra | `STABILITY_API_KEY` |
| `fal` | FLUX, Rodin, Kling, Wan and hundreds more, by model id | `FAL_KEY` |
| `replicate` | open models by `owner/name` | `REPLICATE_API_TOKEN` |
| `openai` | images (the same key as the model) | `OPENAI_API_KEY` |
| `gemini` | images, Omni video, speech (the same key as the model) | `GEMINI_API_KEY` |

Files go to `assets/<kind>/`; the same request is not paid twice (`.clarity/assets-cache.json`); each one is written to the
ledger. Limits: `clarity keys limits --daily 5 --monthly 50` (the defaults), and per connector in
`"limits": { "perConnector": { "tripo": 10 } }`. A generation that would pass a limit is refused before it is asked.

## Ship

`clarity ship <target>` (or the agent's `ship`, always asked) publishes a built folder (`dist` by default) with the host's
own tool. The key goes into that tool's environment, never onto its command line; `--dry` only shows the command.

| Target | Runs | Key |
| --- | --- | --- |
| `netlify` | `netlify-cli deploy --prod` (`--site`) | `NETLIFY_AUTH_TOKEN` |
| `cloudflare` | `wrangler pages deploy` (`--project`) | `CLOUDFLARE_API_TOKEN` (and `CLOUDFLARE_ACCOUNT_ID`) |
| `vercel` | `vercel deploy --prod` | signed in with `npx vercel login` |
| `github-pages` | `gh-pages -d dist` | this repository's git remote |
| `surge` | `surge dist <domain>` | `SURGE_TOKEN` (and `SURGE_LOGIN`) |
| `itch` | `butler push dist user/game:html5` | `BUTLER_API_KEY` |

What a host needs every time can sit in `.clarity/agent.json`: `"ship": { "cloudflare": { "project": "my-site" } }`.

## In code

```js
import { createAgent, dream, generator, provider } from '@clarity-js/agent'

const agent = await createAgent({ root: '.', model: 'deepseek:deepseek-chat', mode: 'edits', ask: async (q) => q.risk !== 'spend' })
const r = await agent.run('Add a page that lists the bookings, newest first')
```

MIT. No dependencies; Node 18 or newer. Clarity's own tools come from `@ozsarman/clarityjs/make` when Clarity is installed.
