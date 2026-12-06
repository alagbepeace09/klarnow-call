import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './icons.jsx';
import { BrandMark, ThemeToggle } from '../components/Brand.jsx';
import { ROLES, can, bizName, KINDS } from './data.js';
import { loadState, saveState, apply } from './store.js';
import { Confirm } from './ui.jsx';
import Overview from './Overview.jsx';
import SignIn from './SignIn.jsx';
import Business, { Team } from './Business.jsx';
import { Issues, Businesses, Numbers, Payments, Calls, Bookings, Usage, Waitlist, Audit } from './Lists.jsx';
import '../styles/backoffice.css';

const PAGES = {
  '': ['Overview', 'overview'], issues: ['Issues', 'issues'], businesses: ['Businesses', 'businesses'], numbers: ['Phone numbers', 'numbers'], payments: ['Payments', 'payments'],
  calls: ['Calls', 'calls'], bookings: ['Bookings and follow-ups', 'bookings'], usage: ['Usage and spend', 'usage'], waitlist: ['Waitlist', 'waitlist'], audit: ['Audit log', 'audit'], team: ['Team and settings', 'team']
};
const GROUPS = [['Today', ['', 'issues']], ['Businesses', ['businesses', 'numbers', 'payments']], ['Activity', ['calls', 'bookings', 'usage', 'waitlist']], ['Control', ['audit', 'team']]];
const local = { get: (k, d) => { try { const v = window.localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

export default function BackOffice({ sub, id, nav, go, theme, onToggleTheme }) {
  const [access, setAccess] = useState({ mode: 'checking' });
  useEffect(() => {
    try { window.sessionStorage.removeItem('kc-bo-preview'); } catch (e) { /* ignore */ }
    fetch('/api/team', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null))
      .then((j) => setAccess(j && j.signedIn ? { mode: 'team', email: j.email } : { mode: 'out' }))
      .catch(() => setAccess({ mode: 'out' }));
  }, []);
  if (access.mode !== 'team') return <SignIn checking={access.mode === 'checking'} onIn={(email) => setAccess({ mode: 'team', email })} theme={theme} onToggleTheme={onToggleTheme} />;
  const signOut = () => fetch('/api/team', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ action: 'logout' }) })
    .catch(() => {}).finally(() => { setAccess({ mode: 'out' }); go('/ops-backoffice'); });
  return <Shell access={access} sub={sub} id={id} nav={nav} go={go} theme={theme} onToggleTheme={onToggleTheme} onSignOut={signOut} />;
}

