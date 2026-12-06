import { useEffect, useMemo, useRef, useState } from 'react';
import Icon from './icons.jsx';
import { BrandMark, ThemeToggle } from '../components/Brand.jsx';
import { ROLES, can, bizName, KINDS } from './data.js';
import { loadState, saveState, resetState, apply } from './store.js';
import { Confirm } from './ui.jsx';
import Overview from './Overview.jsx';
import Business, { Team } from './Business.jsx';
import { Issues, Businesses, Numbers, Payments, Calls, Bookings, Usage, Waitlist, Audit } from './Lists.jsx';
import '../styles/backoffice.css';

const PAGES = {
  '': ['Overview', 'overview'], issues: ['Issues', 'issues'], businesses: ['Businesses', 'businesses'], numbers: ['Phone numbers', 'numbers'], payments: ['Payments', 'payments'],
  calls: ['Calls', 'calls'], bookings: ['Bookings and follow-ups', 'bookings'], usage: ['Usage and spend', 'usage'], waitlist: ['Waitlist', 'waitlist'], audit: ['Audit log', 'audit'], team: ['Team and settings', 'team']
};
const GROUPS = [['Today', ['', 'issues']], ['Businesses', ['businesses', 'numbers', 'payments']], ['Activity', ['calls', 'bookings', 'usage', 'waitlist']], ['Control', ['audit', 'team']]];
const local = { get: (k, d) => { try { const v = window.localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } }, set: (k, v) => { try { window.localStorage.setItem(k, v); } catch (e) { /* ignore */ } } };

export default function BackOffice({ sub, id, nav, go, theme, onToggleTheme, onHome, onSignIn }) {
  const [access, setAccess] = useState(() => (sessionStorageGet('kc-bo-preview') === '1' ? { mode: 'preview' } : { mode: 'checking' }));
  useEffect(() => {
    fetch('/api/team', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((j) => {
      if (j && j.team) setAccess({ mode: 'team', email: j.email });
      else setAccess((a) => (a.mode === 'preview' ? a : { mode: 'gate', signedIn: !!(j && j.signedIn), email: j && j.email }));
    }).catch(() => setAccess((a) => (a.mode === 'preview' ? a : { mode: 'gate' })));
  }, []);
  if (access.mode !== 'team' && access.mode !== 'preview') return <Gate access={access} onSignIn={onSignIn} onHome={onHome} theme={theme} onToggleTheme={onToggleTheme} onPreview={() => { sessionStorageSet('kc-bo-preview', '1'); setAccess({ mode: 'preview' }); }} />;
  return <Shell access={access} sub={sub} id={id} nav={nav} go={go} theme={theme} onToggleTheme={onToggleTheme} onHome={onHome} />;
}

function Shell({ access, sub, id, nav, go, theme, onToggleTheme, onHome }) {
  const [s, setS] = useState(loadState);
  const [meEmail, setMeEmail] = useState(() => (access.mode === 'team' ? access.email : local.get('kc-bo-me', 'peace@klaro.call')));
  const [showTest, setShowTest] = useState(() => local.get('kc-bo-test', '0') === '1');
  const [toast, setToast] = useState(null);
  const [dialog, setDialog] = useState(null);
  const [find, setFind] = useState('');
  const [navOpen, setNavOpen] = useState(false);
  const findRef = useRef(null);
  const now = useMemo(() => Date.now(), [s]);
  useEffect(() => { saveState(s); }, [s]);
  useEffect(() => { local.set('kc-bo-me', meEmail); }, [meEmail]);
  useEffect(() => { local.set('kc-bo-test', showTest ? '1' : '0'); }, [showTest]);
  useEffect(() => { document.title = (PAGES[sub] ? PAGES[sub][0] : 'Business') + ' · Klaro back office'; }, [sub, id]);
  useEffect(() => { const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); return () => m.remove(); }, []);
  useEffect(() => {
    const k = (e) => { if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); findRef.current && findRef.current.focus(); } };
    window.addEventListener('keydown', k); return () => window.removeEventListener('keydown', k);
  }, []);
  useEffect(() => { if (!toast) return undefined; const t = setTimeout(() => setToast(null), toast.err ? 7000 : 4200); return () => clearTimeout(t); }, [toast]);
  useEffect(() => { setNavOpen(false); }, [sub, id]);

  const teamMe = access.mode === 'team' ? (s.staff.find((p) => p.email === access.email) || { email: access.email, name: access.email.split('@')[0].replace(/^./, (c) => c.toUpperCase()), role: 'admin', added: new Date().toISOString(), lastIn: new Date().toISOString() }) : null;
  const staff = teamMe && !s.staff.some((p) => p.email === teamMe.email) ? [teamMe].concat(s.staff) : s.staff;
  const me = staff.find((p) => p.email === meEmail) || teamMe || s.staff[0];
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
              <div><b>{me.name}</b><span>{ROLES[me.role]} · {access.mode === 'team' ? 'signed in' : 'preview'}</span></div>
            </div>
            <label className="bo-preview-as">
              <span>Preview as</span>
              <span className="a-select pill sm"><select value={me.email} onChange={(e) => setMeEmail(e.target.value)} aria-label="Preview the back office as a team member">{staff.map((p) => <option key={p.email} value={p.email}>{p.name} ({ROLES[p.role]})</option>)}</select><Icon name="chev" size="sm" /></span>
            </label>
            <div className="bo-foot-links">
              <button className="a-link" onClick={onHome}>Klaro Call site</button>
              {access.mode === 'team' ? <button className="a-link" onClick={() => fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).finally(onHome)}>Sign out</button> : <button className="a-link" onClick={() => { sessionStorageSet('kc-bo-preview', ''); window.location.reload(); }}>Leave preview</button>}
            </div>
          </div>
        </aside>

        <main className="adm-main" id="main-content">
          <div className="adm-bar">
            <div className="adm-bar-l"><span className="adm-crumb">{crumb}</span><span className="ap t-amber bo-sample" title="Design preview: every business, person and number here is invented."><i />Sample data</span></div>
            <div className="adm-bar-r">
              <label className="bo-testsw"><span>Test businesses</span><button type="button" role="switch" aria-checked={showTest} aria-label="Show test businesses" className={'bo-switch' + (showTest ? ' on' : '')} onClick={() => setShowTest(!showTest)}><i /></button></label>
              {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} className="a-theme" />}
            </div>
          </div>
          <div className="adm-content" key={nav}>{page}</div>
          <footer className="bo-foot">
            <p>Design preview with sample data. Changes stay in this browser and every one is written to the audit log, as the real back office will do on the server.</p>
            <button className="a-link" onClick={() => { setS(resetState()); setToast({ text: 'Sample data reset.' }); }}>Reset sample data</button>
          </footer>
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

