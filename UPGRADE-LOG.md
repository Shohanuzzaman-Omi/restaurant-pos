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
- Publish: pending verification (filled in after live check).
