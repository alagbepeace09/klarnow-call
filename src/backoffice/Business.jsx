import { useState } from 'react';
import Icon from '../components/Icons.jsx';
import { KINDS, ROUTE, ISSUE, SEV, ISTATUS, OUTCOME, ROLES, money, fmtDate, fmtTime, fmtWhen, bizName, bizStatus } from './data.js';
import { Pill, Tabs, Toggle, Empty, Columns, useQuery } from './ui.jsx';
import { NumberCard } from './Lists.jsx';

const DAY = 864e5;
const STEPS = ['Account', 'Business details', 'Test call', 'How enquiries reach you', 'Phone number', 'Go live'];

export default function Business({ ctx, id }) {
  const { s, now } = ctx;
  const b = s.businesses.find((x) => x.id === id);
  const [q, setQ] = useQuery({ tab: 'profile' });
  if (!b) {
    return <div className="bo-page"><div className="a-card"><Empty title="This business doesn’t exist">It may have been deleted. <button className="a-link" onClick={() => ctx.go('/ops-backoffice/businesses')}>Back to businesses</button></Empty></div></div>;
  }
  const st = bizStatus(b);
  const issues = s.issues.filter((i) => i.biz === b.id);
  const openIssues = issues.filter((i) => i.status !== 'handled');
  const pays = s.payments.filter((p) => p.biz === b.id);
  const calls = s.calls.filter((c) => c.biz === b.id);
  const fus = s.followups.filter((f) => f.biz === b.id);
  const hist = s.audit.filter((a) => a.biz === b.id);
  const usage = s.usage.find((u) => u.biz === b.id);
  const tabs = [
    { id: 'profile', label: 'Profile' }, { id: 'number', label: 'Number' }, { id: 'payments', label: 'Payments', count: pays.length }, { id: 'calls', label: 'Calls', count: calls.length },
    { id: 'bookings', label: 'Bookings', count: fus.length }, { id: 'controls', label: 'Controls' }, { id: 'notes', label: 'Notes', count: b.notes.length }, { id: 'history', label: 'History', count: hist.length }
  ];
  const days = b.daily.map((v, i) => { const d = new Date(now - (29 - i) * DAY); return { value: v, label: String(d.getDate()), tip: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }; });

  const suspend = () => ctx.ask({ title: 'Suspend ' + bizName(b) + '?', danger: true, body: <p className="a-p">Klaro stops answering calls for this business straight away and callers hear a short “unavailable” message. The owner can still sign in and sees why. You can restore it at any time.</p>, reason: 'Why suspend? The owner sees this.', confirm: 'Suspend business', action: { type: 'suspend', biz: b.id } });
  const restore = () => ctx.ask({ title: 'Restore ' + bizName(b) + '?', body: <p className="a-p">Klaro starts answering calls again on {b.number.value || 'their number'}.</p>, reason: 'Why restore?', confirm: 'Restore business', action: { type: 'restore', biz: b.id } });
  const del = () => ctx.ask({ title: 'Delete ' + bizName(b) + '?', danger: true, body: <>
    <p className="a-p">The business is suspended now and <b>deleted for good in 30 days</b>: its workspace, enquiries, call transcripts and team. Until then you can cancel the deletion.</p>
    <ul className="bo-list"><li>Payments stay in Stripe; refunds are made there.</li>{b.number.value && <li>The number {b.number.value} is released in Twilio when the deletion happens.</li>}<li>The audit log keeps a record that it existed.</li></ul>
  </>, reason: 'Why delete it?', typed: bizName(b) === 'Setup not finished' ? b.owner.email : bizName(b), confirm: 'Delete in 30 days', action: { type: 'delete', biz: b.id } });

  return (
    <div className="bo-page">
      <button className="a-link bo-back" onClick={() => ctx.go('/ops-backoffice/businesses')}><Icon name="back" size="sm" />All businesses</button>
      <header className="bo-bizhead a-card">
        <span className="a-av big">{bizName(b).slice(0, 2).toUpperCase()}</span>
        <div className="id">
          <h1>{bizName(b)}</h1>
          <p className="a-mute">{b.site} · {KINDS[b.kind]} · {b.city} · joined {fmtDate(b.created)}</p>
          <div className="a-dr-status"><Pill tone={st[1]}>{st[0]}</Pill>{b.test && <Pill tone="t-grey">Test business</Pill>}{b.controls.safeMode && <Pill tone="t-amber">Safe mode</Pill>}{openIssues.length > 0 && <Pill tone="t-amber">{openIssues.length} open {openIssues.length === 1 ? 'issue' : 'issues'}</Pill>}</div>
        </div>
        <div className="a-actions bo-bizact">
          {ctx.can('toggles') && <button className="ab ab-light" onClick={() => ctx.ask({ title: 'Email ' + b.owner.name, body: <p className="a-p">Sent from the Klaro Call team to {b.owner.email}. A copy goes in the audit log.</p>, fields: [{ id: 'text', label: 'Message', type: 'textarea', required: true }], confirm: 'Send email', action: { type: 'message-owner', biz: b.id } })}><Icon name="mail" size="sm" />Email owner</button>}
          <button className="ab ab-light" disabled title="Open question for Kyel: can the team open an owner’s workspace read-only for support?"><Icon name="eye" size="sm" />View as owner</button>
          {ctx.can('suspend') && (b.status === 'suspended' ? (!b.deleteAt && <button className="ab ab-dark" onClick={restore}>Restore</button>) : <button className="ab ab-danger-light" onClick={suspend}>Suspend</button>)}
        </div>
      </header>
      {b.status === 'suspended' && (
        <div className={'bo-banner' + (b.deleteAt ? ' red' : '')}>
          <Icon name={b.deleteAt ? 'alert' : 'pause'} size="sm" />
          <p>{b.deleteAt ? <><b>Deletes on {fmtDate(b.deleteAt)}</b>, scheduled by {b.deleteBy ? b.deleteBy.by : 'the team'}. {b.deleteBy && b.deleteBy.reason ? '“' + b.deleteBy.reason + '”' : ''} Klaro isn’t answering in the meantime.</> : <><b>Suspended</b> by {b.suspended.by} {fmtWhen(b.suspended.at, now)}. {b.suspended.reason ? '“' + b.suspended.reason + '”' : ''}</>}</p>
          {b.deleteAt && ctx.can('remove') && <button className="ab ab-light sm" onClick={() => ctx.run({ type: 'undelete', biz: b.id, reason: 'Deletion cancelled' })}>Cancel deletion</button>}
        </div>
      )}

      <div className="bo-tabs-row"><Tabs label="Sections" value={q.tab} onChange={(v) => setQ({ tab: v })} tabs={tabs} /></div>

      {q.tab === 'profile' && (
        <div className="bo-grid-2">
          <section className="a-card">
            <div className="a-card-top"><h2>Profile</h2></div>
            <dl className="bo-dl">
              <div><dt>Business</dt><dd>{b.name || <span className="a-mute">Not given yet (scan suggested “{b.nameGuess}”)</span>}</dd></div>
              <div><dt>Website</dt><dd>{b.site}</dd></div>
              <div><dt>Owner</dt><dd>{b.owner.name} · {b.owner.email}</dd></div>
              <div><dt>Summary emails</dt><dd>{b.summaryEmails.join(', ')}</dd></div>
              <div><dt>Type</dt><dd>{KINDS[b.kind]}</dd></div>
              <div><dt>Location</dt><dd>{b.city}, {b.region}</dd></div>
              <div><dt>Team</dt><dd>{b.team} {b.team === 1 ? 'person' : 'people'}</dd></div>
              <div><dt>Time zone</dt><dd>{b.tz}</dd></div>
              <div><dt>Klaro’s voice</dt><dd>{b.voice.gender === 'male' ? 'Male' : 'Female'}, {b.voice.tone}</dd></div>
              <div><dt>Last active</dt><dd>{fmtWhen(b.lastActive, now)}</dd></div>
            </dl>
          </section>
          <section className="a-card">
            <div className="a-card-top"><h2>Setup progress</h2><span className="a-mute sm">Step {Math.min(6, b.setupStep)} of 6</span></div>
            <ol className="bo-setup">{STEPS.map((t, k) => <li key={t} className={k + 1 < b.setupStep || b.setupStep >= 6 ? 'done' : k + 1 === b.setupStep ? 'now' : ''}><i>{k + 1 < b.setupStep || b.setupStep >= 6 ? <Icon name="check" size="sm" /> : k + 1}</i>{t}</li>)}</ol>
            <div className="bo-mini">
              <div><span>Calls, 30 days</span><b>{b.calls30}</b></div>
              <div><span>Calls, 7 days</span><b>{b.calls7}</b></div>
              <div><span>Refused (allowance)</span><b>{b.refused}</b></div>
              <div><span>Cost to run</span><b>{usage ? money(usage.twilio + usage.model) : '–'}</b></div>
            </div>
          </section>
          <section className="a-card span2">
            <div className="a-card-top"><h2>Calls per day</h2><span className="a-mute sm">Last 30 days</span></div>
            {b.calls30 ? <Columns points={days} height={130} every={5} label={'Calls per day for ' + bizName(b)} /> : <Empty title="No calls yet">{b.number.status === 'live' ? 'The number is live but no calls have come in.' : 'Calls start once the number is live.'}</Empty>}
          </section>
          {openIssues.length > 0 && (
            <section className="a-card span2">
              <div className="a-card-top"><h2>Open issues</h2><button className="a-link" onClick={() => ctx.go('/ops-backoffice/issues?q=' + encodeURIComponent(bizName(b)))}>Open in Issues</button></div>
              {openIssues.map((i) => <div key={i.id} className="bo-irow"><Pill tone={SEV[i.severity][1]}>{SEV[i.severity][0]}</Pill><b>{ISSUE[i.type]}</b><span className="muted">{i.detail}</span><Pill tone={ISTATUS[i.status][1]}>{ISTATUS[i.status][0]}</Pill></div>)}
            </section>
          )}
        </div>
      )}

      {q.tab === 'number' && (b.number.route ? <NumberCard ctx={ctx} b={b} rev={pays.find((p) => p.review === 'needed')} expiring={b.number.approval && b.number.status === 'buying' && Date.parse(b.number.approval.until) - now < 7 * DAY} fwdWait={b.number.route === 'forward' && b.number.status === 'live' && !b.number.firstCall} /> : <div className="a-card"><Empty title="No number chosen yet">The owner hasn’t reached setup step 05.</Empty></div>)}

      {q.tab === 'payments' && (
        <div className="a-card bo-tablecard">
          <div className="bo-table">{pays.length ? pays.map((p) => <div key={p.id} className="bo-tr" style={{ '--cols': '100px 80px 1fr 1fr 1.2fr' }}><span className="mono">{fmtDate(p.at)}</span><span className="strong">{money(p.amount)}</span><span>{p.type}</span><span><Pill tone={p.status === 'Paid' ? 't-green' : 't-red'}>{p.status}</Pill></span><span className="mono muted">{p.stripe}</span></div>) : <Empty title="No payments yet" />}</div>
        </div>
      )}

      {q.tab === 'calls' && (
        <div className="a-card bo-tablecard">
          <div className="bo-table">{calls.length ? calls.slice(0, 40).map((c) => <div key={c.id} className="bo-tr" style={{ '--cols': '140px 1.2fr 80px 1.2fr 110px' }}><span className="mono">{fmtDate(c.at)} {fmtTime(c.at)}</span><span className="mono muted">{c.caller}</span><span className="mono">{c.secs ? Math.floor(c.secs / 60) + ':' + String(c.secs % 60).padStart(2, '0') : '–'}</span><span><Pill tone={c.outcome === 'error' || c.refused ? 't-red' : 't-grey'}>{OUTCOME[c.outcome]}</Pill></span><span className="r">{c.action ? <Pill tone="t-amber">Needs action</Pill> : ''}</span></div>) : <Empty title="No calls in the last 7 days" />}</div>
          {calls.length > 0 && <p className="a-fine" style={{ padding: '10px 6px 2px' }}>Last 7 days. <button className="a-link" onClick={() => ctx.go('/ops-backoffice/calls?q=' + encodeURIComponent(bizName(b)))}>Open in Calls for timelines</button></p>}
        </div>
      )}

      {q.tab === 'bookings' && (
        <div className="bo-cards">{fus.length ? fus.map((f) => <article key={f.id} className="a-card bo-fu"><div className="bo-fu-top"><b>{f.kind === 'check' ? 'Check first' : f.kind === 'waiting' ? 'Waiting too long' : 'Email ' + f.kind}</b><span className="mono muted">{fmtWhen(f.at, now)}</span></div><p className="a-p">{f.detail}</p>{f.status === 'open' ? <button className="ab ab-light sm" onClick={() => ctx.run({ type: 'followup-reviewed', followup: f.id })}>Mark reviewed</button> : <Pill tone="t-green">Reviewed</Pill>}</article>) : <div className="a-card"><Empty title="Nothing to review" /></div>}</div>
      )}

      {q.tab === 'controls' && (
        <div className="bo-grid-2">
          <section className="a-card">
            <div className="a-card-top"><h2>What Klaro does for this business</h2></div>
            {!ctx.can('toggles') && <p className="a-fine">Viewers can see these but not change them.</p>}
            <Toggle label="Safe mode" hint="Klaro only takes messages: no bookings, no deposits." on={b.controls.safeMode} disabled={!ctx.can('toggles')} onChange={(v) => ctx.ask({ title: (v ? 'Turn safe mode on' : 'Turn safe mode off') + ' for ' + bizName(b) + '?', reason: true, confirm: v ? 'Turn on' : 'Turn off', action: { type: 'safe-mode', biz: b.id, on: v } })} />
            <Toggle label="Bookings" hint="Klaro can take booking requests for the owner to confirm." on={b.controls.bookings} disabled={!ctx.can('toggles')} onChange={(v) => ctx.ask({ title: 'Turn bookings ' + (v ? 'on' : 'off') + '?', reason: true, confirm: 'Save', action: { type: 'bookings', biz: b.id, on: v } })} />
            <Toggle label="Deposits" hint="Ask callers for a deposit when booking." on={b.controls.deposits} disabled={!ctx.can('toggles')} onChange={(v) => ctx.ask({ title: 'Turn deposits ' + (v ? 'on' : 'off') + '?', reason: true, confirm: 'Save', action: { type: 'deposits', biz: b.id, on: v } })} />
            <div className="bo-toggle-row">
              <div><b>Call allowance</b><span>{b.controls.allowance} calls in any 24 hours. Calls after that are refused politely.</span></div>
              {ctx.can('allowance') ? <button className="ab ab-light sm" onClick={() => ctx.ask({ title: 'Change the call allowance', fields: [{ id: 'value', label: 'Calls in any 24 hours', type: 'number', min: 10, max: 1000, value: String(b.controls.allowance), required: true }], reason: true, confirm: 'Save', action: { type: 'allowance', biz: b.id }, check: (v) => (+v.value >= 10 && +v.value <= 1000 ? '' : 'Choose between 10 and 1,000.'), map: (v) => ({ value: +v.value }) })}>Change</button> : <span className="a-fine">Admin only</span>}
            </div>
            <Toggle label="Test business" hint="Hidden from lists and totals; spending money needs an extra confirmation." on={b.test} disabled={!ctx.can('test')} onChange={(v) => ctx.ask({ title: v ? 'Mark as a test business?' : 'Mark as a real customer?', reason: true, confirm: 'Save', action: { type: 'test', biz: b.id, on: v } })} />
          </section>
          <section className="a-card bo-danger">
            <div className="a-card-top"><h2>Account</h2><span className="a-mute sm">Admins only</span></div>
            <div className="bo-toggle-row"><div><b>Sign the owner out everywhere</b><span>Ends {b.owner.email}’s sessions on every device.</span></div><button className="ab ab-light sm" disabled={!ctx.can('suspend')} onClick={() => ctx.ask({ title: 'Sign ' + b.owner.email + ' out everywhere?', reason: true, confirm: 'Sign out', action: { type: 'sign-out-owner', biz: b.id } })}>Sign out</button></div>
            <div className="bo-toggle-row"><div><b>{b.status === 'suspended' ? 'Restore the business' : 'Suspend the business'}</b><span>{b.status === 'suspended' ? 'Klaro starts answering again.' : 'Klaro stops answering. The owner sees why and can still sign in.'}</span></div>{b.status === 'suspended' ? <button className="ab ab-light sm" disabled={!ctx.can('suspend') || !!b.deleteAt} onClick={restore}>Restore</button> : <button className="ab ab-danger-light sm" disabled={!ctx.can('suspend')} onClick={suspend}>Suspend</button>}</div>
            {b.number.value && <div className="bo-toggle-row"><div><b>Release the number</b><span>Disconnects {b.number.value} and releases it in Twilio. Can’t be undone.</span></div><button className="ab ab-danger-light sm" disabled={!ctx.can('release')} onClick={() => ctx.ask({ title: 'Release ' + b.number.value + '?', danger: true, body: <p className="a-p">Callers will hear the number isn’t in service. <b>This can’t be undone.</b></p>, reason: 'Why release it?', typed: 'RELEASE', confirm: 'Release number', action: { type: 'release', biz: b.id } })}>Release</button></div>}
            <div className="bo-toggle-row"><div><b>{b.deleteAt ? 'Deletion scheduled' : 'Delete the business'}</b><span>{b.deleteAt ? 'Deletes on ' + fmtDate(b.deleteAt) + '. You can cancel until then.' : 'Suspends now, deletes everything in 30 days. You can cancel until then.'}</span></div>{b.deleteAt ? <button className="ab ab-light sm" disabled={!ctx.can('remove')} onClick={() => ctx.run({ type: 'undelete', biz: b.id, reason: 'Deletion cancelled' })}>Cancel deletion</button> : <button className="ab ab-danger sm" disabled={!ctx.can('remove')} onClick={del}>Delete</button>}</div>
          </section>
        </div>
      )}

      {q.tab === 'notes' && (
        <section className="a-card">
          <div className="a-card-top"><h2>Internal notes</h2><span className="a-mute sm">Never shown to the owner</span></div>
          <NoteForm onAdd={(t) => ctx.run({ type: 'biz-note', biz: b.id, text: t })} />
          {b.notes.length ? b.notes.map((n) => <div key={n.id} className="bo-note"><b>{n.by}</b><span>{fmtWhen(n.at, now)}</span><p>{n.text}</p></div>) : <p className="a-empty">No notes yet.</p>}
        </section>
      )}

      {q.tab === 'history' && (
        <div className="a-card bo-tablecard">
          <div className="bo-table">{hist.length ? hist.map((a) => <div key={a.id} className="bo-tr" style={{ '--cols': '140px 100px 1.6fr 1.4fr 1.6fr' }}><span className="mono">{fmtDate(a.at)} {fmtTime(a.at)}</span><span className="strong">{a.who}</span><span>{a.action}</span><span className="muted clip">{a.before || a.after ? (a.before || '–') + ' → ' + (a.after || '–') : '–'}</span><span className="muted clip">{a.reason || '–'}</span></div>) : <Empty title="No history yet" />}</div>
        </div>
      )}
    </div>
  );
}

