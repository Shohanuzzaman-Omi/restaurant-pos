// Restaurant POS online database — deploy on a NEW Google Sheet only
// ("Restaurant POS — HQ"). Separate from Super Shop POS sheets/scripts.
//
// Setup (operator, once):
// 1. Create the Sheet, Extensions > Apps Script, paste this file.
// 2. Project Settings > Script Properties: set ADMIN_KEY to a long secret.
//    The key lives ONLY there — never in this repo, the POS, or chat.
// 3. Run setup() once. Deploy > Web App (Execute as: Me, Access: Anyone).
// 4. Put the Web App URL in backend management (a future run wires the POS
//    sync queue to it). Until then backend.html + POS share one browser.
//
// Rules mirrored from the POS: no public account creation; real restaurants
// are created only by admin actions; each restaurant is isolated by code;
// a new restaurant starts blank; orders are append-only with idempotency.
const TABS = {
  Restaurants: ['code', 'name', 'ownerName', 'ownerSalt', 'ownerPinHash', 'planMonths', 'startAt', 'expiresAt', 'active', 'createdAt'],
  Staff: ['restaurantCode', 'staffId', 'name', 'role', 'salt', 'pinHash', 'active'],
  Orders: ['id', 'restaurantCode', 'table', 'type', 'subtotal', 'discount', 'vat', 'service', 'total', 'method', 'status', 'at', 'by'],
  OrderItems: ['orderId', 'restaurantCode', 'name', 'portion', 'qty', 'price'],
  Payments: ['orderId', 'restaurantCode', 'method', 'paid', 'change', 'at'],
  Audit: ['restaurantCode', 'at', 'by', 'action'],
  SyncLog: ['eventId', 'restaurantCode', 'action', 'at']
};
const PLAN_MONTHS = [1, 3, 6, 12, 24];
const GRACE_DAYS = 7;

function setup() {
  const ss = SpreadsheetApp.getActive();
  Object.keys(TABS).forEach(function (name) {
    let sh = ss.getSheetByName(name);
    if (!sh) sh = ss.insertSheet(name);
    if (sh.getLastRow() === 0) sh.appendRow(TABS[name]);
  });
  return 'ok';
}
function out_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}
function doGet() { return out_({ ok: true, service: 'restaurant-pos', version: 2 }); }
function sheet_(name) { return SpreadsheetApp.getActive().getSheetByName(name); }
function rows_(name) {
  const values = sheet_(name).getDataRange().getValues();
  const head = values.shift() || [];
  return values.filter(function (r) { return r.join('') !== ''; }).map(function (r, i) {
    const o = { _row: i + 2 };
    head.forEach(function (h, j) { o[h] = r[j]; });
    return o;
  });
}
function hashPin_(salt, pin) {
  const bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, salt + ':' + pin, Utilities.Charset.UTF_8);
  return bytes.map(function (b) { return ('0' + (b & 0xff).toString(16)).slice(-2); }).join('');
}
function addMonths_(date, months) {
  const d = new Date(date); const day = d.getDate();
  d.setMonth(d.getMonth() + months);
  if (d.getDate() < day) d.setDate(0);
  return d;
}
function status_(r, now) {
  if (String(r.active) === 'false') return 'inactive';
  const exp = new Date(r.expiresAt).getTime();
  if (now <= exp) return 'active';
  if (now <= exp + GRACE_DAYS * 864e5) return 'grace';
  return 'expired';
}
function findRestaurant_(code) {
  const c = String(code || '').trim().toUpperCase();
  return rows_('Restaurants').filter(function (r) { return String(r.code).toUpperCase() === c; })[0] || null;
}
function isAdmin_(d) {
  const key = PropertiesService.getScriptProperties().getProperty('ADMIN_KEY');
  return !!key && d.adminKey === key;
}

