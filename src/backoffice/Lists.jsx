import { useState } from 'react';
import Icon from '../components/Icons.jsx';
import { KINDS, CITIES, NUM, ROUTE, ISSUE, SEV, ISTATUS, OUTCOME, money, fmtDate, fmtTime, fmtWhen, bizName, bizStatus } from './data.js';
import { Pill, Tabs, Select, Search, Empty, Drawer, useQuery, Pager, Th, Spark, Bars } from './ui.jsx';
import { downloadCsv } from './store.js';

const DAY = 864e5;
const PER = 25;
const page = (list, p) => list.slice((p - 1) * PER, p * PER);
const pages = (list) => Math.max(1, Math.ceil(list.length / PER));
const sorter = (sort, map) => (a, b) => { const [k, dir] = sort.split(':'); const f = map[k]; if (!f) return 0; const x = f(a); const y = f(b); const c = x < y ? -1 : x > y ? 1 : 0; return dir === 'desc' ? -c : c; };

export function BizLink({ ctx, id }) {
  const b = ctx.s.businesses.find((x) => x.id === id);
  if (!b) return <span className="a-mute">Klaro system</span>;
  return (
    <button className="bo-biz" onClick={(e) => { e.stopPropagation(); ctx.go('/ops-backoffice/businesses/' + b.id); }}>
      <b>{bizName(b)}</b>{b.test && <span className="bo-test">Test</span>}
    </button>
  );
}
const Head = ({ eyebrow, title, sub, children }) => (
  <header className="a-head"><div><p className="a-eyebrow">{eyebrow}</p><h1>{title}</h1>{sub && <p className="a-sub">{sub}</p>}</div>{children && <div className="a-actions">{children}</div>}</header>
);
const visible = (ctx) => { const ids = new Set(ctx.s.businesses.filter((b) => ctx.showTest || !b.test).map((b) => b.id)); return (id) => !id || ids.has(id); };

