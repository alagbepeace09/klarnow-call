/* Klaro back office: sample data.
   Every name, number and email here is invented. The shape mirrors what the
   team's API will return, so pages built on it can be pointed at the real
   routes later (see "Backend work the pages need" in the requirements doc). */

export const KINDS = { restaurant: 'Restaurant', plumbing: 'Plumbing', dental: 'Dental', salon: 'Salon', general: 'General' };
export const CITIES = [
  ['London', 'London', 51.51, -0.13], ['Manchester', 'North West', 53.48, -2.24], ['Birmingham', 'West Midlands', 52.49, -1.89],
  ['Leeds', 'Yorkshire', 53.8, -1.55], ['Glasgow', 'Scotland', 55.86, -4.25], ['Bristol', 'South West', 51.45, -2.59],
  ['Liverpool', 'North West', 53.41, -2.98], ['Edinburgh', 'Scotland', 55.95, -3.19], ['Cardiff', 'Wales', 51.48, -3.18],
  ['Newcastle', 'North East', 54.98, -1.62], ['Sheffield', 'Yorkshire', 53.38, -1.47], ['Nottingham', 'East Midlands', 52.95, -1.15],
  ['Belfast', 'Northern Ireland', 54.6, -5.93], ['Brighton', 'South East', 50.82, -0.14], ['Norwich', 'East of England', 52.63, 1.3]
];
export const ROLES = { admin: 'Admin', approver: 'Approver', viewer: 'Viewer' };

// Who can do what (the doc's "Users, roles and access" table, plus the owner controls added on 6 Dec).
export const CAN = {
  view: ['viewer', 'approver', 'admin'],
  export: ['approver', 'admin'],
  approve: ['approver', 'admin'],
  review: ['approver', 'admin'],
  issue: ['viewer', 'approver', 'admin'],
  resend: ['approver', 'admin'],
  toggles: ['approver', 'admin'],
  allowance: ['admin'],
  test: ['admin'],
  release: ['admin'],
  suspend: ['admin'],
  remove: ['admin'],
  team: ['admin'],
  settings: ['admin']
};
export const can = (role, what) => (CAN[what] || []).includes(role);

function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }

const NAMES = {
  restaurant: ['Canal Street Kitchen', 'The Copper Pot', 'Bella Nonna', 'Saffron House', 'Little Lisbon', 'The Old Granary', 'Mama Jollof', 'Harbour Fish Bar', 'Yuzu Ramen Bar', 'The Brass Monkey', 'Olive & Vine', 'Kebab Corner'],
  plumbing: ['Northern Pipeworks', 'FlowFix Plumbing', 'Brightwater Heating', 'Ace Boiler Care', 'Drain Doctors', 'Kettle & Sons Plumbing', 'Prime Gas Services', 'Clearway Drains'],
  dental: ['Smile Studio', 'Parkside Dental', 'Bright Teeth Clinic', 'Riverside Dental Care', 'The Tooth Practice', 'Market Street Dental', 'Kind Dental'],
  salon: ['Glow Beauty Bar', 'Studio Seven Hair', 'Velvet Nails', 'The Barber Room', 'Bloom Lash & Brow', 'Mane Street', 'Halo Hair Lounge', 'Fade Factory'],
  general: ['Greenleaf Vets', 'Atlas Removals', 'Keystone Lettings', 'Pedal Bike Repairs', 'Lumen Opticians', 'Crestview Physio', 'Northside Garage', 'Pawsome Grooming', 'Oak & Ash Joinery']
};
const FIRST = ['Amara', 'James', 'Chloe', 'Tunde', 'Priya', 'Owen', 'Fatima', 'Liam', 'Grace', 'Mohammed', 'Hannah', 'Kwame', 'Sophie', 'Ravi', 'Ellie', 'Daniel', 'Zara', 'Callum', 'Ngozi', 'Ben', 'Aisha', 'Tom', 'Mei', 'Rory', 'Ifeoma', 'Jack', 'Leah', 'Sam'];
const LAST = ['Okafor', 'Walsh', 'Patel', 'Hughes', 'Adeyemi', 'Murray', 'Khan', 'Evans', 'Mensah', 'Clarke', 'Reid', 'Shah', 'Davies', 'Bello', 'Fraser', 'Nolan', 'Ahmed', 'Price'];

