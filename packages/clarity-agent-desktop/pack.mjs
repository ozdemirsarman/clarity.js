// Packs app/ (build.mjs) with Electron into an app for each system: out/Clarity Agent-<platform>-<arch>/.
//   node pack.mjs                       this system
//   node pack.mjs darwin-arm64 darwin-x64 win32-x64 linux-x64
// The apps are not signed. macOS runs an unsigned app only after "codesign --force --deep --sign - <app>" on a Mac
// (and, downloaded from the web, only once the person allows it); a signed and notarized build needs the owner's
// Developer ID, and a Windows installer its certificate: both are made on those systems, or by a pipeline there.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { packager } from '@electron/packager';

const HERE = path.dirname(fileURLToPath(import.meta.url)), app = path.join(HERE, 'app');
if (!fs.existsSync(path.join(app, 'main.js'))) { console.error('Build first: node build.mjs'); process.exit(1); }
const pkg = JSON.parse(fs.readFileSync(path.join(HERE, 'package.json'), 'utf8'));
const targets = process.argv.slice(2).length ? process.argv.slice(2) : [`${process.platform}-${process.arch}`];
for (const target of targets) {
  const [platform, arch] = target.split('-');
  const [dir] = await packager({ dir: app, out: path.join(HERE, 'out'), name: 'Clarity Agent', executableName: platform === 'linux' ? 'clarity-agent' : undefined, platform, arch, asar: true, overwrite: true, quiet: true,
    electronVersion: pkg.devDependencies.electron, appVersion: pkg.version, appBundleId: pkg.build.appId, appCopyright: `© ${new Date().getFullYear()} ${pkg.author}`, appCategoryType: pkg.build.mac.category,
    win32metadata: { CompanyName: pkg.author, ProductName: 'Clarity Agent', FileDescription: 'Clarity Agent' } });
  console.log(path.relative(HERE, dir));
}