/* ---------------- 2. Issues ---------------- */
export function Issues({ ctx }) {
  const { s, me, now } = ctx;
  const [q, setQ] = useQuery({ st: 'active', type: '', sev: '', mine: '', p: '1', q: '' });
  const [open, setOpen] = useState(null);
  const vis = visible(ctx);
  const base = s.issues.filter((i) => vis(i.biz));
  const cnt = (st) => base.filter((i) => (st === 'active' ? i.status !== 'handled' : st === 'all' ? true : i.status === st)).length;
  const term = q.q.trim().toLowerCase();
  const list = base.filter((i) => (q.st === 'active' ? i.status !== 'handled' : q.st === 'all' ? true : i.status === q.st))
    .filter((i) => !q.type || i.type === q.type).filter((i) => !q.sev || i.severity === q.sev).filter((i) => !q.mine || i.assignee === me.name)
    .filter((i) => !term || (bizName(s.businesses.find((b) => b.id === i.biz)) + ' ' + i.detail).toLowerCase().includes(term))
    .sort((a, b) => ({ high: 0, medium: 1, low: 2 }[a.severity] - { high: 0, medium: 1, low: 2 }[b.severity]) || (a.at < b.at ? 1 : -1));
  const p = Math.min(+q.p || 1, pages(list));
  const cur = open && s.issues.find((i) => i.id === open);
  return (
    <div className="bo-page">
      <Head eyebrow="One queue for everything that needs a person" title="Issues" sub="Issues that clear on their own close themselves and say why." />
      <div className="bo-toolbar">
        <Tabs label="Status" value={q.st} onChange={(v) => setQ({ st: v, p: '1' })} tabs={[{ id: 'active', label: 'To do', count: cnt('active') }, { id: 'progress', label: 'In progress', count: cnt('progress') }, { id: 'handled', label: 'Handled', count: cnt('handled') }, { id: 'all', label: 'All', count: cnt('all') }]} />
        <div className="bo-filters">
          <Search value={q.q} onChange={(v) => setQ({ q: v, p: '1' })} placeholder="Search business or detail" />
          <Select label="Type" value={q.type} onChange={(v) => setQ({ type: v, p: '1' })} options={[['', 'All types']].concat(Object.entries(ISSUE))} />
          <Select label="Severity" value={q.sev} onChange={(v) => setQ({ sev: v, p: '1' })} options={[['', 'Any severity'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']]} />
          <button className={'ab ab-light sm' + (q.mine ? ' on' : '')} aria-pressed={!!q.mine} onClick={() => setQ({ mine: q.mine ? '' : '1', p: '1' })}>Assigned to me</button>
        </div>
      </div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Issues">
          <div className="bo-tr th" style={{ '--cols': '96px 1.1fr 1.3fr 2.4fr 110px 96px' }}><span>Severity</span><span>Type</span><span>Business</span><span>Detail</span><span>Status</span><span className="r">Raised</span></div>
          {page(list, p).map((i) => (
            <div key={i.id} className="bo-tr click" tabIndex={0} onClick={() => setOpen(i.id)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(i.id); }} style={{ '--cols': '96px 1.1fr 1.3fr 2.4fr 110px 96px' }}>
              <span><Pill tone={SEV[i.severity][1]}>{SEV[i.severity][0]}</Pill></span>
              <span className="strong">{ISSUE[i.type]}</span>
              <span><BizLink ctx={ctx} id={i.biz} /></span>
              <span className="muted clip">{i.detail}</span>
              <span><Pill tone={ISTATUS[i.status][1]}>{ISTATUS[i.status][0]}</Pill>{i.assignee && <small className="who">{i.assignee}</small>}</span>
              <span className="r mono">{fmtWhen(i.at, now)}</span>
            </div>
          ))}
          {!list.length && <Empty title={q.st === 'active' ? 'Nothing needs a person right now' : 'No issues match'}>{q.st === 'active' ? 'New issues appear here as soon as something needs the team.' : 'Try another filter.'}</Empty>}
        </div>
        <Pager page={p} pages={pages(list)} onPage={(n) => setQ({ p: String(n) })} />
      </div>
      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur ? ISSUE[cur.type] : ''} sub={cur ? bizName(s.businesses.find((b) => b.id === cur.biz)) + ' · raised ' + fmtWhen(cur.at, now) : ''}>
        {cur && <IssueBody ctx={ctx} i={cur} onClose={() => setOpen(null)} />}
      </Drawer>
    </div>
  );
}

function IssueBody({ ctx, i, onClose }) {
  const [note, setNote] = useState('');
  const b = ctx.s.businesses.find((x) => x.id === i.biz);
  const jump = { approval: 'numbers?f=waiting', stuck: 'numbers?f=stuck', expiring: 'numbers?f=todo', docs: 'numbers?f=todo', reversed: 'payments?f=review', forward: 'numbers?f=forward', allowance: 'calls?f=refused', unclear: 'bookings', bounce: 'bookings?t=email', system: 'usage' }[i.type];
  return (
    <>
      <div className="a-dr-status"><Pill tone={SEV[i.severity][1]}>{SEV[i.severity][0]} severity</Pill><Pill tone={ISTATUS[i.status][1]}>{ISTATUS[i.status][0]}</Pill>{i.assignee && <Pill tone="t-violet">{i.assignee}</Pill>}</div>
      <div className="a-card flat"><p className="a-p">{i.detail}</p></div>
      <div className="a-actions">
        {i.status === 'open' && <button className="ab ab-dark" onClick={() => ctx.run({ type: 'issue-pick', issue: i.id })}>Pick up</button>}
        {i.status !== 'handled' && <button className="ab ab-light" onClick={() => ctx.ask({ title: 'Mark this issue handled?', body: 'It leaves the To do list. The note goes on the issue and in the audit log.', reason: 'What did you do?', confirm: 'Mark handled', action: { type: 'issue-handle', issue: i.id }, then: onClose })}>Mark handled</button>}
        {b && <button className="ab ab-light" onClick={() => ctx.go('/ops-backoffice/businesses/' + b.id)}>Open business</button>}
        {jump && <button className="ab ab-light" onClick={() => ctx.go('/ops-backoffice/' + jump + (jump.includes('?') ? '&' : '?') + (b ? 'q=' + encodeURIComponent(bizName(b)) : ''))}>Go to fix it<Icon name="arrow" size="sm" /></button>}
      </div>
      <div className="a-card flat">
        <div className="a-card-top"><h3>Internal notes</h3><span className="a-mute sm">Never shown to the owner</span></div>
        {i.notes.length ? i.notes.map((n, k) => <div key={k} className="bo-note"><b>{n.by}</b><span>{fmtWhen(n.at, ctx.now)}</span><p>{n.text}</p></div>) : <p className="a-empty">No notes yet.</p>}
        <form className="bo-noteform" onSubmit={(e) => { e.preventDefault(); if (note.trim()) ctx.run({ type: 'issue-note', issue: i.id, text: note.trim() }).then(() => setNote('')); }}>
          <label className="sr" htmlFor="bo-in">Add a note</label>
          <input id="bo-in" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Add a note for the team" />
          <button className="ab ab-dark" disabled={!note.trim()}>Add</button>
        </form>
      </div>
    </>
  );
}

/* ---------------- 3. Businesses ---------------- */
export function Businesses({ ctx }) {
  const { s, now } = ctx;
  const [q, setQ] = useQuery({ q: '', status: '', num: '', paid: '', kind: '', city: '', issues: '', sort: 'created:desc', p: '1' });
  const openIssues = (id) => s.issues.filter((i) => i.biz === id && i.status !== 'handled').length;
  const term = q.q.trim().toLowerCase();
  const list = s.businesses.filter((b) => ctx.showTest || !b.test)
    .filter((b) => !term || [b.name, b.nameGuess, b.owner.email, b.owner.name, b.site, b.number.value, b.number.existing].join(' ').toLowerCase().replace(/\s/g, '').includes(term.replace(/\s/g, '')))
    .filter((b) => !q.status || (q.status === 'live' ? b.number.status === 'live' && b.status === 'active' : q.status === 'setup' ? b.setupStep < 6 : q.status === 'suspended' ? b.status === 'suspended' : q.status === 'quiet' ? b.number.status === 'live' && b.daily.slice(16).every((v) => !v) : q.status === 'safe' ? b.controls.safeMode : true))
    .filter((b) => !q.num || b.number.status === q.num).filter((b) => !q.paid || (q.paid === 'yes') === !!b.number.paid)
    .filter((b) => !q.kind || b.kind === q.kind).filter((b) => !q.city || b.city === q.city).filter((b) => !q.issues || openIssues(b.id) > 0)
    .sort(sorter(q.sort, { created: (b) => b.created, name: (b) => bizName(b).toLowerCase(), calls: (b) => b.calls7, setup: (b) => b.setupStep, issues: (b) => openIssues(b.id) }));
  const p = Math.min(+q.p || 1, pages(list));
  const cols = { '--cols': 'minmax(180px,1.6fr) minmax(150px,1.3fr) 1fr 92px 1.2fr 70px 70px 110px 80px' };
  const exportCsv = () => downloadCsv('klaro-businesses.csv', list.map((b) => ({ id: b.id, name: bizName(b), website: b.site, owner: b.owner.name, email: b.owner.email, type: KINDS[b.kind], city: b.city, created: b.created.slice(0, 10), setup_step: b.setupStep, number_status: b.number.status, number: b.number.value, route: b.number.route || '', paid: b.number.paid ? 'yes' : 'no', calls_7d: b.calls7, calls_30d: b.calls30, test: b.test ? 'yes' : 'no', status: bizStatus(b)[0] })));
  const filters = ['status', 'num', 'paid', 'kind', 'city', 'issues'].filter((k) => q[k]).length;
  return (
    <div className="bo-page">
      <Head eyebrow={list.length + ' of ' + s.businesses.filter((b) => ctx.showTest || !b.test).length + ' businesses' + (ctx.showTest ? ' · test businesses shown' : '')} title="Businesses" sub="Find any business by name, email, website or phone number.">
        {ctx.can('export') && <button className="ab ab-light" onClick={exportCsv}><Icon name="doc" size="sm" />Export CSV</button>}
      </Head>
      <div className="bo-toolbar">
        <div className="bo-filters wide">
          <Search value={q.q} onChange={(v) => setQ({ q: v, p: '1' })} placeholder="Name, email, website or phone" />
          <Select label="Status" value={q.status} onChange={(v) => setQ({ status: v, p: '1' })} options={[['', 'Any status'], ['live', 'Live'], ['setup', 'Setting up'], ['quiet', 'Live, quiet 14 days'], ['safe', 'Safe mode on'], ['suspended', 'Suspended']]} />
          <Select label="Number" value={q.num} onChange={(v) => setQ({ num: v, p: '1' })} options={[['', 'Any number status']].concat(Object.entries(NUM).map(([k, v]) => [k, v[0]]))} />
          <Select label="Paid" value={q.paid} onChange={(v) => setQ({ paid: v, p: '1' })} options={[['', 'Paid or not'], ['yes', 'Paid £15'], ['no', 'Not paid']]} />
          <Select label="Type" value={q.kind} onChange={(v) => setQ({ kind: v, p: '1' })} options={[['', 'Any type']].concat(Object.entries(KINDS))} />
          <Select label="City" value={q.city} onChange={(v) => setQ({ city: v, p: '1' })} options={[['', 'Any city']].concat(CITIES.map((c) => [c[0], c[0]]))} />
          <button className={'ab ab-light sm' + (q.issues ? ' on' : '')} aria-pressed={!!q.issues} onClick={() => setQ({ issues: q.issues ? '' : '1', p: '1' })}>Has open issues</button>
          {filters > 0 && <button className="a-link" onClick={() => setQ({ status: '', num: '', paid: '', kind: '', city: '', issues: '', p: '1' })}>Clear {filters} {filters === 1 ? 'filter' : 'filters'}</button>}
        </div>
      </div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Businesses">
          <div className="bo-tr th" style={cols}>
            <Th id="name" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Business</Th><span className="th">Owner</span><span className="th">Type · city</span><Th id="setup" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Setup</Th><span className="th">Number</span><span className="th">£15</span><Th id="issues" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Issues</Th><Th id="calls" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Calls 7d</Th><Th id="created" sort={q.sort} onSort={(v) => setQ({ sort: v })} className="r">Joined</Th>
          </div>
          {page(list, p).map((b) => {
            const st = bizStatus(b); const iss = openIssues(b.id);
            return (
              <div key={b.id} className={'bo-tr click' + (b.status === 'suspended' ? ' dim' : '')} tabIndex={0} style={cols} onClick={() => ctx.go('/ops-backoffice/businesses/' + b.id)} onKeyDown={(e) => { if (e.key === 'Enter') ctx.go('/ops-backoffice/businesses/' + b.id); }}>
                <span className="who"><span className="a-av sm">{bizName(b).slice(0, 2).toUpperCase()}</span><span className="m"><b>{bizName(b)}{b.test && <span className="bo-test">Test</span>}</b><span>{b.site}</span></span></span>
                <span className="m"><b className="n">{b.owner.name}</b><span>{b.owner.email}</span></span>
                <span className="muted">{KINDS[b.kind]} · {b.city}</span>
                <span><span className="bo-steps" role="img" aria-label={'Setup step ' + b.setupStep + ' of 6'}>{[1, 2, 3, 4, 5, 6].map((k) => <i key={k} className={k <= b.setupStep ? 'on' : ''} />)}</span></span>
                <span><Pill tone={b.status === 'suspended' ? st[1] : NUM[b.number.status][1]}>{b.status === 'suspended' ? st[0] : NUM[b.number.status][0]}</Pill>{b.number.route && <small className="who">{ROUTE[b.number.route]}</small>}</span>
                <span>{b.number.paid ? <Icon name="check" size="sm" className="ok" /> : <span className="muted">–</span>}</span>
                <span>{iss ? <span className="bo-count">{iss}</span> : <span className="muted">–</span>}</span>
                <span className="calls"><Spark values={b.daily.slice(16)} w={52} h={20} /><b>{b.calls7}</b></span>
                <span className="r mono">{fmtDate(b.created)}</span>
              </div>
            );
          })}
          {!list.length && <Empty title="No businesses match">Try fewer filters, or search by email or phone number.</Empty>}
        </div>
        <Pager page={p} pages={pages(list)} onPage={(n) => setQ({ p: String(n) })} />
      </div>
    </div>
  );
}

/* ---------------- 5. Phone numbers ---------------- */
export function Numbers({ ctx }) {
  const { s, now } = ctx;
  const [q, setQ] = useQuery({ f: 'todo', q: '' });
  const reversed = (b) => s.payments.find((p) => p.biz === b.id && p.review === 'needed');
  const todo = (b) => b.number.status === 'waiting' || b.number.status === 'stuck' || (b.number.docs && !b.number.docs.received) || !!reversed(b) || expiring(b) || fwdWait(b);
  const expiring = (b) => b.number.approval && b.number.status === 'buying' && Date.parse(b.number.approval.until) - now < 7 * DAY;
  const fwdWait = (b) => b.number.route === 'forward' && b.number.status === 'live' && !b.number.firstCall;
  const term = q.q.trim().toLowerCase();
  const base = s.businesses.filter((b) => (ctx.showTest || !b.test) && b.number.route).filter((b) => !term || (bizName(b) + ' ' + b.owner.email + ' ' + b.number.value).toLowerCase().includes(term));
  const F = { todo, waiting: (b) => b.number.status === 'waiting', stuck: (b) => b.number.status === 'stuck', forward: fwdWait, live: (b) => b.number.status === 'live', all: () => true };
  const list = base.filter(F[q.f] || F.todo);
  return (
    <div className="bo-page">
      <Head eyebrow="Approvals, purchases and forwarding checks" title="Phone numbers" sub="Numbers are only bought and connected by the number worker, which runs the ownership and routing checks. Nobody types a number in." />
      <div className="bo-toolbar">
        <Tabs label="Filter" value={q.f} onChange={(v) => setQ({ f: v })} tabs={[['todo', 'To do'], ['waiting', 'Waiting for approval'], ['stuck', 'Stuck'], ['forward', 'Forwarding check'], ['live', 'Live'], ['all', 'All']].map(([id, label]) => ({ id, label, count: base.filter(F[id]).length }))} />
        <div className="bo-filters"><Search value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Business, email or number" /></div>
      </div>
      {!list.length && <div className="a-card"><Empty title="Nothing here">{q.f === 'todo' ? 'No numbers need the team right now.' : 'No businesses match this filter.'}</Empty></div>}
      <div className="a-needs">{list.map((b) => <NumberCard key={b.id} ctx={ctx} b={b} rev={reversed(b)} expiring={expiring(b)} fwdWait={fwdWait(b)} />)}</div>
    </div>
  );
}

export function NumberCard({ ctx, b, rev, expiring, fwdWait, flat }) {
  const n = b.number;
  const daysLeft = n.approval ? Math.ceil((Date.parse(n.approval.until) - ctx.now) / DAY) : null;
  const approve = () => ctx.ask({
    title: 'Approve ' + bizName(b) + ' for a number',
    body: <>
      <p className="a-p">Check the UK regulatory bundle and address in Twilio first. The number worker then buys and connects a number within the server’s spending limits. <b>This spends money.</b></p>
      {b.test && <p className="bo-warn"><Icon name="alert" size="sm" /><span>This is a <b>test business</b>. Approving buys a real number that costs real money.</span></p>}
    </>,
    fields: [
      { id: 'bundle', label: 'Regulatory bundle SID', placeholder: 'BU…', required: true },
      { id: 'address', label: 'Address SID', placeholder: 'AD…', required: true },
      { id: 'cap', label: 'Monthly price cap (£)', type: 'number', step: '0.01', min: 0, value: '3.00', required: true, hint: 'Server limit: £' + ctx.s.twilio.maxPrice.toFixed(2) },
      { id: 'days', label: 'Approval lasts (days)', type: 'number', min: 1, max: 90, value: '30', required: true, hint: '1 to 90' }
    ].concat(b.test ? [{ id: 'confirmTest', label: 'Type BUY to confirm for a test business', required: true }] : []),
    confirm: 'Approve and buy', action: { type: 'approve', biz: b.id },
    check: (v) => {
      if (!/^BU\w{4,}$/i.test(v.bundle)) return 'The bundle SID starts with BU.';
      if (!/^AD\w{4,}$/i.test(v.address)) return 'The address SID starts with AD.';
      if (+v.cap <= 0 || +v.cap > ctx.s.twilio.maxPrice) return 'The cap must be above £0 and no more than the server limit of £' + ctx.s.twilio.maxPrice.toFixed(2) + '.';
      if (!(+v.days >= 1 && +v.days <= 90)) return 'Approval must last 1 to 90 days.';
      if (b.test && v.confirmTest !== 'BUY') return 'Type BUY to approve a test business.';
      return '';
    },
    map: (v) => ({ ...v, cap: +v.cap, days: +v.days, confirmTest: b.test ? v.confirmTest === 'BUY' : undefined })
  });
  const release = () => ctx.ask({ title: 'Release ' + (n.value || 'this number') + '?', danger: true, body: <p className="a-p">The number is disconnected from <b>{bizName(b)}</b> and released in Twilio. Callers will hear it’s not in service. <b>This can’t be undone</b>; the same number can’t be bought back.</p>, reason: 'Why release it?', typed: 'RELEASE', confirm: 'Release number', action: { type: 'release', biz: b.id, payment: rev && rev.id } });
  return (
    <article className={'a-card a-need bo-num' + (flat ? ' flat' : '')}>
      {!flat && (
        <div className="a-need-top">
          <span className="a-av">{bizName(b).slice(0, 2).toUpperCase()}</span>
          <Pill tone={NUM[n.status][1]}>{NUM[n.status][0]}</Pill>
          {b.test && <Pill tone="t-grey">Test business</Pill>}
        </div>
      )}
      {!flat && <h2><button className="bo-biz big" onClick={() => ctx.go('/ops-backoffice/businesses/' + b.id)}>{bizName(b)}</button></h2>}
      {!flat && <p className="a-p muted">{b.owner.email}</p>}
      <dl className="bo-dl">
        <div><dt>Route</dt><dd>{ROUTE[n.route] || '–'}{n.route === 'forward' && n.existing ? ' · customers call ' + n.existing : ''}</dd></div>
        <div><dt>£15</dt><dd>{n.paid ? 'Paid' : 'Not paid'}</dd></div>
        {n.value && <div><dt>Number</dt><dd className="mono">{n.value}</dd></div>}
        {n.approval && <div><dt>Approval</dt><dd>By {n.approval.by} · cap {n.approval.cap} · {n.status === 'live' || n.approval.used ? 'used ' + fmtDate(n.approval.at) : daysLeft > 0 ? daysLeft + ' days left' : 'ended'}</dd></div>}
        {n.route === 'forward' && n.status === 'live' && <div><dt>Forwarding</dt><dd>{n.firstCall ? <Pill tone="t-green">First real call {fmtDate(n.firstCall)}</Pill> : <Pill tone="t-amber">Awaiting first real call</Pill>}</dd></div>}
        {n.docs && <div><dt>Documents</dt><dd>{n.docs.note} · asked {fmtDate(n.docs.asked)}{n.docs.received ? ' · received ' + fmtDate(n.docs.received) : ''}</dd></div>}
      </dl>
      {n.error && <p className="bo-warn red"><Icon name="alert" size="sm" /><span>{n.error}</span></p>}
      {expiring && <p className="bo-warn"><Icon name="clock" size="sm" /><span>Approval ends in {daysLeft} {daysLeft === 1 ? 'day' : 'days'} and no number has been bought.</span></p>}
      {fwdWait && !flat && <p className="bo-warn"><Icon name="route" size="sm" /><span>No real forwarded call has reached Klaro yet. The owner may not have set up forwarding on their phone.</span></p>}
      {rev && <p className="bo-warn red"><Icon name="scale" size="sm" /><span>Payment reversed: <b>{rev.status}</b>. Review: keep the number or release it.</span></p>}
      <div className="a-need-foot">
        <div className="a-actions">
          {n.status === 'waiting' && ctx.can('approve') && <button className="ab ab-dark" onClick={approve}>Approve for a number</button>}
          {n.status === 'stuck' && ctx.can('approve') && <button className="ab ab-dark" onClick={() => ctx.run({ type: 'retry', biz: b.id })}>Retry purchase</button>}
          {expiring && ctx.can('approve') && <button className="ab ab-light" onClick={() => ctx.run({ type: 'renew', biz: b.id })}>Renew 30 days</button>}
          {n.docs && !n.docs.received && ctx.can('approve') && <button className="ab ab-light" onClick={() => ctx.run({ type: 'docs-received', biz: b.id })}>Documents received</button>}
          {!n.docs && n.status !== 'live' && n.status !== 'released' && ctx.can('approve') && <button className="ab ab-light" onClick={() => ctx.ask({ title: 'Ask for identity documents', body: <p className="a-p">This records the request. Email the owner yourself; uploads aren’t built yet.</p>, fields: [{ id: 'text', label: 'What did you ask for?', placeholder: 'Proof of address for the business', required: true }], confirm: 'Record request', action: { type: 'docs-ask', biz: b.id } })}>Ask for documents</button>}
          {rev && ctx.can('review') && <button className="ab ab-dark" onClick={() => ctx.ask({ title: 'Keep the number for ' + bizName(b) + '?', body: <p className="a-p">The number stays connected even though the £15 was {rev.status.toLowerCase()}.</p>, reason: 'Why keep it?', confirm: 'Keep number', action: { type: 'keep', biz: b.id, payment: rev.id } })}>Keep number</button>}
          {(n.status === 'live' || rev) && n.status !== 'released' && ctx.can('release') && <button className="ab ab-danger-light" onClick={release}>Release number</button>}
          {n.status === 'live' && ctx.can('resend') && <button className="ab ab-light" onClick={() => ctx.run({ type: 'resend', biz: b.id })}>Resend “number is ready”</button>}
        </div>
        {!ctx.can('approve') && n.status === 'waiting' && <span className="a-fine">Approvers and admins can approve.</span>}
      </div>
      {n.history.length > 0 && (
        <details className="bo-hist"><summary>History · {n.history.length}</summary>
          <ul>{n.history.map((h, k) => <li key={k}><span className="mono">{fmtDate(h.at)} {fmtTime(h.at)}</span><b>{h.type}</b><span>{h.by}</span><span className="muted">{h.detail}</span></li>)}</ul>
        </details>
      )}
    </article>
  );
}

/* ---------------- 6. Payments ---------------- */
export function Payments({ ctx }) {
  const { s } = ctx;
  const [q, setQ] = useQuery({ f: 'all', q: '', range: '90', p: '1' });
  const vis = visible(ctx);
  const term = q.q.trim().toLowerCase();
  const base = s.payments.filter((p) => vis(p.biz)).filter((p) => ctx.now - Date.parse(p.at) < +q.range * DAY);
  const F = { all: () => true, review: (p) => p.review === 'needed', paid: (p) => p.status === 'Paid', reversed: (p) => p.status !== 'Paid' };
  const list = base.filter(F[q.f] || F.all).filter((p) => !term || bizName(s.businesses.find((b) => b.id === p.biz)).toLowerCase().includes(term));
  const total = base.filter((p) => p.status === 'Paid').reduce((a, p) => a + p.amount, 0);
  const pg = Math.min(+q.p || 1, pages(list));
  const cols = { '--cols': '100px 1.6fr 90px 1.2fr 1.2fr 1fr 1.3fr' };
  return (
    <div className="bo-page">
      <Head eyebrow={money(total) + ' paid in the last ' + q.range + ' days'} title="Payments" sub="Refunds and disputes are made in Stripe, not here. When one happens the team decides whether the number stays." />
      <div className="bo-toolbar">
        <Tabs label="Filter" value={q.f} onChange={(v) => setQ({ f: v, p: '1' })} tabs={[['all', 'All'], ['review', 'Needs review'], ['paid', 'Paid'], ['reversed', 'Refunded or disputed']].map(([id, label]) => ({ id, label, count: base.filter(F[id]).length }))} />
        <div className="bo-filters">
          <Search value={q.q} onChange={(v) => setQ({ q: v, p: '1' })} placeholder="Business" />
          <Select label="Date range" value={q.range} onChange={(v) => setQ({ range: v, p: '1' })} options={[['7', 'Last 7 days'], ['30', 'Last 30 days'], ['90', 'Last 90 days']]} />
        </div>
      </div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Payments">
          <div className="bo-tr th" style={cols}><span>Date</span><span>Business</span><span>Amount</span><span>Type</span><span>Status</span><span>Stripe</span><span className="r">Review</span></div>
          {page(list, pg).map((p) => {
            const b = s.businesses.find((x) => x.id === p.biz);
            return (
              <div key={p.id} className="bo-tr" style={cols}>
                <span className="mono">{fmtDate(p.at)}</span>
                <span><BizLink ctx={ctx} id={p.biz} /></span>
                <span className="strong">{money(p.amount)}</span>
                <span className="muted">{p.type}</span>
                <span><Pill tone={p.status === 'Paid' ? 't-green' : 't-red'}>{p.status}</Pill></span>
                <span className="mono muted clip" title={p.stripe}>{p.stripe}</span>
                <span className="r">
                  {p.review === 'needed' ? (ctx.can('review') ? <span className="a-actions end">
                    <button className="ab ab-light sm" onClick={() => ctx.ask({ title: 'Keep the number for ' + bizName(b) + '?', body: <p className="a-p">The £15 was {p.status.toLowerCase()} in Stripe. The number stays connected.</p>, reason: 'Why keep it?', confirm: 'Keep number', action: { type: 'keep', biz: p.biz, payment: p.id } })}>Keep</button>
                    {ctx.can('release') && <button className="ab ab-danger-light sm" onClick={() => ctx.ask({ title: 'Release the number?', danger: true, body: <p className="a-p">Disconnects the number from <b>{bizName(b)}</b> and releases it in Twilio. <b>This can’t be undone.</b></p>, reason: 'Why release it?', typed: 'RELEASE', confirm: 'Release number', action: { type: 'release', biz: p.biz, payment: p.id } })}>Release</button>}
                  </span> : <Pill tone="t-amber">Needs review</Pill>) : p.review ? <span className="muted">{p.review === 'kept' ? 'Number kept' : 'Number released'}</span> : <span className="muted">–</span>}
                </span>
              </div>
            );
          })}
          {!list.length && <Empty title="No payments match" />}
        </div>
        <Pager page={pg} pages={pages(list)} onPage={(n) => setQ({ p: String(n) })} />
      </div>
      <p className="a-fine">Later: deposits taken from callers and usage-based charges will appear here once they’re built.</p>
    </div>
  );
}

/* ---------------- 7. Calls ---------------- */
const LINES = {
  restaurant: [['k', 'Hi, thanks for calling {b}. This is Klaro. How can I help?'], ['c', 'Hi, have you got a table for four on Friday around seven?'], ['t', 'check_availability(date=Fri, time=19:00, party=4)'], ['k', 'Friday at seven for four, I can request that. Can I take a name and number?'], ['c', 'It’s Sarah, on this number.'], ['t', 'create_booking_request(name=Sarah, party=4)'], ['k', 'Thanks Sarah. The team will text to confirm shortly.']],
  general: [['k', 'Hi, thanks for calling {b}. This is Klaro. How can I help?'], ['c', 'Hi, are you open on Saturday and how much is it?'], ['t', 'lookup_fact(topic=opening hours)'], ['k', 'We’re open Saturday nine till four. Prices depend on the job; can I take your details so the team can call back?'], ['c', 'Yes please, it’s Mike.'], ['t', 'create_enquiry(name=Mike, topic=pricing)'], ['k', 'Thanks Mike, someone will call you back today.']]
};
export function Calls({ ctx }) {
  const { s, now } = ctx;
  const [q, setQ] = useQuery({ f: 'all', q: '', range: '7', p: '1' });
  const [open, setOpen] = useState(null);
  const vis = visible(ctx);
  const term = q.q.trim().toLowerCase();
  const base = s.calls.filter((c) => vis(c.biz)).filter((c) => now - Date.parse(c.at) < +q.range * DAY);
  const F = { all: () => true, action: (c) => c.action, booking: (c) => c.outcome === 'booking', refused: (c) => c.refused, error: (c) => c.outcome === 'error' };
  const list = base.filter(F[q.f] || F.all).filter((c) => !term || (bizName(s.businesses.find((b) => b.id === c.biz)) + ' ' + c.caller).toLowerCase().includes(term));
  const pg = Math.min(+q.p || 1, pages(list));
  const cols = { '--cols': '120px 1.5fr 1.2fr 70px 1.2fr 110px' };
  const cur = open && s.calls.find((c) => c.id === open);
  const cb = cur && s.businesses.find((b) => b.id === cur.biz);
  return (
    <div className="bo-page">
      <Head eyebrow={base.length + ' calls in the last ' + (q.range === '1' ? '24 hours' : q.range + ' days')} title="Calls" sub="Every call across all businesses. Open one for its timeline: transcript, tool calls and how long Klaro took to speak. Klaro keeps text transcripts only, never audio." />
      <div className="bo-toolbar">
        <Tabs label="Filter" value={q.f} onChange={(v) => setQ({ f: v, p: '1' })} tabs={[['all', 'All'], ['action', 'Needs action'], ['booking', 'Booking requests'], ['refused', 'Refused'], ['error', 'Errors']].map(([id, label]) => ({ id, label, count: base.filter(F[id]).length }))} />
        <div className="bo-filters">
          <Search value={q.q} onChange={(v) => setQ({ q: v, p: '1' })} placeholder="Business or caller" />
          <Select label="Date range" value={q.range} onChange={(v) => setQ({ range: v, p: '1' })} options={[['1', 'Last 24 hours'], ['7', 'Last 7 days']]} />
        </div>
      </div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Calls">
          <div className="bo-tr th" style={cols}><span>When</span><span>Business</span><span>Caller</span><span>Length</span><span>Outcome</span><span className="r">Action</span></div>
          {page(list, pg).map((c) => (
            <div key={c.id} className="bo-tr click" tabIndex={0} style={cols} onClick={() => setOpen(c.id)} onKeyDown={(e) => { if (e.key === 'Enter') setOpen(c.id); }}>
              <span className="mono">{fmtDate(c.at)} {fmtTime(c.at)}</span>
              <span><BizLink ctx={ctx} id={c.biz} /></span>
              <span className="mono muted">{c.caller}</span>
              <span className="mono">{c.secs ? Math.floor(c.secs / 60) + ':' + String(c.secs % 60).padStart(2, '0') : '–'}</span>
              <span><Pill tone={c.outcome === 'error' || c.refused ? 't-red' : c.outcome === 'booking' ? 't-violet' : 't-grey'}>{OUTCOME[c.outcome]}</Pill></span>
              <span className="r">{c.action ? <Pill tone="t-amber">Needs action</Pill> : <span className="muted">–</span>}</span>
            </div>
          ))}
          {!list.length && <Empty title="No calls match" />}
        </div>
        <Pager page={pg} pages={pages(list)} onPage={(n) => setQ({ p: String(n) })} />
      </div>
      <Drawer open={!!cur} onClose={() => setOpen(null)} title={cur ? 'Call to ' + bizName(cb) : ''} sub={cur ? fmtDate(cur.at) + ' ' + fmtTime(cur.at) + ' · ' + cur.caller : ''}>
        {cur && (cur.refused ? (
          <div className="a-card flat"><p className="a-p">Klaro didn’t answer: {bizName(cb)} had passed its allowance of {cb.controls.allowance} calls in 24 hours. The caller heard a short message to call back.</p>
            {ctx.can('allowance') && <div className="a-actions" style={{ marginTop: 12 }}><button className="ab ab-light" onClick={() => ctx.go('/ops-backoffice/businesses/' + cb.id + '?tab=controls')}>Change allowance</button></div>}</div>
        ) : (
          <>
            <div className="a-dr-status"><Pill tone={cur.outcome === 'error' ? 't-red' : 't-grey'}>{OUTCOME[cur.outcome]}</Pill><Pill tone={cur.firstWordsMs > 2000 ? 't-red' : 't-green'}>Klaro spoke after {(cur.firstWordsMs / 1000).toFixed(1)}s</Pill><Pill tone="t-grey">{Math.floor(cur.secs / 60)}m {cur.secs % 60}s</Pill></div>
            <ol className="bo-timeline">
              <li className="sys"><span className="mono">0.0s</span><p>Call answered on {cb.number.value || 'the Klaro number'}</p></li>
              {(cur.outcome === 'error' ? LINES.general.slice(0, 3).concat([['e', 'Tool lookup_fact failed: timeout after 8s. Klaro apologised and took a message.']]) : (LINES[cb.kind] || LINES.general)).map(([who, text], k) => (
                <li key={k} className={who}><span className="mono">{(cur.firstWordsMs / 1000 + k * 4.2).toFixed(1)}s</span><p>{who === 'k' ? <b>Klaro</b> : who === 'c' ? <b>Caller</b> : who === 't' ? <b>Tool</b> : <b>Error</b>}{text.replace('{b}', bizName(cb))}</p></li>
              ))}
            </ol>
            <p className="a-fine">Sample transcript. Whether owners can see this timeline too is still an open question for Kyel.</p>
          </>
        ))}
      </Drawer>
    </div>
  );
}

/* ---------------- 8. Bookings and follow-ups ---------------- */
export function Bookings({ ctx }) {
  const { s, now } = ctx;
  const [q, setQ] = useQuery({ t: 'check', show: 'open', q: '' });
  const vis = visible(ctx);
  const term = q.q.trim().toLowerCase();
  const T = { check: (f) => f.kind === 'check', email: (f) => f.kind === 'bounce' || f.kind === 'complaint', waiting: (f) => f.kind === 'waiting' };
  const base = s.followups.filter((f) => vis(f.biz)).filter((f) => q.show === 'all' || f.status === 'open');
  const list = base.filter(T[q.t] || T.check).filter((f) => !term || bizName(s.businesses.find((b) => b.id === f.biz)).toLowerCase().includes(term)).sort((a, b) => (a.at < b.at ? 1 : -1));
  return (
    <div className="bo-page">
      <Head eyebrow="Across every business" title="Bookings and follow-ups" sub="What owners see in their own workspace, for all businesses at once. Bookings are confirmed by a person, never by Klaro; the team doesn’t confirm for owners." />
      <div className="bo-toolbar">
        <Tabs label="List" value={q.t} onChange={(v) => setQ({ t: v })} tabs={[['check', 'Check first'], ['email', 'Email problems'], ['waiting', 'Waiting too long']].map(([id, label]) => ({ id, label, count: base.filter(T[id]).length }))} />
        <div className="bo-filters">
          <Search value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Business" />
          <Select label="Show" value={q.show} onChange={(v) => setQ({ show: v })} options={[['open', 'Not reviewed'], ['all', 'Include reviewed']]} />
        </div>
      </div>
      <p className="a-fine">{q.t === 'check' ? 'Confirmation texts and emails with an unclear outcome. These are never resent automatically; the owner is told to check with the caller.' : q.t === 'email' ? 'Bounces and complaints on follow-up emails sent to callers.' : 'Booking requests still in an owner’s Needs You after 24 hours (proposed).'}</p>
      <div className="bo-cards">
        {list.map((f) => (
          <article key={f.id} className={'a-card bo-fu' + (f.status !== 'open' ? ' done' : '')}>
            <div className="bo-fu-top"><BizLink ctx={ctx} id={f.biz} /><span className="mono muted">{fmtWhen(f.at, now)}</span></div>
            <p className="a-p">{f.detail}</p>
            <div className="a-actions">
              {f.status === 'open' ? <button className="ab ab-light sm" onClick={() => ctx.run({ type: 'followup-reviewed', followup: f.id })}>Mark reviewed</button> : <Pill tone="t-green">Reviewed</Pill>}
              <button className="ab ab-light sm" onClick={() => ctx.ask({ title: 'Add a note to ' + bizName(s.businesses.find((b) => b.id === f.biz)), fields: [{ id: 'text', label: 'Note', type: 'textarea', required: true }], confirm: 'Add note', action: { type: 'biz-note', biz: f.biz } })}>Add note</button>
            </div>
          </article>
        ))}
        {!list.length && <div className="a-card"><Empty title="Nothing to review" /></div>}
      </div>
    </div>
  );
}

/* ---------------- 9. Usage and spend ---------------- */
export function Usage({ ctx }) {
  const { s } = ctx;
  const [q, setQ] = useQuery({ sort: 'cost:desc', q: '' });
  const vis = visible(ctx);
  const tw = s.twilio;
  const term = q.q.trim().toLowerCase();
  const rows = s.usage.filter((u) => vis(u.biz)).map((u) => { const b = s.businesses.find((x) => x.id === u.biz); return { ...u, b, cost: u.twilio + u.model, calls: b.calls30 }; })
    .filter((u) => !term || bizName(u.b).toLowerCase().includes(term))
    .sort(sorter(q.sort, { cost: (u) => u.cost, minutes: (u) => u.minutes, calls: (u) => u.calls, per: (u) => u.cost / Math.max(1, u.calls) }));
  const tot = rows.reduce((a, u) => ({ minutes: a.minutes + u.minutes, model: a.model + u.model, texts: a.texts + u.texts, rental: a.rental + u.rental, twilio: a.twilio + u.twilio }), { minutes: 0, model: 0, texts: 0, rental: 0, twilio: 0 });
  const used = s.businesses.filter((b) => b.number.status === 'live' || b.number.status === 'buying').length;
  const cols = { '--cols': '1.6fr 80px 90px 90px 70px 90px 100px 100px' };
  return (
    <div className="bo-page">
      <Head eyebrow="This month" title="Usage and spend" sub="Twilio spend against the server’s limits, and what each business costs to run. This feeds pricing.">
        {ctx.can('export') && <button className="ab ab-light" onClick={() => downloadCsv('klaro-usage.csv', rows.map((u) => ({ business: bizName(u.b), calls: u.calls, minutes: u.minutes, ai_cost: u.model, texts: u.texts, number_rental: u.rental, twilio_cost: u.twilio, total_cost: u.cost.toFixed(2) })))}><Icon name="doc" size="sm" />Export CSV</button>}
      </Head>
      <div className="bo-limits">
        <div className="a-card"><span className="lab">Numbers in use</span><b>{used} <em>of {tw.maxNumbers}</em></b><span className="track"><span className="fill" style={{ width: (used / tw.maxNumbers) * 100 + '%' }} /></span><span className="a-fine mono">TWILIO_MAX_NUMBERS</span></div>
        <div className="a-card"><span className="lab">Twilio spend</span><b>{money(tw.spend)} <em>of {money(tw.budget)}</em></b><span className="track"><span className="fill" style={{ width: Math.min(100, (tw.spend / tw.budget) * 100) + '%' }} /></span><span className="a-fine mono">TWILIO_MONTHLY_BUDGET</span></div>
        <div className="a-card"><span className="lab">Highest number price</span><b>{money(tw.maxPrice)}<em> a month</em></b><span className="a-fine mono">TWILIO_MAX_NUMBER_MONTHLY_PRICE</span></div>
        <div className={'a-card' + (tw.balance < tw.alertAt ? ' bo-low' : '')}><span className="lab">Twilio balance</span><b>{money(tw.balance)}</b>{tw.balance < tw.alertAt ? <Pill tone="t-red">Below the {money(tw.alertAt)} alert</Pill> : <Pill tone="t-green">Healthy</Pill>}</div>
      </div>
      <p className="a-fine">Limits are server settings, shown read-only. Whether they become editable here is an open question for Kyel.</p>
      <div className="bo-filters"><Search value={q.q} onChange={(v) => setQ({ q: v })} placeholder="Business" /></div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Usage per business">
          <div className="bo-tr th" style={cols}><span className="th">Business</span><Th id="calls" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Calls</Th><Th id="minutes" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Minutes</Th><span className="th">AI</span><span className="th">Texts</span><span className="th">Number</span><Th id="cost" sort={q.sort} onSort={(v) => setQ({ sort: v })}>Total cost</Th><Th id="per" sort={q.sort} onSort={(v) => setQ({ sort: v })} className="r">Per call</Th></div>
          {rows.map((u) => (
            <div key={u.biz} className="bo-tr" style={cols}>
              <span><BizLink ctx={ctx} id={u.biz} /></span><span className="mono">{u.calls}</span><span className="mono">{u.minutes}</span><span className="mono">{money(u.model)}</span><span className="mono">{u.texts}</span><span className="mono">{money(u.rental)}</span><span className="mono strong">{money(u.cost)}</span><span className="r mono">{money(u.cost / Math.max(1, u.calls))}</span>
            </div>
          ))}
          <div className="bo-tr total" style={cols}><span className="strong">All businesses</span><span className="mono">{rows.reduce((a, u) => a + u.calls, 0)}</span><span className="mono">{tot.minutes}</span><span className="mono">{money(tot.model)}</span><span className="mono">{tot.texts}</span><span className="mono">{money(tot.rental)}</span><span className="mono strong">{money(tot.twilio + tot.model)}</span><span /></div>
        </div>
      </div>
    </div>
  );
}

/* ---------------- 10. Waitlist ---------------- */
const WST = ['New', 'Contacted', 'Invited', 'Signed up', 'Not a fit'];
export function Waitlist({ ctx }) {
  const { s, now } = ctx;
  const [q, setQ] = useQuery({ st: '', q: '', p: '1' });
  const term = q.q.trim().toLowerCase();
  const list = s.waitlist.filter((w) => !q.st || w.status === q.st).filter((w) => !term || (w.name + ' ' + w.business + ' ' + w.email).toLowerCase().includes(term));
  const pg = Math.min(+q.p || 1, pages(list));
  const cols = { '--cols': '90px 1.3fr 1.3fr 1.6fr 1.6fr 150px' };
  return (
    <div className="bo-page">
      <Head eyebrow={s.waitlist.length + ' people · newest first'} title="Pilot waitlist" sub="“Signed up” is set automatically when the same email creates a business. No email is sent when someone joins.">
        {ctx.can('export') && <button className="ab ab-light" onClick={() => downloadCsv('klaro-waitlist.csv', list.map((w) => ({ joined: w.at.slice(0, 10), name: w.name, business: w.business, email: w.email, phone: w.phone, wants: w.wants, updates: w.updates ? 'yes' : 'no', status: w.status })))}><Icon name="doc" size="sm" />Export CSV</button>}
      </Head>
      <div className="bo-toolbar">
        <Tabs label="Status" value={q.st} onChange={(v) => setQ({ st: v, p: '1' })} tabs={[{ id: '', label: 'All', count: s.waitlist.length }].concat(WST.map((x) => ({ id: x, label: x, count: s.waitlist.filter((w) => w.status === x).length })))} />
        <div className="bo-filters"><Search value={q.q} onChange={(v) => setQ({ q: v, p: '1' })} placeholder="Name, business or email" /></div>
      </div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Waitlist">
          <div className="bo-tr th" style={cols}><span>Joined</span><span>Name</span><span>Business</span><span>Email</span><span>Wants Klaro to handle</span><span className="r">Status</span></div>
          {page(list, pg).map((w) => (
            <div key={w.id} className="bo-tr" style={cols}>
              <span className="mono">{fmtDate(w.at)}</span><span className="strong">{w.name}</span><span>{w.business}</span><span className="muted clip">{w.email}</span><span className="muted clip">{w.wants}</span>
              <span className="r">{ctx.can('export') ? <Select label={'Status for ' + w.name} value={w.status} onChange={(v) => ctx.run({ type: 'wait-status', entry: w.id, status: v })} options={WST.map((x) => [x, x])} /> : <Pill tone="t-grey">{w.status}</Pill>}</span>
            </div>
          ))}
          {!list.length && <Empty title="No one matches" />}
        </div>
        <Pager page={pg} pages={pages(list)} onPage={(n) => setQ({ p: String(n) })} />
      </div>
      <p className="a-fine">Open question for Kyel: send invite emails from here, or not for now. {fmtWhen(s.waitlist[0].at, now)} was the latest join.</p>
    </div>
  );
}

/* ---------------- 11. Audit log ---------------- */
export function Audit({ ctx }) {
  const { s, now } = ctx;
  const [q, setQ] = useQuery({ who: '', q: '', range: '30', p: '1' });
  const term = q.q.trim().toLowerCase();
  const list = s.audit.filter((a) => !q.who || a.who === q.who).filter((a) => now - Date.parse(a.at) < +q.range * DAY)
    .filter((a) => !term || (a.action + ' ' + (a.biz ? bizName(s.businesses.find((b) => b.id === a.biz)) : '') + ' ' + a.reason).toLowerCase().includes(term));
  const pg = Math.min(+q.p || 1, pages(list));
  const people = Array.from(new Set(s.audit.map((a) => a.who)));
  const cols = { '--cols': '130px 100px 1.6fr 1.3fr 1.4fr 1.6fr' };
  return (
    <div className="bo-page">
      <Head eyebrow="Can’t be edited or deleted" title="Audit log" sub="Every change made from the back office, and every external side effect, with who did it, when, the values before and after, and the reason.">
        {ctx.can('settings') && <button className="ab ab-light" onClick={() => downloadCsv('klaro-audit.csv', list.map((a) => ({ when: a.at, who: a.who, action: a.action, business: a.biz ? bizName(s.businesses.find((b) => b.id === a.biz)) : '', before: a.before, after: a.after, reason: a.reason })))}><Icon name="doc" size="sm" />Export CSV</button>}
      </Head>
      <div className="bo-filters wide">
        <Search value={q.q} onChange={(v) => setQ({ q: v, p: '1' })} placeholder="Action, business or reason" />
        <Select label="Team member" value={q.who} onChange={(v) => setQ({ who: v, p: '1' })} options={[['', 'Everyone']].concat(people.map((p) => [p, p]))} />
        <Select label="Date range" value={q.range} onChange={(v) => setQ({ range: v, p: '1' })} options={[['1', 'Last 24 hours'], ['7', 'Last 7 days'], ['30', 'Last 30 days'], ['365', 'Last year']]} />
      </div>
      <div className="a-card bo-tablecard">
        <div className="bo-table" aria-label="Audit log">
          <div className="bo-tr th" style={cols}><span>When</span><span>Who</span><span>Action</span><span>Business</span><span>Before → after</span><span>Reason</span></div>
          {page(list, pg).map((a) => (
            <div key={a.id} className="bo-tr" style={cols}>
              <span className="mono">{fmtDate(a.at)} {fmtTime(a.at)}</span>
              <span className="strong">{a.who}</span>
              <span>{a.action}</span>
              <span>{a.biz ? <BizLink ctx={ctx} id={a.biz} /> : <span className="muted">–</span>}</span>
              <span className="muted clip">{a.before || a.after ? (a.before || '–') + ' → ' + (a.after || '–') : '–'}</span>
              <span className="muted clip" title={a.reason}>{a.reason || '–'}</span>
            </div>
          ))}
          {!list.length && <Empty title="Nothing logged in this range" />}
        </div>
        <Pager page={pg} pages={pages(list)} onPage={(n) => setQ({ p: String(n) })} />
      </div>
    </div>
  );
}

export { Bars };
