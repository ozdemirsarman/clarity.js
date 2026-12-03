// @clarity-js/agent — integrations: the services an app talks to while it runs (a database, sign-in, payments, email,
// error tracking, analytics, a character to talk to). add_integration writes a small module for the service into the
// project, puts the names of its settings in .env.example (never the values), and says which package to install.
// The code is the service's own published client, called the way its docs show.

import fs from 'node:fs';
import path from 'node:path';
import { inside } from './tools.js';

const R = (o) => o;
/** id → { name, kind, pkg, env: [names], file, code, docs, side: 'client'|'server', note? } */
export const INTEGRATIONS = {
  supabase: R({ name: 'Supabase (database, sign-in, storage)', kind: 'data', pkg: '@supabase/supabase-js', side: 'client', env: ['VITE_SUPABASE_URL', 'VITE_SUPABASE_PUBLISHABLE_KEY'], docs: 'https://supabase.com/docs/reference/javascript/initializing',
    code: `import { createClient } from '@supabase/supabase-js'

// The publishable (anon) key is safe in the browser; row level security decides what it may read and write.
export const supabase = createClient(import.meta.env.VITE_SUPABASE_URL, import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY)
` }),
  firebase: R({ name: 'Firebase (Firestore, Auth)', kind: 'data', pkg: 'firebase', side: 'client', env: ['VITE_FIREBASE_API_KEY', 'VITE_FIREBASE_AUTH_DOMAIN', 'VITE_FIREBASE_PROJECT_ID', 'VITE_FIREBASE_APP_ID'], docs: 'https://firebase.google.com/docs/web/setup',
    code: `import { initializeApp } from 'firebase/app'
import { getFirestore } from 'firebase/firestore'
import { getAuth } from 'firebase/auth'

export const app = initializeApp({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
})
export const db = getFirestore(app)
export const auth = getAuth(app)
` }),
  neon: R({ name: 'Neon (serverless Postgres)', kind: 'data', pkg: '@neondatabase/serverless', side: 'server', env: ['DATABASE_URL'], docs: 'https://neon.com/docs/serverless/serverless-driver',
    code: `import { neon } from '@neondatabase/serverless'

// Server side only: the connection string is a secret.
export const sql = neon(process.env.DATABASE_URL)
// const rows = await sql\`select * from scores order by points desc limit 10\`
` }),
  planetscale: R({ name: 'PlanetScale (MySQL, Postgres)', kind: 'data', pkg: '@planetscale/database', side: 'server', env: ['DATABASE_URL'], docs: 'https://planetscale.com/docs/vitess/tutorials/planetscale-serverless-driver',
    code: `import { connect } from '@planetscale/database'

// Server side only.
export const db = connect({ url: process.env.DATABASE_URL })
// const { rows } = await db.execute('select * from scores where player = ?', [name])
` }),
  turso: R({ name: 'Turso (SQLite at the edge)', kind: 'data', pkg: '@libsql/client', side: 'server', env: ['TURSO_DATABASE_URL', 'TURSO_AUTH_TOKEN'], docs: 'https://docs.turso.tech/sdk/ts/quickstart',
    code: `import { createClient } from '@libsql/client'

// Server side only.
export const db = createClient({ url: process.env.TURSO_DATABASE_URL, authToken: process.env.TURSO_AUTH_TOKEN })
// const rs = await db.execute({ sql: 'select * from scores where player = ?', args: [name] })
` }),
  stripe: R({ name: 'Stripe (payments)', kind: 'payments', pkg: 'stripe', side: 'server', env: ['STRIPE_SECRET_KEY', 'STRIPE_PRICE_ID'], docs: 'https://docs.stripe.com/checkout/quickstart',
    code: `import Stripe from 'stripe'

// Server side only. A Checkout page for one price; send the buyer to session.url.
const stripe = new Stripe(process.env.STRIPE_SECRET_KEY)

export async function checkout({ origin, price = process.env.STRIPE_PRICE_ID, quantity = 1 }) {
  const session = await stripe.checkout.sessions.create({
    mode: 'payment',
    line_items: [{ price, quantity }],
    success_url: origin + '/thanks?session_id={CHECKOUT_SESSION_ID}',
    cancel_url: origin + '/',
  })
  return session.url
}
` }),
  paddle: R({ name: 'Paddle (payments, merchant of record)', kind: 'payments', pkg: '@paddle/paddle-js', side: 'client', env: ['VITE_PADDLE_CLIENT_TOKEN', 'VITE_PADDLE_PRICE_ID'], docs: 'https://developer.paddle.com/paddlejs/overview',
    code: `import { initializePaddle } from '@paddle/paddle-js'

// The client-side token is safe in the browser. Use environment 'production' when you go live.
const paddle = await initializePaddle({ token: import.meta.env.VITE_PADDLE_CLIENT_TOKEN, environment: 'sandbox' })

export function buy(priceId = import.meta.env.VITE_PADDLE_PRICE_ID) {
  paddle?.Checkout.open({ items: [{ priceId, quantity: 1 }] })
}
` }),
  'lemon-squeezy': R({ name: 'Lemon Squeezy (payments, merchant of record)', kind: 'payments', pkg: '@lemonsqueezy/lemonsqueezy.js', side: 'server', env: ['LEMONSQUEEZY_API_KEY', 'LEMONSQUEEZY_STORE_ID', 'LEMONSQUEEZY_VARIANT_ID'], docs: 'https://docs.lemonsqueezy.com/guides/developer-guide/getting-started',
    code: `import { lemonSqueezySetup, createCheckout } from '@lemonsqueezy/lemonsqueezy.js'

// Server side only: returns the address of a checkout page.
lemonSqueezySetup({ apiKey: process.env.LEMONSQUEEZY_API_KEY })

export async function checkout(variantId = process.env.LEMONSQUEEZY_VARIANT_ID) {
  const { data, error } = await createCheckout(process.env.LEMONSQUEEZY_STORE_ID, variantId)
  if (error) throw error
  return data.data.attributes.url
}
` }),
  resend: R({ name: 'Resend (email)', kind: 'email', pkg: 'resend', side: 'server', env: ['RESEND_API_KEY', 'MAIL_FROM'], docs: 'https://resend.com/docs/send-with-nodejs',
    code: `import { Resend } from 'resend'

// Server side only. MAIL_FROM is an address on a domain you verified with Resend.
const resend = new Resend(process.env.RESEND_API_KEY)

export async function sendMail({ to, subject, html }) {
  const { data, error } = await resend.emails.send({ from: process.env.MAIL_FROM, to, subject, html })
  if (error) throw new Error(error.message)
  return data.id
}
` }),
  clerk: R({ name: 'Clerk (sign-in)', kind: 'auth', pkg: '@clerk/clerk-js', side: 'client', env: ['VITE_CLERK_PUBLISHABLE_KEY'], docs: 'https://clerk.com/docs/quickstarts/javascript',
    code: `import { Clerk } from '@clerk/clerk-js'

export const clerk = new Clerk(import.meta.env.VITE_CLERK_PUBLISHABLE_KEY)
await clerk.load()

// clerk.user is the signed-in user, or null. Put the sign-in form into an element:
export const showSignIn = (el) => clerk.mountSignIn(el)
export const showUserButton = (el) => clerk.mountUserButton(el)
` }),
  auth0: R({ name: 'Auth0 (sign-in)', kind: 'auth', pkg: '@auth0/auth0-spa-js', side: 'client', env: ['VITE_AUTH0_DOMAIN', 'VITE_AUTH0_CLIENT_ID'], docs: 'https://auth0.com/docs/libraries/auth0-single-page-app-sdk',
    code: `import { createAuth0Client } from '@auth0/auth0-spa-js'

export const auth0 = await createAuth0Client({
  domain: import.meta.env.VITE_AUTH0_DOMAIN,
  clientId: import.meta.env.VITE_AUTH0_CLIENT_ID,
  authorizationParams: { redirect_uri: window.location.origin },
})
if (location.search.includes('code=') && location.search.includes('state=')) {
  await auth0.handleRedirectCallback()
  history.replaceState({}, document.title, location.pathname)
}
export const signIn = () => auth0.loginWithRedirect()
export const signOut = () => auth0.logout({ logoutParams: { returnTo: window.location.origin } })
export const user = () => auth0.getUser()
` }),
  sentry: R({ name: 'Sentry (errors)', kind: 'ops', pkg: '@sentry/browser', side: 'client', env: ['VITE_SENTRY_DSN'], docs: 'https://docs.sentry.io/platforms/javascript/',
    code: `import * as Sentry from '@sentry/browser'

// Import this first in the app's entry file.
Sentry.init({ dsn: import.meta.env.VITE_SENTRY_DSN, tracesSampleRate: 0.1 })
export { Sentry }
` }),
  posthog: R({ name: 'PostHog (analytics)', kind: 'ops', pkg: 'posthog-js', side: 'client', env: ['VITE_POSTHOG_KEY', 'VITE_POSTHOG_HOST'], docs: 'https://posthog.com/docs/libraries/js',
    code: `import posthog from 'posthog-js'

// VITE_POSTHOG_HOST is https://us.i.posthog.com or https://eu.i.posthog.com
posthog.init(import.meta.env.VITE_POSTHOG_KEY, { api_host: import.meta.env.VITE_POSTHOG_HOST })
export const track = (event, props) => posthog.capture(event, props)
` }),
  inworld: R({ name: 'Inworld characters (talking NPCs)', kind: 'characters', pkg: '@inworld/web-core', side: 'client', env: ['VITE_INWORLD_TOKEN_URL', 'VITE_INWORLD_SCENE'], docs: 'https://github.com/inworld-ai/inworld-web-sdk', note: 'The browser asks your server for a session token (VITE_INWORLD_TOKEN_URL); the Inworld key stays on the server. Check the SDK README for the token server.',
    code: `import { InworldClient } from '@inworld/web-core'

// Your server returns a session token for the scene; the key never reaches the browser.
export async function talkTo({ onText }) {
  return new InworldClient()
    .setScene(import.meta.env.VITE_INWORLD_SCENE)
    .setGenerateSessionToken(async () => (await fetch(import.meta.env.VITE_INWORLD_TOKEN_URL)).json())
    .setOnMessage((packet) => { if (packet.isText()) onText(packet.text.text) })
    .build()
}
` }),
  convai: R({ name: 'Convai (talking NPCs)', kind: 'characters', pkg: 'convai-web-sdk', side: 'client', env: ['VITE_CONVAI_API_KEY', 'VITE_CONVAI_CHARACTER_ID'], docs: 'https://docs.convai.com', note: 'convai-web-sdk talks to Convai from the browser with your key: use a key you can rotate, or put a server in front of it.',
    code: `import { ConvaiClient } from 'convai-web-sdk'

export function talkTo({ onText }) {
  const client = new ConvaiClient({
    apiKey: import.meta.env.VITE_CONVAI_API_KEY,
    characterId: import.meta.env.VITE_CONVAI_CHARACTER_ID,
    enableAudio: true,
  })
  client.setResponseCallback((response) => { if (response.hasAudioResponse()) onText(response.getAudioResponse().getTextData()) })
  return { say: (text) => client.sendTextChunk(text) }
}
` }),
};

