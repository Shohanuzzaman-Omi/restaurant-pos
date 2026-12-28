# Restaurant POS — upgrade log (10 production updates)

Separate from Super Shop POS: separate repo, separate storage key `restaurant_pos_v1`, separate database plan. Super Shop POS is not touched by these runs.

## Run 1 — 2026-12-28 — Security: staff PIN login & roles
- First-run owner setup (name + own 4–6 digit PIN). No default PIN in code, repo or chat.
- Staff login with per-staff salted SHA-256 PIN hash; wrong PIN counted, 5 wrong = 60s lockout.
- Roles: Owner (all), Manager (menu/reports/settings, no staff), Cashier (tables/order/bill/reports), Waiter (tables/order/kitchen, no bill), Kitchen (kitchen only). Tabs and actions gated by role.
- Owner-only staff management in Settings: add staff, reset PIN, activate/deactivate (last owner protected, cannot deactivate self).
- Session expiry: Owner/Manager 8h, Cashier/Waiter/Kitchen 12h; manual Lock button.
- Activity/audit log (sign-in, wrong PIN, staff changes, KOT, bill paid, settings) in Settings.
- English default for new installs (full EN/BN toggle completion is a later run).
- Tests: 29 Node checks pass + DOM flow test (setup → add kitchen staff → lock → wrong PIN rejected → kitchen login sees only kitchen tab → audit recorded).
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ (repo Shohanuzzaman-Omi/restaurant-pos already existed, Pages main/root; commits da7aedd, 8169787, c7bc603; deployed 2026-12-28 15:50 +06; first-setup owner screen verified live, no PIN entered).

## Run 2 — 2026-12-28 — Complete EN/BN toggle (English default, no mixed UI)
- New `i18n.js`: 104-key dictionary, exact EN/BN key parity enforced by test; every static label, placeholder, toast, table/KOT/report/staff string, role, order status and order type goes through it. Old tab-only translation and the mixed Bangla cart hint removed.
- English is the default for new installs and enforced for any invalid saved value; language toggle now also on the login/setup screen (before sign-in), `html lang` switches with it.
- Menu item names, categories and audit entries are user data and stay as entered; payment method values stay Cash/bKash/Nagad/Card internally (labels translated).
- Cache-bust v3 (`app.js?v=3`, `i18n.js?v=3`, service worker `restaurant-pos-v3` precaches i18n.js).
- Tests: 52 Node checks pass (parity, every used key exists, no hardcoded English toast, no mixed hint) + DOM flow test (EN setup → BN via login toggle → EN → owner setup → BN tabs/cart/placeholder/stats/role chip with zero English leftovers → EN with zero Bangla leftovers).
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ (commits 0bb2925 root + ffb3eb8 tests, Pages deployed 2026-12-28 15:59 +06). Live check found the setup-screen language button hidden and EN→BN needing reload; fixed same run (visible toggle in setup card, instant re-render, startup translation; commit c859f86, deployed 16:04 +06, setup card verified switching EN↔BN instantly by mouse, no PIN entered, left in English). Repo copy of this publish line syncs next run.

## Run 3 — 2026-12-28 — Discount option + automation bridges
- New `billing.js` pure math: discount (% or fixed ৳) on subtotal, VAT + service charge recalculated on the discounted amount; discount never exceeds subtotal.
- Cart discount UI (billing roles only — Owner/Manager/Cashier; hidden for Waiter/Kitchen): %/৳ toggle, value input, 0/5/10/15% quick chips. Editing discount or paid amount updates totals and change/due instantly without losing input focus.
- Cashier discount cap: Settings "Cashier max discount %" (default 20, Owner/Manager set it, uncapped themselves); over-limit discount is capped with a visible hint. Changing the limit bridges to the live cart on save.
- Bridges: order record stores discount/type/value, table card + reports use the bridged total, Reports gains "Total discount" stat and per-order discount, CSV now carries subtotal/discount/VAT/service/total/method, audit log notes the discount on bill paid. Discount resets after checkout/KOT/clear.
- Full EN/BN labels for all new strings (parity test still passes); cache-bust v4, service worker `restaurant-pos-v4` precaches billing.js.
- Tests: 72 Node checks pass (numeric billing cases: %/fixed/cap/subtotal ceiling/change-due) + DOM flow test (owner 10% → ৳594 total, owner uncapped 50%, due bridge, cashier 50% capped to 20% = ৳120, paid order total ৳528, reports + audit bridged, discount reset).
