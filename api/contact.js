import { readBody, send, ipOf, methodNotAllowed } from './_lib/http.js';
import { hit, storeReady } from './_lib/store.js';
import { sendContact } from './_lib/mail.js';
import { normEmail, validEmail } from './_lib/auth.js';

const TOPICS = ['General question', 'Help with my account', 'Privacy or my data', 'Partnership or press'];

export default async function handler(req, res) {
  if (req.method !== 'POST') return methodNotAllowed(res);
  const b = await readBody(req);
  if (b.website) return send(res, 200, { ok: true }); // hidden field: bots fill it in
  const name = String(b.name || '').trim().slice(0, 120);
  const email = normEmail(b.email);
  const business = String(b.business || '').trim().slice(0, 160);
  const topic = TOPICS.includes(b.topic) ? b.topic : TOPICS[0];
  const message = String(b.message || '').trim().slice(0, 4000);
  const fields = {};
  if (!name) fields.name = 'Enter your name.';
  if (!validEmail(email)) fields.email = 'Enter an email address like you@yourbusiness.co.uk.';
  if (message.length < 10) fields.message = 'Write a little more so we can help (at least 10 characters).';
  if (Object.keys(fields).length) return send(res, 400, { error: 'invalid', fields, message: 'Check the highlighted fields.' });
  try {
    if (storeReady() && (await hit('rl:contact:' + ipOf(req), 3600)) > 8) {
      return send(res, 429, { error: 'too_many', message: 'Too many messages from this connection. Try again in an hour.' });
    }
  } catch (e) { /* best effort */ }
  try {
    const r = await sendContact({ name, email, business, topic, message });
    if (!r.ok && r.reason === 'not_configured') return send(res, 503, { error: 'not_configured', message: 'Messages can’t be sent from this page yet. Nothing was sent.' });
    if (!r.ok) return send(res, 502, { error: 'send_failed', message: 'Your message didn’t send. Nothing was lost on your side: try again in a minute.' });
    return send(res, 200, { ok: true });
  } catch (e) {
    return send(res, 502, { error: 'send_failed', message: 'Your message didn’t send. Try again in a minute.' });
  }
}
