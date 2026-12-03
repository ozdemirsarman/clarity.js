// Written by scripts/gen-types.mjs from src/mcp.js. Do not edit: edit the source and run the script.
/**
 * The server. Options: port (7332; 0: any free one), host ('127.0.0.1'), allow: origins of pages
 * that may connect besides those on this computer (['https://my-game.example']), log: a function
 * for what it has to say (the command line gives it stderr), root: the project's folder, for
 * clarity_check and clarity_routes (the working folder).
 * → { listen(), handle(message), serveStdio(input, output), pages, ask(page, op, args), close() }
 */
export function createMcpServer({ port, host, allow, log, root, make }?: {
    port?: number;
    host?: string;
    allow?: any[];
    log?: () => void;
    root?: any;
    make?: boolean;
}): {
    pages: Map<any, any>;
    ask: (pageId: any, op: any, args?: {}, timeout?: number) => Promise<any>;
    handle: (msg: any) => Promise<{
        jsonrpc: string;
        id: any;
        error: {
            data?: any;
            code: any;
            message: any;
        };
    } | {
        jsonrpc: string;
        id: any;
        result: any;
    }>;
    readonly port: number;
    /** Start listening for pages. → the port. */
    listen(): Promise<any>;
    /**
     * Speak MCP over a pair of streams (stdin and stdout, unless others are given): one message a
     * line. It ends when the input does. Nothing but messages is written to the output.
     */
    serveStdio(input?: any, output?: any): Promise<any>;
    close(): Promise<any>;
};
/** The revisions spoken without a handshake, and those that begin with `initialize`. Newest first. */
export const MODERN: string[];
export const LEGACY: string[];
/** The tools, in a fixed order (a client may keep the list). */
export const TOOLS: ({
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: string;
        properties: any;
        required: any[];
        additionalProperties: boolean;
    };
    annotations: {
        readOnlyHint: boolean;
    };
} | {
    name: string;
    title: string;
    description: string;
    inputSchema: {
        type: string;
        properties: any;
        required: any[];
        additionalProperties: boolean;
    };
    annotations?: undefined;
})[];