function NoteForm({ onAdd }) {
  const [t, setT] = useState('');
  return (
    <form className="bo-noteform" onSubmit={(e) => { e.preventDefault(); if (t.trim()) onAdd(t.trim()).then(() => setT('')); }}>
      <label className="sr" htmlFor="bo-bn">Add a note</label>
      <input id="bo-bn" value={t} onChange={(e) => setT(e.target.value)} placeholder="Add a note for the team" />
      <button className="ab ab-dark" disabled={!t.trim()}>Add</button>
    </form>
  );
}

/* ---------------- 12. Team and settings ---------------- */
export function Team({ ctx }) {
  const { s, now } = ctx;
  const admin = ctx.can('team');
  return (
    <div className="bo-page">
      <header className="a-head"><div><p className="a-eyebrow">Admins only for changes</p><h1>Team and settings</h1><p className="a-sub">Who can use the back office, and the limits that apply to every business.</p></div>
        {admin && <div className="a-actions"><button className="ab ab-dark" onClick={() => ctx.ask({ title: 'Add a team member', body: <p className="a-p">They sign in on the normal Sign in page with this email and get a 12-hour team session.</p>, fields: [{ id: 'name', label: 'Name', required: true }, { id: 'email', label: 'Work email', type: 'email', required: true }, { id: 'role', label: 'Role', type: 'select', value: 'viewer', options: Object.entries(ROLES) }], reason: true, confirm: 'Add', action: { type: 'staff-add' }, check: (v) => (/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v.email) ? '' : 'Enter a valid email.'), map: (v) => ({ ...v, email: v.email.trim().toLowerCase() }) })}><Icon name="plus" size="sm" />Add team member</button></div>}
      </header>
      <section className="a-card bo-tablecard">
        <div className="a-card-top"><h2>Team</h2><span className="a-mute sm">{s.staff.length} people</span></div>
        <div className="bo-table">
          <div className="bo-tr th" style={{ '--cols': '1.4fr 1.6fr 140px 120px 120px 90px' }}><span>Name</span><span>Email</span><span>Role</span><span>Added</span><span>Last sign-in</span><span /></div>
          {s.staff.map((p) => (
            <div key={p.email} className="bo-tr" style={{ '--cols': '1.4fr 1.6fr 140px 120px 120px 90px' }}>
              <span className="who"><span className="a-av sm">{p.name.slice(0, 2).toUpperCase()}</span><b>{p.name}{p.email === ctx.me.email && <span className="bo-test">You</span>}</b></span>
              <span className="muted">{p.email}</span>
              <span>{admin ? <span className="a-select pill sm"><select aria-label={'Role for ' + p.name} value={p.role} onChange={(e) => ctx.ask({ title: 'Make ' + p.name + ' ' + ROLES[e.target.value].toLowerCase() + '?', reason: true, confirm: 'Change role', action: { type: 'staff-role', email: p.email, role: e.target.value } })}>{Object.entries(ROLES).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select><Icon name="chev" size="sm" /></span> : <Pill tone="t-violet">{ROLES[p.role]}</Pill>}</span>
              <span className="mono">{fmtDate(p.added)}</span>
              <span className="mono">{p.lastIn ? fmtWhen(p.lastIn, now) : 'Never'}</span>
              <span className="r">{admin && p.email !== ctx.me.email && <button className="a-link" onClick={() => ctx.ask({ title: 'Remove ' + p.name + '?', danger: true, body: <p className="a-p">They lose access straight away and their sessions end.</p>, reason: true, confirm: 'Remove', action: { type: 'staff-remove', email: p.email } })}>Remove</button>}</span>
            </div>
          ))}
        </div>
        <details className="bo-perm"><summary>What each role can do</summary>
          <div className="bo-table">
            <div className="bo-tr th" style={{ '--cols': '2.4fr 90px 90px 90px' }}><span /><span className="c">Viewer</span><span className="c">Approver</span><span className="c">Admin</span></div>
            {[['See every page, business, call and payment', 1, 1, 1], ['Mark issues handled, add internal notes', 1, 1, 1], ['Export lists', 0, 1, 1], ['Approve for a number, retry a stuck purchase', 0, 1, 1], ['Review a reversed payment (keep)', 0, 1, 1], ['Resend “Your Klaro number is ready”', 0, 1, 1], ['Safe mode, bookings, deposits for a business', 0, 1, 1], ['Change a call allowance, mark as test', 0, 0, 1], ['Release a number', 0, 0, 1], ['Suspend, restore or delete a business', 0, 0, 1], ['Team members, roles and global limits', 0, 0, 1]].map(([t, ...r]) => (
              <div key={t} className="bo-tr" style={{ '--cols': '2.4fr 90px 90px 90px' }}><span>{t}</span>{r.map((x, k) => <span key={k} className="c">{x ? <Icon name="check" size="sm" className="ok" /> : <span className="muted">–</span>}</span>)}</div>
            ))}
          </div>
          <p className="a-fine">Proposed in the requirements; Kyel to confirm. Every action is checked on the server too, not only by hiding buttons.</p>
        </details>
      </section>

      <div className="bo-grid-2">
        <section className="a-card">
          <div className="a-card-top"><h2>Limits for every business</h2></div>
          <div className="bo-toggle-row"><div><b>Default call allowance</b><span>{s.settings.allowance} calls in any 24 hours. Businesses with their own allowance keep it.</span></div>{ctx.can('settings') ? <button className="ab ab-light sm" onClick={() => ctx.ask({ title: 'Change the default call allowance', fields: [{ id: 'value', label: 'Calls in any 24 hours', type: 'number', min: 10, max: 1000, value: String(s.settings.allowance), required: true }], reason: true, confirm: 'Save', action: { type: 'set-allowance' }, check: (v) => (+v.value >= 10 && +v.value <= 1000 ? '' : 'Choose between 10 and 1,000.'), map: (v) => ({ value: +v.value }) })}>Change</button> : <span className="a-fine">Admin only</span>}</div>
          <div className="bo-toggle-row"><div><b>Twilio limits</b><span>{s.twilio.maxNumbers} numbers · {money(s.twilio.budget)} a month · up to {money(s.twilio.maxPrice)} a number. Server settings, read-only for now.</span></div><button className="ab ab-light sm" onClick={() => ctx.go('/ops-backoffice/usage')}>See usage</button></div>
        </section>
        <section className="a-card">
          <div className="a-card-top"><h2>Safe mode for all pilots</h2><Pill tone={s.settings.safeAll ? 't-amber' : 't-grey'}>{s.settings.safeAll ? 'On now' : 'Off'}</Pill></div>
          <p className="a-p">Klaro only takes messages for every pilot: no bookings, no deposits. Test businesses aren’t changed.</p>
          <div className="a-actions" style={{ margin: '14px 0 6px' }}>
            <button className={'ab ' + (s.settings.safeAll ? 'ab-light' : 'ab-dark')} disabled={!ctx.can('settings')} onClick={() => ctx.ask({ title: (s.settings.safeAll ? 'Turn safe mode off' : 'Turn safe mode on') + ' for every pilot?', danger: !s.settings.safeAll, body: <p className="a-p">This changes {s.businesses.filter((b) => !b.test).length} businesses at once.</p>, reason: true, confirm: s.settings.safeAll ? 'Turn off for all' : 'Turn on for all', action: { type: 'safe-all', on: !s.settings.safeAll } })}>{s.settings.safeAll ? 'Turn off for all pilots' : 'Turn on for all pilots'}</button>
          </div>
          <h3 className="bo-h3">Christmas schedule</h3>
          {s.settings.safeSchedule.map((w, k) => <Toggle key={k} label={w.from + ' → ' + w.to} hint={k === 0 ? 'Office closed 24 to 26 Dec' : 'Office closed 31 Dec to 1 Jan'} on={w.on} disabled={!ctx.can('settings')} onChange={(v) => ctx.ask({ title: v ? 'Schedule safe mode?' : 'Clear this schedule?', body: <p className="a-p">{w.from} to {w.to}, for every pilot.</p>, reason: true, confirm: 'Save', action: { type: 'safe-schedule', index: k, on: v } })} />)}
          <p className="a-fine">Whether pilots go to safe mode over the break, or someone stays on call, is still open.</p>
        </section>
      </div>
    </div>
  );
}
