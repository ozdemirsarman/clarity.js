/**
 * The mobile add-on (--mobile): an iOS and Android app made with Capacitor, and the same page on the web.
 *
 * What a phone gives is asked of `mobile` (@clarity-js/mobile), never of a plugin. `#device` in package.json says
 * which file makes it: src/native (Capacitor's plugins) in the app's build, src/web (the browser's own APIs) in every
 * other. The web build therefore carries no Capacitor code, and the two builds go to folders of their own.
 *
 * The rules and the screen are real files (lib/mobile/): market.js and market.ts are the same but for the types,
 * and the three the package's own example has (packages/clarity-mobile/example/) are these (tests/packages/
 * mobile-template.test.js holds them to each other).
 */

'use strict';

const fs = require('node:fs');
const path = require('node:path');

const read = (name) => fs.readFileSync(path.join(__dirname, 'mobile', name), 'utf8');
const WEB_DIR = 'mobile-dist';

/** The plugins the app installs, and what each is for. */
const PLUGINS = ['app', 'app-launcher', 'geolocation', 'local-notifications', 'share'];

function packages(opts) {
  const cap = opts.capacitorDep || '^9.0.0';
  const deps = { '@clarity-js/mobile': opts.localRoot ? `file:${path.join(opts.localRoot, 'packages/clarity-mobile')}` : (opts.mobileDep || '^0.1.0') };
  for (const p of ['core', 'ios', 'android', ...PLUGINS]) deps[`@capacitor/${p}`] = cap;
  return { deps, devDeps: { '@capacitor/cli': cap } };
}

const scripts = {
  'build:mobile': `vite build --mode mobile --outDir ${WEB_DIR}`,       // the app's build: #device is src/native
  native: 'npm run build:mobile && cap sync',                            // build, then copy it into the iOS and Android projects
  ios: 'cap open ios',
  android: 'cap open android',
};

/** package.json's "imports": which file `#device` is. The condition "mobile" is on in the app's build only (vite.config). */
const imports = (ext) => ({ '#device': { mobile: `./src/native.${ext}`, default: `./src/web.${ext}` } });

/** The page's own styles, instead of the ones that put the safe area on <body>, where it scrolls away with the content. */
const styles = `/* The page runs under the status bar and round the notch (viewport-fit=cover in index.html). A strip of the page's own
   colour stays over the top inset, so that what scrolls is never seen behind the clock, on any page. A screen with a
   fixed head of its own (src/market.css) covers the strip with it; the inset is not added to <body> as well. */
body::before { content: ''; position: fixed; inset: 0 0 auto 0; z-index: 1; height: env(safe-area-inset-top, 0px); background: Canvas; }
body { background: Canvas; color: CanvasText; -webkit-tap-highlight-color: transparent; overscroll-behavior-y: none; }
.card { box-sizing: border-box; min-height: 100dvh; margin: 0; box-shadow: none; border-radius: 0;
  padding: calc(env(safe-area-inset-top, 0px) + 2rem) max(1.5rem, env(safe-area-inset-right, 0px)) calc(env(safe-area-inset-bottom, 0px) + 2rem) max(1.5rem, env(safe-area-inset-left, 0px)); }
nav a { display: inline-block; min-height: 44px; line-height: 44px; }
`;

