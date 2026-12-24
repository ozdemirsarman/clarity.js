// A zip, read: an APK, an AAB and an IPA are zips. Only what `clarity mobile verify` needs: the names in the central
// directory and an entry's bytes (stored, or deflated). No dependency, so a package can be looked into on any machine.
import fs from 'node:fs';
import zlib from 'node:zlib';

/** Whether an .aab carries a signature (its signature block; whose it is, jarsigner says). Gradle names a bundle the same signed or not. */
export const bundleSigned = (files) => [...files.keys()].some((k) => /^META-INF\/[^/]+\.(RSA|EC|DSA)$/i.test(k));

/** name → { name, size, bytes() } for every file in the zip. */
export function readZip(file) {
  const buf = fs.readFileSync(file);
  let end = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 22 - 65535); i--) if (buf.readUInt32LE(i) === 0x06054b50) { end = i; break; }
  if (end < 0) throw new Error('not a zip (no end-of-central-directory record)');
  const count = buf.readUInt16LE(end + 10);
  let at = buf.readUInt32LE(end + 16);
  if (count === 0xffff || at === 0xffffffff) throw new Error('a zip64 archive (over 4 GB or 65,535 files) is not read here');
  const entries = new Map();
  for (let i = 0; i < count; i++) {
    if (buf.readUInt32LE(at) !== 0x02014b50) throw new Error('not a zip (its central directory is broken)');
    const method = buf.readUInt16LE(at + 10), packed = buf.readUInt32LE(at + 20), size = buf.readUInt32LE(at + 24);
    const n = buf.readUInt16LE(at + 28), extra = buf.readUInt16LE(at + 30), comment = buf.readUInt16LE(at + 32), local = buf.readUInt32LE(at + 42);
    const name = buf.toString('utf8', at + 46, at + 46 + n);
    if (!name.endsWith('/')) entries.set(name, { name, size, bytes() {
      const start = local + 30 + buf.readUInt16LE(local + 26) + buf.readUInt16LE(local + 28), raw = buf.subarray(start, start + packed);
      if (method === 0) return raw;
      if (method === 8) return zlib.inflateRawSync(raw);
      throw new Error(`${name}: compression method ${method} is not read here`);
    } });
    at += 46 + n + extra + comment;
  }
  return entries;
}
