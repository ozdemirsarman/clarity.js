/**
 * Clarity.js — the tools for an agent that builds with Clarity, as plain calls: the same ones `clarity mcp --make`
 * offers (the reference, the compiler, a server render, a look at a page, the game engine), for an agent that
 * calls them itself (@clarity-js/agent).
 *
 *   import { MAKE_TOOL_LIST, callMakeTool } from '@ozsarman/clarityjs/make'
 *   const r = await callMakeTool('clarity_validate', { file: 'src/App.clarity' }, root)   // → { text, data, error, image? }
 *
 * Node only.
 *
 * Author: Özdemir Şarman
 */

import { MAKE_TOOLS } from './mcp-make.js';
import { GAME_TOOLS } from './game-cli.js';

/** Each tool's name, description and JSON Schema (`inputSchema`), as MCP lists them. */
export const MAKE_TOOL_LIST = [...MAKE_TOOLS, ...GAME_TOOLS];

const s = (n, one, many = one + 's') => `${n} ${n === 1 ? one : many}`;

/** Call one: → { text, data, error, image? } (image: a PNG in base64, from clarity_look). */
export async function callMakeTool(name, args = {}, root = process.cwd()) {
  if (name.startsWith('game_')) {
    const G = await import('./game-cli.js');
    const r = await G.callGameTool(name, args, root);
    return { text: r.text, data: r.data, error: !!r.error };
  }
  const M = await import('./mcp-make.js');
  if (name === 'clarity_docs') {
    const r = M.searchDocs(args.topic, args.limit ?? 3);
    if (!r.sections.length) return { text: r.index ? `The reference has ${r.index.length} sections:\n` + r.index.join('\n') : `Nothing in the reference about "${args.topic}". Try other words, or clarity_docs with no topic for the list of sections.`, data: r };
    return { text: r.sections.map((x) => `## ${x.title}  (${x.file})\n\n${x.text}`).join('\n\n---\n\n'), data: r };
  }
  if (name === 'clarity_validate') {
    const r = await M.validate(args, root);
    const head = r.ok ? (r.warnings ? `It compiles; ${s(r.warnings, 'remark')}:` : 'It compiles, and nothing to remark.') : `${s(r.errors, 'error')}${r.warnings ? `, ${s(r.warnings, 'remark')}` : ''}:`;
    return { text: [head, ...r.problems.map((p) => `${p.line ?? '?'}:${p.column ?? '?'} ${p.severity} ${p.rule}: ${p.message}`)].join('\n'), data: r, error: !r.ok };
  }
  if (name === 'clarity_run') {
    const r = await M.run(args, root);
    if (r.error) return { text: [r.error, ...r.console.map((c) => `${c.level}: ${c.text}`)].join('\n'), data: r, error: true };
    const lines = [`Rendered in ${r.ms} ms (${s(r.passes, 'pass', 'passes')}).`, '', r.html, ...(Object.keys(r.islands ?? {}).length ? ['', `Islands: ${JSON.stringify(r.islands)}`] : []), ...(Object.keys(r.state ?? {}).length ? ['', `What its contract lets an agent read: ${JSON.stringify(r.state)}`] : []), ...(r.console.length ? ['', 'It said:', ...r.console.map((c) => `${c.level}: ${c.text}`)] : [])];
    return { text: lines.join('\n'), data: r, error: !r.ok };
  }
  if (name === 'clarity_look') {
    const r = await M.look(args), o = r.outline;
    const text = [`${o.title ? `"${o.title}"` : 'No title'}${o.hydrated ? ', hydrated' : ''}${o.canvases ? `, ${s(o.canvases, 'canvas', 'canvases')}` : ''}.`, ...o.headings, ...o.buttons, ...o.fields, r.problems.length ? `\nIts console:\n${r.problems.join('\n')}` : '\nNo errors in its console.'].join('\n');
    return { text, data: { outline: o, problems: r.problems }, image: r.png, error: false };
  }
  throw new Error('No tool ' + name);
}

/** Close what the tools opened (the browser of clarity_look). */
export async function closeMakeTools() { const M = await import('./mcp-make.js'); await M.closeMake(); }
