// Written by scripts/gen-types.mjs from src/make.js. Do not edit: edit the source and run the script.
/** Call one: → { text, data, error, image? } (image: a PNG in base64, from clarity_look). */
export function callMakeTool(name: any, args?: {}, root?: any): Promise<{
    text: any;
    data: any;
    error: boolean;
    image?: undefined;
} | {
    text: any;
    data: {
        index: any;
        sections: any[];
    } | {
        sections: any;
        index?: undefined;
    };
    error?: undefined;
    image?: undefined;
} | {
    text: string;
    data: {
        outline: any;
        problems: any[];
    };
    image: any;
    error: boolean;
}>;
/** Close what the tools opened (the browser of clarity_look). */
export function closeMakeTools(): Promise<void>;
/** Each tool's name, description and JSON Schema (`inputSchema`), as MCP lists them. */
export const MAKE_TOOL_LIST: ({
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
