import { useMemo } from 'react';
import Icon from './icons.jsx';
import { KINDS, CITIES, money, fmtWhen, bizName } from './data.js';
import { Stat, Bars, Columns, Funnel, Pill, Spark } from './ui.jsx';

const DAY = 864e5;

// Rough coastline (lng, lat) for a dot-matrix map. Great Britain, then Northern Ireland.
const GB = [[-5.7,50.05],[-5,50],[-4.2,50.35],[-3.5,50.35],[-2.9,50.7],[-1.9,50.6],[-1,50.75],[.3,50.75],[1,50.95],[1.4,51.2],[.9,51.35],[.6,51.5],[1,51.8],[1.6,52.1],[1.75,52.6],[1.3,52.95],[.3,52.95],[.35,53.3],[.1,53.6],[-.2,54.1],[-.6,54.5],[-1.2,54.65],[-1.5,55.1],[-1.65,55.6],[-2.1,55.9],[-2.6,56.05],[-2.8,56.35],[-2.3,56.8],[-2,57.15],[-1.8,57.6],[-2.4,57.68],[-3.3,57.7],[-4,57.6],[-3.8,58],[-3.1,58.6],[-4.4,58.55],[-5,58.6],[-5.3,58.2],[-5.6,57.6],[-5.8,57],[-5.6,56.5],[-6,56.3],[-5.6,55.7],[-5.9,55.3],[-5.2,54.85],[-4.8,54.65],[-3.6,54.9],[-3.3,54.4],[-3,53.9],[-3,53.35],[-4.2,53.4],[-4.7,53.3],[-4.5,52.8],[-4,52.5],[-4.2,52.1],[-5.2,51.85],[-4.3,51.65],[-3.6,51.45],[-3,51.35],[-3.4,51.2],[-4.2,51.2],[-4.6,51],[-5.2,50.6]];
const NI = [[-5.4,54.25],[-5.6,54.65],[-5.95,55.2],[-6.6,55.2],[-7.3,55.25],[-8,54.9],[-8.1,54.4],[-7.6,54.1],[-6.9,54.1],[-6.2,54],[-5.4,54.25]];
const inside = (x, y, poly) => { let c = false; for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) { const [xi, yi] = poly[i]; const [xj, yj] = poly[j]; if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) c = !c; } return c; };
const K = 30; const px = (lng) => (lng + 8.6) * 0.588 * K; const py = (lat) => (59.1 - lat) * K;

function UkMap({ cities, onPick }) {
  const dots = useMemo(() => {
    const out = [];
    for (let lat = 49.9; lat <= 59; lat += 0.12) for (let lng = -8.3; lng <= 1.9; lng += 0.2) if (inside(lng, lat, GB) || inside(lng, lat, NI)) out.push([px(lng), py(lat)]);
    return out;
  }, []);
  const m = Math.max(1, ...cities.map((c) => c.value));
  const W = px(1.9) + 10; const H = py(49.9) + 10;
  return (
    <svg className="bo-map" viewBox={`0 0 ${W.toFixed(0)} ${H.toFixed(0)}`} role="group" aria-label={'Businesses by city: ' + cities.map((c) => c.label + ' ' + c.value).join(', ')}>
      {dots.map((d, i) => <circle key={i} cx={d[0].toFixed(1)} cy={d[1].toFixed(1)} r="1.25" className="land" />)}
      {cities.filter((c) => c.value).map((c) => {
        const r = 3 + Math.sqrt(c.value / m) * 7;
        return (
          <g key={c.label} className="city" onClick={() => onPick && onPick(c)} tabIndex={0} role="button" aria-label={c.label + ': ' + c.value + ' businesses'} onKeyDown={(e) => { if (e.key === 'Enter') onPick && onPick(c); }}>
            <title>{c.label}: {c.value} {c.value === 1 ? 'business' : 'businesses'}</title>
            <circle cx={px(c.lng)} cy={py(c.lat)} r={r + 4} className="halo" />
            <circle cx={px(c.lng)} cy={py(c.lat)} r={r} className="dot" />
          </g>
        );
      })}
    </svg>
  );
}

