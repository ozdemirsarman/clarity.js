// Written by scripts/gen-types.mjs from src/index.js. Do not edit: edit the source and run the script.
export * from "./universal.js";
export { generateStaticSite, fetchStaticProps, fetchStaticPaths, createSSGContext } from "./ssg.js";
export { revalidatePath, revalidateTag, createISRMiddleware, startISRScheduler } from "./isr.js";
