// Build-time flags, set as environment variables in Cloudflare Pages (or a local .env).

const isOff = (value: string | undefined) => value === 'false' || value === '0';

export const flags = {
  /** Sample room and garment pages. On for the v1 preview; off for the portfolio-only launch. */
  sampleRoom: !isOff(import.meta.env.PUBLIC_SHOW_SAMPLE_ROOM),
  /** noindex everywhere unless explicitly turned off at public launch. */
  noindex: !isOff(import.meta.env.PUBLIC_NOINDEX),
};
