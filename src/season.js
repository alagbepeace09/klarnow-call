/** Christmas season: 1 December to 6 January, by the visitor's own date.
 *  Add ?xmas=1 or ?xmas=0 to any page to preview with or without the hat. */
export function isFestive(date = new Date()) {
  try {
    const q = new URLSearchParams(window.location.search).get('xmas');
    if (q === '1') return true;
    if (q === '0') return false;
  } catch (e) { /* no window */ }
  const m = date.getMonth(), d = date.getDate();
  return m === 11 || (m === 0 && d <= 6);
}
