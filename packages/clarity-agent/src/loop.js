// @clarity-js/agent — the loop: the model answers, asks for tools, gets their results, and goes on until it has
// nothing more to do (or the steps run out). Each tool call passes the policy first; what must be asked is asked
// through `ask`, and a refusal goes back to the model as the tool's result, so it can take another way.

import { CORE_TOOLS, policy as makePolicy } from './tools.js';

/** The system prompt: who the agent is, what it builds with, how it works. */
export function systemPrompt({ root, extra = '', clarity = true } = {}) {
  return [
    'You are Clarity Agent, a software engineer that builds websites, web apps, dashboards and games with Clarity.js, and their back ends.',
    clarity ? 'Clarity is a compiled, signal-based front-end language (.clarity files): components with state, computed, effects, a render block and a style block; server components; its own router, forms, charts (@clarity-js/charts), UI library (@clarity-js/ui) and game engine (@clarity-js/engine). When you are not sure how to write something in Clarity, look it up with clarity_docs before writing it. After you write or change a component, check it with clarity_validate and fix everything it reports.' : '',
    'Work in small steps: read what is there, change it, check it, and say briefly what you did. Prefer edit_file for small changes. Never touch files outside the project. Ask before anything that costs money or leaves this computer; the tools ask the user for you.',
    'When the user wants assets (images, sprites, SVG icons and logos, 3D models, video, voice, music, sound effects), use generate_asset with a prompt that follows the project\'s style.json when there is one.',
    'A simple 3D thing made of plain shapes (a crate, a lamp, a mug, a gate, a sign) needs no service: write it as a .solid file and run `npx clarity model thing.solid --picture thing.png` (the project needs @clarity-js/gl). A line is `name = shape`, `name = 0.4` names a number, `// …` is a note, and the last line with no name is the solid. y is up, x is to the right and z comes towards the eye in the front view; a unit is a metre; every shape starts centred on the origin. The shapes: sphere r, box w h d (along x y z), cylinder r h and cone r h (standing along y, the cone\'s point up), capsule length r (along y, the round ends added to the length), torus ring tube (lying flat; ring is to the middle of the tube), prism w h d (a roof: a triangle w wide and h high, d long along z), polygon sides r h (a bar with that many flat sides standing along y, r to its corners: polygon 6 for a bolt\'s head). After a shape come changes, each after its own | and done in the order written: at x y z (moves it by that much), turn x y z (degrees, about the origin, counter-clockwise seen from the far end of the axis; before an `at` it spins the shape in place, after one it swings it round; for two axes write two turns), scale s, round r (rounds every edge and makes the shape r larger all round), shell t (hollows it, leaving a wall t thick inside its surface, closed all round: open it with `half` or a cut), half top|bottom|left|right|front|back [where] (keeps that side of a flat cut through the middle, or at that place along the axis: `half bottom 0.4` keeps what is below y = 0.4), mirror x|y|z|xz (the shape and its image across the plane through the origin; xz: one in each of four corners), repeat dx dy dz n (n more copies on each side, a step apart: 2n+1 in a row), ring n [x|y|z] (n of them all the way round the axis through the origin, y unless said: `at 0.6 0 0 | ring 6` is six on a circle), color #rrggbb, `on part top|bottom|left|right|front|back [gap]` (set down on that side of a part and centred on it, both measured by the outer box of each, a handle and all; an `at` after it shifts it from there) and `center part`. A | changes only the one shape just before it: for a whole, name it on a line of its own first, or write `( a + b ) | color #8b5a2b`. Shapes are joined with a + b, cut with a - b and crossed with a & b, left to right, with a space on both sides; the wall of a cut has the colour of what was cut, unless the cutter has a colour of its own (a dark cutter makes a dark inside). Parts that touch or overlap are one piece (`on part top -0.02` to be sure of it); parts meant to stay apart, even one standing on another, need a gap between them that the grid can see (about a sixtieth of the solid\'s longest side; the command says how much). `expect pieces 2` (1 unless said), `expect holes 4` (tunnels through it and loops such as a handle: a hollow open at the top is not one), `expect rooms 1` (hollows closed all round; 0 unless said), `expect volume > 2` and `expect clearance a b >= 0.1` say what must be true. The command checks the solid and writes thing.glb only if it is right; when it says what is wrong and where, mend the text and run it again. A solid that is accepted is not yet the thing that was asked for: look at the picture (front, right, top and a corner view, each named) before using the model, and at a cut through it with `--section y=0.2` (or x, z; written as thing.section.png) when the inside matters. `--out thing.glb,thing.stl` names the files to write: .stl and .3mf for a printer, .step for a drawing program (there the solid stands on z, in millimetres: `--scale 1000` is a metre to a unit).',
    'When the user wants it online and names no host, or names Cloudflare Workers, run `npx clarity deploy` (it builds, signs in with Cloudflare\'s own tool and prints the address; `--dry-run` uploads nothing). Otherwise build it, then use ship with the host they name (Netlify, Cloudflare Pages, Vercel, GitHub or GitLab Pages, Surge, Fly.io, Railway, Render, DigitalOcean, Firebase, their own server over SSH; games also itch.io, Poki, Steam, Google Play, the App Store, the Meta Horizon Store).',
    'When the app needs a database, sign-in, payments, email, error tracking, analytics or a talking character, use add_integration with the service the user names, then install its package.',
    root ? `The project's folder is ${root}.` : '',
    extra,
  ].filter(Boolean).join('\n\n');
}

