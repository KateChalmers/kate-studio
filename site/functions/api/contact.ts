// Cloudflare Pages Function: POST /api/contact
// Emails the enquiry to Kate through Resend. Nothing is stored.

export interface ContactEnv {
  RESEND_API_KEY?: string;
  /** Kate's inbox. */
  CONTACT_TO?: string;
  /** A sender on a domain verified in Resend, e.g. "Website <hello@kates-domain>". */
  CONTACT_FROM?: string;
}

export interface Enquiry {
  name: string;
  email: string;
  label: string;
  need: string;
  message: string;
}

export type SendEmail = (env: Required<ContactEnv>, enquiry: Enquiry) => Promise<void>;

const NEEDS = ['tech-pack', '3d-sample', 'bundle', 'development', 'other'] as const;
const LIMITS = { name: 120, email: 200, label: 120, message: 5000 };

export function validate(form: FormData): { enquiry?: Enquiry; errors: Record<string, string>; spam: boolean } {
  const get = (key: string) => String(form.get(key) ?? '').trim();
  // Honeypot: hidden from people, often filled by bots.
  if (get('website')) return { errors: {}, spam: true };

  const enquiry: Enquiry = {
    name: get('name'),
    email: get('email'),
    label: get('label'),
    need: get('need') || 'other',
    message: get('message'),
  };
  const errors: Record<string, string> = {};
  if (!enquiry.name) errors.name = 'Please add your name.';
  else if (enquiry.name.length > LIMITS.name) errors.name = 'That name is too long.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(enquiry.email) || enquiry.email.length > LIMITS.email) {
    errors.email = 'Please add a valid email address.';
  }
  if (enquiry.label.length > LIMITS.label) errors.label = 'That label name is too long.';
  if (!(NEEDS as readonly string[]).includes(enquiry.need)) errors.need = 'Please choose an option.';
  if (enquiry.message.length < 10) errors.message = 'Please tell Kate a little about your styles.';
  else if (enquiry.message.length > LIMITS.message) errors.message = 'That message is too long.';

  return Object.keys(errors).length ? { errors, spam: false } : { enquiry, errors, spam: false };
}

export const sendWithResend: SendEmail = async (env, enquiry) => {
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: env.CONTACT_FROM,
      to: [env.CONTACT_TO],
      reply_to: enquiry.email,
      subject: `New enquiry: ${enquiry.label || enquiry.name} (${enquiry.need})`,
      text: [
        `Name: ${enquiry.name}`,
        `Email: ${enquiry.email}`,
        `Label: ${enquiry.label || '-'}`,
        `Needs: ${enquiry.need}`,
        '',
        enquiry.message,
      ].join('\n'),
    }),
  });
  if (!res.ok) throw new Error(`Resend responded ${res.status}`);
};

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

/**
 * Handles the form post. Browsers with JavaScript get JSON; without it, a redirect back to the contact page.
 */
export async function handleContact(request: Request, env: ContactEnv, send: SendEmail = sendWithResend): Promise<Response> {
  const wantsJson = (request.headers.get('Accept') ?? '').includes('application/json');
  const done = (status: 'sent' | 'invalid' | 'error', body: unknown, code: number) =>
    wantsJson ? json(body, code) : Response.redirect(new URL(`/contact/?status=${status}`, request.url).toString(), 303);

  let form: FormData;
  try {
    form = await request.formData();
  } catch {
    return done('invalid', { ok: false, errors: { form: 'Could not read the form.' } }, 400);
  }

  const { enquiry, errors, spam } = validate(form);
  if (spam) return done('sent', { ok: true }, 200);
  if (!enquiry) return done('invalid', { ok: false, errors }, 400);

  if (!env.RESEND_API_KEY || !env.CONTACT_TO || !env.CONTACT_FROM) {
    console.error('contact: RESEND_API_KEY, CONTACT_TO and CONTACT_FROM must be set');
    return done('error', { ok: false, errors: { form: 'The form is not set up yet. Please email instead.' } }, 503);
  }
  try {
    await send(env as Required<ContactEnv>, enquiry);
  } catch (err) {
    console.error('contact: send failed', err);
    return done('error', { ok: false, errors: { form: 'Sending failed. Please try again or email instead.' } }, 502);
  }
  return done('sent', { ok: true }, 200);
}

export const onRequestPost = (context: { request: Request; env: ContactEnv }) => handleContact(context.request, context.env);
