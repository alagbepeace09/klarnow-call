import { useEffect, useRef, useState } from 'react';
import Icon from './icons.jsx';

export const Pill = ({ tone = 't-grey', children, title }) => <span className={'ap ' + tone} title={title}><i />{children}</span>;

export function Stat({ label, value, sub, tone, onClick, hint }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={'bo-stat' + (tone ? ' ' + tone : '') + (onClick ? ' click' : '')} onClick={onClick} type={onClick ? 'button' : undefined}>
      <span className="lab">{label}</span>
      <span className="val">{value}</span>
      {sub && <span className="sub">{sub}</span>}
      {hint && <span className="hint">{hint}</span>}
    </Tag>
  );
}

/** Horizontal bars, one hue (magnitude). rows: [{ label, value, note? }] */
export function Bars({ rows, fmt = (v) => v, max, onPick, label }) {
  const m = max || Math.max(1, ...rows.map((r) => r.value));
  return (
    <div className="bo-bars" role="list" aria-label={label}>
      {rows.map((r) => {
        const W = onPick ? 'button' : 'div';
        return (
          <W key={r.label} role="listitem" className={'bo-bar' + (onPick ? ' click' : '')} onClick={onPick ? () => onPick(r) : undefined} type={onPick ? 'button' : undefined} title={r.label + ': ' + fmt(r.value) + (r.note ? ' · ' + r.note : '')}>
            <span className="l">{r.label}</span>
            <span className="track"><span className="fill" style={{ width: Math.max(r.value ? 2 : 0, (r.value / m) * 100) + '%' }} /></span>
            <span className="v">{fmt(r.value)}{r.note && <em>{r.note}</em>}</span>
          </W>
        );
      })}
    </div>
  );
}

/** Vertical columns over time with a hover tooltip. points: [{ label, value, tip }] */
export function Columns({ points, height = 150, fmt = (v) => v, label, every = 1 }) {
  const [hover, setHover] = useState(-1);
  const m = Math.max(1, ...points.map((p) => p.value));
  const step = Math.pow(10, Math.floor(Math.log10(m)));
  const top = Math.ceil(m / step) * step;
  return (
    <figure className="bo-cols" aria-label={label}>
      <div className="grid" style={{ height }}>
        {[1, 0.5, 0].map((g) => <span key={g} className="bo-gl" style={{ bottom: g * 100 + '%' }}><em>{fmt(Math.round(top * g))}</em></span>)}
        <div className="cols" onMouseLeave={() => setHover(-1)}>
          {points.map((p, i) => (
            <button type="button" key={i} className={'col' + (hover === i ? ' on' : '')} onMouseEnter={() => setHover(i)} onFocus={() => setHover(i)} onBlur={() => setHover(-1)} aria-label={(p.tip || p.label) + ': ' + fmt(p.value)}>
              <span className="fill" style={{ height: (p.value / top) * 100 + '%' }} />
            </button>
          ))}
          {hover >= 0 && (
            <span className="tip" style={{ left: ((hover + 0.5) / points.length) * 100 + '%' }}><b>{fmt(points[hover].value)}</b>{points[hover].tip || points[hover].label}</span>
          )}
        </div>
      </div>
      <div className="xl">{points.map((p, i) => <span key={i}>{i % every === 0 ? p.label : ''}</span>)}</div>
    </figure>
  );
}

export function Spark({ values, w = 120, h = 32 }) {
  const m = Math.max(1, ...values);
  const pts = values.map((v, i) => [(i / (values.length - 1 || 1)) * w, h - 2 - (v / m) * (h - 4)]);
  const d = pts.map((p, i) => (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1)).join(' ');
  return (
    <svg className="bo-spark" viewBox={'0 0 ' + w + ' ' + h} width={w} height={h} aria-hidden="true">
      <path d={d + ` L${w} ${h} L0 ${h} Z`} className="area" />
      <path d={d} className="line" />
    </svg>
  );
}

/** Funnel: steps as bars sharing one scale, with the drop between them. */
export function Funnel({ steps }) {
  const m = Math.max(1, steps[0].value);
  return (
    <ol className="bo-funnel">
      {steps.map((s, i) => (
        <li key={s.label} title={s.label + ': ' + s.value}>
          <span className="l">{s.label}</span>
          <span className="track"><span className="fill" style={{ width: (s.value / m) * 100 + '%' }} /></span>
          <span className="v">{s.value}<em>{i ? Math.round((s.value / Math.max(1, steps[i - 1].value)) * 100) + '%' : ''}</em></span>
        </li>
      ))}
    </ol>
  );
}

