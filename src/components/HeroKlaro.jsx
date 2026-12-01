import { useEffect, useRef, useState } from 'react';
import Klaro from './Klaro.jsx';
import { isFestive } from '../season.js';

// The Klaro render, hosted in this project (public/). Falls back to the CSS Klaro if it can't load.
export const KLARO_RENDER = '/klaro-agent.webp';
// Animated Klaro (made in Google Flow, green background keyed out to transparency, forward-then-back loop).
export const KLARO_ANIM = '/klaro-anim.webm';
export const KLARO_ANIM_POSTER = '/klaro-anim-poster.webp';
// Christmas versions: same robot wearing a Santa hat, with extra room above the head for the hat.
const XMAS = { still: '/klaro-agent-xmas.webp', w: 1254, h: 1554, anim: '/klaro-anim-xmas.webm', poster: '/klaro-anim-xmas-poster.webp', vw: 716, vh: 928 };

/** Safari can't show transparent WebM, and some people turn motion off: they get the still image. */
function canAnimate() {
  if (typeof window === 'undefined') return false;
  const ua = navigator.userAgent;
  const webkitOnly = /AppleWebKit/.test(ua) && !/Chrome|Chromium|CriOS|Edg|OPR|Firefox|FxiOS/.test(ua);
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const v = document.createElement('video');
  return !webkitOnly && !reduce && !!v.canPlayType && v.canPlayType('video/webm; codecs="vp9"') !== '';
}

/** Looping animated Klaro with a transparent background; falls back to the still render. */
export function AnimatedKlaro({ alt = '', onFail, priority, ...rest }) {
  const [anim, setAnim] = useState(false);
  const ref = useRef(null);
  useEffect(() => { setAnim(canAnimate()); }, []);
  useEffect(() => {
    const v = ref.current; if (!v) return undefined;
    // Pause when off screen to save battery.
    const onScreen = () => { const r = v.getBoundingClientRect(); return r.bottom > 0 && r.top < window.innerHeight && r.right > 0 && r.left < window.innerWidth; };
    const sync = () => { if (!document.hidden && onScreen()) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); };
    const io = 'IntersectionObserver' in window ? new IntersectionObserver(() => sync(), { threshold: [0, 0.05, 0.5] }) : null;
    if (io) io.observe(v);
    document.addEventListener('visibilitychange', sync);
    v.addEventListener('canplay', sync);
    const t = setTimeout(sync, 1200); // after the hero's entrance animation settles
    return () => { if (io) io.disconnect(); document.removeEventListener('visibilitychange', sync); v.removeEventListener('canplay', sync); clearTimeout(t); };
  }, [anim]);
  const xmas = isFestive();
  const media = !anim
    ? <img src={xmas ? XMAS.still : KLARO_RENDER} alt={alt} width="1254" height={xmas ? XMAS.h : 1254} fetchPriority={priority ? 'high' : undefined} onError={onFail} draggable="false" {...rest} />
    : <video ref={ref} className="hk-video" src={xmas ? XMAS.anim : KLARO_ANIM} poster={xmas ? XMAS.poster : KLARO_ANIM_POSTER} autoPlay muted loop playsInline preload="auto" width="716" height={xmas ? XMAS.vh : 716}
      aria-label={alt || undefined} aria-hidden={alt ? undefined : 'true'} role={alt ? 'img' : undefined} onError={() => setAnim(false)} disablePictureInPicture {...rest} />;
  // The hat sits above the robot's usual square, so the robot stays exactly where it was.
  return xmas ? <span className={'kx ' + (anim ? 'kx-v' : 'kx-i')}>{media}</span> : media;
}

/**
 * Standalone Klaro (no frame) with an OpenBot-style light line:
 * the line drops from the top of the page, lands behind Klaro, then rolls
 * around him as a glowing orbit. A bright comet keeps travelling the orbit.
 */
export function KlaroRender({ alt = '', fallbackSize = 120, ...rest }) {
  const [failed, setFailed] = useState(false);
  if (failed) return <Klaro mood="welcome" size={fallbackSize} decorative={!alt} />;
  if (isFestive()) {
    // Small avatars crop to a head-and-hat shot; larger uses keep the robot in its usual square.
    if (rest.style && rest.style.objectFit === 'cover') return <img src={XMAS.still} alt={alt} onError={() => setFailed(true)} draggable="false" {...rest} style={{ ...rest.style, objectPosition: '50% 0' }} />;
    return <span className="kx kx-i"><img src={XMAS.still} alt={alt} onError={() => setFailed(true)} draggable="false" {...rest} /></span>;
  }
  return <img src={KLARO_RENDER} alt={alt} onError={() => setFailed(true)} draggable="false" {...rest} />;
}

