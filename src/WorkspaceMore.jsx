import { useEffect, useRef, useState } from 'react';
import Icon from './components/Icons.jsx';
import Klaro from './components/Klaro.jsx';
import { handoverOf, setupSteps, numberOf, telHref, TIMEZONES, DEFAULT_QUESTIONS } from './workspace/model.js';

// Screens added from the redesign inventory: onboarding steps 04–06, the activation checklist,
// adding and editing enquiries, real follow-up emails, Connections and the time zone setting.

const first = (n) => String(n || '').split(' ')[0];
const validEmail = (e) => /^[^\s@]{1,64}@[^\s@]+\.[^\s@]{2,}$/.test(String(e || '').trim());

/* ---------- small chip list editor ---------- */
function Chips({ items, setItems, placeholder, label, validate, max = 10, disabled }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState('');
  const add = () => {
    const x = v.trim(); if (!x) return;
    if (validate) { const m = validate(x); if (m) { setErr(m); return; } }
    if (items.map((i) => i.toLowerCase()).includes(x.toLowerCase())) { setErr('Already in the list.'); return; }
    if (items.length >= max) { setErr('Up to ' + max + '.'); return; }
    setItems(items.concat([x])); setV(''); setErr('');
  };
  return (
    <div className="su-chips">
      <div className="a-chips edit">
        {items.map((x, i) => <span key={x + i}>{x}{!disabled && <button type="button" aria-label={'Remove ' + x} onClick={() => setItems(items.filter((_, j) => j !== i))}><Icon name="close" size="sm" /></button>}</span>)}
        {!items.length && <span className="muted">None yet</span>}
      </div>
      {!disabled && (
        <div className="a-inline">
          <input value={v} onChange={(e) => { setV(e.target.value); setErr(''); }} placeholder={placeholder} aria-label={label} aria-invalid={!!err}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } }} />
          <button type="button" className="ab ab-light" onClick={add}>Add</button>
        </div>
      )}
      {err && <p className="a-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
    </div>
  );
}