export function Tabs({ tabs, value, onChange, label, size }) {
  return (
    <div className={'a-seg bo-tabs' + (size === 'sm' ? ' sm' : '')} role="tablist" aria-label={label}>
      {tabs.map((t) => (
        <button key={t.id} role="tab" aria-selected={value === t.id} className={value === t.id ? 'on' : ''} onClick={() => onChange(t.id)}>
          {t.label}{t.count != null && <em>{t.count}</em>}
        </button>
      ))}
    </div>
  );
}

export function Select({ label, value, onChange, options, id }) {
  return (
    <label className="bo-select">
      <span className="sr">{label}</span>
      <span className="a-select pill">
        <select id={id} value={value} onChange={(e) => onChange(e.target.value)} aria-label={label}>
          {options.map((o) => <option key={o[0]} value={o[0]}>{o[1]}</option>)}
        </select>
        <Icon name="chev" size="sm" />
      </span>
    </label>
  );
}

export function Search({ value, onChange, placeholder, label }) {
  return (
    <label className="bo-search">
      <Icon name="search" size="sm" />
      <input type="search" value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} aria-label={label || placeholder} />
    </label>
  );
}

export function Toggle({ on, onChange, label, disabled, hint }) {
  return (
    <div className={'bo-toggle-row' + (disabled ? ' off' : '')}>
      <div><b>{label}</b>{hint && <span>{hint}</span>}</div>
      <button type="button" role="switch" aria-checked={on} aria-label={label} className={'bo-switch' + (on ? ' on' : '')} disabled={disabled} onClick={() => onChange(!on)}><i /></button>
    </div>
  );
}

export function Empty({ title, children }) {
  return <div className="bo-empty"><b>{title}</b>{children && <p>{children}</p>}</div>;
}

/** Confirm dialog. Asks for a reason when `reason` is set; for destructive actions asks the user to type `typed`. */
export function Confirm({ open, title, body, confirm = 'Confirm', danger, reason, typed, fields, onClose, onConfirm }) {
  const [why, setWhy] = useState('');
  const [typedVal, setTypedVal] = useState('');
  const [vals, setVals] = useState({});
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const box = useRef(null);
  const back = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    back.current = document.activeElement;
    setWhy(''); setTypedVal(''); setErr(''); setBusy(false);
    setVals(Object.fromEntries((fields || []).map((f) => [f.id, f.value != null ? f.value : ''])));
    const t = setTimeout(() => { const f = box.current && box.current.querySelector('input, textarea, select, button.bo-confirm'); if (f) f.focus(); }, 30);
    const key = (e) => {
      if (e.key === 'Escape') onClose();
      if (e.key === 'Tab' && box.current) {
        const els = box.current.querySelectorAll('button, input, textarea, select');
        const first = els[0]; const last = els[els.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); } else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    };
    window.addEventListener('keydown', key);
    return () => { clearTimeout(t); window.removeEventListener('keydown', key); if (back.current && back.current.focus) back.current.focus(); };
  }, [open]);
  if (!open) return null;
  const ready = (!reason || why.trim().length >= 3) && (!typed || typedVal.trim() === typed) && (fields || []).every((f) => !f.required || String(vals[f.id] || '').trim());
  const go = async () => {
    if (!ready || busy) return;
    setBusy(true); setErr('');
    try { await onConfirm({ reason: why.trim(), ...vals }); } catch (e) { setErr(e.message || 'Couldn’t save. Nothing changed.'); setBusy(false); }
  };
  return (
    <div className="bo-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="bo-modal" role="dialog" aria-modal="true" aria-labelledby="bo-modal-t" ref={box}>
        <h2 id="bo-modal-t">{title}</h2>
        {body && <div className="bo-modal-body">{body}</div>}
        {(fields || []).map((f) => (
          <div className="a-field" key={f.id}>
            <label htmlFor={'bof-' + f.id}>{f.label}{f.hint && <em>{f.hint}</em>}</label>
            {f.type === 'select'
              ? <span className="a-select"><select id={'bof-' + f.id} value={vals[f.id] || ''} onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })}>{f.options.map((o) => <option key={o[0]} value={o[0]}>{o[1]}</option>)}</select><Icon name="chev" size="sm" /></span>
              : f.type === 'textarea'
                ? <textarea id={'bof-' + f.id} rows={4} value={vals[f.id] || ''} onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })} />
                : <input id={'bof-' + f.id} type={f.type || 'text'} inputMode={f.inputMode} min={f.min} max={f.max} step={f.step} value={vals[f.id] || ''} onChange={(e) => setVals({ ...vals, [f.id]: e.target.value })} placeholder={f.placeholder} />}
          </div>
        ))}
        {reason && (
          <div className="a-field">
            <label htmlFor="bo-why">Reason <em>Goes in the audit log</em></label>
            <textarea id="bo-why" rows={3} value={why} onChange={(e) => setWhy(e.target.value)} placeholder={typeof reason === 'string' ? reason : 'Why are you doing this?'} />
          </div>
        )}
        {typed && (
          <div className="a-field">
            <label htmlFor="bo-typed">Type <b>{typed}</b> to confirm</label>
            <input id="bo-typed" value={typedVal} onChange={(e) => setTypedVal(e.target.value)} autoComplete="off" spellCheck={false} />
          </div>
        )}
        {err && <p className="bo-err" role="alert">{err}</p>}
        <div className="a-actions bo-modal-act">
          <button className="ab ab-light" onClick={onClose}>Cancel</button>
          <button className={'ab bo-confirm ' + (danger ? 'ab-danger' : 'ab-dark')} disabled={!ready || busy} onClick={go}>{busy ? 'Saving…' : confirm}</button>
        </div>
      </div>
    </div>
  );
}

