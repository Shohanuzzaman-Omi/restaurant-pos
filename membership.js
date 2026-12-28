// Restaurant POS membership + tenancy (run 7).
// No public account creation: the public POS carries exactly one demo
// account (Shohan, Owner, demo data only, sync off). Real restaurants are
// created only in the separate backend management page (backend.html),
// which sets the restaurant code, the first Owner PIN and the plan term.
const PLAN_MONTHS = [1, 3, 6, 12, 24];
const GRACE_DAYS = 7;
const DEMO_CODE = 'DEMO';
const DEMO_ACCOUNT = { id: 'demo-shohan', name: 'Shohan', role: 'Owner', demo: true, active: true };
const BACKEND_KEY = 'restaurant_pos_backend_v1';

function normalizeCode(code) {
  return String(code || '').trim().toUpperCase().replace(/[^A-Z0-9-]/g, '');
}
function isDemoCode(code) { return normalizeCode(code) === DEMO_CODE; }
// Demo keeps its historic key; every real restaurant gets its own blank,
// isolated storage key, so demo menu/orders can never leak into a client.
function tenantKey(code) {
  const c = normalizeCode(code);
  return (!c || c === DEMO_CODE) ? 'restaurant_pos_v1' : 'restaurant_pos_tenant_' + c;
}
function addMonths(date, months) {
  const d = new Date(date);
  const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0); // e.g. Jan 31 + 1 month -> Feb 28
  return d;
}
function planExpiry(startAt, months) {
  const m = PLAN_MONTHS.includes(+months) ? +months : 1;
  return addMonths(startAt, m).toISOString();
}
// active -> grace (GRACE_DAYS, still usable, warning shown) -> expired (blocked)
function membershipStatus(restaurant, now) {
  if (!restaurant) return 'missing';
  if (restaurant.active === false) return 'inactive';
  const t = (now ? new Date(now) : new Date()).getTime();
  const exp = new Date(restaurant.expiresAt).getTime();
  if (isNaN(exp)) return 'expired';
  if (t <= exp) return 'active';
  if (t <= exp + GRACE_DAYS * 864e5) return 'grace';
  return 'expired';
}
function daysLeft(restaurant, now) {
  const t = (now ? new Date(now) : new Date()).getTime();
  return Math.ceil((new Date(restaurant.expiresAt).getTime() - t) / 864e5);
}
// Renewing early keeps the remaining days: extend from expiry, not from today.
// Renewing after expiry (or in grace) starts from today.
function extendExpiry(restaurant, months, now) {
  const t = now ? new Date(now) : new Date();
  const exp = new Date(restaurant.expiresAt);
  const base = exp > t ? exp : t;
  const m = PLAN_MONTHS.includes(+months) ? +months : 1;
  return addMonths(base, m).toISOString();
}
function reduceExpiry(restaurant, months) {
  return addMonths(new Date(restaurant.expiresAt), -Math.max(1, +months || 1)).toISOString();
}
function readBackend(storage) {
  try {
    const b = JSON.parse(storage.getItem(BACKEND_KEY));
    if (b && Array.isArray(b.restaurants)) return b;
  } catch (e) { /* fall through to empty registry */ }
  return { operator: null, restaurants: [] };
}
function findRestaurant(storage, code) {
  const c = normalizeCode(code);
  return readBackend(storage).restaurants.find(r => normalizeCode(r.code) === c) || null;
}
if (typeof module !== 'undefined') module.exports = {
  PLAN_MONTHS, GRACE_DAYS, DEMO_CODE, DEMO_ACCOUNT, BACKEND_KEY,
  normalizeCode, isDemoCode, tenantKey, addMonths, planExpiry,
  membershipStatus, daysLeft, extendExpiry, reduceExpiry, readBackend, findRestaurant
};
