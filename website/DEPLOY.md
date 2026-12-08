# Deploying clarity-js.com

The site lives in `website/` and is built with Clarity.js itself (it links the framework in
this repo through `file:..`). Production is **nginx on the OVH server**, behind Cloudflare —
not GitLab Pages.

| | |
|---|---|
| Domain | `clarity-js.com`, `www.clarity-js.com` (Cloudflare → origin, TLS by Certbot) |
| Server | OVH Ubuntu host, reachable over Tailscale (`ubuntu@…tail946630.ts.net`, key `~/.ssh/tnr_ubuntu`) |
| Checkout | `/var/www/clarity-js.com` (clone of `gitlab.com/ozsarman/clarity.js`, `master`) |
| nginx | `/etc/nginx/sites-enabled/clarity-js.com` → `root /var/www/clarity-js.com/website/dist;` `try_files $uri $uri/ /index.html;` static assets cached 30 days |
| Backups | `/var/backups/clarity-js/` |

## Deploy a new version

```bash
# on the server (sudo)
TS=$(date -u +%Y%m%dT%H%M%SZ)
cd /var/www/clarity-js.com
tar czf /var/backups/clarity-js/site-$TS.tgz --exclude=node_modules .
git pull --ff-only
npm install --no-audit --no-fund                 # framework deps (acorn, astring)
cd website
npm install --no-audit --no-fund
npx vite build --outDir dist-new
mv dist dist-prev-$TS && mv dist-new dist       # atomic swap, nginx picks it up immediately
```

Check: `curl -sI https://clarity-js.com/` and a couple of routes (`/docs/reactivity`,
`/demos/ShopCart.html`). Static files are cached for 30 days by nginx (and by Cloudflare):
a changed asset needs a new file name — Vite's hashed `assets/` already do this.

Rollback: `cd website && mv dist dist-bad-$TS && mv dist-prev-<TS> dist`.

## Demos

The showcase demos under `/demos/` are prebuilt and committed (`website/public/demos/`).
After changing a demo source or the runtime:

```bash
cd website && npm run build:demos     # or: npm run build:demos -- ShopCart
```

and commit the regenerated HTML. See `demos-src/README.md`.

## CI

`.github/workflows/ci.yml` (GitHub Actions) runs the test suite on every push and checks that the
site builds. It does not deploy: clarity-js.com is deployed by hand as above. (GitLab CI and its
GitLab Pages copy stopped in December 2026, when GitLab's runner minutes ran out.)

## Local preview

```bash
cd website
npm install
npm run dev                        # http://localhost:5173
npm run build && npm run preview   # production build
```
