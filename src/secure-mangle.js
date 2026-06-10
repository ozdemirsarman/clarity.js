/**
 * Clarity.js — string-safe identifier mangler (minify + obfuscation).
 *
 * Used by `clarity build --minify` / `--obfuscate`. Renames locally-declared
 * names (signals, computeds, internal consts, non-exported functions) while
 * preserving imports, exported names, object/property keys, member-property
 * names and ALL string literals (so the AI contract / public API is intact).
 *
 * Needs `acorn` + `astring` (declared as optionalDependencies). If they are not
 * installed, `available` is false and callers should skip with a warning.
 */

let acorn = null, astringGen = null;
try {
  acorn = await import('acorn');
  astringGen = (await import('astring')).generate;
} catch { acorn = null; }
export const available = !!acorn;

const GLOBALS = new Set(['Math','Date','JSON','Object','Array','console','setInterval','clearInterval',
'setTimeout','clearTimeout','document','window','Boolean','Number','String','parseInt','parseFloat',
'isNaN','Infinity','NaN','undefined','Promise','fetch','RegExp','Map','Set','Symbol','Error','globalThis',
'requestAnimationFrame','cancelAnimationFrame','BroadcastChannel','Chart','ApexCharts','echarts','navigator','queueMicrotask']);
const KEYWORDS = new Set(['if','in','do','for','let','new','try','var','case','else','enum','null','this',
'true','void','with','break','catch','class','const','false','super','throw','while','yield','delete',
'export','import','return','switch','typeof','default','extends','finally','continue','function','of','await','async','static','get','set','arguments']);

function* shortNames(reserved){
  const ch='abcdefghijklmnopqrstuvwxyz'; let n=0;
  while(true){ let x=n++, s=''; do { s=ch[x%26]+s; x=Math.floor(x/26)-1; } while(x>=0);
    if(!reserved.has(s)&&!KEYWORDS.has(s)) yield s; }
}

export function mangle(code, { style='opaque' } = {}){
  if(!acorn) throw new Error('mangle requires acorn + astring (npm install acorn astring)');
  const ast = acorn.parse(code, { ecmaVersion: 2022, sourceType: 'module' });
  const imported=new Set(), exported=new Set(), declared=new Set();
  (function collect(n){ if(!n||typeof n!=='object')return; if(Array.isArray(n))return n.forEach(collect);
    if(/^Import(Default|Namespace)?Specifier$/.test(n.type)&&n.local) imported.add(n.local.name);
    if(n.type==='ExportNamedDeclaration'&&n.declaration){ const d=n.declaration;
      if(d.type==='FunctionDeclaration'&&d.id) exported.add(d.id.name);
      if(d.type==='VariableDeclaration') d.declarations.forEach(de=>de.id.type==='Identifier'&&exported.add(de.id.name)); }
    if(n.type==='VariableDeclarator'&&n.id.type==='Identifier') declared.add(n.id.name);
    if(n.type==='FunctionDeclaration'&&n.id) declared.add(n.id.name);
    for(const k in n){ if(k==='loc'||k==='start'||k==='end')continue; const v=n[k]; if(v&&typeof v==='object') collect(v); }
  })(ast);

  const reserved=new Set([...imported,...exported,...GLOBALS]);
  const renameSet=[...declared].filter(x=>!imported.has(x)&&!exported.has(x));
  const map={};
  if(style==='short'){ const g=shortNames(reserved); for(const name of renameSet) map[name]=g.next().value; }
  else { let i=0; for(const name of renameSet) map[name]='_0x'+(i++).toString(36); }

  (function ren(n,parent){ if(!n||typeof n!=='object')return; if(Array.isArray(n))return n.forEach(x=>ren(x,parent));
    if(n.type==='Identifier'&&map[n.name]){
      const skip=(parent&&parent.type==='MemberExpression'&&parent.property===n&&!parent.computed)||
                 (parent&&parent.type==='Property'&&parent.key===n&&!parent.computed&&!parent.shorthand)||
                 (parent&&/^Import/.test(parent.type));
      if(!skip) n.name=map[n.name];
    }
    for(const k in n){ if(k==='loc'||k==='start'||k==='end')continue; const v=n[k]; if(v&&typeof v==='object') ren(v,n); }
  })(ast,null);

  const opts = style==='short' ? { indent:'', lineEnd:'' } : {};
  return { code: astringGen(ast, opts), map, renamed: renameSet.length };
}
