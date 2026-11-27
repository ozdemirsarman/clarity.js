/**
 * Clarity.js — Public API (Node entry)
 *
 * The full compiler pipeline:
 *   source (.clarity) → tokens → AST → JavaScript
 *
 * Bundlers that resolve the "browser" export condition (Vite, webpack, esbuild with
 * platform=browser) load ./browser.js instead, which leaves out the Node-only
 * static-site (SSG) and incremental regeneration (ISR) helpers below.
 *
 * Author: Özdemir Şarman
 */

export * from './universal.js';

// Static Site Generation (Node only: reads pages/, writes HTML files)
export { generateStaticSite, fetchStaticProps, fetchStaticPaths, createSSGContext } from './ssg.js';

// Incremental Static Regeneration (Node only)
export { revalidatePath, revalidateTag, createISRMiddleware, startISRScheduler } from './isr.js';