export function Drawer({ open, title, sub, onClose, children }) {
  const box = useRef(null);
  useEffect(() => {
    if (!open) return undefined;
    const back = document.activeElement;
    const t = setTimeout(() => box.current && box.current.focus(), 20);
    const key = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', key);
    return () => { clearTimeout(t); window.removeEventListener('keydown', key); if (back && back.focus) back.focus(); };
  }, [open]);
  if (!open) return null;
  return (
    <div className="a-scrim" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="a-drawer" role="dialog" aria-modal="true" aria-labelledby="bo-dr-t" tabIndex={-1} ref={box}>
        <div className="a-dr-top">
          <div className="a-dr-id"><h2 id="bo-dr-t">{title}</h2>{sub && <span>{sub}</span>}</div>
          <button className="a-circle sm" onClick={onClose} aria-label="Close"><Icon name="close" size="sm" /></button>
        </div>
        <div className="a-dr-body">{children}</div>
      </div>
    </div>
  );
}

/** Filters that live in the address bar so a link can be shared. */
export function useQuery(defaults) {
  const read = () => {
    const p = new URLSearchParams(window.location.search);
    const o = { ...defaults };
    Object.keys(defaults).forEach((k) => { if (p.has(k)) o[k] = p.get(k); });
    return o;
  };
  const [q, setQ] = useState(read);
  const set = (patch) => {
    const next = { ...q, ...patch };
    setQ(next);
    const p = new URLSearchParams(window.location.search);
    Object.keys(defaults).forEach((k) => { if (next[k] === defaults[k] || next[k] === '' || next[k] == null) p.delete(k); else p.set(k, next[k]); });
    const s = p.toString();
    window.history.replaceState(window.history.state, '', window.location.pathname + (s ? '?' + s : ''));
  };
  return [q, set];
}

export function Pager({ page, pages, onPage }) {
  if (pages <= 1) return null;
  return (
    <div className="bo-pager">
      <button className="a-circle sm" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page"><Icon name="back" size="sm" /></button>
      <span>Page {page} of {pages}</span>
      <button className="a-circle sm" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page"><Icon name="arrow" size="sm" /></button>
    </div>
  );
}

/** Sortable table head cell. */
export function Th({ id, sort, onSort, children, className = '' }) {
  if (!onSort) return <span className={'th ' + className}>{children}</span>;
  const [k, dir] = (sort || '').split(':');
  const on = k === id;
  return (
    <button type="button" className={'th sortable ' + className + (on ? ' on' : '')} onClick={() => onSort(on && dir === 'desc' ? id + ':asc' : id + ':desc')} aria-label={'Sort by ' + children}>
      {children}{on && <span aria-hidden="true">{dir === 'desc' ? ' ↓' : ' ↑'}</span>}
    </button>
  );
}
