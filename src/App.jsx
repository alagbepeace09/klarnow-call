import { lazy, Suspense, useEffect, useReducer, useRef, useState } from 'react';
import Landing from './Landing.jsx';
import Flow from './Flow.jsx';
import Verify from './Verify.jsx';
import Workspace from './Workspace.jsx';
import Ops from './Ops.jsx';
const BackOffice = lazy(() => import('./backoffice/BackOffice.jsx'));
import { NotFound, LegalPage, Contact, ErrorBoundary } from './Pages.jsx';
import Klaro from './components/Klaro.jsx';
import { useTheme } from './components/Brand.jsx';
import { ReviewPanel, AnnotationDock } from './components/Review.jsx';
import { initialWorkspace, reducer, hhmm, wallClock, isoOf, withNow } from './workspace/model.js';

const store = {
  get(k, d) { try { const v = sessionStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } },
  set(k, v) { try { sessionStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
};
const local = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : v; } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* storage unavailable */ } }
};

function readRoute() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const p = new URLSearchParams(window.location.search);
  const key = path + window.location.search;
  if (path.startsWith('/start')) {
    const site = p.get('site') || '';
    const state = p.get('state') || '';
    return { view: 'flow', init: { url: site || (state && state !== 'restore' ? 'canalstreetkitchen.co.uk' : ''), manual: !site && !state, state }, key };
  }
  if (path === '/save') return { view: 'save', key };
  if (path === '/signin') return { view: 'signin', key, next: p.get('next') || '' };
  if (path === '/ops') return { view: 'ops', key };
  if (path === '/ops-backoffice' || path.startsWith('/ops-backoffice/')) { const seg = path.split('/').slice(2); return { view: 'bo', sub: seg[0] || '', id: seg[1] || '', nav: path + window.location.search + '|' + Date.now(), key: 'bo' }; }
  if (path === '/auth/continue') return { view: 'handoff', key, email: p.get('email') || '' };
  if (path === '/demo') return { view: 'app', ws: 'home', demo: true, enquiry: '', filter: 'all', teach: '', key: 'app' };
  if (path.startsWith('/app')) {
    const sub = path.split('/')[2] || '';
    const ws = { '': 'home', enquiries: 'enquiries', 'needs-you': 'needs', number: 'number', studio: 'studio', settings: 'settings', setup: 'setup', connections: 'connections' }[sub];
    if (!ws) return { view: 'notfound', key };
    return { view: 'app', ws, enquiry: p.get('e') || '', filter: p.get('f') || 'all', teach: p.get('teach') || '', step: p.get('step') || '', key: 'app' };
  }
  if (['/privacy', '/terms', '/cookies'].includes(path)) return { view: 'legal', doc: path.slice(1), key };
  if (path === '/contact') return { view: 'contact', key };
  if (path === '/' || path === '/index.html') return { view: 'landing', key: 'landing' };
  return { view: 'notfound', key };
}

const SCREEN = { home: '05', enquiries: '07', needs: '08', number: '06', studio: '09', settings: '05', setup: '04', connections: '06' };
const TITLES = { landing: 'Klaro Call: a receptionist for the calls you can\'t pick up', flow: 'Set up your receptionist · Klaro Call', save: 'Save your receptionist · Klaro Call', signin: 'Sign in · Klaro Call', ops: 'Phone numbers · Klaro Call team', handoff: 'Continue to Klaro Call' };

