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
| Cohere | `cohere` | `COHERE_API_KEY` |
| BytePlus ModelArk (Seed) | `byteplus`, `ark` | `ARK_API_KEY` (`ARK_REGION`, default ap-southeast) |
| Azure OpenAI (Foundry) | `azure` (the model is your deployment's name) | `AZURE_OPENAI_API_KEY`, `AZURE_OPENAI_RESOURCE` |
| Amazon Bedrock | `bedrock`, `aws` | `AWS_BEARER_TOKEN_BEDROCK` (`AWS_REGION`, default us-east-1) |
| Google Vertex AI | `vertex` | a token from `gcloud auth print-access-token` (or `VERTEX_ACCESS_TOKEN`), `GOOGLE_CLOUD_PROJECT` |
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
| `gemini` | images, Omni video, speech, Lyria music (the same key as the model) | `GEMINI_API_KEY` |
| `runway` | Gen-4.5 video, Gen-4 images, sound effects, music | `RUNWAYML_API_SECRET` |
| `luma` | Ray video, Photon images | `LUMAAI_API_KEY` |
| `pixverse` | video | `PIXVERSE_API_KEY` |
| `vidu` | video | `VIDU_API_KEY` |
| `leonardo` | images | `LEONARDO_API_KEY` |
| `ideogram` | images with lettering | `IDEOGRAM_API_KEY` |
| `krea` | images (Flux and more) | `KREA_API_TOKEN` |
| `firefly` | Adobe Firefly images | `FIREFLY_CREDENTIALS` as `client id:client secret` |
| `scenario` | game art, your own trained styles | `SCENARIO_API_KEY` as `key:secret` |
| `ludo` | sprites, icons, backgrounds, sound, music, voices | `LUDO_API_KEY` |
| `runware`, `wavespeed`, `atlas` | hundreds of models by id | `RUNWARE_API_KEY`, `WAVESPEED_API_KEY`, `ATLASCLOUD_API_KEY` |
| `3daistudio` | 3D models (Hunyuan 3D) | `THREEDAI_API_KEY` |
| `stability` | also 3D: Stable Fast 3D from a picture | `STABILITY_API_KEY` |
| `inworld`, `groq` | voices (Inworld TTS, Orpheus) | `INWORLD_API_KEY`, `GROQ_API_KEY` |
| `beatoven` | royalty-free music | `BEATOVEN_API_KEY` |
| `figma` | frames and icons exported from your design file (the prompt is a Figma link) | `FIGMA_TOKEN` |
| `forge`, `drawthings` | images on this computer (A1111-style API on port 7860) | none |
| `piper` | voices on this computer (`"connectors": { "piper": { "voice": "…onnx" } }`) | none |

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
| `rsync` (`ssh`, `hostinger`) | `rsync -az --delete dist/ host:path` | your ssh keys |
| `gitlab-pages` | writes a `pages` job into `.gitlab-ci.yml`, then `git push` | this repository's git remote |
| `fly`, `railway` | `flyctl deploy`, `railway up` | `FLY_API_TOKEN`, `RAILWAY_TOKEN` |
| `render` | one POST to the service's deploy hook | `RENDER_DEPLOY_HOOK` |
| `digitalocean`, `firebase` | `doctl apps create-deployment`, `firebase-tools deploy` | `DIGITALOCEAN_ACCESS_TOKEN`; `firebase login` |
| `poki` | `@poki/cli versions upload` | you sign in once yourself |
| `steam`, `google-play`, `app-store`, `meta-horizon` | steamcmd, fastlane supply, `xcrun altool`, ovr-platform-util | the store's own sign-in or key |

What a host needs every time can sit in `.clarity/agent.json`: `"ship": { "cloudflare": { "project": "my-site" } }`.

## Integrations

`add_integration` (the agent's tool) adds a service the app talks to while it runs: it writes `src/services/<id>.js`
with the service's own client, puts the names of its settings in `.env.example` (never their values) and says which
package to install. Supabase, Firebase, Neon, PlanetScale, Turso; Stripe, Paddle, Lemon Squeezy; Resend; Clerk,
Auth0; Sentry, PostHog; Inworld and Convai characters.

## MCP servers

Any Model Context Protocol server becomes tools: a program on this computer or a remote address.

```json
{ "mcp": {
  "blender": { "command": "uvx", "args": ["blender-mcp"] },
  "ludo": { "url": "https://…/mcp", "headers": { "Authorization": "Bearer ${LUDO_API_KEY}" } }
} }
```

A tool the server marks read-only runs; every other one is asked first.

## What it changed, and the way back

Every step that changes files is a **checkpoint**. Before a write is allowed, the question shows its diff; after it,
the step lists the files with what was added and taken away, and each opens to its diff. **Undo from here** puts the
files back as they were before that step (the steps after it are undone too, since they were built on it), and the
agent is told. A file you changed yourself since is not overwritten unless you say so.

In the terminal: `/changes`, `/diff <n>`, `/undo [n]`. In code: `agent.checkpoints.list()`, `.undo(id)`,
`createCheckpoints({ root })`, `lineDiff(before, after)`.

What a command does (`npm install`, a formatter) is not in a checkpoint: nobody can know beforehand which files it
will touch. Those files are listed with the step, and not undone.

## With nobody there: a pipeline, a schedule

```sh
npx clarity agent --headless --mode auto --allow "npm test" "Fix the failing test"
#   --json  --summary run.md  --task-file task.txt  --max-steps 60  --strict  --yes
```

Nothing is asked; what would have been asked is refused and listed (`--yes` allows it, except publishing). It ends
with a code a pipeline reads: `0` done, `1` it failed to run, `2` the steps ran out, `3` done but something was refused
(`--strict`). `--json` gives every event as a line of JSON; `--summary` a Markdown account of the run (in GitHub
Actions it also goes to the job's summary).

`npx clarity agent ci github --write` writes `.github/workflows/clarity-agent.yml`: run by hand, by an issue comment
that starts with `/clarity ` from somebody who may write to the repository, or at set times (`--schedule "0 6 * * 1"
--task "…"`). `npx clarity agent ci gitlab --write` writes a job to include. Both work on a branch and open a pull
request (a merge request); the provider's key is a secret of the repository; a comment's text reaches the agent as
data, never as part of a script. The files are valid YAML and are tested as text; **they have not been run on GitHub
or GitLab yet.**

Tasks at set times on your own computer:

```sh
npx clarity agent schedule add "0 7 * * 1-5" "Update the dependencies and run the tests" --mode auto --allow "npm test"
npx clarity agent schedule list
npx clarity agent schedule run        # stay, and do each when its time comes
npx clarity agent schedule due        # do what has come due, and leave (for cron, or a CI schedule)
```

A line of cron is read as cron reads it (lists, ranges, steps, names, `@daily`), in the computer's own time. Each run
is headless, and leaves its summary in `.clarity/agent/runs/`.

## From Slack, Discord, Telegram and Linear

```sh
npx clarity keys set telegram-bot                 # the bot's token, from @BotFather
npx clarity agent chat allow telegram 123456789   # who may talk to it: nobody, until somebody is named
npx clarity agent chat                            # stay and answer
```

A message from somebody on the list is a task; the thread, the channel or the issue it came in is one conversation.
What the agent says comes back there, and what it must ask comes as a question with **Allow** and **Don't allow**
(buttons in Slack, Discord and Telegram; in Linear, a reply of `allow` or `deny`). `stop`, `new`, `undo` are heard
too.

| | keys (`clarity keys set …`) | how it hears |
|---|---|---|
| Telegram | `telegram-bot` | it asks Telegram for its messages: no address has to be open to the internet |
| Slack | `slack-bot`, `slack-signing` | Events API → `/slack/events`, Interactivity → `/slack/actions`; a mention or a direct message |
| Discord | `discord-bot`, and `"chat": { "discord": { "appId", "publicKey" } }` in `.clarity/agent.json` | Interactions endpoint → `/discord/interactions`; the command `/clarity task:…` (`clarity agent chat discord-register`) |
| Linear | `linear`, `linear-webhook` | a webhook for comments → `/linear/webhook`; a comment that starts with `@clarity` |

Every request is checked against the service's own signature before it is read (Slack and Linear: HMAC-SHA256;
Discord: Ed25519), and a stale one is refused. Somebody not on the list is told their id, and nothing runs; an answer
counts only from somebody on the list. The server listens on this computer alone (`--host` changes that); a tunnel or
a reverse proxy you set up brings the services' requests to it.

Each of the four is tested against a stand-in of its service, signed as the service signs. **None has been connected
to the real service yet.**

## In a window, in an app, and in an editor

The same conversation without the terminal:

```sh
npx clarity agent app                     # a window of its own (--model, --mode, --port, --no-open)
```

It starts a small server on this computer and opens its page as a window without the browser's bars (Chrome, Edge,
Chromium or Brave, where one is found; otherwise your default browser). You type the task; the steps appear as they
happen; a question (a file to write, a command to run, money to spend) is a card with **Allow** and **Don't allow**; **Stop**
ends a task. The model and a key can be given in the window. The page can be installed from the browser's menu, and is
then an app in the Dock or the Start menu.

What keeps it yours: the server listens on `127.0.0.1` only; the address carries a token made for that run, and nothing
is said or heard without it; a request under another host name or from another page is refused; the page loads nothing
from anywhere else. It runs while the command runs.

**As an app** (macOS, Windows, Linux) the same window needs no terminal and no Node: `packages/clarity-agent-desktop`
(Electron, with the agent inside it). It is built and packed there; the apps are not signed yet (see its README).

In **VS Code, Cursor, Windsurf and VSCodium** the same panel is a view in the side bar, in the Clarity.js extension
(1.4.2 or later): the Clarity Agent icon in the activity bar. A change opens in the editor's own diff view. In
**JetBrains IDEs** it is a tool window (`packages/jetbrains-clarity`). Choosing a model is a quick pick, a key goes into the editor's own password box and straight to
the key store, and the agent works only in a folder you trust. Settings: `clarity.agent.model`, `clarity.agent.mode`.

Both are one component (`ui/Panel.clarity`, written in Clarity) over one conversation (`createSession()`): messages in
(`send`, `answer`, `stop`, `new`, `model`, `mode`), things to show out. A shell of your own needs only to carry them.

```js
import { createSession } from '@clarity-js/agent/session'
import { startApp } from '@clarity-js/agent/app'

const session = createSession({ root: '.', post: (message) => view.postMessage(message) })
view.onMessage((message) => session.handle(message))

const app = await startApp({ root: '.', open: false })      // → { url, port, token, session, close() }
```

## In code

```js
import { createAgent, dream, generator, provider } from '@clarity-js/agent'

const agent = await createAgent({ root: '.', model: 'deepseek:deepseek-chat', mode: 'edits', ask: async (q) => q.risk !== 'spend' })
const r = await agent.run('Add a page that lists the bookings, newest first')
```

MIT. No dependencies; Node 18 or newer. Clarity's own tools come from `@ozsarman/clarityjs/make` when Clarity is installed.