function sessionStorageGet(k) { try { return window.sessionStorage.getItem(k); } catch (e) { return null; } }
function sessionStorageSet(k, v) { try { if (v) window.sessionStorage.setItem(k, v); else window.sessionStorage.removeItem(k); } catch (e) { /* ignore */ } }

/* Shown to anyone who isn't signed in with a Klaro team email. */
function Gate({ access, onSignIn, onHome, onPreview, theme, onToggleTheme }) {
  useEffect(() => { document.title = 'Klaro team only · Klaro Call'; }, []);
  return (
    <div className="kc adm bo bo-gate">
      <div className="adm-glow" aria-hidden="true" />
      <main id="main-content" className="bo-gate-in">
        <div className="bo-gate-top">
          <a className="adm-brand" href="/" onClick={(e) => { e.preventDefault(); onHome(); }}><BrandMark /><span>klaro<em>call</em></span></a>
          {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} className="a-theme" />}
        </div>
        {access.mode === 'checking' ? <p className="a-empty" role="status">Checking your sign-in…</p> : (
          <div className="a-card bo-gate-card">
            <span className="bo-ic big"><Icon name="lock" size="lg" /></span>
            <p className="a-eyebrow">Klaro back office</p>
            <h1>For the Klaro Call team only</h1>
            <p className="a-p">{access.signedIn
              ? <>You’re signed in as <b>{access.email}</b>, which isn’t on the team list. Sign in with your Klaro team email instead.</>
              : <>Sign in with your Klaro team email. You’ll come straight back here.</>}</p>
            <div className="a-actions">
              <button className="ab ab-dark" onClick={onSignIn}>Sign in with team email<Icon name="arrow" size="sm" /></button>
              <button className="ab ab-light" onClick={onPreview}><Icon name="eye" size="sm" />Look around with sample data</button>
            </div>
            <p className="a-fine">Team emails are set in Vercel (OPS_EMAILS). The sample preview uses invented businesses and changes nothing real.</p>
          </div>
        )}
      </main>
    </div>
  );
}
