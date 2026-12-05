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
    'A simple 3D thing made of plain shapes (a crate, a lamp, a mug, a gate, a sign) needs no service: write it as a .solid file and run `npx clarity model thing.solid --picture thing.png` (the project needs @clarity-js/gl). A line is `name = shape`, and the last line with no name is the solid: shapes are sphere r, box w h d, cylinder r h, cone r h, torus ring tube, capsule length r; after a | come at x y z, turn x y z (degrees), scale s, round r, shell t, mirror xz, repeat px py pz count, color #rrggbb, `on part top|bottom|left|right|front|back gap` (set down on that side of a part; a small negative gap makes them one piece) and `center part`; shapes are joined with a + b, cut with a - b and crossed with a & b, with a space on both sides. `expect holes 4`, `expect pieces 2`, `expect volume > 2` and `expect clearance a b >= 0.1` say what must be true. The command checks the solid (closed, one piece, the holes expected) and writes the .glb only if it is right; when it says what is wrong and where, mend the text and run it again, and look at the picture (front, right, top, a corner) before using the model.',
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
