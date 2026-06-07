# Deploying the Clarity.js website to wizucode.com

The site lives in `website/`, is built with Clarity.js itself, and deploys to
**GitLab Pages** with the custom domain **wizucode.com**.

## How it builds

`.gitlab-ci.yml` (repo root) runs on every push to the default branch:

1. `cd website && npm install` — installs Vite and links the local `@ozsarman/clarityjs`
   (the `file:..` dependency points at this repo).
2. `npm run build` — Vite + the Clarity plugin compile every `.clarity` page in
   `pages/` and bundle to `website/dist/`.
3. The output is copied to a top-level `public/` directory, and
   `index.html` is copied to `404.html` so client-router deep links resolve.

GitLab Pages publishes `public/`.

## First deploy

```bash
# from the repo root, add your GitLab remote and push
git remote add gitlab git@gitlab.com:ozsarman/clarity.js.git
git push gitlab master
```

Watch **CI/CD → Pipelines**. When the `pages` job succeeds, the site is live at
the default URL: `https://ozsarman.gitlab.io/clarity.js/`.

> Note on base path: `vite.config.js` sets `base: '/'`, which is correct for a
> custom domain served at the apex (wizucode.com). The `ozsarman.gitlab.io/clarity.js/`
> preview URL serves from a subpath, so assets will 404 there with `base: '/'`.
> To use the preview URL, temporarily set `base: '/clarity.js/'`. With the
> custom domain below, keep it `'/'`.

## Custom domain — wizucode.com

1. In GitLab: **Settings → Pages → New Domain**, enter `wizucode.com`.
2. GitLab shows two values: a **verification TXT record** and the **target**
   (an A record IP for the apex, or a CNAME for `www`). Use exactly what GitLab
   displays — do not hard-code an IP, as GitLab's Pages addresses can change.
3. At your DNS provider for `wizucode.com`, add:
   - **A** record: `@` (apex) → the IP GitLab shows for Pages.
   - **TXT** record: `_gitlab-pages-verification-code.wizucode.com` → the code
     GitLab shows (this proves you own the domain).
   - Optional **CNAME**: `www` → `ozsarman.gitlab.io` (then add `www.wizucode.com`
     as a second domain in GitLab so both resolve).
4. Back in GitLab, click **Verify ownership**. Once verified, enable
   **"Force HTTPS"** — GitLab auto-provisions a Let's Encrypt certificate.

DNS propagation can take from minutes to a few hours.

## Local preview

```bash
cd website
npm install
npm run dev        # http://localhost:5173
npm run build && npm run preview   # preview the production build
```

## Alternative hosts

The build output is plain static files, so the same `website/dist/` works on
Netlify, Vercel, Cloudflare Pages or any static host. Keep the `404.html` =
`index.html` fallback for client-side routing.
