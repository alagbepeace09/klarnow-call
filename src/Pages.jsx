import { Component, useEffect, useRef, useState } from 'react';
import { Brand, ThemeToggle } from './components/Brand.jsx';
import Klaro from './components/Klaro.jsx';

// Not-found, error, legal and contact pages. Plain pages in the Klaro Call style, light and dark.

const UPDATED = '29 November 2026';
const nav = (e, href, go) => { if (go && !e.metaKey && !e.ctrlKey) { e.preventDefault(); go(href); } };

const DEFAULT_TITLE = 'Klaro Call: a receptionist for the calls you can\'t pick up';

function Shell({ children, theme, onToggleTheme, go, signedIn, wide }) {
  useEffect(() => () => { document.title = DEFAULT_TITLE; }, []);
  return (
    <div className="kc pg">
      <header className="pg-bar">
        <Brand onClick={(e) => nav(e, '/', go)} />
        <div className="pg-bar-r">
          <a className="pg-link" href={signedIn ? '/app' : '/signin'} onClick={(e) => nav(e, signedIn ? '/app' : '/signin', go)}>{signedIn ? 'Open my workspace' : 'Sign in'}</a>
          {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} />}
        </div>
      </header>
      <main id="main" className={'pg-main' + (wide ? ' wide' : '')}>{children}</main>
      <footer className="pg-foot">
        <span>© 2026 Klaro Call</span>
        <nav aria-label="Legal and contact">
          {[['Privacy', '/privacy'], ['Terms', '/terms'], ['Cookies', '/cookies'], ['Contact', '/contact']].map(([l, h]) => <a key={h} href={h} onClick={(e) => nav(e, h, go)}>{l}</a>)}
        </nav>
      </footer>
    </div>
  );
}

/* ---------- 404 ---------- */
export function NotFound(props) {
  const path = typeof window !== 'undefined' ? window.location.pathname : '';
  useEffect(() => { document.title = 'Page not found · Klaro Call'; }, []);
  return (
    <Shell {...props}>
      <section className="pg-state">
        <Klaro mood="thinking" size={140} decorative />
        <p className="pg-code">404</p>
        <h1>This page doesn’t exist</h1>
        <p className="pg-lede">Nothing lives at <code>{path}</code>. The link may be old, or the address has a typo.</p>
        <div className="pg-actions">
          <a className="btn btn-primary" href="/" onClick={(e) => nav(e, '/', props.go)}>Go to the home page</a>
          <a className="btn btn-ghost" href={props.signedIn ? '/app' : '/signin'} onClick={(e) => nav(e, props.signedIn ? '/app' : '/signin', props.go)}>{props.signedIn ? 'Open my workspace' : 'Sign in to my workspace'}</a>
        </div>
      </section>
    </Shell>
  );
}

/* ---------- Error ---------- */
export function ErrorPage({ onRetry, ...props }) {
  useEffect(() => { document.title = 'Something went wrong · Klaro Call'; }, []);
  return (
    <Shell {...props}>
      <section className="pg-state" role="alert">
        <Klaro mood="attention" size={140} decorative />
        <p className="pg-code">Error</p>
        <h1>Something went wrong on our side</h1>
        <p className="pg-lede">This page stopped working. It isn’t anything you did. Anything already saved to your workspace is safe.</p>
        <div className="pg-actions">
          <button className="btn btn-primary" onClick={onRetry || (() => window.location.reload())}>Reload the page</button>
          <a className="btn btn-ghost" href="/">Go to the home page</a>
        </div>
        <p className="pg-fine">If it keeps happening, <a href="/contact">tell us what you were doing</a>.</p>
      </section>
    </Shell>
  );
}

/** Catches a crash anywhere below it and shows the error page instead of a blank screen. */
export class ErrorBoundary extends Component {
  constructor(p) { super(p); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(err, info) { console.error('[Klaro Call] page crashed', err, info && info.componentStack); }
  componentDidUpdate(prev) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.setState({ failed: false }); }
  render() {
    if (!this.state.failed) return this.props.children;
    return <ErrorPage {...this.props.pageProps} onRetry={() => window.location.reload()} />;
  }
}

/* ---------- Legal content ---------- */
const DRAFT = 'Draft for review. This page explains how Klaro Call works today, in plain words. It hasn’t been checked by a lawyer yet and may change before launch.';