const DAY = 864e5;
const slug = (s) => s.toLowerCase().replace(/&/g, 'and').replace(/[^a-z0-9]+/g, '');
const pick = (r, a) => a[Math.floor(r() * a.length)];
const iso = (t) => new Date(t).toISOString();

export function buildSample(nowMs = Date.now()) {
  const r = rng(20261206);
  const now = nowMs;
  const businesses = [];
  const calls = [];
  const payments = [];
  const followups = [];
  const usage = [];
  let callId = 1;
  let n = 0;
  const kindsOrder = ['restaurant', 'restaurant', 'salon', 'plumbing', 'dental', 'general', 'restaurant', 'salon', 'general', 'plumbing'];
  const used = new Set();
  for (let tries = 0; n < 40 && tries < 400; tries++) {
    let kind = kindsOrder[n % kindsOrder.length];
    let name = NAMES[kind].find((x) => !used.has(x));
    if (!name) { kind = 'general'; name = NAMES.general.find((x) => !used.has(x)); }
    if (!name) break;
    used.add(name);
    const i = n;
    n += 1;
    const id = 'b' + String(n).padStart(3, '0');
    const city = CITIES[Math.min(CITIES.length - 1, Math.floor(Math.pow(r(), 1.7) * CITIES.length))];
    const first = pick(r, FIRST); const last = pick(r, LAST);
    const ageDays = Math.floor(Math.pow(r(), 0.8) * 84) + 1;
    const created = now - ageDays * DAY - Math.floor(r() * DAY);
    const test = i === 3 || i === 17;
    const forceStuck = i === 11;
    const forceLive = [5, 7, 9, 19, 21, 26, 30, 34].includes(i);
    // Lifecycle: most pilots finish setup and pay; some stall.
    const roll = r();
    const setupStep = forceStuck || forceLive ? 6 : roll < 0.12 ? 2 + Math.floor(r() * 2) : roll < 0.2 ? 4 + Math.floor(r() * 2) : 6;
    const finished = setupStep >= 6;
    const route = forceStuck || forceLive ? 'new' : !finished ? (setupStep >= 5 ? 'later' : null) : r() < 0.28 ? 'forward' : r() < 0.1 ? 'later' : 'new';
    const paid = forceStuck || forceLive || (finished && route !== 'later' && r() < 0.92);
    let numStatus = 'none';
    if (paid) {
      const q = forceLive ? 0.5 : r();
      numStatus = forceStuck ? 'stuck' : q < 0.08 ? 'waiting' : q < 0.13 ? 'stuck' : q < 0.17 ? 'buying' : 'live';
    }
    const AREA = { London: '20 7946', Manchester: '161 496', Birmingham: '121 496', Leeds: '113 496', Glasgow: '141 496', Bristol: '117 496', Liverpool: '151 496', Edinburgh: '131 496', Cardiff: '29 2018', Newcastle: '191 498', Sheffield: '114 496', Nottingham: '115 496', Belfast: '28 9649', Brighton: '1273 900', Norwich: '1603 900' };
    const num = numStatus === 'live' ? '+44 ' + AREA[city[0]] + ' ' + String(100 + Math.floor(r() * 899)) : '';
    const existing = route === 'forward' ? '0' + String(1100000000 + Math.floor(r() * 899999999)).replace(/(\d{4})(\d{3})(\d{3})/, '$1 $2 $3') : '';
    const site = slug(name) + (r() < 0.6 ? '.co.uk' : '.com');
    const team = 1 + (r() < 0.35 ? 1 : 0) + (r() < 0.15 ? 1 : 0) + (kind === 'dental' && r() < 0.5 ? 2 : 0);
    const live = numStatus === 'live';
    const fwdWaiting = live && route === 'forward' && r() < 0.35;
    const busy = live && !fwdWaiting ? 0.6 + r() * (kind === 'restaurant' ? 9 : kind === 'dental' ? 6 : 4) : 0;
    const daily = Array.from({ length: 30 }, (_, d) => {
      const dayStart = now - (29 - d) * DAY;
      if (!live || fwdWaiting || dayStart < created + 3 * DAY) return 0;
      const dow = new Date(dayStart).getDay();
      const wk = kind === 'restaurant' ? [1.5, 0.6, 0.7, 0.8, 1.1, 1.7, 1.9][dow] : [0.3, 1.2, 1.1, 1.1, 1.1, 1.0, 0.6][dow];
      return Math.max(0, Math.round(busy * wk * (0.6 + r() * 0.8)));
    });
    // One quiet pilot: live but nothing in the last fortnight.
    if (i === 9) for (let d = 16; d < 30; d++) daily[d] = 0;
    const calls30 = daily.reduce((a, b) => a + b, 0);
    const calls7 = daily.slice(23).reduce((a, b) => a + b, 0);
    const allowanceHit = live && (i === 5 || i === 21);
    const refused = allowanceHit ? 3 + Math.floor(r() * 9) : 0;
    const status = i === 30 ? 'suspended' : 'active';
    const b = {
      id, name: setupStep < 4 && r() < 0.5 ? '' : name, nameGuess: name, site, kind, city: city[0], region: city[1], lat: city[2], lng: city[3],
      owner: { name: first + ' ' + last, email: first.toLowerCase() + '@' + site },
      created: iso(created), lastActive: iso(now - Math.floor(r() * (live ? 3 : 20)) * DAY - Math.floor(r() * DAY)),
      setupStep, test, status, team,
      voice: { gender: r() < 0.62 ? 'female' : 'male', tone: pick(r, ['warm', 'warm', 'bright', 'calm']) },
      tz: city[0] === 'Belfast' ? 'Europe/London' : 'Europe/London',
      summaryEmails: [first.toLowerCase() + '@' + site].concat(team > 1 && r() < 0.5 ? ['bookings@' + site] : []),
      number: {
        route, status: numStatus, value: num, existing, paid,
        approval: numStatus === 'live' || numStatus === 'buying' || numStatus === 'stuck'
          ? { by: pick(r, ['Kyel', 'Tony']), at: iso(numStatus === 'live' ? created + 2 * DAY : now - 26 * DAY), until: iso(numStatus === 'live' ? created + 32 * DAY : now + (numStatus === 'buying' ? 4 : 20) * DAY), cap: '£3.00', used: numStatus === 'live', bundle: 'BU' + Math.floor(r() * 1e9).toString(16), address: 'AD' + Math.floor(r() * 1e9).toString(16) }
          : null,
        error: numStatus === 'stuck' ? pick(r, ['Twilio said the regulatory bundle is still in review.', 'No numbers available for that area code.', 'Address SID does not match the bundle.']) : '',
        firstCall: route === 'forward' && live ? (fwdWaiting ? null : iso(created + 4 * DAY)) : null,
        docs: i === 13 ? { asked: iso(now - 3 * DAY), received: null, note: 'Proof of address for the business' } : null,
        history: []
      },
      controls: { safeMode: i === 26, bookings: kind === 'restaurant' || kind === 'salon', deposits: kind === 'restaurant' && r() < 0.3, allowance: 100 },
      daily, calls30, calls7, refused, allowanceHit,
      notes: i === 9 ? [{ id: 'n1', by: 'Tony', at: iso(now - 5 * DAY), text: 'Owner said they are closed for refurbishment until mid-December.' }] : [],
      deleteAt: null
    };
    if (i === 30) b.suspended = { by: 'Kyel', at: iso(now - 2 * DAY), reason: 'Card payment disputed and owner not answering emails.' };
    if (b.number.approval) b.number.history.push({ type: 'approved', by: b.number.approval.by, at: b.number.approval.at, detail: 'Cap ' + b.number.approval.cap + ' · 30 days' });
    if (numStatus === 'stuck') b.number.history.push({ type: 'failed', by: 'system', at: iso(now - 1 * DAY), detail: b.number.error });
    if (live) b.number.history.push({ type: 'bought', by: 'system', at: iso(created + 3 * DAY), detail: num });
    businesses.push(b);

    if (paid) {
      const reversed = i === 7 ? 'Refunded' : i === 19 ? 'Disputed' : i === 34 ? 'Subscription cancelled' : '';
      payments.push({ id: 'p' + id, biz: id, amount: 15, at: iso(created + 1 * DAY + Math.floor(r() * DAY)), type: '£15 number', status: reversed || 'Paid', review: reversed ? 'needed' : '', stripe: 'pi_' + Math.floor(r() * 1e12).toString(36) });
      if (live && ageDays > 31) payments.push({ id: 'p' + id + 'm', biz: id, amount: 15, at: iso(created + 31 * DAY), type: '£15 number', status: 'Paid', review: '', stripe: 'in_' + Math.floor(r() * 1e12).toString(36) });
    }
    // Calls for the last 7 days (the list page), and usage for the month.
    for (let d = 23; d < 30; d++) {
      for (let k = 0; k < daily[d]; k++) {
        const t = now - (29 - d) * DAY - Math.floor(r() * 12 * 36e5);
        const q = r();
        const outcome = q < 0.62 ? 'enquiry' : q < 0.9 && b.controls.bookings ? 'booking' : q < 0.97 ? 'enquiry' : 'error';
        calls.push({ id: 'c' + callId++, biz: id, at: iso(t), caller: '+44 7' + String(100 + Math.floor(r() * 899)) + ' ••• ' + String(100 + Math.floor(r() * 899)), secs: 25 + Math.floor(r() * 240), outcome, action: outcome === 'booking' ? r() < 0.4 : r() < 0.18, refused: false, firstWordsMs: 600 + Math.floor(r() * (outcome === 'error' ? 4000 : 900)) });
      }
    }
    for (let k = 0; k < refused; k++) calls.push({ id: 'c' + callId++, biz: id, at: iso(now - Math.floor(r() * 2 * DAY)), caller: '+44 7' + String(100 + Math.floor(r() * 899)) + ' ••• ' + String(100 + Math.floor(r() * 899)), secs: 0, outcome: 'refused', action: false, refused: true, firstWordsMs: 0 });
    const mins = Math.round(calls30 * (1.6 + r() * 1.4));
    if (live || calls30) usage.push({ biz: id, minutes: mins, model: +(mins * 0.045).toFixed(2), texts: Math.round(calls30 * 0.4), rental: 1.15, twilio: +(mins * 0.0135 + 1.15 + calls30 * 0.4 * 0.04).toFixed(2) });
    if (b.controls.bookings && live && r() < 0.5) {
      followups.push({ id: 'f' + id, biz: id, kind: 'check', at: iso(now - Math.floor(r() * 3) * DAY - Math.floor(r() * DAY)), detail: 'Booking text for ' + (kind === 'salon' ? pick(r, ['Tuesday 10:30, cut and colour', 'Saturday 11:00, gel nails', 'Friday 4pm, skin fade']) : pick(r, ['Friday 7pm, table for 4', 'Saturday 1pm, 2 people', 'Thursday 6pm, 6 people'])) + ' couldn’t confirm the time with the caller.', status: 'open' });
    }
    if (live && r() < 0.18) followups.push({ id: 'e' + id, biz: id, kind: r() < 0.7 ? 'bounce' : 'complaint', at: iso(now - Math.floor(r() * 5) * DAY), detail: 'Follow-up email to ' + pick(r, ['sarah.b@gmail.com', 'mike_t@hotmail.co.uk', 'j.okon@yahoo.com', 'lucy.r@outlook.com']) + (r() < 0.7 ? ' bounced: mailbox not found.' : ' was marked as spam.'), status: 'open' });
    if (b.controls.bookings && live && r() < 0.3) followups.push({ id: 'w' + id, biz: id, kind: 'waiting', at: iso(now - (26 + Math.floor(r() * 40)) * 36e5), detail: 'Booking request still in Needs You for the owner.', status: 'open' });
  }
  calls.sort((a, b) => (a.at < b.at ? 1 : -1));
  payments.sort((a, b) => (a.at < b.at ? 1 : -1));

  // Issues raised from the state above (the doc's issue types).
  const issues = [];
  let iid = 1;
  const add = (type, biz, sev, at, detail, extra = {}) => issues.push({ id: 'i' + iid++, type, biz, severity: sev, status: 'open', assignee: '', at, detail, notes: [], ...extra });
  for (const b of businesses) {
    const nb = b.number;
    if (nb.status === 'waiting') add('approval', b.id, 'medium', iso(Date.parse(b.created) + DAY), 'Paid £15 and chose ' + (nb.route === 'forward' ? 'forwarding' : 'a new number') + '. Waiting for the team to approve.');
    if (nb.status === 'stuck') add('stuck', b.id, 'high', iso(now - DAY), nb.error);
    if (nb.docs && !nb.docs.received) add('docs', b.id, 'medium', nb.docs.asked, 'Twilio asked for: ' + nb.docs.note + '.');
    if (nb.firstCall === null && nb.route === 'forward' && nb.status === 'live') add('forward', b.id, 'medium', iso(Date.parse(b.created) + 4 * DAY), 'Number is live, but no real forwarded call has reached Klaro yet.');
    if (b.allowanceHit) add('allowance', b.id, 'medium', iso(now - 5 * 36e5), b.refused + ' calls refused after passing 100 calls in 24 hours.');
    if (nb.approval && nb.status === 'buying') add('expiring', b.id, 'low', iso(now - DAY), 'Approval ends in 4 days and no number has been bought yet.');
  }
  for (const p of payments) if (p.review === 'needed') add('reversed', p.biz, 'high', iso(now - 2 * DAY), 'The £15 payment was ' + p.status.toLowerCase() + ' in Stripe. Decide: keep the number or release it.');
  for (const f of followups) if (f.kind === 'check') add('unclear', f.biz, 'low', f.at, f.detail);
  for (const f of followups) if (f.kind === 'bounce' || f.kind === 'complaint') add('bounce', f.biz, f.kind === 'complaint' ? 'medium' : 'low', f.at, f.detail);
  add('system', null, 'high', iso(now - 3 * 36e5), 'Twilio balance is £38.20, below the £50 alert level.');
  add('system', businesses[4].id, 'medium', iso(now - 9 * 36e5), 'Webhook from Twilio failed 3 times (502) for a call status update.');
  issues[1].status = 'progress'; issues[1].assignee = 'Tony';
  issues[1].notes.push({ by: 'Tony', at: iso(now - 4 * 36e5), text: 'Asked Twilio support why the bundle is still in review.' });
  issues.sort((a, b) => (a.at < b.at ? 1 : -1));

  const waitlist = Array.from({ length: 34 }, (_, k) => {
    const kind = pick(r, Object.keys(KINDS)); const nm = pick(r, NAMES[kind]); const f = pick(r, FIRST); const l = pick(r, LAST);
    const st = k < 9 ? 'New' : k < 15 ? 'Contacted' : k < 20 ? 'Invited' : k < 30 ? 'Signed up' : 'Not a fit';
    return { id: 'w' + k, at: iso(now - k * 1.7 * DAY - Math.floor(r() * DAY)), name: f + ' ' + l, business: nm + (r() < 0.3 ? ' ' + pick(r, CITIES)[0] : ''), email: f.toLowerCase() + '.' + l.toLowerCase() + '@' + (r() < 0.5 ? 'gmail.com' : slug(nm) + '.co.uk'), phone: '07' + String(100000000 + Math.floor(r() * 899999999)), wants: pick(r, ['Missed calls at dinner service', 'Out-of-hours emergencies', 'Booking appointments', 'Taking messages while on a job', 'Answering prices and opening hours']), updates: r() < 0.7, status: st, notes: [] };
  });

  const staff = [
    { email: 'kyel@klaro.call', name: 'Kyel', role: 'admin', added: iso(now - 70 * DAY), lastIn: iso(now - 2 * 36e5) },
    { email: 'peace@klaro.call', name: 'Peace', role: 'admin', added: iso(now - 60 * DAY), lastIn: iso(now - 20 * 6e4) },
    { email: 'tony@klaro.call', name: 'Tony', role: 'approver', added: iso(now - 55 * DAY), lastIn: iso(now - 26 * 36e5) },
    { email: 'goodness@klaro.call', name: 'Goodness', role: 'viewer', added: iso(now - 20 * DAY), lastIn: iso(now - 4 * DAY) }
  ];

  const audit = [];
  let aid = 1;
  const log = (who, action, biz, before, after, reason, at) => audit.push({ id: 'a' + aid++, at, who, action, biz, before, after, reason });
  for (const b of businesses) {
    if (b.number.approval) log(b.number.approval.by, 'Approved for a number', b.id, 'Waiting for approval', 'Approved · cap ' + b.number.approval.cap, 'Bundle and address checked in Twilio', b.number.approval.at);
    if (b.number.status === 'live') log('system', 'Bought and connected number', b.id, '', b.number.value, '', iso(Date.parse(b.created) + 3 * DAY));
    if (b.suspended) log('Kyel', 'Suspended business', b.id, 'Active', 'Suspended', b.suspended.reason, b.suspended.at);
    if (b.controls.safeMode) log('Tony', 'Turned safe mode on', b.id, 'Off', 'On', 'Owner asked to pause new bookings while short-staffed', iso(now - 6 * DAY));
    if (b.test) log('Peace', 'Marked as test business', b.id, 'Customer', 'Test', 'Team member’s own test account', iso(Date.parse(b.created) + 36e5));
  }
  for (const p of staff) log(p.name, 'Signed in', null, '', '', '', p.lastIn);
  audit.sort((a, b) => (a.at < b.at ? 1 : -1));

  const twilio = { maxNumbers: 40, budget: 250, spend: +usage.reduce((a, u) => a + u.twilio, 0).toFixed(2), balance: 38.2, alertAt: 50, maxPrice: 3 };
  const settings = { allowance: 100, safeAll: false, safeSchedule: [{ from: '23 Dec 18:00', to: '27 Dec 09:00', on: false }, { from: '30 Dec 18:00', to: '2 Jan 09:00', on: false }] };

  return { v: 3, now: iso(now), businesses, calls, payments, followups, usage, issues, waitlist, staff, audit, twilio, settings };
}

