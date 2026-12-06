// Sends the sign-in code with Resend (https://resend.com).
// Needs RESEND_API_KEY and MAIL_FROM (e.g. "Klaro Call <hello@yourdomain.com>") in Vercel.

const KEY = process.env.RESEND_API_KEY || '';
const FROM = process.env.MAIL_FROM || 'Klaro Call <onboarding@resend.dev>';
const LOCAL = process.env.LOCAL_DEV === '1';

export const mailReady = () => LOCAL || !!KEY;

const esc = (s) => String(s || '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', '\'': '&#39;' }[c]));

function html(code, name, biz) {
  const digits = code.split('').map((d) => '<td style="width:44px;height:56px;border-radius:12px;background:#f4f4f2;border:1px solid #e6e6e3;font:600 26px/56px ui-monospace,Menlo,Consolas,monospace;color:#121214;text-align:center">' + d + '</td>').join('<td style="width:8px"></td>');
  return '<!doctype html><html><body style="margin:0;background:#ebebea;padding:32px 12px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;color:#121214">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">' +
    '<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:28px;padding:32px;border:1px solid #e3e3e0" cellpadding="0" cellspacing="0">' +
    '<tr><td style="font-size:15px;color:#121214"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#7346ff;margin-right:8px"></span>klaro<span style="color:#8d8d93">call</span></td></tr>' +
    '<tr><td style="padding-top:28px;font-size:28px;line-height:1.15;letter-spacing:-0.02em">Your sign-in code</td></tr>' +
    '<tr><td style="padding-top:10px;font-size:15px;line-height:1.55;color:#3d3d42">' + (name ? 'Hi ' + esc(name.split(' ')[0]) + ', enter' : 'Enter') + ' this code to save ' + (biz ? esc(biz) + '’s receptionist' : 'your receptionist') + '. It works for 10 minutes.</td></tr>' +
    '<tr><td style="padding-top:22px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>' + digits + '</tr></table></td></tr>' +
    '<tr><td style="padding-top:24px;font-size:13px;line-height:1.55;color:#8d8d93">If you didn’t ask for this, you can ignore this email. Nobody can sign in without the code.</td></tr>' +
    '</table></td></tr></table></body></html>';
}

export async function sendCode(to, code, name, biz) {
  if (LOCAL && !KEY) {
    console.log('[local] sign-in code for ' + to + ': ' + code);
    return { ok: true, local: true };
  }
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: FROM, to: [to],
      subject: code + ' is your Klaro Call code',
      html: html(code, name, biz),
      text: 'Your Klaro Call sign-in code is ' + code + '. It works for 10 minutes. If you didn’t ask for this, ignore this email.'
    })
  });
  if (!r.ok) {
    const j = await r.json().catch(() => ({}));
    console.error('resend_error', r.status, j && (j.message || j.name));
    return { ok: false, status: r.status, message: j && j.message };
  }
  return { ok: true };
}

/** Back office sign-in code. Same look as the business email, different words. */
export async function sendOpsCode(to, code) {
  if (LOCAL && !KEY) { console.log('[local] back office code for ' + to + ': ' + code); return { ok: true, local: true }; }
  const digits = code.split('').map((d) => '<td style="width:44px;height:56px;border-radius:12px;background:#f4f4f2;border:1px solid #e6e6e3;font:600 26px/56px ui-monospace,Menlo,Consolas,monospace;color:#121214;text-align:center">' + d + '</td>').join('<td style="width:8px"></td>');
  const body = '<!doctype html><html><body style="margin:0;background:#ebebea;padding:32px 12px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;color:#121214">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">' +
    '<table role="presentation" width="100%" style="max-width:480px;background:#ffffff;border-radius:28px;padding:32px;border:1px solid #e3e3e0" cellpadding="0" cellspacing="0">' +
    '<tr><td style="font-size:15px;color:#121214"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#7346ff;margin-right:8px"></span>klaro<span style="color:#8d8d93">call</span> <span style="display:inline-block;margin-left:6px;padding:3px 8px;border-radius:99px;background:#121214;color:#fff;font:500 10px ui-monospace,Menlo,Consolas,monospace;letter-spacing:.08em;text-transform:uppercase">Back office</span></td></tr>' +
    '<tr><td style="padding-top:28px;font-size:28px;line-height:1.15;letter-spacing:-0.02em">Your back office code</td></tr>' +
    '<tr><td style="padding-top:10px;font-size:15px;line-height:1.55;color:#3d3d42">Enter this code to sign in to the Klaro back office. It works for 10 minutes.</td></tr>' +
    '<tr><td style="padding-top:22px"><table role="presentation" cellpadding="0" cellspacing="0"><tr>' + digits + '</tr></table></td></tr>' +
    '<tr><td style="padding-top:24px;font-size:13px;line-height:1.55;color:#8d8d93">Didn’t try to sign in? Tell the team. Never share this code.</td></tr>' +
    '</table></td></tr></table></body></html>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to: [to], subject: code + ' is your Klaro back office code', html: body, text: 'Your Klaro back office code is ' + code + '. It works for 10 minutes. Never share it.' })
  });
  if (!r.ok) { const j = await r.json().catch(() => ({})); console.error('resend_error_ops', r.status, j && (j.message || j.name)); return { ok: false }; }
  return { ok: true };
}

