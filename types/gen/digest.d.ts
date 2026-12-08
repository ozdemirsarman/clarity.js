// Written by scripts/gen-types.mjs from src/digest.js. Do not edit: edit the source and run the script.
/** SHA-256 of a string (UTF-8) or bytes → 32 bytes. */
export function sha256Bytes(data: any): Uint8Array<ArrayBuffer>;
/** HMAC-SHA256 as hex. */
export function hmacSha256(key: any, data: any): string;
export function toHex(b: any): string;
export function sha256(data: any): string;
