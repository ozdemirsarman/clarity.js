// The Clarity add-on for Blender as the zip Blender installs (Edit › Preferences › Add-ons › Install from Disk):
// website/public/clarity-blender.zip, the add-on's folder inside it. Python's own zipfile makes it.
//   node scripts/build-blender.mjs
import { spawnSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = path.join(ROOT, 'packages/clarity-blender');
const OUT = path.join(ROOT, 'website/public/clarity-blender.zip');
const code = `
import os, sys, zipfile
src, out = sys.argv[1], sys.argv[2]
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for name in sorted(os.listdir(os.path.join(src, 'clarity_blender'))):
        if name.endswith(('.py', '.toml')):
            info = zipfile.ZipInfo('clarity_blender/' + name, date_time=(2026, 12, 1, 0, 0, 0))
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = 0o644 << 16
            z.writestr(info, open(os.path.join(src, 'clarity_blender', name), 'rb').read())
    for extra in ('README.md', 'LICENSE'):
        p = os.path.join(src, extra)
        if os.path.exists(p):
            info = zipfile.ZipInfo('clarity_blender/' + extra, date_time=(2026, 12, 1, 0, 0, 0)); info.compress_type = zipfile.ZIP_DEFLATED; info.external_attr = 0o644 << 16
            z.writestr(info, open(p, 'rb').read())
`;
const r = spawnSync('python3', ['-c', code, SRC, OUT], { stdio: 'inherit' });
if (r.status !== 0) process.exit(r.status ?? 1);
console.log(`${path.relative(ROOT, OUT)}: ${fs.statSync(OUT).size} bytes`);