export const PRIVACY_SUMMARY = [
  ['Your website', 'When you enter a website, we read its public pages once to draft your receptionist: business name, services, hours and contact details. We never log in or read private pages.'],
  ['Your sign-in', 'We use your name and email to create your workspace and send you a 6-digit sign-in code. The code is stored scrambled and expires after 10 minutes.'],
  ['Your workspace', 'Enquiries, notes, what you teach Klaro and your team list are stored so you and colleagues at your company can see them.'],
  ['Phone calls', 'Klaro doesn’t answer real calls yet, so no call recordings exist. This notice will say what is recorded and for how long before any number goes live.'],
  ['Your choices', 'You can ask to see, correct or delete your data at any time from the contact page.']
];

const LEGAL = {
  privacy: {
    title: 'Privacy notice',
    lede: 'What Klaro Call collects, why, who helps us run it, and how to have it deleted.',
    sections: [
      ['Who we are', ['Klaro Call is an AI receptionist made by Klarnow. If you have a question about your data, use the contact page and choose “Privacy or my data”.']],
      ['What we collect and why', [
        '**Website details.** When you enter your website, we read its public pages once to suggest your business name, services, opening hours and contact details. You check and edit these before saving.',
        '**Account details.** Your name, email address and the business details you confirmed. We use them to create your workspace and sign you in.',
        '**Sign-in codes.** A 6-digit code we email you. We keep only a scrambled (hashed) copy for 10 minutes, and limit how many tries are allowed.',
        '**Workspace content.** Enquiries, notes, updates and answers you teach Klaro, and the names, emails and roles of people in your workspace. People who sign in with an email at the same company domain join the same workspace.',
        '**Phone calls.** Klaro doesn’t answer real calls yet, so we hold no call recordings, transcripts or caller numbers. Before any number goes live, this notice will be updated to say what is recorded, why and for how long.',
        '**Contact messages.** If you use the contact page, we receive your name, email and message by email so we can reply.'
      ]],
      ['Who helps us run Klaro Call', [
        '**Vercel** hosts the website and app.',
        '**Upstash** stores workspaces, sessions and sign-in codes.',
        '**Resend** sends sign-in codes and contact messages by email.',
        '**Google Fonts** serves the typefaces, so your browser contacts Google when a page loads.',
        'We don’t sell your data or use it for advertising.'
      ]],
      ['How long we keep it', [
        'Sign-in codes: 10 minutes. Sign-in sessions: 30 days, or until you sign out.',
        'Workspace content: for as long as the workspace exists. Ask us and we delete it.',
        'Contact messages: as long as we need to answer you.'
      ]],
      ['Your rights', [
        'You can ask to see the data we hold about you, correct it, delete it, or object to how we use it. Use the contact page and we’ll reply within one month.',
        'If you’re in the UK and unhappy with our answer, you can complain to the Information Commissioner’s Office at ico.org.uk.'
      ]],
      ['Cookies', ['We use one essential cookie to keep you signed in, and no tracking or advertising cookies. See the cookie notice for details.']]
    ]
  },
  terms: {
    title: 'Terms of use',
    lede: 'The basic rules for using Klaro Call during the pilot.',
    sections: [
      ['What Klaro Call is', ['Klaro Call sets up an AI receptionist for your business from your website and the details you give it. It is in pilot: some features, including answering real phone calls, are still being built.']],
      ['Your account', [
        'Use your real name and an email address you control. Anyone who signs in with an email at your company domain joins your workspace, so keep your team list up to date in Settings.',
        'Only enter a website you’re allowed to use for your business.'
      ]],
      ['What Klaro says', [
        'Klaro only uses what is in your workspace. Check the details it drafted from your website, and keep them current, because callers will rely on them once you go live.',
        'Klaro can get things wrong. Anything important, like prices, bookings or medical, legal or financial matters, should be confirmed by your team.'
      ]],
      ['Phone numbers', ['During the pilot, the Klaro Call team provides and sets up your phone number. It stays connected to your workspace while you use Klaro Call.']],
      ['Payments', ['This preview doesn’t take payments. If that changes, we’ll tell you the price and ask for your agreement before anything is charged.']],
      ['Fair use', ['Don’t use Klaro Call to break the law, mislead callers, send spam, or try to access other people’s workspaces.']],
      ['Ending', ['You can stop using Klaro Call at any time and ask us to delete your workspace from the contact page. We may suspend a workspace that breaks these rules.']],
      ['Changes', ['We’ll update this page as Klaro Call develops, and tell signed-in users about important changes.']]
    ]
  },
  cookies: {
    title: 'Cookie notice',
    lede: 'Klaro Call uses one essential cookie and a few settings saved in your browser. No tracking, no advertising.',
    table: [
      ['kc_session', 'Cookie', 'Keeps you signed in to your workspace. Essential: sign-in doesn’t work without it.', '30 days, or until you sign out'],
      ['kc-theme', 'Browser storage', 'Remembers whether you chose light or dark mode.', 'Until you clear it'],
      ['Your draft', 'Browser storage (this tab)', 'Keeps the receptionist you’re setting up while you go back and forth, before you save it.', 'Until you close the tab'],
      ['kc-review', 'Browser storage', 'Only set if a reviewer turns on the review tools.', 'Until you clear it']
    ],
    sections: [
      ['Why there’s no cookie banner', ['Everything above is needed for the site to work or is a choice you made, so we don’t ask for consent. If we ever add analytics or other optional cookies, we’ll ask first.']],
      ['Turning them off', ['You can block or delete cookies in your browser settings. If you block kc_session, you won’t be able to sign in.']]
    ]
  }
};

