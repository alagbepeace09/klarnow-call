import { useEffect, useRef, useState } from 'react';
import Icon from './icons.jsx';
import { BrandMark, ThemeToggle } from '../components/Brand.jsx';

const post = (body) => fetch('/api/team', { method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'same-origin', body: JSON.stringify(body) })
  .then((r) => r.json().catch(() => ({})).then((j) => ({ ...j, ok: r.ok && j.ok, status: r.status })))
  .catch(() => ({ ok: false, message: 'Can’t reach the server. Check your connection and try again.' }));

/* Back office sign-in: its own screen, its own code, its own session. Nothing here is shared with business sign-in. */
export default function SignIn({ checking, onIn, theme, onToggleTheme }) {
  const [step, setStep] = useState('email'); // email | code
  const [email, setEmail] = useState('');
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [digits, setDigits] = useState(['', '', '', '', '', '']);
  const [wait, setWait] = useState(0);
  const [dev, setDev] = useState('');
  const boxes = useRef([]);
  const emailRef = useRef(null);

  useEffect(() => { document.title = 'Sign in · Klaro back office'; const m = document.createElement('meta'); m.name = 'robots'; m.content = 'noindex'; document.head.appendChild(m); return () => m.remove(); }, []);
  useEffect(() => { if (wait <= 0) return undefined; const t = setTimeout(() => setWait(wait - 1), 1000); return () => clearTimeout(t); }, [wait]);
  useEffect(() => { if (step === 'code' && boxes.current[0]) boxes.current[0].focus(); if (step === 'email' && emailRef.current && !checking) emailRef.current.focus(); }, [step, checking]);

  const send = async (e) => {
    if (e) e.preventDefault();
    const v = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) { setErr('Enter a valid email address.'); return; }
    setBusy(true); setErr('');
    const r = await post({ action: 'start', email: v });
    setBusy(false);
    if (!r.ok) { setErr(r.message || 'Couldn’t send a code. Try again.'); if (r.retryIn) setWait(r.retryIn); return; }
    setDev(r.devCode || '');
    setDigits(['', '', '', '', '', '']);
    setWait(r.retryIn || 30);
    setStep('code');
  };

  const verify = async (code) => {
    if (code.length !== 6) { setErr('Enter all 6 digits.'); return; }
    setBusy(true); setErr('');
    const r = await post({ action: 'verify', email: email.trim(), code });
    if (r.ok) { onIn(r.email); return; }
    setBusy(false);
    setErr(r.message || 'That code didn’t work.');
    if (r.error === 'expired' || r.error === 'locked') setDigits(['', '', '', '', '', '']);
    setTimeout(() => { const i = boxes.current.findIndex((b) => b && !b.value); (boxes.current[i < 0 ? 5 : i] || boxes.current[0]).focus(); }, 0);
  };

  const setAt = (i, val) => {
    const clean = val.replace(/\D/g, '');
    if (clean.length > 1) { // paste or autofill
      const next = clean.slice(0, 6).split('').concat(['', '', '', '', '', '']).slice(0, 6);
      setDigits(next);
      const filled = next.filter(Boolean).length;
      if (filled === 6) verify(next.join('')); else boxes.current[filled] && boxes.current[filled].focus();
      return;
    }
    const next = digits.slice(); next[i] = clean; setDigits(next); setErr('');
    if (clean && i < 5) boxes.current[i + 1].focus();
    if (clean && next.every(Boolean)) verify(next.join(''));
  };
  const onKey = (i, e) => {
    if (e.key === 'Backspace' && !digits[i] && i > 0) { boxes.current[i - 1].focus(); }
    if (e.key === 'ArrowLeft' && i > 0) boxes.current[i - 1].focus();
    if (e.key === 'ArrowRight' && i < 5) boxes.current[i + 1].focus();
  };

  return (
    <div className="kc adm bo bos">
      <div className="adm-glow" aria-hidden="true" />
      <main id="main-content" className="bos-in">
        <div className="bos-top">
          <span className="adm-brand"><BrandMark /><span>klaro<em>call</em></span><span className="bo-tag">Back office</span></span>
          {onToggleTheme && <ThemeToggle theme={theme} onToggle={onToggleTheme} className="a-theme" />}
        </div>

        <div className="a-card bos-card">
          {checking ? <p className="a-p" role="status">Checking access…</p> : step === 'email' ? (
            <form onSubmit={send} noValidate>
              <span className="bo-ic big"><Icon name="lock" size="lg" /></span>
              <p className="a-eyebrow">Klaro team only</p>
              <h1>Sign in to the back office</h1>
              <p className="a-p">Use your Klaro team email. Business accounts can’t sign in here.</p>
              <div className="a-field">
                <label htmlFor="bos-email">Team email</label>
                <input id="bos-email" ref={emailRef} type="email" inputMode="email" autoComplete="username" value={email} onChange={(e) => { setEmail(e.target.value); setErr(''); }}
                  placeholder="you@klarnow.co.uk" aria-invalid={!!err} aria-describedby={err ? 'bos-err' : undefined} disabled={busy} />
              </div>
              {err && <p className="a-err" id="bos-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
              <div className="a-actions"><button className="ab ab-dark" type="submit" disabled={busy}>{busy ? 'Sending code…' : 'Send code'}<Icon name="arrow" size="sm" /></button></div>
            </form>
          ) : (
            <form onSubmit={(e) => { e.preventDefault(); verify(digits.join('')); }} noValidate>
              <span className="bo-ic big"><Icon name="mail" size="lg" /></span>
              <p className="a-eyebrow">Check your email</p>
              <h1>Enter your code</h1>
              <p className="a-p">We sent a 6-digit code to <b>{email.trim()}</b>. It works for 10 minutes.</p>
              <fieldset className="bos-code" disabled={busy}>
                <legend className="sr-only">6-digit code</legend>
                {digits.map((d, i) => (
                  <input key={i} ref={(el) => { boxes.current[i] = el; }} value={d} inputMode="numeric" autoComplete={i === 0 ? 'one-time-code' : 'off'} maxLength={i === 0 ? 6 : 1}
                    aria-label={'Digit ' + (i + 1)} aria-invalid={!!err}
                    onChange={(e) => setAt(i, e.target.value)} onKeyDown={(e) => onKey(i, e)} onFocus={(e) => e.target.select()} />
                ))}
              </fieldset>
              {dev && <p className="a-fine mono">Local only · code {dev}</p>}
              {err && <p className="a-err" role="alert"><Icon name="alert" size="sm" />{err}</p>}
              <div className="a-actions"><button className="ab ab-dark" type="submit" disabled={busy}>{busy ? 'Checking…' : 'Sign in'}<Icon name="arrow" size="sm" /></button></div>
              <div className="bos-links">
                <button type="button" className="a-link" disabled={wait > 0 || busy} onClick={() => send()}>{wait > 0 ? 'Send a new code in ' + wait + 's' : 'Send a new code'}</button>
                <button type="button" className="a-link" disabled={busy} onClick={() => { setStep('email'); setErr(''); setDev(''); }}>Use another email</button>
              </div>
            </form>
          )}
        </div>
        <p className="a-fine bos-fine">Sign-ins are logged. You’re signed out after 12 hours.</p>
      </main>
    </div>
  );
}
