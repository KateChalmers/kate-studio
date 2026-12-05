// The site can be served from a sub-path (GitHub Pages: /kate-studio/) or the domain root (Cloudflare).
// Astro's `base` (set from BASE_PATH in astro.config.mjs) becomes import.meta.env.BASE_URL.

const base = import.meta.env.BASE_URL.replace(/\/$/, '');

/** Prefixes a root-relative path ("/samples/") with the base path. Other URLs pass through unchanged. */
export function withBase(path: string): string {
  return path.startsWith('/') && !path.startsWith('//') ? `${base}${path}` : path;
}
