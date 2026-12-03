// @clarity-js/agent — Clarity's own tools for the agent: the language reference, the compiler, a server render,
// a look at a page in a headless browser, and the game engine. They come from @ozsarman/clarityjs/make, the same
// ones `clarity mcp --make` gives other agents. Without Clarity installed, the agent works without them.

const RISK = { clarity_docs: 'read', clarity_validate: 'read', clarity_look: 'read', clarity_run: 'run', game_kits: 'read', game_validate: 'read', game_play: 'run', game_new: 'write', game_export: 'write' };

/** The tools, ready for runAgent(); [] when @ozsarman/clarityjs is not there. */
export async function clarityTools({ importer = (s) => import(s) } = {}) {
  let M;
  try { M = await importer('@ozsarman/clarityjs/make'); } catch { return []; }
  return M.MAKE_TOOL_LIST.map((t) => ({
    name: t.name, description: t.description, inputSchema: t.inputSchema, risk: RISK[t.name] ?? 'run',
    summary: (a) => `${t.name}${a.file ? ' ' + a.file : a.dir ? ' ' + a.dir : a.pitch ? ` "${a.pitch}"` : a.url ? ' ' + a.url : a.topic ? ` "${a.topic}"` : ''}`,
    run: async (args, ctx) => { const r = await M.callMakeTool(t.name, args, ctx.root); return { text: r.text + (r.image ? '\n(A picture of the page was taken; it is shown to the user.)' : ''), data: r.data, error: r.error, image: r.image }; },
  }));
}
