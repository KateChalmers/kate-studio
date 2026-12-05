import type { APIRoute } from 'astro';
import { flags } from '../lib/flags';

export const GET: APIRoute = () =>
  new Response(flags.noindex ? 'User-agent: *\nDisallow: /\n' : 'User-agent: *\nAllow: /\n', {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
