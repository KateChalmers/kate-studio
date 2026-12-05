# Kate's studio site and 3D garment pipeline

The website for Kate's product development business (sustainable womenswear, B2B), with a 3D sample room where
brands rotate garments and switch colourways.

```
pipeline/   CLO-style exports in → one compressed glb per garment with KHR_materials_variants out
site/       Astro site, <model-viewer>, Cloudflare Pages Function for the contact form
docs/       deploy.md (Cloudflare setup), brand.md (open brand decisions)
```

## Commands (repo root, run from PowerShell)

| Command | What it does |
| --- | --- |
| `npm install` | Install everything (npm workspaces) |
| `npm run samples` | Generate placeholder garment exports into `pipeline/input/` |
| `npm run pipeline` | Build `site/public/models/*.glb`; fails if a garment is over 5 MB |
| `npm run dev` | Dev server; component gallery at `/dev/gallery/` |
| `npm run build` | Production build into `site/dist/` |
| `npm run check` | `astro check` (types) |
| `npm test` | Vitest: pipeline, contact function, content vs models |
| `npm run e2e` | Playwright on the production build, desktop + phone |

## Adding a garment from CLO3D

1. In CLO, export one glTF/glb per colourway, all from the same garment (same pieces, same order).
2. Put them in `pipeline/input/<slug>/` with a `garment.json`:
   ```json
   { "slug": "wrap-dress", "title": "Wrap dress", "variants": [{ "name": "ink", "file": "ink.glb" }] }
   ```
3. `npm run pipeline` writes `site/public/models/<slug>.glb`.
4. Add `site/src/content/garments/<slug>.md` (copy an existing one). Variant `name`s must match `garment.json`;
   `npm test` checks this. Set `sample: false` for Kate's own work.

## Design tokens

Colours, type, spacing and radii live in `site/src/design/tokens.json` (W3C format) and are generated into CSS custom
properties on every dev/build. Pages and components use tokens only, so the redesign is a token diff.
