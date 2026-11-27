/**
 * Clarity.js — Public API (browser entry)
 *
 * Same exports as index.js. The SSG/ISR helpers need node:fs and run only at build
 * or server time; here they are stubs that explain where to import them from.
 */

export * from './universal.js';

const nodeOnly = (name, sub) => () => {
  throw new Error(`[Clarity] ${name}() runs in Node only (it reads and writes files). Import it in your build/server code: import { ${name} } from '@ozsarman/clarityjs/${sub}'`);
};

export const generateStaticSite = nodeOnly('generateStaticSite', 'ssg');
export const fetchStaticProps = nodeOnly('fetchStaticProps', 'ssg');
export const fetchStaticPaths = nodeOnly('fetchStaticPaths', 'ssg');
export const createSSGContext = nodeOnly('createSSGContext', 'ssg');
export const revalidatePath = nodeOnly('revalidatePath', 'isr');
export const revalidateTag = nodeOnly('revalidateTag', 'isr');
export const createISRMiddleware = nodeOnly('createISRMiddleware', 'isr');
export const startISRScheduler = nodeOnly('startISRScheduler', 'isr');
