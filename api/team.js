// Klaro back office sign-in. Completely separate from business sign-in:
// its own codes, its own session cookie (kc_ops) and a shorter session.
// Only emails in OPS_EMAILS (Vercel) can get a code. Access is re-checked on every request,
// so removing an email from OPS_EMAILS locks that person out straight away.
//   GET                          -> { signedIn, email }
//   POST { action: 'start', email }        -> sends a code
//   POST { action: 'verify', email, code } -> sets the kc_ops cookie
//   POST { action: 'logout' }
import crypto from 'node:crypto';
import { readBody, send, ipOf, cookies, methodNotAllowed } from './_lib/http.js';
import { get, set, del, hit, storeReady } from './_lib/store.js';
import { normEmail, validEmail, newCode, isOps, opsEmail } from './_lib/auth.js';
import { mailReady, sendOpsCode } from './_lib/mail.js';

const HOURS = 12;
const hash = (code, salt) => crypto.createHash('sha256').update('ops:' + salt + ':' + code).digest('hex');
const cookie = (token, maxAge) => 'kc_ops=' + encodeURIComponent(token) + '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' + maxAge + (process.env.LOCAL_DEV === '1' ? '' : '; Secure');

export default async function handler(req, res) {
  if (!storeReady()) return send(res, 503, { error: 'storage_not_configured', message: 'Sign-in isn’t switched on for this site yet.' });

  if (req.method === 'GET') {
    const email = await opsEmail(req);
    return send(res, 200, email ? { signedIn: true, email } : { signedIn: false });
  }
  if (req.method !== 'POST') return methodNotAllowed(res);

  const body = await readBody(req);
  const action = String(body.action || '');
  try {
    if (action === 'logout') {
      const token = cookies(req).kc_ops;
      if (token && token.length <= 80) await del('opssess:' + token);
      return send(res, 200, { ok: true }, { 'Set-Cookie': cookie('', 0) });
    }

    const email = normEmail(body.email);
    if (!validEmail(email)) return send(res, 400, { error: 'bad_email', message: 'Enter a valid email address.' });
    const ip = ipOf(req);

    if (action === 'start') {
      if (!mailReady()) return send(res, 503, { error: 'email_not_configured', message: 'Email sending isn’t set up yet.' });
      if ((await hit('rl:ops:start:ip:' + ip, 3600)) > 20) return send(res, 429, { error: 'too_many', message: 'Too many tries from this connection. Try again in an hour.' });
      if (!isOps(email)) return send(res, 403, { error: 'not_team', message: 'This email doesn’t have back office access.' });
      if (await get('opswait:' + email)) return send(res, 429, { error: 'wait', message: 'A code was just sent. Wait a few seconds before asking again.', retryIn: 30 });
      if ((await hit('rl:ops:start:em:' + email, 3600)) > 6) return send(res, 429, { error: 'too_many', message: 'Too many codes for this email. Try again in an hour.' });
      const code = newCode();
      const salt = crypto.randomBytes(8).toString('hex');
      await set('opsotp:' + email, { h: hash(code, salt), salt, attempts: 0 }, 600);
      await set('opswait:' + email, 1, 30);
      const sent = await sendOpsCode(email, code);
      if (!sent.ok) return send(res, 502, { error: 'send_failed', message: 'The code email couldn’t be sent. Try again in a moment.' });
      const out = { ok: true, retryIn: 30 };
      if (sent.local) out.devCode = code; // local development only
      return send(res, 200, out);
    }

    if (action === 'verify') {
      const code = String(body.code || '').replace(/\D/g, '');
      if (code.length !== 6) return send(res, 400, { error: 'bad_input', message: 'Enter all 6 digits.' });
      if ((await hit('rl:ops:verify:ip:' + ip, 3600)) > 40) return send(res, 429, { error: 'too_many', message: 'Too many tries. Try again later.' });
      if (!isOps(email)) return send(res, 403, { error: 'not_team', message: 'This email doesn’t have back office access.' });
      const rec = await get('opsotp:' + email);
      if (!rec) return send(res, 400, { error: 'expired', message: 'That code has expired. Send a new one.' });
      if (rec.attempts >= 5) { await del('opsotp:' + email); return send(res, 400, { error: 'locked', message: 'Too many wrong tries. Send a new code.' }); }
      const good = crypto.timingSafeEqual(Buffer.from(hash(code, rec.salt)), Buffer.from(rec.h));
      if (!good) {
        rec.attempts += 1;
        await set('opsotp:' + email, rec, 600);
        const left = 5 - rec.attempts;
        return send(res, 400, { error: left ? 'wrong' : 'locked', message: left ? 'Wrong code. ' + left + ' tr' + (left === 1 ? 'y' : 'ies') + ' left.' : 'Too many wrong tries. Send a new code.' });
      }
      await del('opsotp:' + email);
      const token = crypto.randomBytes(24).toString('base64url');
      await set('opssess:' + token, { email, at: new Date().toISOString(), ip }, HOURS * 3600);
      return send(res, 200, { ok: true, email }, { 'Set-Cookie': cookie(token, HOURS * 3600) });
    }

    return send(res, 400, { error: 'bad_action' });
  } catch (e) {
    console.error('ops_auth', e);
    return send(res, 500, { error: 'server', message: 'Something went wrong on our side. Try again.' });
  }
}