function Shell({ access, sub, id, nav, go, theme, onToggleTheme, onSignOut }) {
  const [s, setS] = useState(loadState);
  const [showTest, setShowTest] = useState(() => local.get('kc-bo-test', '0') === '1');
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [find, setFind] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const findRef = useRef(null);
  const now = useMemo(() => Date.now(), [s]);
  useEffect(() => { saveState(s); }, [s]);
  useEffect(() => { local.set('kc-bo-test', showTest ? '1' : '0'); }, [showTest]);
  useEffect(() => { document.title = (PAGES[sub] ? PAGES[sub][0] : 'Business') + ' · Klaro back office'; }, [sub, id]);
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); return () => m.remove(); }, []);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); findRef.current && findRef.current.focus(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), toast.err ? 7000 : 4200); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { setNavOpen(false); }, [sub, id]);

  const me = s.staff.find((p) => p.email === access.email) || { email: access.email, name: access.email.split('@')[0].split(/[._-]/)[0].replace(/^./, (c) => c.toUpperCase()), role: 'admin', added: new Date().toISOString(), lastIn: new Date().toISOString() };
  const run = (action) => new Promise((resolve, reject) => {
    setTimeout(() => {
      try { const r = apply(s, me, action); setS(r.state); setToast({ text: r.message }); resolve(r); } catch (e) { setToast({ text: e.message, err: true }); reject(e); }
    }, 250);
  });
  const ask = (opts) => setDialog(opts);
  const ctx = { s, me, now, go, run, ask, showTest, can: (w) => can(me.role, w) };

  const vis = (bid) => { if (!bid) return true; const b = s.businesses.find((x) => x.id === bid); return b && (showTest || !b.test); };
  const counts = {
    issues: s.issues.filter((i) => i.status !== 'handled' && vis(i.biz)).length,
    numbers: s.businesses.filter((b) => vis(b.id) && (b.number.status === 'waiting' || b.number.status === 'stuck')).length,
    payments: s.payments.filter((p) => p.review === 'needed' && vis(p.biz)).length,
    bookings: s.followups.filter((f) => f.status === 'open' && vis(f.biz)).length
  };
  const hits = find.trim().length > 1 ? s.businesses.filter((b) => [b.name, b.nameGuess, b.owner.email, b.owner.name, b.site, b.number.value, b.number.existing].join(' ').toLowerCase().replace(/\s/g, '').includes(find.trim().toLowerCase().replace(/\s/g, ''))).slice(0, 6) : [];

  let page;
  if (sub === 'businesses' && id) page = <Business ctx={ctx} id={id} />;
  else if (sub === '') page = <Overview ctx={ctx} />;
  else if (sub === 'issues') page = <Issues ctx={ctx} />;
  else if (sub === 'businesses') page = <Businesses ctx={ctx} />;
  else if (sub === 'numbers') page = <Numbers ctx={ctx} />;
  else if (sub === 'payments') page = <Payments ctx={ctx} />;
  else if (sub === 'calls') page = <Calls ctx={ctx} />;
  else if (sub === 'bookings') page = <Bookings ctx={ctx} />;
  else if (sub === 'usage') page = <Usage ctx={ctx} />;
  else if (sub === 'waitlist') page = <Waitlist ctx={ctx} />;
  else if (sub === 'audit') page = <Audit ctx={ctx} />;
  else if (sub === 'team') page = <Team ctx={ctx} />;
  else page = <div className="bo-page"><div className="a-card"><h1>Page not found</h1><button className="a-link" onClick={() => go('/ops-backoffice')}>Back to Overview</button></div></div>;

  const crumb = id ? bizName(s.businesses.find((b) => b.id === id)) : PAGES[sub] ? PAGES[sub][0] : '';

  return (
    <div className="kc adm bo">
      <div className="adm-glow" aria-hidden="true" />
      <div className="adm-shell">
        <aside className={'adm-side bo-side' + (navOpen ? ' open' : '')} aria-label="Back office">
          <div className="adm-side-top">
            <a className="adm-brand" href="/ops-backoffice" onClick={(e) => { e.preventDefault(); go('/ops-backoffice'); }}><BrandMark /><span>klaro<em>call</em></span></a>
            <span className="bo-tag">Back office</span>
            <button className="a-circle sm bo-menu" aria-expanded={navOpen} aria-label={navOpen ? 'Close menu' : 'Open menu'} onClick={() => setNavOpen(!navOpen)}><Icon name={navOpen ? 'close' : 'dots'} size="sm" /></button>
          </div>
          <div className="bo-find">
            <label className="adm-search">
              <Icon name="search" size="sm" />
              <input ref={findRef} type="search" value={find} onChange={(e) => setFind(e.target.value)} placeholder="Find a business" aria-label="Find a business by name, email, website or phone"
                onKeyDown={(e) => { if (e.key === 'Enter' && find.trim()) { go('/ops-backoffice/businesses?q=' + encodeURIComponent(find.trim())); setFind(''); } if (e.key === 'Escape') setFind(''); }} />
              <kbd>⌘K</kbd>
            </label>
            {hits.length > 0 && (
              <div className="bo-hits" role="listbox" aria-label="Matching businesses">
                {hits.map((b) => <button key={b.id} role="option" aria-selected="false" onClick={() => { go('/ops-backoffice/businesses/' + b.id); setFind(''); }}><b>{bizName(b)}</b><span>{b.owner.email} · {KINDS[b.kind]} · {b.city}</span></button>)}
              </div>
            )}
          </div>
          <nav className="adm-nav bo-nav">
            {GROUPS.map(([g, items]) => (
              <div key={g} className="bo-navg">
                <span className="bo-navh">{g}</span>
                {items.map((k) => (
                  <button key={k} className={'adm-nav-i' + (sub === k ? ' on' : '')} aria-current={sub === k ? 'page' : undefined} onClick={() => go('/ops-backoffice' + (k ? '/' + k : ''))}>
                    <Icon name={PAGES[k][1]} size="sm" /><span>{PAGES[k][0]}</span>{counts[k] > 0 && <em>{counts[k]}</em>}
                  </button>
                ))}
              </div>
            ))}
          </nav>
          <div className="adm-side-foot">
            <div className="bo-me">
              <span className="a-av sm">{me.name.slice(0, 2).toUpperCase()}</span>
              <div><b>{me.name}</b><span>{ROLES[me.role]} · Klaro team</span></div>
            </div>
            <div className="bo-foot-links"><button className="a-link" onClick={onSignOut}>Sign out</button></div>
          </div>
        </aside>

        <main className="adm-main" id="main-content">
          <div className="adm-bar">
            <div className="adm-bar-l"><span className="adm-crumb">{crumb}</span></div>
            <div className="adm-bar-r">
              <label className="bo-testsw"><span>Test businesses</span><button type="button" role="switch" aria-checked={showTest} aria-label="Show test businesses" className={'bo-switch' + (showTest ? ' on' : '')} onClick={() => setShowTest(!showTest)}><i /></button></label>
              {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} className="a-theme" />}
            </div>
          </div>
          <div className="adm-content" key={nav}>{page}</div>
        </main>
      </div>

      {toast && <div className={'bo-toast' + (toast.err ? ' err' : '')} role={toast.err ? 'alert' : 'status'}><Icon name={toast.err ? 'alert' : 'check'} size="sm" /><span>{toast.text}</span><button className="a-circle sm" aria-label="Dismiss" onClick={() => setToast(null)}><Icon name="close" size="sm" /></button></div>}

      <Confirm open={!!dialog} {...(dialog || {})} reason={dialog && dialog.reason} onClose={() => setDialog(null)}
        onConfirm={async (vals) => {
          const o = dialog;
          const err = o.check ? o.check(vals) : '';
          if (err) throw new Error(err);
          const v = o.map ? o.map(vals) : vals;
          await run({ ...o.action, ...v });
          setDialog(null);
          if (o.then) o.then();
        }} />
    </div>
  );
}
