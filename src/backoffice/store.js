import { buildSample, can, bizName } from './data.js';

/* Back office state. In this design build it lives in the browser (sample data).
   Each action mirrors one API route the team will build; every change checks the
   role and writes an audit entry, as the requirements doc asks. */

const KEY = 'kc-bo-v3';
export function loadState() {
  try { const s = JSON.parse(window.localStorage.getItem(KEY) || 'null'); if (s && s.v === 3) return s; } catch (e) { /* private mode */ }
  return buildSample();
}
export function saveState(s) { try { window.localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) { /* full or blocked */ } }
export function resetState() { try { window.localStorage.removeItem(KEY); } catch (e) { /* ignore */ } return buildSample(); }

const NEED = {
  'issue-pick': 'issue', 'issue-note': 'issue', 'issue-handle': 'issue',
  approve: 'approve', retry: 'approve', renew: 'approve', resend: 'resend', 'docs-received': 'approve', 'docs-ask': 'approve',
  keep: 'review', release: 'release',
  'safe-mode': 'toggles', bookings: 'toggles', deposits: 'toggles', allowance: 'allowance', test: 'test',
  suspend: 'suspend', restore: 'suspend', delete: 'remove', undelete: 'remove', 'sign-out-owner': 'suspend', 'message-owner': 'toggles',
  'biz-note': 'issue', 'followup-reviewed': 'issue', 'wait-status': 'export', 'wait-note': 'issue',
  'staff-add': 'team', 'staff-remove': 'team', 'staff-role': 'team',
  'set-allowance': 'settings', 'safe-all': 'settings', 'safe-schedule': 'settings'
};
export const allowed = (role, type) => can(role, NEED[type] || 'settings');

const stamp = () => new Date().toISOString();
const clone = (s) => JSON.parse(JSON.stringify(s));