function mobileFiles(opts) {
  const ts = opts.typescript, ext = ts ? 'ts' : 'js', from = (f) => (ts ? f : f + '.js');
  const id = 'com.example.' + ((opts.projectName.toLowerCase().replace(/[^a-z0-9]/g, '').replace(/^[0-9]+/, '')) || 'app');
  const files = {};
  files['capacitor.config.json'] = JSON.stringify({ appId: id, appName: opts.projectName, webDir: WEB_DIR }, null, 2) + '\n';
  // what `clarity mobile` cannot find out by itself: the permissions this app means to ask for
  files['clarity.mobile.json'] = JSON.stringify({ webDir: WEB_DIR, buildCommand: 'npm run build:mobile',
    permissions: { android: ['ACCESS_COARSE_LOCATION', 'POST_NOTIFICATIONS'], ios: ['NSLocationWhenInUseUsageDescription'] } }, null, 2) + '\n';

  files[`src/market.${ext}`] = read(`market.${ext}`);
  files['src/market.css'] = read('market.css');
  const screen = read('Market.clarity');
  files['src/Market.clarity'] = !ts ? screen : screen
    .replace("import { PLACES } from './market.js'", "import { PLACES, type MarketApp } from './market'")
    .replace('component Market(market)', 'component Market(market: MarketApp)')
    .replace('let stop\n', 'let stop: (() => void) | undefined\n')
    .replace('function addItem(e)', 'function addItem(e: Event)')
    .replace('function why(code)', 'function why(code: string)');

  files['src/prices.json'] = JSON.stringify({ Milk: 95, Coffee: 145 }, null, 2) + '\n';
  files[`src/app.${ext}`] =
`// The app put together: its rules (market.${ext}), handed the device and a place to keep things.
import { mobile } from '#device';
import { createMarket${ts ? ', type Item, type Store' : ''} } from '${from('./market')}';
import prices from './prices.json';

// Kept on the device, in the page's own storage. Where storage is off (a private window) the list lasts as long as the page.
const store${ts ? ': Store' : ''} = {
  get(key) { try { return localStorage.getItem(key); } catch { return null; } },
  set(key, value) { try { localStorage.setItem(key, value); } catch { /* not kept */ } },
};

// Where prices come from: a file inside the app, so the example runs with no network. Your server goes here; what a
// request may reach, how long it may take and what happens on a redirect is the app's own to decide:
//   const r = await fetch('https://api.example.com/prices', { signal: AbortSignal.timeout(9000), redirect: 'error' })
//   if (!r.ok) throw new Error('prices: ' + r.status)
const fetchPrices = async (items${ts ? ': Item[]' : ''}) => Object.fromEntries(items.flatMap((i) => {
  const price = (prices${ts ? ' as Record<string, number>' : ''})[i.name];
  return price === undefined ? [] : [[i.id, price]];
}))${ts ? ' as Record<number, number>' : ''};

export const market = createMarket({ mobile, store, fetchPrices });
`;

  const make = `// Links that may open the app: an exact host and the paths under it. Where the app may send a person: exact hosts.
// (Both are made-up addresses: put your own here.)
export const rules = {
  links: { hosts: ['market.example.test'], paths: ['/list', '/product'${opts.router ? ", '/about'" : ''}] },
  external: { hosts: ['maps.example.test'] },
};
`;
  files[`src/rules.${ext}`] = make;
  files[`src/web.${ext}`] =
`// The web page's device: the browser's own APIs, nothing installed. (\`#device\` in every build but the app's.)
import { createMobile } from '@clarity-js/mobile';
import { browser } from '@clarity-js/mobile/browser';
import { rules } from '${from('./rules')}';

export const mobile = createMobile({ provider: browser(), ...rules });
`;
  files[`src/native.${ext}`] =
`// The iOS and Android app's device: the one file that knows Capacitor. (\`#device\` in \`npm run build:mobile\` only:
// the web build carries none of this.) Nothing here asks for a permission; the app does, from a button.
import { createMobile } from '@clarity-js/mobile';
import { capacitor } from '@clarity-js/mobile/capacitor';
import { Capacitor } from '@capacitor/core';
import { App } from '@capacitor/app';
import { AppLauncher } from '@capacitor/app-launcher';
import { Geolocation } from '@capacitor/geolocation';
import { LocalNotifications } from '@capacitor/local-notifications';
import { Share } from '@capacitor/share';
import { rules } from '${from('./rules')}';

export const mobile = createMobile({
  provider: capacitor({ Capacitor, App, AppLauncher, Geolocation, LocalNotifications, Share }),
  ...rules,
  back: 'minimize',        // Android's back button, when nothing in the app took it
});

// For CSS that only the app needs: .native, .native-ios, .native-android
document.documentElement.classList.add('native', 'native-' + mobile.platform);
`;
  if (opts.router) {
    files[`src/shell.${ext}`] =
`// The router and the phone: Android's back button goes back through the pages (after an open dialog, before the app
// is put away), and a link that opens the app goes to its page. In a browser neither ever happens.
import { mobile } from '#device';
import { navigate } from '@ozsarman/clarityjs/router';

mobile.app.onBack(({ canGoBack }) => { if (!canGoBack) return false; history.back(); return true; }, { order: 'router' });
mobile.app.onOpenURL((link) => { if (link.path !== '/about') return false; navigate(link.path); return true; });      // false: for another handler
`;
  } else {
    files['src/App.clarity'] = `import { Market } from './Market.clarity'
import { market } from '${from('./app')}'

component App() {
  render { <Market market={ market } /> }
}
`;
  }
  if (opts.testing) files[`test/app.test.${ext}`] = testFile(opts, ext, from);
  return files;
}