const rich = (t) => t.split(/(\*\*[^*]+\*\*)/).map((p, i) => p.startsWith('**') ? <b key={i}>{p.slice(2, -2)}</b> : p);

export function LegalPage({ doc, ...props }) {
  const d = LEGAL[doc];
  useEffect(() => { document.title = d.title + ' · Klaro Call'; window.scrollTo(0, 0); }, [d]);
  return (
    <Shell {...props}>
      <article className="pg-doc">
        <p className="pg-eyebrow">/ Legal</p>
        <h1>{d.title}</h1>
        <p className="pg-lede">{d.lede}</p>
        <p className="pg-meta">Last updated {UPDATED}</p>
        <div className="pg-draft" role="note">{DRAFT}</div>
        {d.table && (
          <div className="pg-table-wrap">
            <table className="pg-table">
              <thead><tr><th>Name</th><th>Type</th><th>What it’s for</th><th>How long</th></tr></thead>
              <tbody>{d.table.map((r) => <tr key={r[0]}>{r.map((c, i) => <td key={i}>{i === 0 ? <code>{c}</code> : c}</td>)}</tr>)}</tbody>
            </table>
          </div>
        )}
        {d.sections.map(([h, ps]) => (
          <section key={h}>
            <h2>{h}</h2>
            {ps.length > 1 ? <ul>{ps.map((p) => <li key={p}>{rich(p)}</li>)}</ul> : ps.map((p) => <p key={p}>{rich(p)}</p>)}
          </section>
        ))}
        <p className="pg-fine">Questions? <a href="/contact" onClick={(e) => nav(e, '/contact', props.go)}>Contact us</a>.</p>
      </article>
    </Shell>
  );
}

/* ---------- Privacy drawer (used in setup) ---------- */
export function PrivacyDrawer({ open, onClose }) {
  const ref = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const prev = document.activeElement;
    if (ref.current) ref.current.focus();
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); if (prev && prev.focus) prev.focus(); };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="pg-drawer-wrap">
      <div className="pg-scrim" onClick={onClose} aria-hidden="true" />
      <aside className="pg-drawer" role="dialog" aria-modal="true" aria-labelledby="pd-title" tabIndex={-1} ref={ref}>
        <div className="pg-drawer-head">
          <h2 id="pd-title">Privacy notice</h2>
          <button className="pg-x" onClick={onClose} aria-label="Close privacy notice">×</button>
        </div>
        <p className="pg-lede">The short version. Draft for review, last updated {UPDATED}.</p>
        <dl className="pg-sum">{PRIVACY_SUMMARY.map(([k, v]) => <div key={k}><dt>{k}</dt><dd>{v}</dd></div>)}</dl>
        <div className="pg-actions">
          <a className="btn btn-ghost" href="/privacy" target="_blank" rel="noopener">Read the full notice</a>
          <button className="btn btn-primary" onClick={onClose}>Done</button>
        </div>
      </aside>
    </div>
  );
}

/* ---------- Contact ---------- */
const TOPICS = ['General question', 'Help with my account', 'Privacy or my data', 'Partnership or press'];

