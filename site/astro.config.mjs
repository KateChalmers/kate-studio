// @ts-check
import { defineConfig } from 'astro/config';

// https://astro.build/config
// SITE_URL and BASE_PATH are set by the GitHub Pages workflow (site served at /kate-studio/).
// Cloudflare and local builds leave them unset and serve from the domain root.
export default defineConfig({
  site: process.env.SITE_URL || undefined,
  base: process.env.BASE_PATH || '/',
});
