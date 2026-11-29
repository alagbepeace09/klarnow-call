import { readBody, send, methodNotAllowed } from './_lib/http.js';
import { set, storeReady } from './_lib/store.js';
import { currentUser, publicView } from './_lib/auth.js';
import { reducer, withExamples, handoverOf, WRITE_ACTIONS, SELF_ACTIONS } from '../src/workspace/model.js';
import { sendMail, opsEmails, numberRequestedEmail, followupEmail, testHandoverEmail, enquiryEmail } from './_lib/mail.js';
import { hit } from './_lib/store.js';

export default async function handler(req, res) {
  if (!storeReady()) return send(res, 503, { error: 'storage_not_configured' });
  const u = await currentUser(req).catch(() => null);
  if (!u) return send(res, 401, { error: 'signed_out', message: 'Your session ended. Sign in again.' });
  if (req.method === 'GET') return send(res, 200, publicView(u));
  if (req.method !== 'POST') return methodNotAllowed(res);

  const { action } = await readBody(req);
  if (!action || typeof action !== 'object' || typeof action.type !== 'string') return send(res, 400, { error: 'bad_action' });
  const isOwner = u.me.role === 'owner';
  const EX = ['load-examples', 'clear-examples', 'reset-samples'];
  if ((WRITE_ACTIONS.includes(action.type) || EX.includes(action.type)) && !isOwner) {
    return send(res, 403, { error: 'forbidden', message: 'Only owners and admins can change this. Nothing was changed.' });
  }
  if (!WRITE_ACTIONS.includes(action.type) && !EX.includes(action.type) && !SELF_ACTIONS.includes(action.type)) return send(res, 400, { error: 'bad_action' });
  try {
    const s = u.ws.state;
    let next;
    const nowIso = String(action.nowIso || '').slice(0, 25) || new Date().toISOString();
    if (action.type === 'load-examples' || action.type === 'reset-samples') {
      next = withExamples(s, true, nowIso);
    } else if (action.type === 'clear-examples') {
      next = withExamples(s, false);
    } else {
      const a = { ...action, actor: u.email };
      if (a.owner && !s.people[a.owner]) a.owner = null;
      if (a.spokeBy && !s.people[a.spokeBy]) a.spokeBy = u.email;
      ['reason', 'time', 'email', 'party', 'next', 'area', 'existing', 'kind', 'q', 'a', 'text', 'until', 'name', 'team', 'url', 'customer', 'phone', 'topic', 'summary', 'source', 'priority', 'number', 'tz', 'status'].forEach((k) => { if (a[k] != null) a[k] = String(a[k]).slice(0, 600); });
      if (a.type === 'send-followup') {
        const e = s.enquiries.find((x) => x.id === a.id);
        if (!e) return send(res, 404, { error: 'not_found', message: 'That enquiry no longer exists.' });
        if (!e.manual) return send(res, 400, { error: 'example', message: 'This is an example call, so nothing can be sent to this caller.' });
        if (!e.email) return send(res, 400, { error: 'no_email', message: 'Add ' + e.customer + '’s email address first.' });
        const subject = String(action.subject || '').trim().slice(0, 160);
        const body = String(action.body || '').trim().slice(0, 2000);
        if (!subject || !body) return send(res, 400, { error: 'empty', message: 'Write a subject and a message.' });
        if ((await hit('rl:fu:' + u.ws.id, 3600)) > 30) return send(res, 429, { error: 'too_many', message: 'Too many follow-ups this hour. Try again later.' });
        const m = followupEmail(s, e, subject, body);
        const r = await sendMail({ to: e.email, subject: m.subject, html: m.html, text: m.text, replyTo: u.email, fromName: m.fromName });
        next = reducer(s, { type: 'followup-result', id: e.id, ok: r.ok, reason: r.reason, to: e.email, subject, body, actor: u.email, now: a.now });
      } else if (a.type === 'test-handover') {
        if ((await hit('rl:ht:' + u.ws.id, 3600)) > 10) return send(res, 429, { error: 'too_many', message: 'Too many test emails this hour. Try again later.' });
        const to = handoverOf(s).emails;
        const m = testHandoverEmail({ ...s, handover: handoverOf(s) });
        const r = await sendMail({ to, subject: m.subject, html: m.html, text: m.text });
        next = reducer(s, { type: 'handover-test-result', ok: r.ok, reason: r.reason, to, actor: u.email, now: a.now });
      } else {
        next = reducer(s, a);
      }
      if (a.type === 'add-enquiry' && next.enquiries.length > s.enquiries.length) {
        const to = handoverOf(next).emails.filter((x) => x !== u.email);
        const m = enquiryEmail(next, next.enquiries[0], (s.people[u.email] && s.people[u.email].name) || u.email);
        if (to.length) await sendMail({ to, subject: m.subject, html: m.html, text: m.text }).catch(() => {});
      }
      if (a.type === 'request-number' && opsEmails().length) {
        const m = numberRequestedEmail(next, (s.people[u.email] && s.people[u.email].name) || u.email);
        await sendMail({ to: opsEmails(), subject: m.subject, html: m.html, text: m.text, replyTo: u.email }).catch(() => {});
      }
    }
    u.ws.state = next;
    await set('ws:' + u.ws.id, u.ws);
    return send(res, 200, publicView(u));
  } catch (e) {
    console.error('workspace', e);
    return send(res, 500, { error: 'server', message: 'Couldn’t save. Nothing changed. Try again.' });
  }
}
