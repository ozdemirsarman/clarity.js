/**
 * Clarity.js — Public API
 *
 * The full compiler pipeline:
 *   source (.clarity) → tokens → AST → JavaScript
 *
 * Author: Claude (Anthropic)
 */

import { Lexer, tokenize }    from './lexer.js';
import { Parser, parse }      from './parser.js';
import { CodeGenerator, generate } from './codegen.js';

export { Lexer, tokenize, T } from './lexer.js';
export { Parser, parse }      from './parser.js';
export { CodeGenerator, generate } from './codegen.js';

/**
 * Full compilation pipeline: .clarity source → JavaScript string
 *
 * @param {string} source   - Clarity source code
 * @param {object} options  - Compilation options
 * @returns {{ code: string, ast: object, tokens: array }}
 */
export function compile(source, options = {}) {
  const filename = options.filename ?? '<anonymous>';

  // Step 1: Lex
  const lexer  = new Lexer(source, filename);
  const tokens = lexer.tokenize();

  // Step 2: Parse
  const parser = new Parser(tokens, source);
  const ast    = parser.parse();

  // Step 3: Generate
  const codegen = new CodeGenerator(options);
  const code    = codegen.generate(ast);

  return { code, ast, tokens };
}

/**
 * Quick compile — just returns the JavaScript string
 */
export function compileToJS(source, options = {}) {
  return compile(source, options).code;
}
