// Written by scripts/gen-types.mjs from src/secure.js. Do not edit: edit the source and run the script.
/** @returns {string[]} list of blocking issues (empty = clean) */
export function lintSecurity(ast: any, source?: string): string[];
/** Redact ai:forbidden state initializers in place. @returns {string[]} redacted names */
export function stripForbidden(ast: any): string[];