/**
 * Run the agent until it answers.
 *   provider, model    the model to talk to (providers.js)
 *   messages           the conversation so far; the new turns are pushed onto it
 *   tools              the tools it may use (CORE_TOOLS and more), each { name, description, inputSchema, risk, run, summary? }
 *   policy             when to ask (tools.js policy())
 *   ask({ tool, args, summary, risk, usd }) → true | false | 'always'
 *   on(event)          { type: 'text' | 'tool' | 'result' | 'usage' | 'refused', … } as they happen
 *   checkpoints        createCheckpoints(): what each step changes is kept, shown with its result and can be undone
 * → { text, steps, usage: { input, output } }
 */
export async function runAgent({ provider, model, system = systemPrompt(), messages, tools = CORE_TOOLS, policy = makePolicy(), ask = async () => false, on = () => {}, root = process.cwd(), maxSteps = 40, maxTokens, signal, context = {}, checkpoints = null }) {
  const byName = new Map(tools.map((t) => [t.name, t])), usage = { input: 0, output: 0 };
  const list = tools.map(({ name, description, inputSchema }) => ({ name, description, inputSchema }));
  let last = '';
  for (let step = 1; step <= maxSteps; step++) {
    if (signal?.aborted) throw new Error('Stopped.');
    const r = await provider.chat({ model, system, messages, tools: list, maxTokens, signal });
    usage.input += r.usage.input; usage.output += r.usage.output;
    on({ type: 'usage', usage: { ...usage }, step });
    messages.push({ role: 'assistant', content: r.text || '', ...(r.toolCalls.length ? { toolCalls: r.toolCalls, ...(r.reasoning ? { reasoning: r.reasoning } : {}) } : {}) });
    if (r.text) { last = r.text; on({ type: 'text', text: r.text, step }); }
    if (!r.toolCalls.length) return { text: last, steps: step, usage };
    for (const call of r.toolCalls) {
      const tool = byName.get(call.name);
      let result, checkpoint = null;
      if (!tool) result = { text: `There is no tool called ${call.name}. The tools are: ${[...byName.keys()].join(', ')}.`, error: true };
      else {
        const summary = tool.summary ? tool.summary(call.args ?? {}) : `${tool.name} ${JSON.stringify(call.args ?? {}).slice(0, 160)}`;
        let verdict = policy.decide(tool, call.args ?? {});
        let mark = null;                                  // this step's checkpoint, while it runs
        const ctx = { root, signal, ask: (q) => ask({ risk: tool.risk, ...q }), touch: (file) => mark?.touch(file), ...context };
        // a tool may price itself first (a paid generation); the price goes with the question
        let quote = null;
        if (tool.quote) { try { quote = await tool.quote(call.args ?? {}, ctx); } catch (e) { result = { text: e.message, error: true }; } }
        if (!result) {
          if (quote?.refuse) { result = { text: quote.refuse, error: true }; on({ type: 'refused', call, reason: quote.refuse }); }
          else if (verdict === 'ask') {
            // a change to a file is shown with the question: what it would add and take away
            let preview = null;
            if (tool.preview) { try { preview = await tool.preview(call.args ?? {}, ctx); } catch { /* asked without it */ } }
            const yes = await ask({ tool: tool.name, args: call.args, summary, risk: tool.risk, usd: quote?.usd, note: quote?.note, preview });
            if (yes === 'always' && tool.risk === 'exec') policy.allowCommand(String(call.args?.command ?? '').trim());
            if (!yes) { result = { text: `The user did not allow this (${summary}). Do not try it again the same way; say what you need, or take another way.`, error: true }; on({ type: 'refused', call, reason: 'user' }); }
          }
        }
        if (!result) {
          on({ type: 'tool', call, summary, step });
          if (checkpoints && tool.risk !== 'read') mark = checkpoints.begin(summary, { watch: tool.risk === 'exec' });
          try { result = await tool.run(call.args ?? {}, { ...ctx, quote }); } catch (e) { result = { text: `${tool.name} failed: ${e.message}`, error: true }; }
          try { checkpoint = mark?.end() ?? null; } catch { checkpoint = null; }
        }
      }
      on({ type: 'result', call, result, step, checkpoint });
      messages.push({ role: 'tool', toolCallId: call.id, name: call.name, content: String(result.text ?? '').slice(0, 60000), isError: !!result.error });
    }
  }
  return { text: last || 'Stopped: the steps ran out before the work was done. Say "go on" to continue.', steps: maxSteps, usage, unfinished: true };
}
