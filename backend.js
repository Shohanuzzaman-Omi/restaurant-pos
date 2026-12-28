// Restaurant POS backend management (run 7) — operator only, separate page.
// Real restaurant access is created ONLY here: restaurant code + first
// Owner PIN + plan term. The public POS has no account creation form and
// carries only the Shohan demo account. Registry lives under its own key;
// each restaurant's POS data lives under its own blank tenant key.
const $b = id => document.getElementById(id);
const pinOkB = p => /^\d{4,6}$/.test(p || '');
const newSaltB = () => Math.random().toString(36).slice(2) + Date.now().toString(36);
async function hashPinB(salt, pin) {
  const data = salt + ':' + pin;
  if (crypto && crypto.subtle) {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(data));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('');
  }
  let h = 5381;
  for (const c of data) h = ((h * 33) ^ c.charCodeAt(0)) >>> 0;
  return 'fnv' + h.toString(16);
}
let B = readBackend(localStorage);
const saveB = () => localStorage.setItem(BACKEND_KEY, JSON.stringify(B));
function toastB(m) {
  const el = $b('toast');
  el.textContent = m; el.style.display = 'block';
  setTimeout(() => el.style.display = 'none', 2600);
}
const unlocked = () => sessionStorage.getItem('restaurant_pos_backend_unlocked') === '1';

const DEFAULT_OPERATOR_PIN = '1234';
async function operatorPinMatches(pin) {
  if (B.operator && B.operator.changedInSettings) return await hashPinB(B.operator.salt, pin) === B.operator.pinHash;
  return pin === DEFAULT_OPERATOR_PIN;
}
let failedAttempts = +(sessionStorage.getItem('restaurant_pos_backend_fails') || 0);
let lockedUntil = +(sessionStorage.getItem('restaurant_pos_backend_locked_until') || 0);
function renderLock() {
  $b('lockCard').hidden = unlocked();
  $b('backendMain').hidden = !unlocked();
  $b('lockTitle').textContent = 'Operator sign in';
  $b('opBtn').textContent = 'Unlock backend';
  if (unlocked()) renderBackend();
}
$b('opBtn').onclick = async () => {
  if (Date.now() < lockedUntil) return $b('lockMsg').textContent = 'Too many wrong codes. Try again in ' + Math.ceil((lockedUntil-Date.now())/1000) + ' seconds.';
  const pin = $b('opPin').value;
  if (!pinOkB(pin) || !(await operatorPinMatches(pin))) {
    failedAttempts++; sessionStorage.setItem('restaurant_pos_backend_fails', failedAttempts);
    if (failedAttempts >= 5) { lockedUntil = Date.now()+60000; sessionStorage.setItem('restaurant_pos_backend_locked_until', lockedUntil); failedAttempts=0; sessionStorage.setItem('restaurant_pos_backend_fails',0); }
    return $b('lockMsg').textContent = 'Wrong operator code.';
  }
  failedAttempts=0; sessionStorage.removeItem('restaurant_pos_backend_fails'); sessionStorage.removeItem('restaurant_pos_backend_locked_until');
  sessionStorage.setItem('restaurant_pos_backend_unlocked', '1');
  $b('opPin').value=''; $b('lockMsg').textContent=''; renderLock();
};
$b('changeOpPin').onclick = async () => {
  const cur=$b('curOpPin').value, next=$b('newOpPin').value, confirmPin=$b('newOpPin2').value;
  const msg=m=>$b('changePinMsg').textContent=m;
  if (!(await operatorPinMatches(cur))) return msg('Current PIN is wrong.');
  if (!pinOkB(next)) return msg('New PIN must be 4–6 digits.');
  if (next !== confirmPin) return msg('New PINs do not match.');
  const salt=newSaltB();
  B.operator={salt,pinHash:await hashPinB(salt,next),changedInSettings:true,changedAt:new Date().toISOString()};
  saveB(); ['curOpPin','newOpPin','newOpPin2'].forEach(id=>$b(id).value='');
  msg('Operator PIN changed. Use the new PIN next time.');
};
$b('lockBackend').onclick = () => { sessionStorage.removeItem('restaurant_pos_backend_unlocked'); renderLock(); };

function suggestCode(name) {
  const base = String(name || '').toUpperCase().replace(/[^A-Z0-9 ]/g, '').trim().split(/\s+/).slice(0, 2).join('-');
  return base ? base.slice(0, 14) : '';
}
$b('rName').addEventListener('input', () => {
  if (!$b('rCode').dataset.touched) $b('rCode').value = suggestCode($b('rName').value);
});
$b('rCode').addEventListener('input', () => { $b('rCode').dataset.touched = '1'; });

$b('createRest').onclick = async () => {
  const name = $b('rName').value.trim();
  const code = normalizeCode($b('rCode').value);
  const ownerName = $b('rOwner').value.trim();
  const pin = $b('rPin').value;
  const months = +$b('rPlan').value;
  const msg = m => $b('createMsg').textContent = m;
  if (!name) return msg('Enter the restaurant name.');
  if (!code || code.length < 3) return msg('Restaurant code needs at least 3 characters.');
  if (isDemoCode(code)) return msg('DEMO is reserved for the Shohan demo account.');
  if (B.restaurants.some(r => normalizeCode(r.code) === code)) return msg('That code already exists — pick another.');
  if (!ownerName) return msg('Enter the owner name.');
  if (!pinOkB(pin)) return msg('Owner PIN must be 4–6 digits.');
  const salt = newSaltB();
  const now = new Date();
  B.restaurants.push({
    code, name, ownerName, ownerSalt: salt, ownerPinHash: await hashPinB(salt, pin),
    planMonths: months, startAt: now.toISOString(), expiresAt: planExpiry(now, months),
    active: true, createdAt: now.toISOString()
  });
  saveB();
  ['rName', 'rCode', 'rOwner', 'rPin'].forEach(id => $b(id).value = '');
  delete $b('rCode').dataset.touched;
  msg('Created ' + name + ' (' + code + '). Give the owner the code + PIN privately; first POS sign-in starts blank.');
  renderBackend();
};

