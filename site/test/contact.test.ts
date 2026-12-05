import { describe, expect, it, vi } from 'vitest';
import { type ContactEnv, handleContact, type SendEmail } from '../functions/api/contact.ts';

const ENV: ContactEnv = { RESEND_API_KEY: 'test', CONTACT_TO: 'kate@example.com', CONTACT_FROM: 'Website <web@example.com>' };

const post = (fields: Record<string, string>, json = true) => {
  const body = new FormData();
  for (const [k, v] of Object.entries(fields)) body.set(k, v);
  return new Request('https://site.test/api/contact', {
    method: 'POST',
    body,
    headers: json ? { Accept: 'application/json' } : {},
  });
};

const VALID = { name: 'Ana', email: 'ana@example.com', label: 'Field Linen', need: '3d-sample', message: 'Three dresses for May.' };

describe('contact function', () => {
  it('sends a valid enquiry and returns ok', async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue();
    const res = await handleContact(post(VALID), ENV, send);
    expect(res.status).toBe(200);
    expect(await res.json()).toEqual({ ok: true });
    expect(send).toHaveBeenCalledOnce();
    expect(send.mock.calls[0][1]).toMatchObject({ email: 'ana@example.com', need: '3d-sample' });
  });

  it('rejects missing fields with per-field errors', async () => {
    const send = vi.fn<SendEmail>();
    const res = await handleContact(post({ name: '', email: 'nope', message: 'hi' }), ENV, send);
    expect(res.status).toBe(400);
    const body = (await res.json()) as { errors: Record<string, string> };
    expect(Object.keys(body.errors).sort()).toEqual(['email', 'message', 'name']);
    expect(send).not.toHaveBeenCalled();
  });

  it('quietly drops honeypot submissions', async () => {
    const send = vi.fn<SendEmail>();
    const res = await handleContact(post({ ...VALID, website: 'http://spam.example' }), ENV, send);
    expect(res.status).toBe(200);
    expect(send).not.toHaveBeenCalled();
  });

  it('reports a configuration problem when env vars are missing', async () => {
    const send = vi.fn<SendEmail>();
    const res = await handleContact(post(VALID), {}, send);
    expect(res.status).toBe(503);
    expect(send).not.toHaveBeenCalled();
  });

  it('reports a send failure', async () => {
    const send = vi.fn<SendEmail>().mockRejectedValue(new Error('down'));
    vi.spyOn(console, 'error').mockImplementation(() => {});
    const res = await handleContact(post(VALID), ENV, send);
    expect(res.status).toBe(502);
  });

  it('redirects back to the contact page when JavaScript is off', async () => {
    const send = vi.fn<SendEmail>().mockResolvedValue();
    const res = await handleContact(post(VALID, false), ENV, send);
    expect(res.status).toBe(303);
    expect(res.headers.get('Location')).toBe('https://site.test/contact/?status=sent');
  });
});
