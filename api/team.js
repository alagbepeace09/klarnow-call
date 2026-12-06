// Is the signed-in person on the Klaro Call team? Used to open the back office.
import { send, cookies } from './_lib/http.js';
import { get, storeReady } from './_lib/store.js';
import { isOps } from './_lib/auth.js';

export default async function handler(req, res) {
  if (!storeReady()) return send(res, 200, { signedIn: false, team: false });
  const token = cookies(req).kc_session;
  if (!token || token.length > 80) return send(res, 200, { signedIn: false, team: false });
  const s = await get('sess:' + token).catch(() => null);
  if (!s || !s.email) return send(res, 200, { signedIn: false, team: false });
  return send(res, 200, { signedIn: true, email: s.email, team: isOps(s.email) });
}