/** Contact form: sends the visitor's message to the team (CONTACT_EMAIL, or OPS_EMAILS). */
export const contactTo = () => String(process.env.CONTACT_EMAIL || process.env.OPS_EMAILS || '').split(/[\s,]+/).filter((e) => e.includes('@'));

export async function sendContact({ name, email, business, topic, message }) {
  const to = contactTo();
  if (LOCAL && !KEY) { console.log('[local] contact message', { to, name, email, business, topic, message }); return { ok: true, local: true }; }
  if (!KEY || !to.length) return { ok: false, reason: 'not_configured' };
  const body = '<!doctype html><html><body style="font-family:-apple-system,Segoe UI,Arial,sans-serif;color:#121214;font-size:15px;line-height:1.55">' +
    '<p><b>New message from the Klaro Call contact page</b></p>' +
    '<p>Name: ' + esc(name) + '<br>Email: ' + esc(email) + '<br>Business: ' + esc(business || '—') + '<br>Topic: ' + esc(topic) + '</p>' +
    '<p style="white-space:pre-wrap;border-left:3px solid #7346ff;padding-left:12px">' + esc(message) + '</p></body></html>';
  const r = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: FROM, to, reply_to: email, subject: 'Klaro Call contact: ' + topic + ' (' + name + ')', html: body })
  });
  return { ok: r.ok, reason: r.ok ? '' : 'send_failed' };
}

/* ---------- Branded notification emails ---------- */
const SITE = () => (process.env.SITE_URL || 'https://klarnow-call.vercel.app').replace(/\/$/, '');
const fromAddress = () => { const m = FROM.match(/<([^>]+)>/); return m ? m[1] : FROM; };

/** One branded layout for every Klaro Call email. `paras` are plain strings (escaped here). */
export function branded({ title, paras = [], cta, foot }) {
  return '<!doctype html><html><body style="margin:0;background:#ebebea;padding:32px 12px;font-family:-apple-system,BlinkMacSystemFont,Segoe UI,Helvetica,Arial,sans-serif;color:#121214">' +
    '<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">' +
    '<table role="presentation" width="100%" style="max-width:520px;background:#ffffff;border-radius:28px;padding:32px;border:1px solid #e3e3e0" cellpadding="0" cellspacing="0">' +
    '<tr><td style="font-size:15px;color:#121214"><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:#7346ff;margin-right:8px"></span>klaro<span style="color:#8d8d93">call</span></td></tr>' +
    '<tr><td style="padding-top:26px;font-size:26px;line-height:1.2;letter-spacing:-0.02em">' + esc(title) + '</td></tr>' +
    paras.map((p) => '<tr><td style="padding-top:12px;font-size:15px;line-height:1.6;color:#3d3d42;white-space:pre-wrap">' + esc(p) + '</td></tr>').join('') +
    (cta ? '<tr><td style="padding-top:24px"><a href="' + esc(cta.href) + '" style="display:inline-block;background:#121214;color:#ffffff;text-decoration:none;border-radius:99px;padding:13px 22px;font-size:14px">' + esc(cta.label) + '</a></td></tr>' : '') +
    (foot ? '<tr><td style="padding-top:24px;font-size:13px;line-height:1.55;color:#8d8d93">' + esc(foot) + '</td></tr>' : '') +
    '</table></td></tr></table></body></html>';
}