/** Apply one action. Returns { state, message } or throws an Error with a plain reason. */
export function apply(state, me, a) {
  if (!allowed(me.role, a.type)) throw new Error('Your role (' + me.role + ') can’t do this. Ask an admin.');
  const s = clone(state);
  const at = stamp();
  const biz = a.biz ? s.businesses.find((b) => b.id === a.biz) : null;
  const log = (action, before, after) => s.audit.unshift({ id: 'a' + (s.audit.length + 1) + '-' + Date.now(), at, who: me.name, action, biz: a.biz || null, before: before == null ? '' : String(before), after: after == null ? '' : String(after), reason: a.reason || '' });
  const issue = a.issue ? s.issues.find((i) => i.id === a.issue) : null;
  const closeIssues = (type, why) => s.issues.forEach((i) => { if (i.biz === a.biz && i.type === type && i.status !== 'handled') { i.status = 'handled'; i.notes.push({ by: 'system', at, text: why }); } });
  let message = 'Saved.';

  switch (a.type) {
    case 'issue-pick': issue.assignee = me.name; issue.status = 'progress'; log('Picked up issue: ' + issue.type, 'Open', 'In progress'); message = 'You’ve picked this up.'; break;
    case 'issue-note': issue.notes.push({ by: me.name, at, text: a.text }); log('Added a note to an issue', '', a.text); message = 'Note added.'; break;
    case 'issue-handle': log('Marked issue handled: ' + issue.type, issue.status, 'Handled'); issue.status = 'handled'; if (a.reason) issue.notes.push({ by: me.name, at, text: a.reason }); message = 'Marked handled.'; break;

    case 'approve': {
      const n = biz.number;
      if (biz.test && !a.confirmTest) throw new Error('This is a test business. Confirm that you want to buy a real number for it.');
      const before = n.status;
      n.approval = { used: false, by: me.name, at, until: new Date(Date.now() + a.days * 864e5).toISOString(), cap: '£' + Number(a.cap).toFixed(2), bundle: a.bundle, address: a.address };
      n.status = 'buying'; n.error = '';
      n.history.unshift({ type: 'approved', by: me.name, at, detail: 'Cap £' + Number(a.cap).toFixed(2) + ' · ' + a.days + ' days' });
      closeIssues('approval', 'Approved by ' + me.name + '.');
      log('Approved for a number', before, 'Approved · cap £' + Number(a.cap).toFixed(2) + ' · ' + a.days + ' days');
      message = 'Approved. The number worker will buy and connect the number within the spending limits.';
      break;
    }
    case 'retry': biz.number.status = 'buying'; biz.number.history.unshift({ type: 'retry', by: me.name, at, detail: 'Retried after: ' + biz.number.error }); closeIssues('stuck', 'Retried by ' + me.name + '.'); log('Retried stuck purchase', 'Stuck', 'Buying'); biz.number.error = ''; message = 'Retrying. The number worker will try again now.'; break;
    case 'renew': biz.number.approval.until = new Date(Date.now() + 30 * 864e5).toISOString(); biz.number.history.unshift({ type: 'renewed', by: me.name, at, detail: '30 more days' }); closeIssues('expiring', 'Renewed by ' + me.name + '.'); log('Renewed approval', '', '30 more days'); message = 'Approval renewed for 30 days.'; break;
    case 'resend': biz.number.history.unshift({ type: 'email', by: me.name, at, detail: '“Your Klaro number is ready” resent to ' + biz.owner.email }); log('Resent “Your Klaro number is ready”', '', biz.owner.email); message = 'Email resent to ' + biz.owner.email + '.'; break;
    case 'docs-ask': biz.number.docs = { asked: at, received: null, note: a.text }; log('Asked for identity documents', '', a.text); message = 'Recorded. Email the owner from your inbox; uploads aren’t built yet.'; break;
    case 'docs-received': biz.number.docs.received = at; closeIssues('docs', 'Documents received.'); log('Marked identity documents received', 'Asked', 'Received'); message = 'Marked received.'; break;

    case 'keep': {
      const p = s.payments.find((x) => x.id === a.payment); p.review = 'kept';
      closeIssues('reversed', 'Kept by ' + me.name + ': ' + a.reason);
      log('Reviewed reversed payment: keep number', p.status, 'Number kept'); message = 'Number kept. Logged with your reason.'; break;
    }
    case 'release': {
      const n = biz.number; const before = n.value || n.status;
      n.history.unshift({ type: 'released', by: me.name, at, detail: (n.value || 'Number') + ' released in Twilio' });
      n.status = 'released'; n.value = '';
      if (a.payment) { const p = s.payments.find((x) => x.id === a.payment); if (p) p.review = 'released'; }
      closeIssues('reversed', 'Number released by ' + me.name + '.');
      log('Released number', before, 'Released'); message = 'Number disconnected and released in Twilio. This can’t be undone.'; break;
    }

    case 'safe-mode': log((a.on ? 'Turned safe mode on' : 'Turned safe mode off'), biz.controls.safeMode ? 'On' : 'Off', a.on ? 'On' : 'Off'); biz.controls.safeMode = a.on; message = a.on ? 'Safe mode on. Klaro takes messages only and makes no bookings.' : 'Safe mode off.'; break;
    case 'bookings': log('Bookings ' + (a.on ? 'on' : 'off'), biz.controls.bookings ? 'On' : 'Off', a.on ? 'On' : 'Off'); biz.controls.bookings = a.on; break;
    case 'deposits': log('Deposits ' + (a.on ? 'on' : 'off'), biz.controls.deposits ? 'On' : 'Off', a.on ? 'On' : 'Off'); biz.controls.deposits = a.on; break;
    case 'allowance': log('Changed call allowance', biz.controls.allowance + ' / 24h', a.value + ' / 24h'); biz.controls.allowance = a.value; if (a.value > 100) closeIssues('allowance', 'Allowance raised to ' + a.value + '.'); message = 'Call allowance is now ' + a.value + ' calls in 24 hours.'; break;
    case 'test': log(a.on ? 'Marked as test business' : 'Marked as customer', biz.test ? 'Test' : 'Customer', a.on ? 'Test' : 'Customer'); biz.test = a.on; break;

    case 'suspend': biz.status = 'suspended'; biz.suspended = { by: me.name, at, reason: a.reason }; log('Suspended business', 'Active', 'Suspended'); message = bizName(biz) + ' is suspended. Klaro stops answering and the owner sees why.'; break;
    case 'restore': log('Restored business', 'Suspended', 'Active'); biz.status = 'active'; biz.suspended = null; message = bizName(biz) + ' is active again.'; break;
    case 'delete': { const was = biz.status === 'suspended' ? 'Suspended' : 'Active'; biz.deleteAt = new Date(Date.now() + 30 * 864e5).toISOString(); biz.deleteBy = { by: me.name, at, reason: a.reason }; biz.status = 'suspended'; biz.suspended = biz.suspended || { by: me.name, at, reason: a.reason }; log('Scheduled business for deletion', was, 'Deletes on ' + new Date(biz.deleteAt).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })); message = bizName(biz) + ' will be deleted in 30 days. You can undo it until then.'; break; }
    case 'undelete': log('Cancelled deletion', 'Deleting', 'Suspended'); biz.deleteAt = null; biz.deleteBy = null; message = 'Deletion cancelled. The business stays suspended until you restore it.'; break;
    case 'sign-out-owner': log('Signed the owner out everywhere', '', biz.owner.email); message = biz.owner.email + ' is signed out on every device.'; break;
    case 'message-owner': log('Emailed the owner', '', a.text.slice(0, 80)); message = 'Email sent to ' + biz.owner.email + '.'; break;
    case 'biz-note': biz.notes.unshift({ id: 'n' + Date.now(), by: me.name, at, text: a.text }); log('Added an internal note', '', a.text.slice(0, 80)); message = 'Note added. Owners never see notes.'; break;

    case 'followup-reviewed': { const f = s.followups.find((x) => x.id === a.followup); f.status = 'reviewed'; log('Marked follow-up reviewed', f.kind, 'Reviewed'); s.issues.forEach((i) => { if (i.biz === f.biz && (i.type === 'unclear' || i.type === 'bounce') && i.detail === f.detail) i.status = 'handled'; }); message = 'Marked reviewed.'; break; }
    case 'wait-status': { const w = s.waitlist.find((x) => x.id === a.entry); log('Waitlist status: ' + w.name, w.status, a.status); w.status = a.status; w.changedBy = me.name; w.changedAt = at; message = w.name + ' is now “' + a.status + '”.'; break; }
    case 'wait-note': { const w = s.waitlist.find((x) => x.id === a.entry); w.notes.unshift({ by: me.name, at, text: a.text }); log('Waitlist note: ' + w.name, '', a.text.slice(0, 80)); message = 'Note added.'; break; }

    case 'staff-add': if (s.staff.some((x) => x.email === a.email)) throw new Error(a.email + ' is already on the team.'); s.staff.push({ email: a.email, name: a.name, role: a.role, added: at, lastIn: null }); log('Added team member', '', a.email + ' · ' + a.role); message = a.name + ' added as ' + a.role + '.'; break;
    case 'staff-remove': if (a.email === me.email) throw new Error('You can’t remove yourself. Ask another admin.'); if (s.staff.filter((x) => x.role === 'admin' && x.email !== a.email).length === 0) throw new Error('Keep at least one admin.'); log('Removed team member', a.email, ''); s.staff = s.staff.filter((x) => x.email !== a.email); message = 'Removed. Their sessions have ended.'; break;
    case 'staff-role': { const p = s.staff.find((x) => x.email === a.email); if (p.role === 'admin' && a.role !== 'admin' && s.staff.filter((x) => x.role === 'admin').length === 1) throw new Error('Keep at least one admin.'); log('Changed role: ' + p.name, p.role, a.role); p.role = a.role; message = p.name + ' is now ' + a.role + '.'; break; }
    case 'set-allowance': log('Changed default call allowance', s.settings.allowance, a.value); s.settings.allowance = a.value; s.businesses.forEach((b) => { if (b.controls.allowance === state.settings.allowance) b.controls.allowance = a.value; }); message = 'Default allowance is now ' + a.value + ' calls in 24 hours.'; break;
    case 'safe-all': log(a.on ? 'Safe mode on for all pilots' : 'Safe mode off for all pilots', s.settings.safeAll ? 'On' : 'Off', a.on ? 'On' : 'Off'); s.settings.safeAll = a.on; s.businesses.forEach((b) => { if (!b.test) b.controls.safeMode = a.on; }); message = a.on ? 'Safe mode is on for every pilot.' : 'Safe mode is off for every pilot.'; break;
    case 'safe-schedule': { const w = s.settings.safeSchedule[a.index]; log('Safe mode schedule ' + (a.on ? 'set' : 'cleared'), w.from + ' → ' + w.to, a.on ? 'Scheduled' : 'Off'); w.on = a.on; message = a.on ? 'Scheduled: safe mode ' + w.from + ' to ' + w.to + '.' : 'Schedule cleared.'; break; }
    default: throw new Error('Unknown action.');
  }
  return { state: s, message };
}

/* CSV export: a real file download built in the browser. */
export function downloadCsv(name, rows) {
  if (!rows.length) return;
  const keys = Object.keys(rows[0]);
  const esc = (v) => { const t = v == null ? '' : String(v); return /[",\n]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t; };
  const csv = [keys.join(',')].concat(rows.map((r) => keys.map((k) => esc(r[k])).join(','))).join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv' }));
  const link = document.createElement('a'); link.href = url; link.download = name; document.body.appendChild(link); link.click(); link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