function bridgeOwnerPin(r) {
  // If the restaurant already signed in on this browser, keep its Owner
  // staff PIN in step with the backend reset (automation bridge).
  try {
    const key = tenantKey(r.code);
    const s = JSON.parse(localStorage.getItem(key));
    if (!s || !Array.isArray(s.staff)) return;
    const owner = s.staff.find(x => x.role === 'Owner');
    if (owner) { owner.salt = r.ownerSalt; owner.pinHash = r.ownerPinHash; localStorage.setItem(key, JSON.stringify(s)); }
  } catch (e) { /* tenant not created on this browser yet */ }
}
window.restExtend = code => {
  const r = B.restaurants.find(x => x.code === code); if (!r) return;
  r.expiresAt = extendExpiry(r, +$b('extendMonths').value);
  r.active = true; saveB(); renderBackend();
  toastB(r.name + ' extended to ' + new Date(r.expiresAt).toLocaleDateString());
};
window.restReduce = code => {
  const r = B.restaurants.find(x => x.code === code); if (!r) return;
  if (!confirm('Reduce ' + r.name + ' by 1 month?')) return;
  r.expiresAt = reduceExpiry(r, 1); saveB(); renderBackend();
};
window.restToggle = code => {
  const r = B.restaurants.find(x => x.code === code); if (!r) return;
  r.active = r.active === false ? true : false; saveB(); renderBackend();
};
window.restResetPin = async code => {
  const r = B.restaurants.find(x => x.code === code); if (!r) return;
  const p = prompt('New owner PIN for ' + r.name + ' (4–6 digits)');
  if (p === null) return;
  if (!pinOkB(p)) return toastB('PIN must be 4–6 digits.');
  r.ownerSalt = newSaltB();
  r.ownerPinHash = await hashPinB(r.ownerSalt, p);
  saveB(); bridgeOwnerPin(r); renderBackend();
  toastB('Owner PIN updated for ' + r.name);
};

function renderBackend() {
  const now = new Date();
  const st = B.restaurants.map(r => membershipStatus(r, now));
  const thisMonth = B.restaurants.filter(r => {
    const d = new Date(r.createdAt);
    return d.getFullYear() === now.getFullYear() && d.getMonth() === now.getMonth();
  }).length;
  const thisYear = B.restaurants.filter(r => new Date(r.createdAt).getFullYear() === now.getFullYear()).length;
  $b('backendStats').innerHTML =
    `<div class="stat"><b>${B.restaurants.length}</b>Restaurants</div>` +
    `<div class="stat"><b>${st.filter(s => s === 'active').length}</b>Active</div>` +
    `<div class="stat"><b>${st.filter(s => s === 'grace').length}</b>In grace (${GRACE_DAYS} days)</div>` +
    `<div class="stat"><b>${st.filter(s => s === 'expired' || s === 'inactive').length}</b>Expired / off</div>` +
    `<div class="stat"><b>${thisMonth} / ${thisYear}</b>Created this month / year</div>`;
  const q = ($b('searchRest').value || '').toLowerCase();
  const list = B.restaurants.filter(r => (r.name + ' ' + r.code).toLowerCase().includes(q));
  $b('restList').innerHTML = list.length ? list.map(r => {
    const s = membershipStatus(r, now);
    const left = daysLeft(r, now);
    return `<div class="rest-row"><span><b>${r.name}</b> <span class="chip-status st-${s}">${s}</span><br>
      <small class="muted">Code ${r.code} · Owner ${r.ownerName} · Plan ${r.planMonths} month(s)<br>
      Expires ${new Date(r.expiresAt).toLocaleDateString()} (${left >= 0 ? left + ' days left' : Math.abs(left) + ' days ago'})</small></span>
      <span class="rest-actions">
      <button onclick="restExtend('${r.code}')">Extend</button>
      <button onclick="restReduce('${r.code}')">−1 month</button>
      <button onclick="restResetPin('${r.code}')">Reset owner PIN</button>
      <button onclick="restToggle('${r.code}')">${r.active === false ? 'Activate' : 'Deactivate'}</button>
      </span></div>`;
  }).join('') : '<p class="muted">No restaurants yet. Create the first one above — the Shohan demo stays separate.</p>';
}
$b('searchRest').addEventListener('input', renderBackend);
$b('exportBackend').onclick = () => {
  const clean = {
    exportedAt: new Date().toISOString(),
    restaurants: B.restaurants.map(({ ownerSalt, ownerPinHash, ...r }) => r)
  };
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob([JSON.stringify(clean, null, 2)], { type: 'application/json' }));
  a.download = 'restaurant-pos-backend-export.json';
  a.click();
};
renderLock();
