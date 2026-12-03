// Written by scripts/gen-types.mjs from src/mcp-make.js. Do not edit: edit the source and run the script.
/** The reference cut into sections: each heading, and each paragraph that starts with a bold title. */
export function docSections(): any;
export function searchDocs(topic: any, limit?: number): {
    index: any;
    sections: any[];
} | {
    sections: any;
    index?: undefined;
};
export function validate(args: any, root: any): Promise<{
    ok: boolean;
    compiled: boolean;
    errors: number;
    warnings: number;
    problems: {
        severity: string;
        rule: string;
        line: any;
        column: any;
        message: string;
    }[];
    size: number;
}>;
export function run(args: any, root: any): Promise<{
    ok: boolean;
    html: string;
    state: any;
    islands: any;
    passes: number;
    ms: number;
    console: any[];
    error?: undefined;
} | {
    ok: boolean;
    error: string;
    console: any[];
    html?: undefined;
    state?: undefined;
    islands?: undefined;
    passes?: undefined;
    ms?: undefined;
}>;
export function look(args: any): Promise<{
    png: any;
    problems: any[];
    outline: any;
    browser: any;
}>;
export function closeMake(): Promise<void>;
export const MAKE_TOOLS: ({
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