export function Contact(props) {
  const [f, setF] = useState({ name: '', email: '', business: '', topic: TOPICS[0], message: '', website: '' });
  const [errs, setErrs] = useState({});
  const [state, setState] = useState({ phase: 'idle', msg: '' });
  useEffect(() => { document.title = 'Contact · Klaro Call'; }, []);
  const set = (k) => (e) => { setF({ ...f, [k]: e.target.value }); if (errs[k]) setErrs({ ...errs, [k]: '' }); };
  const submit = async (e) => {
    e.preventDefault();
    const local = {};
    if (!f.name.trim()) local.name = 'Enter your name.';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(f.email.trim())) local.email = 'Enter an email address like you@yourbusiness.co.uk.';
    if (f.message.trim().length < 10) local.message = 'Write a little more so we can help (at least 10 characters).';
    if (Object.keys(local).length) { setErrs(local); const first = document.getElementById('ct-' + Object.keys(local)[0]); if (first) first.focus(); return; }
    setState({ phase: 'sending', msg: '' });
    try {
      const r = await fetch('/api/contact', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(f) });
      const j = await r.json().catch(() => ({}));
      if (r.ok) { setState({ phase: 'sent', msg: '' }); return; }
      if (j.fields) setErrs(j.fields);
      setState({ phase: 'error', msg: j.message || 'Your message didn’t send. Try again in a minute.' });
    } catch (err) {
      setState({ phase: 'error', msg: 'Couldn’t reach the server. Check your connection and try again.' });
    }
  };
  return (
    <Shell {...props}>
      <div className="pg-contact">
        <div>
          <p className="pg-eyebrow">/ Contact</p>
          <h1>Talk to the Klaro Call team</h1>
          <p className="pg-lede">Questions about the pilot, help with your workspace, or a request about your data. A person reads every message.</p>
          <ul className="pg-points">
            <li><b>Your account.</b> Signing in, your team, your phone number.</li>
            <li><b>Your data.</b> See, correct or delete what we hold.</li>
            <li><b>Anything else.</b> Feedback, partnerships, press.</li>
          </ul>
          <p className="pg-fine">We usually reply within one working day.</p>
        </div>
        {state.phase === 'sent' ? (
          <div className="pg-card pg-sent" role="status">
            <Klaro mood="success" size={96} decorative />
            <h2>Message sent</h2>
            <p>Thanks, {f.name.trim().split(' ')[0]}. We’ll reply to <b>{f.email.trim()}</b>.</p>
            <button className="btn btn-ghost" onClick={() => { setF({ ...f, message: '' }); setState({ phase: 'idle', msg: '' }); }}>Send another message</button>
          </div>
        ) : (
          <form className="pg-card pg-form" onSubmit={submit} noValidate>
            {state.phase === 'error' && <div className="kc-banner banner-err" role="alert"><div><b>{state.msg}</b></div></div>}
            <div className="pg-row">
              <Field id="name" label="Your name" err={errs.name}><input className={'kc-input' + (errs.name ? ' bad' : '')} id="ct-name" autoComplete="name" value={f.name} onChange={set('name')} aria-invalid={!!errs.name} aria-describedby={errs.name ? 'ct-name-err' : undefined} /></Field>
              <Field id="email" label="Email" err={errs.email}><input className={'kc-input' + (errs.email ? ' bad' : '')} id="ct-email" type="email" autoComplete="email" value={f.email} onChange={set('email')} aria-invalid={!!errs.email} aria-describedby={errs.email ? 'ct-email-err' : undefined} /></Field>
            </div>
            <div className="pg-row">
              <Field id="business" label="Business (optional)"><input className="kc-input" id="ct-business" autoComplete="organization" value={f.business} onChange={set('business')} /></Field>
              <Field id="topic" label="What’s it about?"><select className="kc-select" id="ct-topic" value={f.topic} onChange={set('topic')}>{TOPICS.map((t) => <option key={t}>{t}</option>)}</select></Field>
            </div>
            <Field id="message" label="Message" err={errs.message}><textarea className={'kc-textarea' + (errs.message ? ' bad' : '')} id="ct-message" rows={6} value={f.message} onChange={set('message')} aria-invalid={!!errs.message} aria-describedby={errs.message ? 'ct-message-err' : undefined} /></Field>
            <input className="pg-hp" tabIndex={-1} autoComplete="off" aria-hidden="true" name="website" value={f.website} onChange={set('website')} />
            <button className="btn btn-primary btn-block" type="submit" disabled={state.phase === 'sending'}>{state.phase === 'sending' ? 'Sending…' : 'Send message'}</button>
            <p className="pg-fine">We use your details only to reply. See the <a href="/privacy" onClick={(e) => nav(e, '/privacy', props.go)}>privacy notice</a>.</p>
          </form>
        )}
      </div>
    </Shell>
  );
}

function Field({ id, label, err, children }) {
  return (
    <div className="kc-field">
      <label className="kc-label" htmlFor={'ct-' + id}>{label}</label>
      {children}
      {err && <span className="pg-err" id={'ct-' + id + '-err'}>{err}</span>}
    </div>
  );
}