export default function HeroKlaro({ size = 460, id = 'hk', children, beamFrom = -520 }) {
  const [failed, setFailed] = useState(false);
  const g = id; // unique ids for gradients/filters
  // geometry in a 600 × 600 box
  const cx = 300, cy = 452, rx = 268, ry = 62, top = cy - ry;
  const backRight = `M${cx} ${top} A${rx} ${ry} 0 0 1 ${cx + rx} ${cy}`;
  const front = `M${cx + rx} ${cy} A${rx} ${ry} 0 0 1 ${cx - rx} ${cy}`;
  const backLeft = `M${cx - rx} ${cy} A${rx} ${ry} 0 0 1 ${cx} ${top}`;
  const full = `M${cx} ${top} A${rx} ${ry} 0 0 1 ${cx} ${cy + ry} A${rx} ${ry} 0 0 1 ${cx} ${top}`;
  const beam = `M${cx} ${beamFrom} L${cx} ${top}`;

  const Defs = () => (
    <defs>
      <linearGradient id={g + '-beam'} x1={cx} y1={beamFrom} x2={cx} y2={top} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#b9aaff" stopOpacity="0" />
        <stop offset=".55" stopColor="#845aee" stopOpacity=".85" />
        <stop offset="1" stopColor="#d9ccff" stopOpacity="1" />
      </linearGradient>
      <linearGradient id={g + '-ring'} x1={cx - rx} y1={cy} x2={cx + rx} y2={cy} gradientUnits="userSpaceOnUse">
        <stop offset="0" stopColor="#845aee" />
        <stop offset=".5" stopColor="#b9aaff" />
        <stop offset=".78" stopColor="#c9f04d" />
        <stop offset="1" stopColor="#845aee" />
      </linearGradient>
      <filter id={g + '-glow'} x="-50%" y="-50%" width="200%" height="200%">
        <feGaussianBlur stdDeviation="7" result="b" />
        <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
      </filter>
      <clipPath id={g + '-backclip'}><rect x="-100" y="-1000" width="800" height={1000 + cy} /></clipPath>
      <clipPath id={g + '-frontclip'}><rect x="-100" y={cy} width="800" height="400" /></clipPath>
    </defs>
  );

  return (
    <div className="hk" style={{ '--hk': size + 'px' }}>
      <div className="hk-haze" aria-hidden="true" />
      {/* behind Klaro */}
      <svg className="hk-svg hk-back" viewBox="0 0 600 600" aria-hidden="true">
        <Defs />
        <g filter={`url(#${g}-glow)`}>
          <path className="hk-beam-wide" d={beam} stroke={`url(#${g}-beam)`} pathLength="1" />
          <path className="hk-beam" d={beam} stroke={`url(#${g}-beam)`} pathLength="1" />
          <path className="hk-ring hk-r1" d={backRight} stroke={`url(#${g}-ring)`} pathLength="1" />
          <path className="hk-ring hk-r3" d={backLeft} stroke={`url(#${g}-ring)`} pathLength="1" />
          <g clipPath={`url(#${g}-backclip)`}><path className="hk-comet" d={full} pathLength="1" /></g>
        </g>
        <circle className="hk-flash" cx={cx} cy={top} r="22" />
      </svg>

      <div className="hk-figure">
        {failed ? (
          <div className="hk-fallback"><Klaro mood="welcome" size={size * 0.62} /></div>
        ) : (
          <AnimatedKlaro alt="Klaro, the Klaro Call receptionist, waving hello" priority onFail={() => setFailed(true)} />
        )}
      </div>

      {/* in front of Klaro */}
      <svg className="hk-svg hk-front" viewBox="0 0 600 600" aria-hidden="true">
        <Defs />
        <g filter={`url(#${g}-glow)`}>
          <path className="hk-ring hk-r2" d={front} stroke={`url(#${g}-ring)`} pathLength="1" />
          <g clipPath={`url(#${g}-frontclip)`}><path className="hk-comet" d={full} pathLength="1" /></g>
        </g>
      </svg>
      {children}
    </div>
  );
}
