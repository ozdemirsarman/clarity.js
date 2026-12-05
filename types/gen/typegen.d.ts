// Written by scripts/gen-types.mjs from src/typegen.js. Do not edit: edit the source and run the script.
export function generateTypes(ast: any, options?: {}): string;
export class TypeGenerator {
    constructor(options?: {});
    runtimePath: string;
    /**
     * Generate a complete .d.ts file from the AST.
     */
    generate(ast: any, options?: {}): string;
    _genComponentTypes(comp: any, isLast?: boolean): string[];
}
