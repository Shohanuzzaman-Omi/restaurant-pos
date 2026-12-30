// Restaurant POS online sales + website sync (v15, অমি direct order
// 2026-12-30): the restaurant takes its OWN online food orders — menu
// syncs to its website/order page, orders come back into this POS — so
// clients do not need Foodpanda/other delivery platforms.
// Honest limits: no real-time push. The POS polls the API link every
// ~20s while open (and on demand); status changes queue offline and
// retry. Prices are always re-taken from the POS menu on import, never
// trusted from the website. Pure functions, Node-testable.
const ONLINE_STATUSES = ['new', 'confirmed', 'preparing', 'delivered', 'cancelled'];
const ONLINE_TRANSITIONS = {
  new: ['confirmed', 'cancelled'],
  confirmed: ['preparing', 'cancelled'],
  preparing: ['delivered', 'cancelled'],
  delivered: [],
  cancelled: []
};
function canOnlineTransition(from, to) {
  return (ONLINE_TRANSITIONS[from] || []).includes(to);
}
// Kitchen moves cooking forward; Billing/Owner confirm, cancel, deliver+collect.
function onlineActionsFor(role, status) {
  const all = ONLINE_TRANSITIONS[status] || [];
  if (role === 'Kitchen') return all.filter(a => a === 'preparing');
  if (role === 'Owner' || role === 'Billing') return all.slice();
  return [];
}
function genApiKey(rand) {
  const r = rand || Math.random;
  let k = 'rst_';
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';
  for (let i = 0; i < 24; i++) k += chars[Math.floor(r() * chars.length)];
  return k;
}
function websiteApiLink(baseUrl, code, apiKey) {
  const base = String(baseUrl || '').trim().replace(/\?+$/, '');
  if (!base || !code || !apiKey) return '';
  return base + (base.includes('?') ? '&' : '?') +
    'action=menu&code=' + encodeURIComponent(code) + '&key=' + encodeURIComponent(apiKey);
}
function parseWebsiteApiLink(link) {
  const m = String(link || '').trim().match(/^(https?:\/\/[^?#\s]+)(?:\?([^#\s]*))?/);
  if (!m) return { ok: false, baseUrl: '', code: '', apiKey: '' };
  const q = {};
  (m[2] || '').split('&').forEach(p => {
    const i = p.indexOf('=');
    if (i > 0) q[decodeURIComponent(p.slice(0, i))] = decodeURIComponent(p.slice(i + 1));
  });
  const code = String(q.code || q.restaurantCode || '').toUpperCase();
  const apiKey = String(q.key || q.apiKey || '');
  return { ok: !!(m[1] && code && apiKey), baseUrl: m[1], code, apiKey };
}
// Only published + available items leave the POS. No cost, no PINs.
function menuPayload(menu, settings, code) {
  const items = (menu || [])
    .filter(m => m && m.publishOnline !== false && m.available !== false)
    .map(m => ({
      id: m.id, name: m.name, cat: m.cat || 'Main', time: m.time || 10,
      photo: /^https?:\/\//.test(m.photo || '') ? m.photo : '',
      portions: {
        quarter: m.portions && m.portions.quarter ? +m.portions.quarter : null,
        half: m.portions && m.portions.half ? +m.portions.half : null,
        full: +(m.portions ? m.portions.full : m.price) || 0
      }
    }))
    .filter(m => m.portions.full > 0);
  return {
    restaurant: (settings && settings.name) || 'Restaurant',
    code: code || '',
    deliveryCharge: Math.max(0, +(settings && settings.deliveryCharge) || 0),
    freeDeliveryAbove: Math.max(0, +(settings && settings.freeDeliveryAbove) || 0),
    whatsapp: String((settings && settings.whatsapp) || '').replace(/\D/g, ''),
    items
  };
}
function fingerprint(text) {
  let h = 5381;
  const s = String(text || '');
  for (let i = 0; i < s.length; i++) h = ((h * 33) ^ s.charCodeAt(i)) >>> 0;
  return 'fp' + h.toString(36) + '_' + s.length;
}
function normalizeBdPhone(raw) {
  let p = String(raw || '').replace(/[^\d+]/g, '');
  const bn = '০১২৩৪৫৬৭৮৯';
  p = p.replace(/[০-৯]/g, d => bn.indexOf(d));
  if (p.startsWith('+880')) p = '0' + p.slice(4);
  else if (p.startsWith('880')) p = '0' + p.slice(3);
  return /^01[3-9]\d{8}$/.test(p) ? p : '';
}
// Reprice every line from the POS menu (by id, else exact name).
// Client-sent prices are ignored. Unknown/unavailable items reject.
function normalizeOnlineOrder(raw, menu, settings) {
  raw = raw || {};
  const name = String(raw.customer || raw.name || '').trim();
  const phone = normalizeBdPhone(raw.phone);
  const address = String(raw.address || '').trim();
  if (!name) return { ok: false, error: 'name_required' };
  if (!phone) return { ok: false, error: 'phone_invalid' };
  if (!address) return { ok: false, error: 'address_required' };
  const lines = Array.isArray(raw.items) ? raw.items : [];
  if (!lines.length) return { ok: false, error: 'items_required' };
  const items = [];
  for (const line of lines) {
    const qty = Math.min(99, Math.max(1, parseInt(line.qty, 10) || 0));
    if (!qty) return { ok: false, error: 'qty_invalid' };
    const portion = ['quarter', 'half', 'full'].includes(line.portion) ? line.portion : 'full';
    const m = (menu || []).find(x => x.id === line.id) ||
      (menu || []).find(x => String(x.name).toLowerCase() === String(line.name || '').trim().toLowerCase());
    if (!m || m.available === false || m.publishOnline === false) {
      return { ok: false, error: 'item_unavailable:' + (line.name || line.id || '?') };
    }
    const price = portion === 'full'
      ? +(m.portions ? m.portions.full : m.price)
      : +(m.portions && m.portions[portion]);
    if (!price || price <= 0) return { ok: false, error: 'portion_unavailable:' + m.name };
    const hasPortions = !!(m.portions && (m.portions.quarter || m.portions.half));
    const found = items.find(i => i.id === m.id && i.portion === portion);
    if (found) found.qty += qty;
    else items.push({ id: m.id, name: m.name, portion, hasPortions, qty, price, time: m.time || 10 });
  }
  const sub = items.reduce((a, i) => a + i.price * i.qty, 0);
  const vat = sub * (+(settings && settings.vat) || 0) / 100;
  const service = sub * (+(settings && settings.service) || 0) / 100;
  let delivery = Math.max(0, +(settings && settings.deliveryCharge) || 0);
  const freeAbove = Math.max(0, +(settings && settings.freeDeliveryAbove) || 0);
  if (freeAbove > 0 && sub >= freeAbove) delivery = 0;
  return {
    ok: true,
    order: {
      clientOrderId: String(raw.clientOrderId || raw.id || ''),
      source: String(raw.source || 'Website'),
      customer: name, phone, address,
      note: String(raw.note || '').trim(),
      items, sub, vat, service, delivery,
      total: sub + vat + service + delivery,
      status: ONLINE_STATUSES.includes(raw.status) ? raw.status : 'new',
      at: raw.at && !isNaN(new Date(raw.at)) ? new Date(raw.at).toISOString() : new Date().toISOString()
    }
  };
}
// Dedupe by clientOrderId (or phone+total+minute when the site sent none).
function onlineDedupeKey(o) {
  return o.clientOrderId
    ? 'id:' + o.clientOrderId
    : 'k:' + o.phone + '|' + Math.round(o.total) + '|' + String(o.at).slice(0, 16);
}
function importOnlineOrders(existing, raws, menu, settings, nextSeq) {
  const seen = new Set((existing || []).map(onlineDedupeKey));
  const added = [], rejected = [];
  let duplicates = 0, seq = nextSeq || 1;
  (raws || []).forEach(raw => {
    const r = normalizeOnlineOrder(raw, menu, settings);
    if (!r.ok) { rejected.push({ raw, error: r.error }); return; }
    const key = onlineDedupeKey(r.order);
    if (seen.has(key)) { duplicates++; return; }
    seen.add(key);
    r.order.id = 'ON-' + (seq++);
    added.push(r.order);
  });
  return { added, duplicates, rejected, nextSeq: seq };
}
// Offline queue: status/menu events retry until the API acks them.
function enqueueSync(queue, event) {
  const q = (queue || []).slice();
  const key = event.type + ':' + (event.orderId || event.fingerprint || '');
  const i = q.findIndex(e => e.type + ':' + (e.orderId || e.fingerprint || '') === key);
  if (i >= 0) q[i] = event; else q.push(event);
  return q.slice(-100);
}
function ackSync(queue, event) {
  const key = event.type + ':' + (event.orderId || event.fingerprint || '');
  return (queue || []).filter(e => e.type + ':' + (e.orderId || e.fingerprint || '') !== key);
}
function onlineSummary(orders) {
  const list = orders || [];
  const by = s => list.filter(o => o.status === s);
  const delivered = by('delivered');
  return {
    new: by('new').length, confirmed: by('confirmed').length,
    preparing: by('preparing').length, delivered: delivered.length,
    cancelled: by('cancelled').length,
    deliveredTotal: delivered.reduce((a, o) => a + (o.total || 0), 0),
    pendingTotal: list.filter(o => ['new', 'confirmed', 'preparing'].includes(o.status))
      .reduce((a, o) => a + (o.total || 0), 0)
  };
}
if (typeof module !== 'undefined') module.exports = {
  ONLINE_STATUSES, ONLINE_TRANSITIONS, canOnlineTransition, onlineActionsFor,
  genApiKey, websiteApiLink, parseWebsiteApiLink, menuPayload, fingerprint,
  normalizeBdPhone, normalizeOnlineOrder, onlineDedupeKey,
  importOnlineOrders, enqueueSync, ackSync, onlineSummary
};
