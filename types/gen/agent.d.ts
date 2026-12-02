// Written by scripts/gen-types.mjs from src/agent.js. Do not edit: edit the source and run the script.
/**
 * What is on the page, in words: for an agent that reads instead of looking. It lists what a
 * person could use or would be told (headings, buttons, links, fields with their values,
 * pictures and scenes with their labels, what a screen reader was last told) and the text
 * that is showing. Elements that are not shown are left out. Meshes of a `<Scene a11y>` are in
 * it too: to the page they are buttons and pictures like any other.
 * → { title, url, controls: [{ role, name, value?, state? }], text, lines }  (`lines`: all of it, to read)
 */
export function describePage(root?: HTMLElement, { limit, text }?: {
    limit?: number;
    text?: number;
}): {
    title: string;
    url: string;
    controls: any[];
    text: string;
};
/**
 * What an agent can ask of the page, by name. connectAgent() answers these for `clarity mcp`;
 * a test, or a bridge of your own, can call them directly.
 */
export function agentCommands({ view, logs }?: {
    view?: any;
    logs?: any;
}): {
    /** What the page wrote to its console since connectAgent(): { level, since, limit } → { entries, next, dropped }. */
    logs(args?: {}): any;
    /** Every component with a contract: what may be read and done. */
    games: () => {
        title: string;
        url: string;
        components: {
            component: any;
            readable: string[];
            actions: string[];
        }[];
        clock: {
            paused: any;
            elapsed: number;
        };
    };
    read: ({ component, keys, index }: {
        component: any;
        keys: any;
        index: any;
    }) => any;
    act({ component, action, args, index }: {
        component: any;
        action: any;
        args?: any[];
        index: any;
    }): Promise<{
        result: any;
        state: any;
    }>;
    /** Hold time, let it go, or move it on by hand: { do: 'pause' | 'resume' | 'step' | 'status', frames, dt }. */
    clock({ do: what, frames, dt }?: {
        do?: string;
        frames?: number;
        dt?: number;
    }): {
        paused: any;
        elapsed: number;
    };
    /** Wait until something that may be read meets a condition, or time runs out: { component, key, is: '>=', value, timeout }. */
    wait({ component, key, is, value, timeout, index }: {
        component: any;
        key: any;
        is?: string;
        value: any;
        timeout?: number;
        index: any;
    }): Promise<any>;
    /** What is on the page, and in its scenes, in words. */
    view(): {
        page: {
            title: string;
            url: string;
            controls: any[];
        };
        scenes: any[];
        text: string;
    };
    /** A picture of a scene (or of the first canvas): { mimeType, data } with the data in base64. */
    screenshot({ index, quality }?: {
        index?: number;
        quality?: number;
    }): {
        mimeType: any;
        data: any;
    };
};
/**
 * Keep what the page writes to its console, its uncaught errors and rejected promises, and the build errors the
 * dev server shows in the error overlay: the last `most` entries, each with a number that only grows.
 * → { read({ level, since, limit }), stop() }
 */
export function keepLogs({ most }?: {
    most?: number;
}): {
    read({ level, since, limit }?: {
        level?: string;
        since?: number;
        limit?: number;
    }): {
        entries: any[];
        next: number;
        dropped: number;
    };
    stop(): void;
};
/**
 * Let an agent in. Options:
 *   when: 'asked' (the default: only when the page's address has ?agent or ?agent=<port>) | 'always';
 *   port (7332) and host ('127.0.0.1'): where `clarity mcp` listens;
 *   view: () => describeView(scene) from @clarity-js/gl, so the agent can be told what is in a 3D scene.
 * → { connected, stop() }. Nothing is sent anywhere until a `clarity mcp` on this computer answers.
 */
export function connectAgent({ when, port, host, view }?: {
    when?: string;
    port?: number;
    host?: string;
    view?: any;
}): {
    connected: boolean;
    stop(): void;
};