/** pages/index.clarity of the router template: the same screen, with the way to the other pages under it. */
const indexPage = (opts) => `import { Link } from '@ozsarman/clarityjs/router'
import { Market } from '../src/Market.clarity'
import { market } from '../src/app${opts.typescript ? '' : '.js'}'

component Home() {
  render {
    <div>
      <Market market={ market } />
      <nav class="card" style="min-height:0;padding-top:0"><Link to="/about">About</Link></nav>
    </div>
  }
}
`;

const testFile = (opts, ext, from) => `import { test, expect, afterEach } from 'vitest';
import { render, query, click, cleanup } from '@ozsarman/clarityjs/test';
import { createMobile } from '@clarity-js/mobile';
import { testProvider } from '@clarity-js/mobile/test';
import { createMarket } from '${from('../src/market')}';
import { Market } from '../src/Market.clarity';

afterEach(cleanup);
const say = (container${opts.typescript ? ': HTMLElement' : ''}, selector${opts.typescript ? ': string' : ''}) => query(container, selector)${opts.typescript ? '!' : ''}.textContent${opts.typescript ? ' ?? \'\'' : ''};

test('the first opening: no network, no permission, nothing asked of the device', () => {
  const provider = testProvider();
  const market = createMarket({ mobile: createMobile({ provider }) });
  const { container } = render(Market, { market });
  click(query(container, '.market-empty button')${opts.typescript ? '!' : ''});
  expect(say(container, '.market-total')).toContain('240 TL to pay, 60 TL saved of 300 TL');
  expect(provider.control.calls.filter(([name]) => /location|notifications/.test(String(name)))).toEqual([]);
});

test('a person who says no to location picks a start by hand', async () => {
  const market = createMarket({ mobile: createMobile({ provider: testProvider({ location: { permission: 'denied' } }) }) });
  const { container } = render(Market, { market });
  await market.useDeviceLocation();
  expect(say(container, '.market-start')).toContain('not allowed');
  click(query(container, '.market-place')${opts.typescript ? '!' : ''});
  expect(say(container, '.market-start')).toContain('Starting from: Town centre');
});
`;

const readme = (opts) => {
  const ext = opts.typescript ? 'ts' : 'js';
  return `## iOS and Android

The same app, inside a native shell made with [Capacitor](https://capacitorjs.com). Once, to make the two native
projects (they need Xcode and the Android SDK, and Capacitor 9 asks for Node 24):

\`\`\`bash
npx cap add ios
npx cap add android
\`\`\`

Then say in them what the app asks for, or the system refuses without asking anyone:

- iOS, \`ios/App/App/Info.plist\`: \`NSLocationWhenInUseUsageDescription\`, one sentence saying why.
- Android, \`android/app/src/main/AndroidManifest.xml\`: \`<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />\`
  (and \`ACCESS_FINE_LOCATION\` only if the app must know the street).
- Links that open the app (\`links\` in \`src/rules.${ext}\`): an \`<intent-filter>\` for your host on Android, an associated
  domain on iOS. The system decides whether a link reaches the app, \`links\` whether the app takes it.
- Two of the plugins compile with JDK 21 exactly; \`npx clarity mobile doctor --platform android\` says if it is missing.

After each change: \`npm run native\`, and \`npm run ios\` or \`npm run android\`. Or, without opening them:

\`\`\`bash
npx clarity mobile doctor --platform android     # is this machine and project ready
npx clarity mobile sync --platform android       # build the web app, put it into the native project
npx clarity mobile build android                 # an .apk on this machine; nothing is uploaded
npx clarity mobile verify android/app/build/outputs/apk/debug/app-debug.apk
\`\`\`

- \`npm run build\` is the web page (\`dist/\`), \`npm run build:mobile\` the app (\`${WEB_DIR}/\`). The components import
  \`#device\`: \`src/web.${ext}\` in the first, \`src/native.${ext}\` (Capacitor's plugins) in the second.
- \`src/market.${ext}\` has the rules and knows no platform; \`src/rules.${ext}\` the links that may open the app and where it
  may send a person; \`src/market.css\` the status bar, the safe areas and controls a finger can press.
- The app's name and id are in \`capacitor.config.json\`. The recipe, with more, is at https://clarity-js.com/docs/mobile.

`;
};

module.exports = { packages, scripts, imports, styles, mobileFiles, indexPage, readme, WEB_DIR };