/** Write a service's module into the project. → { file, wrote, env, install, note } */
export function addIntegration(root, id, { dir = 'src/services', overwrite = false, touch = null } = {}) {
  const it = INTEGRATIONS[id];
  if (!it) throw new Error(`No integration "${id}". Integrations: ${Object.keys(INTEGRATIONS).join(', ')}.`);
  const rel = path.join(dir, `${id}.js`), file = path.join(root, rel);
  inside(root, rel);
  const wrote = overwrite || !fs.existsSync(file);
  if (wrote) { touch?.(file); fs.mkdirSync(path.dirname(file), { recursive: true }); fs.writeFileSync(file, `// ${it.name}: ${it.docs}\n${it.side === 'server' ? '// Runs on the server (a Clarity server action or API route), never in the browser.\n' : ''}\n${it.code}`); }
  const envFile = path.join(root, '.env.example'), had = fs.existsSync(envFile) ? fs.readFileSync(envFile, 'utf8') : '';
  const add = it.env.filter((n) => !new RegExp(`^${n}=`, 'm').test(had));
  if (add.length) touch?.(envFile);
  if (add.length) fs.writeFileSync(envFile, had + (had && !had.endsWith('\n') ? '\n' : '') + `# ${it.name}\n` + add.map((n) => `${n}=`).join('\n') + '\n');
  return { file: rel, wrote, env: it.env, install: `npm install ${it.pkg}`, note: it.note ?? null, docs: it.docs };
}

const obj = (properties, required = []) => ({ type: 'object', properties, required, additionalProperties: false });
export const integrationTool = (root) => ({
  name: 'add_integration', risk: 'write',
  description: `Add a service the app talks to while it runs: ${Object.entries(INTEGRATIONS).map(([k, v]) => `${k} (${v.name})`).join(', ')}. Writes src/services/<id>.js and the setting names in .env.example; then install its package with run_command.`,
  inputSchema: obj({ id: { type: 'string', enum: Object.keys(INTEGRATIONS) }, dir: { type: 'string', description: 'Where the module goes (default src/services).' } }, ['id']),
  summary: (a) => `add ${INTEGRATIONS[a.id]?.name ?? a.id} to the project`,
  async run(args, ctx = {}) {
    const r = addIntegration(ctx.root ?? root, args.id, { dir: args.dir, touch: ctx.touch });
    return { text: `${r.wrote ? 'Wrote' : 'Kept the existing'} ${r.file}; settings in .env.example: ${r.env.join(', ')}. Install: ${r.install}.${r.note ? ` ${r.note}` : ''}`, data: r };
  },
});
