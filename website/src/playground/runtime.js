// The Clarity runtime as text, for the playground's frame: one module with nothing to import.
import source from '../../../src/runtime.js?raw';
import version from '../../../src/version.js?raw';

const VERSION = version.match(/VERSION\s*=\s*'([^']+)'/)?.[1] ?? '';
export const RUNTIME = source.replace(/^import\s*\{\s*VERSION\s*\}\s*from\s*'\.\/version\.js';?/m, `const VERSION = ${JSON.stringify(VERSION)};`);