function doPost(e) {
  let d = {};
  try { d = JSON.parse(e.postData.contents || '{}'); } catch (err) { return out_({ ok: false, error: 'bad_json' }); }
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const now = Date.now();
    if (d.action === 'adminCreateRestaurant') {
      if (!isAdmin_(d)) return out_({ ok: false, error: 'unauthorized' });
      const code = String(d.code || '').trim().toUpperCase();
      if (!code || code === 'DEMO') return out_({ ok: false, error: 'bad_code' });
      if (findRestaurant_(code)) return out_({ ok: false, error: 'code_exists' });
      if (!/^\d{4,6}$/.test(String(d.ownerPin || ''))) return out_({ ok: false, error: 'bad_pin' });
      const months = PLAN_MONTHS.indexOf(+d.planMonths) >= 0 ? +d.planMonths : 1;
      const salt = Utilities.getUuid().slice(0, 12);
      const start = new Date(now);
      sheet_('Restaurants').appendRow([code, d.name, d.ownerName, salt, hashPin_(salt, String(d.ownerPin)),
        months, start.toISOString(), addMonths_(start, months).toISOString(), true, start.toISOString()]);
      sheet_('Audit').appendRow([code, start.toISOString(), 'backend', 'Restaurant created']);
      return out_({ ok: true, code: code });
    }
    if (d.action === 'adminExtend') {
      if (!isAdmin_(d)) return out_({ ok: false, error: 'unauthorized' });
      const r = findRestaurant_(d.code);
      if (!r) return out_({ ok: false, error: 'not_found' });
      const months = PLAN_MONTHS.indexOf(+d.months) >= 0 ? +d.months : 1;
      const exp = new Date(r.expiresAt);
      const base = exp.getTime() > now ? exp : new Date(now);
      const next = addMonths_(base, months).toISOString();
      sheet_('Restaurants').getRange(r._row, 8).setValue(next); // expiresAt
      sheet_('Restaurants').getRange(r._row, 9).setValue(true); // active
      return out_({ ok: true, expiresAt: next });
    }
    if (d.action === 'adminList') {
      if (!isAdmin_(d)) return out_({ ok: false, error: 'unauthorized' });
      return out_({ ok: true, restaurants: rows_('Restaurants').map(function (r) {
        return { code: r.code, name: r.name, ownerName: r.ownerName, planMonths: r.planMonths,
          expiresAt: r.expiresAt, active: String(r.active) !== 'false', status: status_(r, now) };
      }) });
    }
    if (d.action === 'verify') {
      const r = findRestaurant_(d.code);
      if (!r) return out_({ ok: false, error: 'not_found' });
      const st = status_(r, now);
      if (st === 'expired' || st === 'inactive') return out_({ ok: false, error: st, expiresAt: r.expiresAt });
      if (hashPin_(String(r.ownerSalt), String(d.pin || '')) !== String(r.ownerPinHash)) {
        return out_({ ok: false, error: 'wrong_pin' });
      }
      return out_({ ok: true, code: r.code, name: r.name, ownerName: r.ownerName, status: st, expiresAt: r.expiresAt });
    }
    if (d.action === 'syncOrder') {
      const r = findRestaurant_(d.restaurantCode);
      if (!r) return out_({ ok: false, error: 'not_found' });
      const st = status_(r, now);
      if (st === 'expired' || st === 'inactive') return out_({ ok: false, error: st });
      const eventId = String(d.eventId || d.id || '');
      if (!eventId) return out_({ ok: false, error: 'missing_event_id' });
      const seen = rows_('SyncLog').some(function (x) { return String(x.eventId) === eventId; });
      if (seen) return out_({ ok: true, duplicate: true }); // idempotent retry
      sheet_('Orders').appendRow([d.id, r.code, d.table, d.type, d.subtotal, d.discount, d.vat,
        d.service, d.total, d.method, d.status, d.at, d.by]);
      (d.items || []).forEach(function (i) {
        sheet_('OrderItems').appendRow([d.id, r.code, i.name, i.portion || 'full', i.qty, i.price]);
      });
      sheet_('SyncLog').appendRow([eventId, r.code, 'syncOrder', new Date(now).toISOString()]);
      return out_({ ok: true });
    }
    return out_({ ok: false, error: 'unknown_action' });
  } finally {
    lock.releaseLock();
  }
}
