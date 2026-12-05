# Deploying to Cloudflare Pages

The site is static (Astro) plus one Pages Function (`site/functions/api/contact.ts`). Accounts belong to Kate; her
sibling is added as a collaborator.

## Live preview on GitHub Pages

https://katechalmers.github.io/kate-studio/ is rebuilt by `.github/workflows/pages.yml` on every push to `main`
(unit tests first). It is static only, so the build turns the contact form into an email link
(`PUBLIC_CONTACT_FORM=false`), and `public/_headers` is ignored. Pages stay `noindex`.

One-time: Kate (repo admin) sets *Settings > Pages > Build and deployment > Source* to **GitHub Actions**.

Links and assets go through `withBase()` (`site/src/lib/paths.ts`), because Pages serves the site under
`/kate-studio/`. Builds without `BASE_PATH` (local, Cloudflare) serve from the root.

## Cloudflare: one-time setup

1. **Cloudflare account** (Kate's), then add her sibling under *Manage account > Members*.
2. **Workers & Pages > Create > Pages > Connect to Git**, pick this repo.
   - Production branch: `main`
   - Root directory: `site`
   - Build command: `npm run build`
   - Build output directory: `dist`
   - Environment variable `NODE_VERSION` = `22` (or newer)
3. **Environment variables** (Settings > Variables and secrets, Production and Preview):
   | Name | Value | Notes |
   | --- | --- | --- |
   | `PUBLIC_NOINDEX` | `true` | Set to `false` only at Launch A |
   | `PUBLIC_SHOW_SAMPLE_ROOM` | `true` | `false` for Launch A, `true` again for Launch B |
   | `RESEND_API_KEY` | secret | From Resend, after verifying the sending domain |
   | `CONTACT_TO` | Kate's inbox | |
   | `CONTACT_FROM` | `Website <hello@domain>` | Must be on the Resend-verified domain |
4. **Resend** (Kate's account, free tier): verify the domain once it's bought. Until then the form answers
   "not set up yet" with a 503 and the page suggests email instead.
5. **Web Analytics**: enable Cloudflare Web Analytics for the project (cookieless).

`*.pages.dev` URLs always send `X-Robots-Tag: noindex` (see `site/public/_headers`), so the preview never gets indexed.

## Every deploy

Pushing to `main` deploys production; other branches get preview URLs. Garment models in `site/public/models/` are
committed outputs of the pipeline: run `npm run pipeline` and commit the `.glb` files before pushing.

## Checks before sharing a preview

```powershell
npm run pipeline   # rebuild models, fails if any is over 5 MB
npm run check      # astro check
npm test           # vitest: pipeline, contact function, content vs models
npm run e2e        # playwright on the production build, desktop + phone
```
