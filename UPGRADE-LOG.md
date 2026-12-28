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
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ (commits 0c25b7c root + 39dfee6 tests via GitHub web upload, Pages runs #8/#9 success, deployed 2026-12-28 ~16:14 +06; live setup screen EN verified, EN→BN→EN toggle works, billing.js?v=4 + app.js?v=4 serving Run 3 code, no PIN entered). Repo copy of this publish line syncs next run.

## Run 4 — 2026-12-28 — Three account types: Owner / Billing / Kitchen
- Exactly three account types per restaurant (new `accounts.js`): Owner (tables, order, kitchen, menu, reports, settings/accounts), Billing / Reception / Order POS (tables, order, kitchen view, bill, reports — no menu/settings), Kitchen (kitchen display only).
- Legacy Manager/Cashier/Waiter staff migrate automatically to Billing on first load (PINs unchanged, migration audited); unknown role falls back to Kitchen (least privilege). Active session role is normalized too.
- UI organized around the three: login staff list grouped by account type, Settings "Accounts & PINs" shows three colour account cards (👑 Owner / 🧾 Billing / 👨‍🍳 Kitchen) with active counts + what each can do, staff form offers only the three types, cards stack on mobile.
- Bridges: discount cap is now "Billing max discount %" (Owner uncapped), menu/settings/audit are Owner-only, CSV export Owner+Billing, KOT ready/served for all three account types.
- Full EN/BN labels for new strings (legacy role labels removed, parity test passes); cache-bust v5, service worker `restaurant-pos-v5` precaches accounts.js.
- Tests: 86 Node checks pass + DOM flow test, 13 checks (owner setup → add Billing/Kitchen → login grouped in 3 → Billing tabs tables/order/kitchen/reports + discount visible → Kitchen kitchen-only → legacy Manager/Cashier/Waiter migrated to Billing, old PIN still signs in).
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ (commits 5e4353c root + 1bb2fb4 tests via GitHub web upload, Pages run #10 success deployed 2026-12-28 16:20 +06; live setup screen EN verified, accounts.js?v=5 serving three-account code, EN→BN→EN toggle instant, no PIN entered; Pages run #11 for tests-only commit still queued at check, site already live from #10). Repo copy of this publish line syncs next run.

## Run 5 — 2026-12-28 — Menu portion pricing: quarter / half / full plate
- New `portions.js`: quarter/half/full prices per item, full plate is the default, quarter/half optional; invalid portion prices (>= full) are ignored/rejected.
- Seed items carry portions (Chicken Biryani 90/160/280, Beef Tehari 100/180/320, Thai Soup 80/140/260, Kacchi Biryani 140/260/450); existing saved menus migrate automatically (full = old price).
- Order screen: menu card tap adds a full plate; Quarter/Half/Full chips on the card add that portion at its own price. Cart lines split by portion with a portion tag, totals/discount/VAT bridge from portion prices, KOT and CSV show the portion.
- Menu manage (Owner): quarter/half/full price inputs with Quarter < Half < Full validation; menu list shows all portion prices.
- Full EN/BN labels for new strings (parity passes); cache-bust v6, service worker `restaurant-pos-v6` precaches portions.js.
- Tests: 104 Node checks pass + DOM flow test, 8 checks (owner setup → quarter chip ৳90 + full card ৳280×2 = subtotal ৳650 → add item with portions → invalid quarter rejected → KOT shows (Quarter) → BN portion labels).
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ (commits 9d388b5 root + 78f9e36 tests via GitHub web upload, Pages runs #12/#13 success, deployed 2026-12-28 ~16:55 +06; live setup screen EN verified, EN→BN→EN toggle works, portions.js serving quarter/half/full code, no PIN entered). Repo copy of this publish line syncs next run.

## Run 6 — 2026-12-28 — Urgent mobile responsive fix
- Compact phone header: one-line ellipsis title (16px, 15px under 380px), small tagline, staff chip hidden, Lock/language buttons shrunk to 38px — header no longer takes a big block.
- Bottom nav rebuilt small: icon-over-label tabs, six tabs share the phone width equally (flex 1 1 0, min-width 0), 10.5px labels with ellipsis, safe-area inset respected — no more oversized/overlapping nav bar.
- No horizontal overflow anywhere (overflow-x clip + min-width 0 on grid/row children); main bottom padding clears the nav; toast sits above the nav.
- Phone grids organized: tables 2 per row, menu items 2 per row (portion chips shrink/wrap inside the card), stats 2×2, kitchen KOT cards full width with full-width Ready/Served button.
- Forms no longer squeezed 4-across: inputs 2 per row, category chips scroll sideways in one row, menu search full width, cart lines wrap, 16px input text stops phone auto-zoom, login card scrolls within 94dvh.
- Cache-bust v7 (`styles.css?v=7` etc.), service worker `restaurant-pos-v7`.
- Tests: 120 Node checks pass (16 new mobile-layout assertions: breakpoint, overflow, nav, header, grids, safe area, 360px tweaks).