/* ---------- Onboarding 04–06 ---------- */
export function SetupFlow({ ws, role, save, saving, go, step: stepIn, me }) {
  const owner = role === 'owner';
  const h = handoverOf(ws);
  const n = numberOf(ws);
  const step = Math.min(3, Math.max(1, parseInt(stepIn, 10) || 1));
  const [emails, setEmails] = useState(h.emails);
  const [questions, setQuestions] = useState(h.questions);
  const [biz, setBiz] = useState(ws.businessNumber || '');
  const [route, setRoute] = useState(n.status !== 'none' ? 'done' : 'forward');
  const [err, setErr] = useState('');
  const top = useRef(null);
  useEffect(() => { if (top.current) top.current.focus(); setErr(''); }, [step]);
  const goStep = (k) => go('/app/setup' + (k > 1 ? '?step=' + k : ''));

  if (!owner) {
    return (
      <div className="a-page su">
        <div className="a-card su-card"><h1 className="su-h">Setup is done by an owner</h1><p className="a-p">An owner or admin chooses where enquiries go and connects the phone number. You can see everything else in the workspace.</p>
          <div className="a-actions"><button className="ab ab-dark" onClick={() => go('/app')}>Open the Command Centre</button></div></div>
      </div>
    );
  }

  const next1 = (ev) => {
    ev.preventDefault();
    if (!emails.length) { setErr('Add at least one email address.'); return; }
    save({ type: 'set-handover', emails, questions }, () => goStep(2), true);
  };
  const next2 = (ev) => {
    ev.preventDefault();
    const clean = biz.replace(/[^\d+]/g, '');
    if (biz.trim() && clean.length < 7) { setErr('That number looks too short. Include the area code.'); return; }
    if (route === 'forward' && !biz.trim()) { setErr('To forward calls, add the number customers call today.'); return; }
    const after = () => goStep(3);
    save({ type: 'set-business-number', number: biz.trim() }, () => {
      if (route === 'done' || route === 'later') after();
      else save({ type: 'request-number', kind: route === 'forward' ? 'forward' : 'new', existing: route === 'forward' ? biz.trim() : '', area: '' }, after, true);
    }, true);
  };
  const finish = () => save({ type: 'finish-setup' }, () => go('/app'), true);

  const labels = ['How enquiries reach you', 'Your phone number', 'Ready'];
  return (
    <div className="a-page su">
      <nav className="su-steps" aria-label="Setup steps">
        <span className="su-done"><Icon name="check" size="sm" />Receptionist saved</span>
        {labels.map((l, i) => <button key={l} className={'su-step' + (step === i + 1 ? ' on' : '') + (i + 1 < step ? ' done' : '')} aria-current={step === i + 1 ? 'step' : undefined} onClick={() => i + 1 <= step && goStep(i + 1)} disabled={i + 1 > step}><b>{String(i + 4).padStart(2, '0')}</b>{l}</button>)}
      </nav>

      {step === 1 && (
        <form className="a-card su-card" onSubmit={next1} noValidate>
          <p className="a-eyebrow">Step 04 of 06</p>
          <h1 className="su-h" tabIndex={-1} ref={top}>Decide how enquiries reach you</h1>
          <p className="a-p">Every enquiry lands in this workspace, and a summary is emailed to the people below: when {ws.klaro} takes one (once your number is live), and when a teammate adds one by hand. Choose who gets it and what {ws.klaro} asks every caller.</p>
          <div className="su-sec">
            <h2>Email enquiries to</h2>
            <Chips items={emails} setItems={setEmails} placeholder="name@yourbusiness.co.uk" label="Add an email address" max={5} validate={(x) => (validEmail(x) ? '' : 'Enter an email address like name@yourbusiness.co.uk.')} />
            <p className="a-fine">Up to 5 addresses. Team members still see every enquiry in the workspace.</p>
          </div>
          <div className="su-sec">
            <h2>{ws.klaro} asks every caller for</h2>
            <Chips items={questions} setItems={setQuestions} placeholder="e.g. Postcode" label="Add a question" max={10} />
            <div className="su-row"><p className="a-fine">Keep it short: callers hang up on long lists.</p>
              <button type="button" className="a-link" onClick={() => setQuestions(DEFAULT_QUESTIONS[ws.kind] || DEFAULT_QUESTIONS.general)}>Reset to suggested</button></div>
          </div>
          {err && <p className="a-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
          <div className="su-foot">
            <button type="button" className="ab ab-light" onClick={() => go('/app')}>Do this later</button>
            <button className="ab ab-dark" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save and continue'}<Icon name="arrow" size="sm" /></button>
          </div>
        </form>
      )}

      {step === 2 && (
        <form className="a-card su-card" onSubmit={next2} noValidate>
          <p className="a-eyebrow">Step 05 of 06</p>
          <h1 className="su-h" tabIndex={-1} ref={top}>Your business phone number</h1>
          <p className="a-p">Tell us the number customers call today, and how calls should reach {ws.klaro}.</p>
          <div className="a-field su-narrow">
            <label htmlFor="su-biz">Number customers call today <em>{route === 'forward' ? 'Needed to forward' : 'Optional'}</em></label>
            <input id="su-biz" type="tel" inputMode="tel" autoComplete="tel" value={biz} onChange={(e) => { setBiz(e.target.value); setErr(''); }} placeholder="+44 161 555 0123" aria-invalid={!!err} />
          </div>
          {n.status === 'none' ? (
            <fieldset className="a-choice su-choice">
              <legend>How should calls reach {ws.klaro}?</legend>
              <label className={route === 'forward' ? 'on' : ''}><input type="radio" name="rt" checked={route === 'forward'} onChange={() => setRoute('forward')} /><span><b>Forward my number</b>Missed or after-hours calls go to {ws.klaro}. Customers keep calling the same number.</span></label>
              <label className={route === 'new' ? 'on' : ''}><input type="radio" name="rt" checked={route === 'new'} onChange={() => setRoute('new')} /><span><b>Get a new number</b>A separate number for {ws.klaro} to put on your website and ads.</span></label>
              <label className={route === 'later' ? 'on' : ''}><input type="radio" name="rt" checked={route === 'later'} onChange={() => setRoute('later')} /><span><b>Decide later</b>You can request a number any time from Number & Go Live.</span></label>
            </fieldset>
          ) : (
            <div className="a-note" role="note"><span className="a-note-ic"><Icon name="info" size="sm" /></span><p><b>Number {n.status === 'requested' ? 'already requested' : n.status === 'live' ? 'live' : 'ready'}.</b> {n.value ? 'Your Klaro number is ' + n.value + '.' : 'The Klaro Call team is setting it up.'}</p></div>
          )}
          {route !== 'later' && n.status === 'none' && <p className="a-fine">This sends a request to the Klaro Call team. They set the number up, usually within one working day, and email you when it’s ready. Nothing is charged here.</p>}
          {err && <p className="a-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
          <div className="su-foot">
            <button type="button" className="ab ab-light" onClick={() => goStep(1)}><Icon name="back" size="sm" />Back</button>
            <button className="ab ab-dark" type="submit" disabled={saving}>{saving ? 'Saving…' : n.status === 'none' && route !== 'later' ? 'Save and request' : 'Save and continue'}<Icon name="arrow" size="sm" /></button>
          </div>
        </form>
      )}

      {step === 3 && (
        <div className="a-card su-card su-ready">
          <Klaro mood="success" size={110} decorative />
          <p className="a-eyebrow">Step 06 of 06</p>
          <h1 className="su-h" tabIndex={-1} ref={top}>Your receptionist workspace is ready</h1>
          <ul className="su-sum">
            <li><Icon name="mail" size="sm" /><span>Enquiries emailed to <b>{h.emails.join(', ') || 'nobody yet'}</b></span></li>
            <li><Icon name="doc" size="sm" /><span>{ws.klaro} asks for <b>{h.questions.join(', ')}</b></span></li>
            <li><Icon name="phone" size="sm" /><span>{n.value ? 'Klaro number ' : 'Phone number: '}<b>{n.value || (n.status === 'requested' ? 'requested, the team is setting it up' : 'not requested yet')}</b></span></li>
          </ul>
          <p className="a-p">Nothing is answered until the number is live. Until then, teach {ws.klaro} in Klaro Studio and invite your team.</p>
          <div className="su-foot center">
            <button className="ab ab-dark" onClick={finish} disabled={saving}>Open my dashboard<Icon name="arrow" size="sm" /></button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ---------- Activation checklist ---------- */
export function SetupChecklist({ ws, role, go, compact }) {
  const steps = setupSteps(ws);
  const done = steps.filter((x) => x.done).length;
  if (done === steps.length) return null;
  const nextStep = steps.find((x) => !x.done);
  return (
    <section className={'a-card su-check' + (compact ? ' compact' : '')} aria-labelledby="su-check-h">
      <div className="a-card-top"><h2 id="su-check-h">Get {ws.klaro} live</h2><span className="a-mute sm">{done} of {steps.length} done</span></div>
      <div className="su-bar" role="progressbar" aria-valuemin={0} aria-valuemax={steps.length} aria-valuenow={done} aria-label="Setup progress"><i style={{ width: (done / steps.length * 100) + '%' }} /></div>
      <ol className="su-list">
        {steps.map((x) => (
          <li key={x.id} className={x.done ? 'done' : x === nextStep ? 'next' : ''}>
            <span className="su-tick" aria-hidden="true">{x.done ? <Icon name="check" size="sm" /> : null}</span>
            {x.done || role !== 'owner' ? <span>{x.label}{x.done ? <span className="sr-only"> (done)</span> : ''}</span>
              : <button className="a-link" onClick={() => go(x.to)}>{x.label}</button>}
          </li>
        ))}
      </ol>
      {role !== 'owner' && <p className="a-fine">An owner or admin completes these steps.</p>}
    </section>
  );
}

/* ---------- New enquiry ---------- */
const SOURCES = ['Phone call taken by the team', 'Walk-in', 'Email', 'Message or social media', 'Other'];
export function NewEnquiry({ ws, save, saving, onClose, people, me }) {
  const [f, setF] = useState({ customer: '', phone: '', email: '', topic: '', summary: '', next: '', source: SOURCES[0], owner: '', needsYou: false, priority: 'Medium' });
  const [errs, setErrs] = useState({});
  const ref = useRef(null);
  useEffect(() => {
    const prev = document.activeElement;
    const el = document.getElementById('ne-customer'); if (el) el.focus();
    const onKey = (ev) => { if (ev.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => { window.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  }, []);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.type === 'checkbox' ? e.target.checked : e.target.value }); setErrs({ ...errs, [k]: '', ...(k === 'email' || k === 'phone' ? { phone: '' } : {}) }); };
  const submit = (ev) => {
    ev.preventDefault();
    const x = {};
    if (!f.customer.trim()) x.customer = 'Add the customer’s name.';
    if (!f.topic.trim()) x.topic = 'Say what they want, in a few words.';
    if (f.email.trim() && !validEmail(f.email)) x.email = 'Check the email address.';
    if (!f.phone.trim() && !f.email.trim()) x.phone = 'Add a phone number or an email so the team can reply.';
    if (Object.keys(x).length) { setErrs(x); const el = document.getElementById('ne-' + Object.keys(x)[0]); if (el) el.focus(); return; }
    save({ type: 'add-enquiry', ...f, owner: f.owner || null }, onClose);
  };
  const field = (k, label, props = {}, opt) => (
    <div className={'a-field' + (props.full ? ' full' : '')}>
      <label htmlFor={'ne-' + k}>{label}{opt && <em>Optional</em>}</label>
      {props.area ? <textarea id={'ne-' + k} rows={3} value={f[k]} onChange={set(k)} aria-invalid={!!errs[k]} />
        : <input id={'ne-' + k} type={props.type || 'text'} inputMode={props.inputMode} autoComplete={props.ac || 'off'} value={f[k]} onChange={set(k)} className={errs[k] ? 'bad' : ''} aria-invalid={!!errs[k]} aria-describedby={errs[k] ? 'ne-' + k + '-e' : undefined} />}
      {errs[k] && <span className="a-err" id={'ne-' + k + '-e'}><Icon name="alert" size="sm" />{errs[k]}</span>}
    </div>
  );
  return (
    <div className="a-scrim" onClick={onClose}>
      <aside className="a-drawer" role="dialog" aria-modal="true" aria-labelledby="ne-t" ref={ref} onClick={(ev) => ev.stopPropagation()}>
        <div className="a-dr-top">
          <span className="a-circle"><Icon name="plus" size="sm" /></span>
          <div className="a-dr-id"><h2 id="ne-t">New enquiry</h2><span>For enquiries {ws.klaro} didn’t take: calls the team answered, walk-ins, emails.</span></div>
          <button className="a-circle" onClick={onClose} aria-label="Close"><Icon name="close" size="sm" /></button>
        </div>
        <form className="a-dr-body a-form" onSubmit={submit} noValidate>
          <div className="a-grid two">
            {field('customer', 'Customer name', { ac: 'off' })}
            <div className="a-field"><label htmlFor="ne-source">How it came in</label>
              <div className="a-select"><select id="ne-source" value={f.source} onChange={set('source')}>{SOURCES.map((x) => <option key={x}>{x}</option>)}</select><Icon name="chev" size="sm" /></div></div>
            {field('phone', 'Phone', { type: 'tel', inputMode: 'tel' }, true)}
            {field('email', 'Email', { type: 'email' }, true)}
            {field('topic', 'What do they want?', { full: true })}
            {field('summary', 'Details', { area: true, full: true }, true)}
            {field('next', 'Next step', { full: true }, true)}
            <div className="a-field"><label htmlFor="ne-owner">Assign to</label>
              <div className="a-select"><select id="ne-owner" value={f.owner} onChange={set('owner')}><option value="">Unassigned</option>{people.map((p) => <option key={p.id} value={p.id}>{p.name}{p.id === me ? ' (you)' : ''}</option>)}</select><Icon name="chev" size="sm" /></div></div>
          </div>
          <label className="su-check-row"><input type="checkbox" checked={f.needsYou} onChange={set('needsYou')} /><span><b>Add to Needs You</b>Put it on the list of things a person must do.</span></label>
          {f.needsYou && (
            <fieldset className="a-seg su-prio"><legend className="sr-only">Priority</legend>
              {['High', 'Medium', 'Low'].map((p) => <label key={p} className={f.priority === p ? 'on' : ''}><input type="radio" name="prio" className="sr-only" checked={f.priority === p} onChange={() => setF({ ...f, priority: p })} />{p}</label>)}
            </fieldset>
          )}
          <div className="a-actions">
            <button className="ab ab-dark" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Add enquiry'}</button>
            <button className="ab ab-light" type="button" onClick={onClose}>Cancel</button>
          </div>
        </form>
      </aside>
    </div>
  );
}

/* ---------- Enquiry details (edit) ---------- */
export function EnquiryDetails({ e, owner, save, saving }) {
  const [edit, setEdit] = useState(false);
  const [f, setF] = useState({ customer: e.customer, phone: e.phone || '', email: e.email || '', topic: e.topic, summary: e.summary || '', next: e.next || '' });
  const [err, setErr] = useState('');
  useEffect(() => { if (!edit) setF({ customer: e.customer, phone: e.phone || '', email: e.email || '', topic: e.topic, summary: e.summary || '', next: e.next || '' }); }, [e, edit]);
  const set = (k) => (ev) => { setF({ ...f, [k]: ev.target.value }); setErr(''); };
  const submit = (ev) => {
    ev.preventDefault();
    if (!f.customer.trim() || !f.topic.trim()) { setErr('Name and enquiry can’t be empty.'); return; }
    if (f.email.trim() && !validEmail(f.email)) { setErr('Check the email address.'); return; }
    save({ type: 'edit-enquiry', id: e.id, ...f }, () => setEdit(false));
  };
  return (
    <div className="a-card flat">
      <div className="a-card-top"><h3>Details</h3>{owner && !edit && <button className="a-link" onClick={() => setEdit(true)}><Icon name="pen" size="sm" />Edit</button>}</div>
      {!edit ? (
        <dl className="a-dl">
          <div><dt>Came in</dt><dd>{e.source || 'Klaro call'} · {e.day}, {e.received}</dd></div>
          <div><dt>Phone</dt><dd>{e.phone ? <a href={telHref(e.phone)}>{e.phone}</a> : <span className="a-mute">Not given</span>}</dd></div>
          <div><dt>Email</dt><dd>{e.email ? <a href={'mailto:' + e.email}>{e.email}</a> : <span className="a-mute">Not given</span>}</dd></div>
          <div><dt>Enquiry</dt><dd>{e.topic}</dd></div>
          {e.summary && e.summary !== e.topic + '.' && <div><dt>Details</dt><dd>{e.summary}</dd></div>}
          {e.next && <div><dt>Next step</dt><dd>{e.next}</dd></div>}
        </dl>
      ) : (
        <form className="a-form" onSubmit={submit} noValidate>
          <div className="a-grid two">
            <div className="a-field"><label htmlFor="ed-c">Name</label><input id="ed-c" value={f.customer} onChange={set('customer')} /></div>
            <div className="a-field"><label htmlFor="ed-p">Phone</label><input id="ed-p" type="tel" value={f.phone} onChange={set('phone')} /></div>
            <div className="a-field full"><label htmlFor="ed-e">Email</label><input id="ed-e" type="email" value={f.email} onChange={set('email')} /></div>
            <div className="a-field full"><label htmlFor="ed-t">Enquiry</label><input id="ed-t" value={f.topic} onChange={set('topic')} /></div>
            <div className="a-field full"><label htmlFor="ed-s">Details</label><textarea id="ed-s" rows={3} value={f.summary} onChange={set('summary')} /></div>
            <div className="a-field full"><label htmlFor="ed-n">Next step</label><input id="ed-n" value={f.next} onChange={set('next')} /></div>
          </div>
          {err && <p className="a-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
          <div className="a-actions"><button className="ab ab-dark" type="submit" disabled={saving}>{saving ? 'Saving…' : 'Save changes'}</button><button className="ab ab-light" type="button" onClick={() => setEdit(false)}>Cancel</button></div>
        </form>
      )}
    </div>
  );
}

/* ---------- Follow-up email (real) ---------- */
export function FollowUp({ ws, e, owner, save, saving, me }) {
  const sender = ws.people && ws.people[me] ? first(ws.people[me].name) : '';
  const draft = () => ({ subject: 'Your enquiry with ' + ws.biz, body: 'Hi ' + first(e.customer) + ',\n\nThanks for getting in touch about ' + e.topic.charAt(0).toLowerCase() + e.topic.slice(1) + '. \n\n' + (sender ? sender + '\n' : '') + ws.biz });
  const [open, setOpen] = useState(false);
  const [d, setD] = useState(draft);
  const [err, setErr] = useState('');
  const log = e.deliveryLog || [];
  const send = (ev) => {
    ev.preventDefault();
    if (!d.subject.trim() || !d.body.trim()) { setErr('Write a subject and a message.'); return; }
    save({ type: 'send-followup', id: e.id, subject: d.subject, body: d.body }, () => { setOpen(false); setD(draft()); }, true);
  };
  return (
    <div className="a-card flat">
      <div className="a-card-top"><h3>Follow-up</h3>{log.length > 0 && <span className="a-mute sm">{log.length} sent or tried</span>}</div>
      {log.length > 0 && (
        <ul className="a-log fu-log">{log.map((x, i) => (
          <li key={i} className={x.ok ? 'ok' : 'bad'}><span>{x.t}</span><div><b>{x.ok ? 'Sent' : 'Not sent'}{x.subject ? ': ' + x.subject : ''}</b><p>{x.text}</p></div></li>
        ))}</ul>
      )}
      {!owner && <p className="a-fine">An owner or admin sends follow-ups.</p>}
      {owner && !e.email && <p className="a-p">Add {first(e.customer)}’s email in Details to send a follow-up from here.{e.phone ? ' Or call them on ' + e.phone + '.' : ''}</p>}
      {owner && e.email && !open && <div className="a-actions"><button className="ab ab-dark" onClick={() => { setOpen(true); setErr(''); }}><Icon name="mail" size="sm" />Write a follow-up email</button></div>}
      {owner && e.email && open && (
        <form className="a-form" onSubmit={send} noValidate>
          <p className="a-fine">To <b>{e.email}</b> · from {ws.biz} via Klaro Call · replies come to you.</p>
          <div className="a-field"><label htmlFor="fu-s">Subject</label><input id="fu-s" value={d.subject} onChange={(ev) => setD({ ...d, subject: ev.target.value })} /></div>
          <div className="a-field"><label htmlFor="fu-b">Message</label><textarea id="fu-b" rows={7} value={d.body} onChange={(ev) => setD({ ...d, body: ev.target.value })} /></div>
          {err && <p className="a-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
          <div className="a-actions"><button className="ab ab-dark" type="submit" disabled={saving}>{saving ? 'Sending…' : 'Send email'}<Icon name="arrow" size="sm" /></button><button className="ab ab-light" type="button" onClick={() => setOpen(false)}>Cancel</button></div>
          <p className="a-fine">This really sends. The status shows whether the email provider accepted it.</p>
        </form>
      )}
    </div>
  );
}

/* ---------- Connections ---------- */
const PLANNED = [['Google Calendar', 'Check availability and book appointments'], ['Outlook Calendar', 'Same, for Microsoft 365 teams'], ['HubSpot', 'Send every enquiry to your CRM'], ['Salesforce', 'Send every enquiry to your CRM']];
export function Connections({ ws, role, save, saving, go }) {
  const owner = role === 'owner';
  const h = handoverOf(ws);
  const n = numberOf(ws);
  const [biz, setBiz] = useState(ws.businessNumber || '');
  const t = h.lastTest;
  return (
    <div className="a-page">
      <header className="a-head"><div><p className="a-eyebrow">Connections</p><h1>What {ws.klaro} is connected to</h1><p className="a-sub">Your phone number, where enquiries are emailed, and what’s coming next.</p></div></header>
      <div className="cn-grid">
        <section className="a-card cn">
          <div className="a-card-top"><h2><Icon name="sim" size="sm" />Klaro phone number</h2>
            {n.status === 'live' ? <span className="ap t-green"><i />Live</span> : n.value ? <span className="ap t-amber"><i />Ready · not answering yet</span> : n.status === 'requested' ? <span className="ap t-amber"><i />Requested</span> : <span className="ap t-grey"><i />Not connected</span>}</div>
          <p className="a-p">{n.value ? n.value : n.status === 'requested' ? 'The Klaro Call team is setting up your number.' : 'No number yet. Calls reach ' + ws.klaro + ' only once a number is connected.'}</p>
          <div className="a-actions">
            <button className="ab ab-light" onClick={() => go('/app/number')}>{n.status === 'none' ? 'Get a number' : 'Number & Go Live'}</button>
            {n.value && <a className="ab ab-dark" href={telHref(n.value)}><Icon name="phone" size="sm" />{n.status === 'live' ? 'Make a test call' : 'Call it'}</a>}
          </div>
          {n.value && n.status !== 'live' && <p className="a-fine">A test call only reaches {ws.klaro} once the number is live.</p>}
        </section>

        <section className="a-card cn">
          <div className="a-card-top"><h2><Icon name="phone" size="sm" />Your business number</h2>{ws.businessNumber ? <span className="ap t-green"><i />Added</span> : <span className="ap t-grey"><i />Not added</span>}</div>
          <p className="a-fine">The number customers call today. Used when you forward calls to {ws.klaro}.</p>
          {owner ? (
            <div className="a-inline">
              <input type="tel" value={biz} onChange={(e) => setBiz(e.target.value)} placeholder="+44 161 555 0123" aria-label="Your business phone number" />
              <button className="ab ab-dark" disabled={saving || biz.trim() === (ws.businessNumber || '')} onClick={() => save({ type: 'set-business-number', number: biz })}>Save</button>
            </div>
          ) : <p className="a-p">{ws.businessNumber || 'Not added yet.'}</p>}
        </section>

        <section className="a-card cn wide">
          <div className="a-card-top"><h2><Icon name="mail" size="sm" />Email delivery</h2>{h.set ? <span className="ap t-green"><i />Set</span> : <span className="ap t-amber"><i />Using your email</span>}</div>
          <p className="a-p">Enquiry summaries go to <b>{h.emails.join(', ') || 'nobody'}</b>.</p>
          {t && <p className={'cn-test ' + (t.ok ? 'ok' : 'bad')} role="status"><Icon name={t.ok ? 'check' : 'alert'} size="sm" />{t.ok ? 'Test email sent ' + t.at + ' to ' + (t.to || []).join(', ') + '.' : 'Test email not sent (' + t.at + '): ' + t.reason + '.'}</p>}
          {owner && <div className="a-actions">
            <button className="ab ab-dark" disabled={saving || !h.emails.length} onClick={() => save({ type: 'test-handover' }, null, true)}>{saving ? 'Sending…' : 'Send a test email'}</button>
            <button className="ab ab-light" onClick={() => go('/app/setup')}>Change who gets enquiries</button>
          </div>}
        </section>

        <section className="a-card cn wide">
          <div className="a-card-top"><h2><Icon name="plug" size="sm" />Integrations</h2><span className="ap t-grey"><i />Planned</span></div>
          <p className="a-fine">Not built yet. Listed so you know what’s coming; nothing here is connected.</p>
          <ul className="cn-list">{PLANNED.map(([k, v]) => <li key={k}><b>{k}</b><span>{v}</span><span className="ap t-grey"><i />Planned</span></li>)}</ul>
        </section>
      </div>
    </div>
  );
}

/* ---------- Time zone (Settings) ---------- */
export function TimeZoneCard({ ws, owner, save, saving }) {
  const local = (() => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch (e) { return 'Europe/London'; } })();
  const cur = ws.tz || local;
  const opts = TIMEZONES.some((z) => z[0] === cur) ? TIMEZONES : [[cur, cur.replace('_', ' ') + ' (this device)']].concat(TIMEZONES);
  const [tz, setTz] = useState(cur);
  const now = (() => { try { return new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).format(new Date()); } catch (e) { return ''; } })();
  return (
    <section className="a-card">
      <div className="a-card-top"><h2>Time zone</h2><span className="a-mute sm">It’s {now} there now</span></div>
      <p className="a-fine">Times on calls, enquiries and the timeline are recorded in this time zone, for everyone in the workspace.{!ws.tz ? ' Not saved yet, so each person sees their own device’s time.' : ''}</p>
      {owner ? (
        <div className="a-inline">
          <div className="a-select"><select value={tz} onChange={(e) => setTz(e.target.value)} aria-label="Workspace time zone">{opts.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</select><Icon name="chev" size="sm" /></div>
          <button className="ab ab-dark" disabled={saving || (tz === cur && !!ws.tz) || !TIMEZONES.some((z) => z[0] === tz)} onClick={() => save({ type: 'set-tz', tz })}>Save</button>
        </div>
      ) : <p className="a-p">{(opts.find((z) => z[0] === cur) || [])[1]}</p>}
    </section>
  );
}
