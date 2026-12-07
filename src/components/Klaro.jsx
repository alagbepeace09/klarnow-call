import { isFestive } from '../season.js';

const LABELS = {
  welcome: 'Klaro waving hello',
  thinking: 'Klaro thinking',
  listening: 'Klaro listening',
  speaking: 'Klaro speaking',
  working: 'Klaro working',
  success: 'Klaro happy, task done',
  attention: 'Klaro needs your attention'
};
const MOODS = Object.keys(LABELS);

/** The image for a mood. Renders made in Google Flow from the hero Klaro (public/klaro/), same framing for every mood. */
export const klaroSrc = (mood, xmas = isFestive()) => '/klaro/' + (MOODS.includes(mood) ? mood : 'welcome') + (xmas ? '-xmas' : '') + '.webp';

/**
 * Klaro: the Klaro Call receptionist. A 3D render per mood (same character as the hero),
 * with light CSS motion and effects on top: float, hop, tilt, sound bars, listening rings, scan, badges.
 * 10em wide, 11.2em tall; `size` sets the width in px.
 */
export default function Klaro({ mood = 'welcome', size = 240, decorative = false }) {
  const m = MOODS.includes(mood) ? mood : 'welcome';
  return (
    <div
      className={'klaro mood-' + m}
      style={{ fontSize: size / 10 + 'px' }}
      role={decorative ? undefined : 'img'}
      aria-label={decorative ? undefined : LABELS[m]}
      aria-hidden={decorative ? 'true' : undefined}
    >
      <div className="k-aura" />
      <div className="k-shadow" />
      <div className="k-orbit" />
      <div className="k-fig">
        <img className="k-img" src={klaroSrc(m)} alt="" width="640" height="640" decoding="async" loading={size >= 200 ? 'eager' : 'lazy'} draggable="false" />
        <div className="k-scan" />
        <div className="k-ringfx"><i /><i /><i /></div>
        <div className="k-sound"><i /><i /><i /><i /></div>
        <div className="k-dots"><i /><i /><i /></div>
      </div>
      <div className="k-badge">
        {m === 'success' && (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>
        )}
        {m === 'attention' && (
          <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 6v8M12 18.5v.01" /></svg>
        )}
      </div>
    </div>
  );
}