export default function App() {
  const [route, setRoute] = useState(readRoute);
  const [theme, toggleTheme] = useTheme();
  const [draft, setDraft] = useState(() => store.get('kc-draft', null));
  const [sample, dispatch] = useReducer(reducer, null, () => store.get('kc-ws2', null) || initialWorkspace(null));
  const [session, setSession] = useState(null); // signed-in user and their shared workspace (from the server)
  const [checked, setChecked] = useState(false);
  const [role, setRole] = useState(() => store.get('kc-role', 'owner'));
  const [ann, setAnn] = useState(() => local.get('kc-ann', '0') === '1');
  const [motion, setMotion] = useState(() => local.get('kc-motion', (typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) ? 'reduce' : 'full'));
  const [sim, setSim] = useState({ scan: 'success', call: 'answered', email: 'fail-once', save: 'ok', num: 'real' });
  const [flowScreen, setFlowScreen] = useState('02');
  const [review] = useState(() => {
    const m = (window.location.search.match(/[?&]review=([01])/) || [])[1];
    if (m) local.set('kc-review', m);
    return local.get('kc-review', '0') === '1';
  });
  const [demo, setDemo] = useState(() => store.get('kc-demo', false));
  useEffect(() => { if (route.demo && !demo) { setDemo(true); store.set('kc-demo', true); } }, [route.demo]);
  const leaveDemo = () => { setDemo(false); store.set('kc-demo', false); go('/', { fresh: true }); };
  useEffect(() => { if (TITLES[route.view]) document.title = TITLES[route.view]; }, [route.view, route.key]);
  // Coming from the client portal: signed-in people go straight in.
  useEffect(() => { if (route.view === 'handoff' && checked && session) go('/app', { fresh: true }); }, [route.view, checked, !!session]);
  const sessionRef = useRef(null);
  sessionRef.current = session;

  const go = (url, opts) => {
    if (url !== window.location.pathname + window.location.search) window.history.pushState({}, '', url);
    const r = readRoute();
    setRoute(opts && opts.fresh ? { ...r, key: r.key + '-' + Date.now() } : r);
    if (!(r.view === 'app' && (r.enquiry || route.view === 'app'))) window.scrollTo(0, 0);
  };

  const refresh = () => fetch('/api/me', { credentials: 'same-origin' })
    .then((r) => r.json())
    .then((j) => { setSession(j && j.signedIn ? j : null); })
    .catch(() => { /* offline or no API: keep the current view */ })
    .finally(() => setChecked(true));

  useEffect(() => {
    refresh();
    const onPop = () => setRoute(readRoute());
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);
  // Keep a shared workspace fresh so teammates see each other's changes.
  useEffect(() => {
    if (!session || route.view !== 'app') return undefined;
    const tick = () => { if (document.visibilityState === 'visible') fetch('/api/workspace', { credentials: 'same-origin' }).then((r) => (r.ok ? r.json() : null)).then((j) => { if (j && j.signedIn) setSession(j); }).catch(() => {}); };
    const t = setInterval(tick, 20000);
    window.addEventListener('focus', tick);
    return () => { clearInterval(t); window.removeEventListener('focus', tick); };
  }, [!!session, route.view]);
  useEffect(() => { store.set('kc-ws2', sample); }, [sample]);
  useEffect(() => { store.set('kc-role', role); }, [role]);
  useEffect(() => { local.set('kc-ann', ann ? '1' : '0'); }, [ann]);
  useEffect(() => { local.set('kc-motion', motion); document.documentElement.setAttribute('data-motion', motion); }, [motion]);
  useEffect(() => { if (session) setRole(session.me.role); }, [session && session.me.email, session && session.me.role]);

  const start = (url, manual) => go('/start' + (manual || !url ? '' : '?site=' + encodeURIComponent(url.trim())), { fresh: true });
  const home = () => go('/', { fresh: true });
  const onSave = (d) => { setDraft(d); store.set('kc-draft', d); go('/save'); };
  const onVerified = (r) => { if (r.opsOnly) { go('/ops-backoffice', { fresh: true }); return; } setSession({ signedIn: true, team: !!r.team, me: r.me, workspace: r.workspace, personal: r.personal, domain: r.domain }); setRole(r.me.role); go(route.next === 'ops' ? '/ops-backoffice' : r.created && r.me.role === 'owner' ? '/app/setup' : '/app', { fresh: true }); };
  const exampleCalls = (on) => applyLive({ type: on ? 'load-examples' : 'clear-examples' });
  const onPreviewDone = () => { setRole('owner'); go('/app'); };
  const signOut = () => fetch('/api/logout', { method: 'POST', credentials: 'same-origin' }).finally(() => { setSession(null); go('/', { fresh: true }); });

  // Writes: shared workspace goes through the server (owner-only is enforced there); the sample stays in this browser.
  const applyLive = async (action) => {
    let r;
    try {
      const wc = wallClock(sessionRef.current && sessionRef.current.workspace && sessionRef.current.workspace.tz);
      r = await fetch('/api/workspace', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify({ action: { ...action, now: hhmm(wc), nowIso: isoOf(wc) } }) });
    } catch (e) { throw new Error('Couldn’t reach the server. Nothing changed. Try again.'); }
    const j = await r.json().catch(() => ({}));
    if (r.status === 401) { setSession(null); throw new Error('Your session ended. Sign in again.'); }
    if (!r.ok) throw new Error(j.message || 'Couldn’t save. Nothing changed. Try again.');
    setSession(j);
    return j;
  };
  const applySample = (action) => new Promise((resolve, reject) => setTimeout(() => {
    if (sim.save === 'fail') { setSim({ ...sim, save: 'ok' }); reject(new Error('Couldn’t save. Nothing changed. Try again.')); return; }
    dispatch(action); resolve();
  }, 600));

  const reset = () => {
    if (session && session.me.role === 'owner') applyLive({ type: 'load-examples' }).catch(() => {});
    else dispatch({ type: 'reset' });
    if (!session) setRole('owner');
    setSim({ scan: 'success', call: 'answered', email: 'fail-once', save: 'ok', num: 'real' });
  };

  const screen = route.view === 'landing' ? '01' : route.view === 'flow' ? flowScreen : route.view === 'save' || route.view === 'signin' ? '04' : SCREEN[route.ws];
  const common = { theme, onToggleTheme: toggleTheme, motion, ann: review && ann };

  let page;
  if (route.view === 'flow') {
    page = <Flow key={route.key} init={route.init} draft={draft} onHome={home} onSave={onSave} sim={sim} review={review} onScreen={(s) => setFlowScreen(s)} {...common} />;
  } else if (route.view === 'save') {
    page = <Verify key={route.key} draft={draft} review={review} onSetup={home} onHome={home} onBack={() => go(draft ? '/start?state=restore' : '/start', { fresh: true })} onDone={onVerified} onPreviewDone={onPreviewDone} {...common} />;
  } else if (route.view === 'bo') {
    page = <Suspense fallback={<div className="kc adm adm-loading" aria-busy="true" role="status"><p>Opening the back office…</p></div>}><BackOffice sub={route.sub} id={route.id} nav={route.nav} go={go} onSignIn={() => go('/signin?next=ops')} onHome={home} theme={theme} onToggleTheme={toggleTheme} /></Suspense>;
  } else if (route.view === 'ops') {
    page = <Ops key={route.key} onHome={home} onSignIn={() => go('/signin?next=ops')} theme={theme} onToggleTheme={toggleTheme} />;
  } else if (route.view === 'signin' || route.view === 'handoff' || (route.view === 'app' && checked && !session && !review && !demo && !route.demo)) {
    page = route.view === 'handoff' && !checked ? <div className="kc adm adm-loading" aria-busy="true" role="status"><Klaro mood="working" size={84} decorative /><p>Opening Klaro Call…</p></div>
      : <Verify key={route.key} mode="signin" review={review} initialEmail={route.email} note={route.view === 'app' ? 'Sign in to open your workspace.' : route.view === 'handoff' ? 'Coming from your client portal? Use the same work email you use there.' : null} onSetup={home} onHome={home} onBack={home} onDone={onVerified} onPreviewDone={onPreviewDone} {...common} />;
  } else if (route.view === 'app') {
    if (!checked) page = <div className="kc adm adm-loading" aria-busy="true" role="status"><Klaro mood="working" size={84} decorative /><p>Opening your workspace…</p></div>;
    else if (session) {
      const effective = session.me.role === 'owner' ? role : 'member';
      page = <Workspace ws={withNow(session.workspace)} apply={applyLive} live review={review} onExamples={exampleCalls} me={session.me.email} realRole={session.me.role} domain={session.domain} personal={session.personal}
        isTeam={!!session.team} role={effective} setRole={setRole} view={route.ws} enquiryId={route.enquiry} filter={route.filter} teach={route.teach} step={route.step} go={go} sim={review ? sim : { ...sim, email: 'ok' }} onHome={home} onSetup={() => start('', true)} onSignOut={signOut} {...common} />;
    } else {
      page = <Workspace ws={sample} apply={applySample} live={false} review={review} me={role === 'member' ? 'tolu' : 'dami'} realRole={role}
        role={role} setRole={setRole} view={route.ws} enquiryId={route.enquiry} filter={route.filter} teach={route.teach} step={route.step} go={go} sim={sim} onHome={demo ? leaveDemo : home} onSetup={() => (demo ? leaveDemo() : go('/', { fresh: true }))} onSignOut={demo ? leaveDemo : home} {...common} />;
    }
  } else if (route.view === 'legal' || route.view === 'contact' || route.view === 'notfound') {
    const pp = { key: route.key, go, signedIn: !!session, theme, onToggleTheme: toggleTheme };
    page = route.view === 'legal' ? <LegalPage doc={route.doc} {...pp} /> : route.view === 'contact' ? <Contact {...pp} /> : <NotFound {...pp} />;
  } else {
    page = <Landing key={route.key} onStart={start} signedIn={!!session} onOpenApp={() => go('/app')} onSignIn={() => go('/signin')} {...common} />;
  }

  return (
    <>
      <a className="skip" href="#main-content" onClick={(e) => { e.preventDefault(); const m = document.querySelector('main'); if (m) { m.setAttribute('tabindex', '-1'); m.focus(); } }}>Skip to content</a>
      <ErrorBoundary resetKey={route.key} pageProps={{ go, signedIn: !!session, theme, onToggleTheme: toggleTheme }}>{page}</ErrorBoundary>
      <AnnotationDock key={screen} screen={screen} show={review && ann} onClose={() => setAnn(false)} />
      <ReviewPanel show={review} go={(u) => go(u, { fresh: true })} ann={ann} setAnn={setAnn} motion={motion} setMotion={setMotion} role={role} setRole={setRole} sim={sim} setSim={setSim} onReset={reset} />
    </>
  );
}