/** Send one email. Returns { ok, reason } with a plain reason on failure. */
export async function sendMail({ to, subject, html: body, text, replyTo, fromName }) {
  const list = (Array.isArray(to) ? to : [to]).filter(Boolean);
  if (!list.length) return { ok: false, reason: 'no recipient' };
  if (LOCAL && !KEY) { console.log('[local] email', { to: list, subject, text }); return { ok: true, local: true }; }
  if (!KEY) return { ok: false, reason: 'email isn’t set up yet (RESEND_API_KEY)' };
  const from = fromName ? fromName.replace(/[<>"]/g, '') + ' <' + fromAddress() + '>' : FROM;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: list, subject, html: body, text, reply_to: replyTo || undefined })
    });
    if (r.ok) return { ok: true };
    const j = await r.json().catch(() => ({}));
    console.error('resend_error', r.status, j && (j.message || j.name));
    const why = r.status === 403 || /verify a domain|testing emails/i.test(String(j && j.message)) ? 'the sending domain isn’t verified yet, so the email provider only delivers to the account owner'
      : r.status === 422 ? 'the email provider rejected the address' : r.status === 429 ? 'too many emails right now, try again in a minute' : 'the email provider was unavailable';
    return { ok: false, reason: why };
  } catch (e) {
    return { ok: false, reason: 'the email provider couldn’t be reached' };
  }
}

export const opsEmails = () => String(process.env.OPS_EMAILS || '').split(/[\s,]+/).filter((e) => e.includes('@'));

export function numberRequestedEmail(s, who) {
  const n = s.number || {};
  return {
    subject: 'Number request: ' + s.biz,
    text: s.biz + ' asked for a ' + (n.kind === 'forward' ? 'number to forward to' : 'new number') + (n.area ? ' (' + n.area + ')' : '') + '. Requested by ' + who + '. Assign it at ' + SITE() + '/ops',
    html: branded({ title: s.biz + ' wants a phone number', paras: [(n.kind === 'forward' ? 'They want to forward their existing number' + (n.existing ? ' (' + n.existing + ')' : '') + ' to Klaro.' : 'They want a new number' + (n.area ? ' in ' + n.area : '') + '.'), 'Requested by ' + who + '.'], cta: { label: 'Open the numbers page', href: SITE() + '/ops' }, foot: 'You get this because your email is on the Klaro Call team list.' })
  };
}
export function numberReadyEmail(s, live) {
  const n = s.number || {};
  return {
    subject: live ? s.klaro + ' is now answering ' + n.value : 'Your Klaro number is ready: ' + n.value,
    text: live ? s.klaro + ' now answers calls to ' + n.value + ' for ' + s.biz + '.' : 'Your number ' + n.value + ' is set up for ' + s.biz + '. ' + s.klaro + ' starts answering when the team switches it to live.',
    html: branded({
      title: live ? s.klaro + ' is live on ' + n.value : 'Your number is ready',
      paras: live ? ['Calls to ' + n.value + ' are now answered by ' + s.klaro + ' for ' + s.biz + '.', 'Every call shows up in Calls & Enquiries, and anything that needs a person goes to Needs You.']
        : ['Your Klaro number for ' + s.biz + ' is ' + n.value + '.', 'You can copy it and add it to your website now. ' + s.klaro + ' starts answering when the team switches it to live, and we’ll email you when that happens.'],
      cta: { label: 'Open your workspace', href: SITE() + '/app/number' }
    })
  };
}
export function followupEmail(s, e, subject, body) {
  return { subject, text: body, html: branded({ title: subject, paras: [body], foot: 'Sent by ' + s.biz + '. Reply to this email to reach them.' }), fromName: s.biz };
}
export function testHandoverEmail(s) {
  const h = s.handover || {};
  return {
    subject: 'Test: this is where ' + s.klaro + ' sends enquiries',
    text: 'This is a test from Klaro Call. Enquiries for ' + s.biz + ' will be emailed here.',
    html: branded({ title: 'Enquiries for ' + s.biz + ' will arrive here', paras: ['This is a test email from Klaro Call. When ' + s.klaro + ' takes an enquiry, the summary is emailed to this address.', 'Klaro asks callers for: ' + (h.questions || []).join(', ') + '.'], cta: { label: 'Open your workspace', href: SITE() + '/app' } })
  };
}

export function enquiryEmail(s, e, who) {
  const lines = [e.topic, e.summary && e.summary !== e.topic + '.' ? e.summary : '', 'Contact: ' + ([e.phone, e.email].filter(Boolean).join(' · ') || 'not given'), e.next ? 'Next step: ' + e.next : ''].filter(Boolean);
  return {
    subject: 'New enquiry: ' + e.customer + ' · ' + e.topic,
    text: lines.join('\n') + '\nAdded by ' + who + '. Open: ' + SITE() + '/app/enquiries?e=' + e.id,
    html: branded({ title: 'New enquiry from ' + e.customer, paras: lines, cta: { label: 'Open the enquiry', href: SITE() + '/app/enquiries?e=' + e.id }, foot: 'Added by ' + who + ' in ' + s.biz + '’s workspace. You get this because you’re on the enquiry email list.' })
  };
}