/* ---------- helpers shared by pages ---------- */
export const bizName = (b) => (b ? b.name || 'Setup not finished' : 'Klaro system');
export const money = (n) => '£' + (Math.round(n * 100) / 100).toLocaleString('en-GB', { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
export const fmtDate = (s) => new Date(s).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', timeZone: 'Europe/London' });
export const fmtTime = (s) => new Date(s).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/London' });
export const fmtWhen = (s, now = Date.now()) => {
  const d = now - Date.parse(s);
  if (d < 6e4) return 'just now';
  if (d < 36e5) return Math.round(d / 6e4) + ' min ago';
  if (d < DAY) return Math.round(d / 36e5) + 'h ago';
  if (d < 7 * DAY) return Math.round(d / DAY) + 'd ago';
  return fmtDate(s);
};
export const NUM = {
  none: ['No number yet', 't-grey'], waiting: ['Waiting for approval', 't-amber'], buying: ['Approved · buying', 't-violet'], stuck: ['Stuck purchase', 't-red'],
  live: ['Live', 't-green'], released: ['Released', 't-grey']
};
export const ROUTE = { new: 'New number', forward: 'Forwarding', later: 'Decide later' };
export const ISSUE = {
  approval: 'Waiting for approval', stuck: 'Stuck purchase', expiring: 'Approval expiring', docs: 'Identity documents', reversed: 'Reversed payment',
  forward: 'First forwarded call', allowance: 'Call allowance reached', unclear: 'Unclear text or email', bounce: 'Email bounce or complaint', system: 'System alert'
};
export const SEV = { high: ['High', 't-red'], medium: ['Medium', 't-amber'], low: ['Low', 't-grey'] };
export const ISTATUS = { open: ['Open', 't-amber'], progress: ['In progress', 't-violet'], handled: ['Handled', 't-green'] };
export const OUTCOME = { enquiry: 'Enquiry', booking: 'Booking request', refused: 'Refused (allowance)', error: 'Error' };
export const bizStatus = (b) => (b.deleteAt ? ['Deleting', 't-red'] : b.status === 'suspended' ? ['Suspended', 't-red'] : b.setupStep < 6 ? ['Setting up', 't-amber'] : b.number.status === 'live' ? ['Live', 't-green'] : ['Active', 't-violet']);