export default function Overview({ ctx }) {
  const { s, go, showTest, now } = ctx;
  const all = s.businesses.filter((b) => !b.deleteAt);
  const real = all.filter((b) => showTest || !b.test);
  const ids = new Set(real.map((b) => b.id));
  const open = s.issues.filter((i) => i.status !== 'handled' && (!i.biz || ids.has(i.biz)));
  const countType = (t) => open.filter((i) => i.type === t).length;
  const live = real.filter((b) => b.number.status === 'live' && b.status === 'active');
  const new7 = real.filter((b) => now - Date.parse(b.created) < 7 * DAY).length;
  const calls24 = s.calls.filter((c) => ids.has(c.biz) && now - Date.parse(c.at) < DAY);
  const refused24 = calls24.filter((c) => c.refused).length;
  const calls30 = real.reduce((a, b) => a + b.calls30, 0);
  const daily = Array.from({ length: 30 }, (_, d) => real.reduce((a, b) => a + b.daily[d], 0));
  const monthStart = new Date(now); monthStart.setUTCDate(1); monthStart.setUTCHours(0, 0, 0, 0);
  const paidMonth = s.payments.filter((p) => ids.has(p.biz) && p.status === 'Paid' && Date.parse(p.at) >= monthStart.getTime() - 30 * DAY);
  const revenue = paidMonth.reduce((a, p) => a + p.amount, 0);
  const usage = s.usage.filter((u) => ids.has(u.biz));
  const cost = usage.reduce((a, u) => a + u.twilio + u.model, 0);
  const waitNew = s.waitlist.filter((w) => now - Date.parse(w.at) < 7 * DAY).length;
  const quiet = live.filter((b) => b.daily.slice(16).every((v) => v === 0));
  const stalled = real.filter((b) => b.setupStep < 6 && now - Date.parse(b.created) > 7 * DAY);
  const suspended = all.filter((b) => b.status === 'suspended');
  const top = [...live].sort((a, b) => b.calls30 - a.calls30).slice(0, 6);

  const kinds = Object.entries(KINDS).map(([k, label]) => ({ label, value: real.filter((b) => b.kind === k).length, key: k })).sort((a, b) => b.value - a.value);
  const cities = CITIES.map(([label, region, lat, lng]) => ({ label, region, lat, lng, value: real.filter((b) => b.city === label).length }));
  const regions = Object.values(cities.reduce((o, c) => { o[c.region] = o[c.region] || { label: c.region, value: 0 }; o[c.region].value += c.value; return o; }, {})).filter((r) => r.value).sort((a, b) => b.value - a.value);
  const sizes = [['Just the owner', 1], ['2 people', 2], ['3–4 people', 3]].map(([label, n]) => ({ label, value: real.filter((b) => (n === 3 ? b.team >= 3 : b.team === n)).length }));
  const voices = [{ label: 'Female voice', value: real.filter((b) => b.voice.gender === 'female').length }, { label: 'Male voice', value: real.filter((b) => b.voice.gender === 'male').length }];
  const routes = [{ label: 'New number', value: real.filter((b) => b.number.route === 'new').length }, { label: 'Forwarding', value: real.filter((b) => b.number.route === 'forward').length }, { label: 'Decide later', value: real.filter((b) => b.number.route === 'later').length }];
  const weeks = Array.from({ length: 12 }, (_, w) => {
    const end = now - (11 - w) * 7 * DAY; const start = end - 7 * DAY;
    const d = new Date(start);
    return { label: d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), tip: 'Week of ' + d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }), value: real.filter((b) => { const t = Date.parse(b.created); return t >= start && t < end; }).length };
  });
  const funnel = [
    { label: 'Signed up', value: real.length },
    { label: 'Finished setup', value: real.filter((b) => b.setupStep >= 6).length },
    { label: 'Paid £15', value: real.filter((b) => b.number.paid).length },
    { label: 'Number live', value: real.filter((b) => b.number.status === 'live').length },
    { label: 'Real calls answered', value: real.filter((b) => b.calls30 > 0).length }
  ];
  const tw = s.twilio;
  const numbersUsed = all.filter((b) => b.number.status === 'live' || b.number.status === 'buying').length;
  const sys = open.filter((i) => i.type === 'system');
  const hour = new Date(now).getHours();
  const greet = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  const days = daily.map((v, i) => { const d = new Date(now - (29 - i) * DAY); return { value: v, label: d.toLocaleDateString('en-GB', { day: 'numeric' }), tip: d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) }; });

  const Q = ({ n, label, to, tone, icon, urgent }) => (
    <button type="button" className={'bo-q' + (n ? '' : ' zero')} onClick={() => go(to)}>
      <span className="bo-q-top"><span className="bo-ic"><Icon name={icon} size={20} /></span><span className="bo-go"><Icon name="arrow" size="sm" /></span></span>
      <span className="n">{n}</span>
      <span className="l">{n > 0 && <i className={'bo-dot ' + tone} aria-hidden="true" />}{label}</span>
      {n > 0 && urgent && <span className="u">{urgent}</span>}
    </button>
  );

  return (
    <div className="bo-page">
      <header className="a-head">
        <div>
          <p className="a-eyebrow">{greet}, {ctx.me.name} · {new Date(now).toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' })}</p>
          <h1>Overview</h1>
          <p className="a-sub">What needs the team today, and how Klaro and its businesses are doing.{showTest ? ' Test businesses are included.' : ''}</p>
        </div>
      </header>

      <section aria-labelledby="ov-q">
        <h2 className="bo-h2" id="ov-q">Needs a person</h2>
        <div className="bo-queues">
          <Q n={open.length} label="Open issues" to="/ops-backoffice/issues" tone="t-amber" icon="triangle" urgent={open.filter((i) => i.severity === 'high').length ? open.filter((i) => i.severity === 'high').length + ' high severity' : ''} />
          <Q n={countType('approval')} label="Waiting for approval" to="/ops-backoffice/numbers?f=waiting" tone="t-amber" icon="badge" />
          <Q n={countType('stuck')} label="Stuck purchases" to="/ops-backoffice/numbers?f=stuck" tone="t-red" icon="tools" />
          <Q n={countType('reversed')} label="Reversed payments" to="/ops-backoffice/payments?f=review" tone="t-red" icon="refund" />
          <Q n={countType('forward')} label="Forwarding, no real call" to="/ops-backoffice/numbers?f=forward" tone="t-amber" icon="forward" />
          <Q n={countType('unclear') + countType('bounce')} label="Unclear texts and emails" to="/ops-backoffice/bookings" tone="t-amber" icon="message" />
        </div>
      </section>

      <section className="bo-kpis" aria-label="Key numbers">
        <Stat label="Businesses" value={real.length} sub={'+' + new7 + ' this week'} onClick={() => go('/ops-backoffice/businesses')} />
        <Stat label="Live on Klaro" value={live.length} sub={Math.round((live.length / Math.max(1, real.length)) * 100) + '% of businesses'} onClick={() => go('/ops-backoffice/businesses?status=live')} />
        <Stat label="Calls, last 24h" value={calls24.length - refused24} sub={refused24 ? refused24 + ' refused by the allowance' : 'None refused'} tone={refused24 ? 'warn' : ''} onClick={() => go('/ops-backoffice/calls')} />
        <Stat label="Calls, 30 days" value={calls30.toLocaleString('en-GB')} sub={'about ' + Math.round(calls30 / 30) + ' a day'} />
        <Stat label="Payments, 30 days" value={money(revenue)} sub={paidMonth.length + ' × £15'} onClick={() => go('/ops-backoffice/payments')} />
        <Stat label="Cost to run, 30 days" value={money(cost)} sub={'Twilio and AI · ' + money(cost / Math.max(1, calls30)) + ' a call'} onClick={() => go('/ops-backoffice/usage')} />
      </section>

      <div className="bo-grid-2">
        <section className="a-card">
          <div className="a-card-top"><h2>Calls answered per day</h2><span className="a-mute sm">Last 30 days · all businesses</span></div>
          <Columns points={days} height={170} every={5} label="Calls answered per day, last 30 days" />
        </section>
        <section className="a-card">
          <div className="a-card-top"><h2>From sign-up to real calls</h2><span className="a-mute sm">Where businesses drop off</span></div>
          <Funnel steps={funnel} />
          <p className="a-fine" style={{ marginTop: 14 }}>{stalled.length} {stalled.length === 1 ? 'business has' : 'businesses have'} been stuck in setup for over a week. <button className="a-link" onClick={() => go('/ops-backoffice/businesses?status=setup')}>See them</button></p>
        </section>
      </div>

      <section aria-labelledby="ov-who">
        <h2 className="bo-h2" id="ov-who">Who uses Klaro</h2>
        <div className="bo-grid-who">
          <div className="a-card bo-mapcard">
            <div className="a-card-top"><h2>Where they are</h2><span className="a-mute sm">{regions.length} regions · {cities.filter((c) => c.value).length} cities</span></div>
            <div className="bo-mapwrap">
              <UkMap cities={cities} onPick={(c) => go('/ops-backoffice/businesses?city=' + encodeURIComponent(c.label))} />
              <div className="bo-mapside">
                <h3 className="bo-h3">By region</h3>
                <Bars rows={regions.slice(0, 6)} label="Businesses by region" />
                <h3 className="bo-h3" style={{ marginTop: 18 }}>Top cities</h3>
                <Bars rows={[...cities].filter((c) => c.value).sort((a, b) => b.value - a.value).slice(0, 5)} label="Businesses by city" onPick={(c) => go('/ops-backoffice/businesses?city=' + encodeURIComponent(c.label))} />
              </div>
            </div>
          </div>
          <div className="a-card">
            <div className="a-card-top"><h2>Type of business</h2></div>
            <Bars rows={kinds} label="Businesses by type" onPick={(r) => go('/ops-backoffice/businesses?kind=' + r.key)} />
            <div className="bo-split">
              <div><h3 className="bo-h3">Team size</h3><Bars rows={sizes} label="Team size" /></div>
              <div><h3 className="bo-h3">Klaro’s voice</h3><Bars rows={voices} label="Voice chosen" /></div>
            </div>
          </div>
          <div className="a-card">
            <div className="a-card-top"><h2>New businesses per week</h2><span className="a-mute sm">12 weeks</span></div>
            <Columns points={weeks} height={130} every={3} label="New businesses per week" />
            <h3 className="bo-h3" style={{ marginTop: 18 }}>How they take calls</h3>
            <Bars rows={routes} label="Number route" />
            <p className="a-fine" style={{ marginTop: 12 }}>Waitlist: {s.waitlist.length} people, {waitNew} joined this week. <button className="a-link" onClick={() => go('/ops-backoffice/waitlist')}>Open waitlist</button></p>
          </div>
        </div>
      </section>

      <div className="bo-grid-3">
        <section className="a-card">
          <div className="a-card-top"><h2>Twilio limits</h2><button className="a-link" onClick={() => go('/ops-backoffice/usage')}>Usage and spend</button></div>
          <div className="bo-meter"><div className="t"><span>Numbers in use</span><b>{numbersUsed} of {tw.maxNumbers}</b></div><span className="track"><span className="fill" style={{ width: (numbersUsed / tw.maxNumbers) * 100 + '%' }} /></span></div>
          <div className="bo-meter"><div className="t"><span>Spend this month</span><b>{money(tw.spend)} of {money(tw.budget)}</b></div><span className={'track' + (tw.spend / tw.budget > 0.8 ? ' warn' : '')}><span className="fill" style={{ width: Math.min(100, (tw.spend / tw.budget) * 100) + '%' }} /></span></div>
          <div className="bo-meter"><div className="t"><span>Highest number price allowed</span><b>{money(tw.maxPrice)} a month</b></div></div>
          <div className={'bo-balance' + (tw.balance < tw.alertAt ? ' low' : '')}><span>Balance</span><b>{money(tw.balance)}</b>{tw.balance < tw.alertAt ? <Pill tone="t-red">Below {money(tw.alertAt)}: top up</Pill> : <Pill tone="t-green">Healthy</Pill>}</div>
        </section>
        <section className="a-card">
          <div className="a-card-top"><h2>Worth a look</h2></div>
          <ul className="bo-watch">
            <li><button onClick={() => go('/ops-backoffice/businesses?status=quiet')}><span className="bo-ic sm"><Icon name="quiet" size="sm" /></span><b>{quiet.length}</b><span>Live, but no calls in 14 days</span><Icon name="next" size="sm" /></button></li>
            <li><button onClick={() => go('/ops-backoffice/businesses?status=setup')}><span className="bo-ic sm"><Icon name="stalled" size="sm" /></span><b>{stalled.length}</b><span>Stuck in setup over a week</span><Icon name="next" size="sm" /></button></li>
            <li><button onClick={() => go('/ops-backoffice/businesses?status=suspended')}><span className="bo-ic sm"><Icon name="suspended" size="sm" /></span><b>{suspended.length}</b><span>Suspended or being deleted</span><Icon name="next" size="sm" /></button></li>
            <li><button onClick={() => go('/ops-backoffice/issues?type=system')}><span className="bo-ic sm"><Icon name="system" size="sm" /></span><b>{sys.length}</b><span>System alerts</span><Icon name="next" size="sm" /></button></li>
            <li><button onClick={() => go('/ops-backoffice/calls?f=refused')}><span className="bo-ic sm"><Icon name="allowance" size="sm" /></span><b>{real.filter((b) => b.allowanceHit).length}</b><span>Hit the call allowance</span><Icon name="next" size="sm" /></button></li>
          </ul>
        </section>
        <section className="a-card">
          <div className="a-card-top"><h2>Busiest businesses</h2><span className="a-mute sm">Calls, 30 days</span></div>
          <div className="bo-top">
            {top.map((b) => (
              <button key={b.id} className="bo-top-r" onClick={() => go('/ops-backoffice/businesses/' + b.id)}>
                <span className="m"><b>{bizName(b)}</b><span>{KINDS[b.kind]} · {b.city}</span></span>
                <Spark values={b.daily} w={84} h={26} />
                <span className="n">{b.calls30}</span>
              </button>
            ))}
          </div>
        </section>
      </div>

      <section className="a-card">
        <div className="a-card-top"><h2>Latest team activity</h2><button className="a-link" onClick={() => go('/ops-backoffice/audit')}>Full audit log</button></div>
        <div className="bo-feed">
          {s.audit.filter((a) => a.who !== 'system' && a.action !== 'Signed in').slice(0, 6).map((a) => {
            const b = a.biz && s.businesses.find((x) => x.id === a.biz);
            return (
              <div key={a.id} className="bo-feed-r">
                <span className="a-av sm">{a.who.slice(0, 2).toUpperCase()}</span>
                <span className="m"><b>{a.who}</b> {a.action.charAt(0).toLowerCase() + a.action.slice(1)}{b && <> · <button className="a-link" onClick={() => go('/ops-backoffice/businesses/' + b.id)}>{bizName(b)}</button></>}{a.reason && <em>“{a.reason}”</em>}</span>
                <span className="t">{fmtWhen(a.at, now)}</span>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
