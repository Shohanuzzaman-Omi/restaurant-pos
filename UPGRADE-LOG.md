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
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ (commits 2a315cc root + 01c9ed9 tests via GitHub web upload, Pages run #15 success deployed 2026-12-28 16:58 +06; live setup screen EN verified, styles.css?v=7 serving Run 6 mobile rules, no PIN entered. Phone-width layout derived from live CSS — browser had no viewport emulation; confirm on a real phone. Header ~56px, bottom nav 60px, 6 tabs fit one row at 360/390px, tables/menu 2 per row, no horizontal overflow expected.) Repo copy of this publish line syncs next run.

## Run 7 — 2026-12-28 — Backend management + membership; Shohan demo only, no public account creation
- Public POS account creation removed entirely: first-run owner setup form and handler deleted. The POS carries exactly one demo account — Shohan (Owner) — entered with the demo button, demo data only, sync off; demo account cannot be deactivated or PIN-reset. Existing demo menu/orders/staff on a device are kept, Shohan is added if missing.
- Separate backend management page `backend.html`/`backend.js` (operator PIN set on first open, hashed, session lock): create real restaurant access only here — restaurant name, code (auto-suggested, unique, DEMO reserved), owner name, first Owner PIN, plan 1/3/6/12/24 months. Search, status chips (active/grace/expired/inactive), extend (early renewal keeps remaining days), reduce 1 month, reset owner PIN (bridges into the tenant POS on the same browser), activate/deactivate, stats (total/active/grace/expired, created this month/year), JSON export with PIN salts/hashes stripped.
- Membership (`membership.js`): 7-day grace after expiry with warning banner, then blocked with a renewal message and no data behind it; session restore re-checks membership. POS login verifies restaurant code + membership before staff PIN; first sign-in is Owner only.
- Blank isolation: each real restaurant gets its own storage key `restaurant_pos_tenant_<CODE>` starting with empty menu/orders and only the backend-created Owner — demo data never leaks in; demo reset is hidden outside the demo. Full EN/BN labels for new strings (parity passes); cache-bust v8, service worker `restaurant-pos-v8` precaches membership/backend.
- Online database: `apps-script/Code.gs` upgraded to v2 — Restaurants/Staff/Orders/OrderItems/Payments/Audit/SyncLog tabs with headers, admin create/extend/list gated by ADMIN_KEY in Script Properties only, code+PIN verify with membership status, append-only idempotent order sync, locked writes. Ready to deploy on a new "Restaurant POS — HQ" Sheet; NOT yet deployed, so backend + POS currently share one browser (stated on the backend page and in DATABASE-PLAN.md). Super Shop POS untouched.
- Tests: 149 Node checks pass + DOM flow test, 22 checks (backend operator PIN → create restaurant, PIN hashed only → POS no setup form → demo Shohan → unknown code rejected → expired blocked → code verified, owner-only first sign-in, wrong PIN rejected → blank tenant, no demo menu leak, membership banner → demo data intact).
- Publish: LIVE https://shohanuzzaman-omi.github.io/restaurant-pos/ and backend https://shohanuzzaman-omi.github.io/restaurant-pos/backend.html (commits 09801da root + 15fe4c8 tests + 678e113 apps-script via GitHub web upload, Pages deployment #18 success 2026-12-28 ~17:17 +06; live login shows Shohan demo + restaurant code verify, no setup form, demo entry and Lock verified, backend page loads at operator PIN setup — no operator PIN set, no restaurant created). Repo copy of this log entry syncs next run.

## Direct order — 2026-12-28 — Free Table, design, Settings/Menu organize, mobile nav root-cause fix, menu Edit
- Reminder/cron route stopped by Omi; this was direct-order work. It also completes the in-progress Run 8 reports work found in the folder.
- Manual Free Table: every busy/reserved table card now has a Free Table button; after Served it becomes a big highlighted green pulsing button with "Guest eating — free the table when they finish" (served does NOT auto-free, guest eating time is unknown). Confirm first (different wording for served vs unpaid/unfinished), order is closed (never deleted) with freedAt/freedBy, audited, table immediately shows Free. Bill & Pay for a table also closes its prior served order so nothing double-counts or stays busy forever. Closed orders are not counted as unpaid in reports.
- Mobile nav full-screen root cause found from Omi's screenshot: desktop nav is sticky `top:0`; the mobile rule made it fixed+bottom but `top:0` remained, stretching it over the whole screen. Fixed with `top:auto!important`, fixed nav height 62px+safe-area, buttons fixed 52px (50px under 380px).
- All-over design: warm restaurant gradient, colour-coded stat cards (free/busy/kitchen/sales), status pills on tables (free green, busy red, served amber), section headings with plain-language hints, separated cards with colour top borders, menu cards/KOT accents. Full EN/BN for every new string.
- Settings organized: three separated cards — Restaurant profile, Charges & tables (VAT/service/tables), Discount control — then Save/Reset actions card, Accounts & PINs, Activity log.
- Menu organized: Add-item card separated from Current-menu card; labelled fields, category datalist, portion-price group with full plate highlighted as default; current menu grouped by category with counts, portion pills, search filter.
- Menu Edit beside Delete: every menu row has ✏️ Edit immediately beside Delete; Edit loads the item (name/category/minutes/quarter/half/full) into the form, button becomes Update item with Cancel edit + "Editing: …" note; update saves the same item (no duplicate), audited; deleting the item being edited clears the form.
- Reports (Run 8 completion): daily/monthly/all filter with day+month pickers bridging stats, payment breakdown, top items, order list, CSV filename and Print/PDF (print stylesheet shows reports only).
- Cache-bust v10, service worker `restaurant-pos-v10`.
- Tests: 196 Node checks pass + 23 jsdom DOM checks (demo enter → KOT → ready → served → highlighted Free Table → table free, order closed/audited → reports UI → Edit beside Delete → edit loads form → update same item, no duplicate → grouped menu → settings cards → nav CSS fix). Narrow-phone pixel layout not browser-verified (no viewport emulation in this agent); nav height is fixed by CSS, Omi to confirm on his phone after publish.
- Database sync: NOT deployed. Separate Sheet/Apps Script code is ready (`apps-script/Code.gs` v2, ADMIN_KEY in Script Properties only) but creating the "Restaurant POS — HQ" Sheet + deploying the Web App needs the signed-in browser (operator account) — Drive connector is not connected here and the Sheets connector account is unverified, so no orphan Sheet was created in a possibly wrong account. Super Shop POS untouched.
- Publish: pending browser upload to Shohanuzzaman-Omi/restaurant-pos (no git remote/gh login in this agent). Files to upload: index.html, app.js, i18n.js, styles.css, sw.js, reports.js, tests/test.js, UPGRADE-LOG.md. Live at check time was still v9 (reports live, no Free Table/Edit yet).

## Bug fix — 2026-12-28 — Food added to previous table (cart table binding)
- Root cause: render() rebuilt the table <select> options on every render, wiping the chosen table back to Table 1; the cart itself had no table binding, so makeOrder read the wiped dropdown value and the order landed on the previous/default table.
- Fix: cart is bound to a table (`selectedTable` + per-table parked `tableCarts` with its own discount). Picking a table card or changing the dropdown parks the current cart and loads that table's cart (empty if none); render restores the dropdown to the bound table; makeOrder uses the bound table, never the dropdown; order/clear/free-table drop that table's parked cart; cart heading shows "Current order · Table N" so staff can see the binding. Existing saved carts migrate to their selected table.
- Cache-bust v11, service worker `restaurant-pos-v11`.
- Tests: 202 Node checks pass + 10 DOM-stub checks simulating browser select-rebuild behaviour (pick Table 2 → add → dropdown stays 2 → KOT on Table 2; Table 5 order separate; Table 3/4 parked carts isolated and restored; dropdown switch binds empty cart).
- Publish: pending browser upload. Files: index.html, app.js, sw.js, tests/test.js, UPGRADE-LOG.md. Super Shop POS untouched.

## v12 — 2026-12-28 — Anti-overlap audit + futuristic premium design
- Omi reported many cards/buttons/boxes still overlapping. Root causes: fixed 110px menu-card height (portion chips spilled onto the next card), flex/grid children without min-width:0 (inputs/long words forced boxes wider than their column), nowrap pills, sticky cart sliding under the sticky nav, pulsing scale on the Free Table button.
- Fix layer (all screens: tables, order, kitchen, menu, reports, settings, backend, login): menu cards height:auto and grow with content; every control max-width:100%/min-width:0; all grid/flex children min-width:0; mobile grids repeat(2,minmax(0,1fr)), single column under 380px; header wraps; nav buttons ellipsis; sticky cart top:84px with internal scroll; Free Table highlight is now a static glow ring (no scale); toast z-index 60 capped width above nav; login card scrolls within viewport on every size.
- Futuristic premium restaurant design: glass/blur nav and header actions, deep-green + ember + gold gradients, gradient section titles, glass cards with soft shadows, gradient primary buttons/chips, focus glow on inputs, gradient-bordered menu cards, premium login backdrop. Simple organized layout unchanged; no new options.
- Cache-bust v12, service worker `restaurant-pos-v12`; backend.html references bumped to v12 too.
- Tests: 210 Node checks pass (8 new anti-overlap assertions). Narrow-phone pixel layout still needs Omi's phone confirm after publish (no viewport emulation here).
- Publish: pending browser upload. Files: index.html, backend.html, styles.css, sw.js, tests/test.js, UPGRADE-LOG.md. Super Shop POS untouched.

## v13 — 2026-12-28 — Backend fixed operator code + PIN settings
- Anyone-login removed: first visitor can no longer set/create operator PIN. Fixed default operator code set as instructed by Omi.
- Backend Settings card: change operator PIN with current PIN + new PIN + confirm; changed PIN stored salted SHA-256 hashed in browser registry and replaces default on that browser.
- Wrong code protection: 5 failed attempts locks sign-in for 60 seconds.
- Honest limit: client-only page cannot provide server-grade secrecy; anyone with code can enter, and clearing browser storage resets changed PIN to default. Online database/backend deployment still needed for server enforcement.
- Cache-bust v13, service worker restaurant-pos-v13.
- Publish pending browser upload: index.html, backend.html, backend.js, sw.js, tests/test.js, UPGRADE-LOG.md.

## v14 — 2026-12-28 — Screenshot fix: portion chips + visible futuristic redesign
- Omi screenshot: Quarter/Half/Full chips squeezed into narrow vertical text, menu cards narrow, design still old cream. Root cause: desktop menu grid minmax(150px,1fr) fit five ~160px cards in the order column, each chip ~40px, text wrapped letter-by-letter.
- Fix: menu cards minmax(240px,1fr) (3 across at 1280px, card ~264px, chip ~72px), main widened to 1440px, cart 400px. Portion buttons are a 3-column grid with label over price (span+b markup), nowrap, 54px tall, default Full emerald.
- Phone: 2 menu cards per row, portion buttons stack full-width horizontal (label left, price right, 42px tap); under 380px single card column with 3-across portion buttons. No overlap: minmax(0,1fr) grids kept.
- Futuristic design now unmistakable: dark glass theme (#070d0b), neon green/amber/ember radial glows, gradient-bordered menu cards with hover glow, dark nav pill, gold prices, neon status tables, dark login/backend. Print resets to white.
- Cache-bust v14, service worker restaurant-pos-v14 (includes v13 backend fixed code).
- Tests: 222 Node checks pass (7 new v14 assertions). No headless browser here for pixel screenshot; width math verified, Omi phone/desktop confirm after publish.
- Publish pending browser upload: index.html, backend.html, app.js, styles.css, sw.js, tests/test.js, UPGRADE-LOG.md. Super Shop POS untouched.

## v15 — 2026-12-30 — Online Sales + website sync (own orders, no Foodpanda)
- অমি direct order: restaurant clients take their own online food orders; POS ↔ website sync both ways.
- New Online tab (Owner/Billing full inbox; Kitchen sees confirmed/preparing + Start preparing only): New → Confirmed → Preparing → Delivered/Cancelled, customer name/phone/address/note, portion lines, subtotal/VAT/service/delivery/total, COD. New-order badge on tab. Delivered collects cash and bridges into reports as a paid delivery order (onlineId kept); Reports gains "Online sales (delivered)" stat for the chosen period.
- Website API card (Owner): API base URL, per-restaurant key generate/rotate, copy API link + copy order-page link, delivery charge, free-delivery-above, WhatsApp fallback number, publish menu now / sync now, last-sync + queued count. Menu publish = published+available items only (name/category/portion prices/photo URL/prep time), fingerprint-checked so price/availability changes auto-publish on the ~20s poll. Menu form gains Photo URL + Available + Show online; menu list shows Online/Unavailable badges.
- Orders in: API pull on poll + manual sync, JSON paste import; dedupe by clientOrderId, every line repriced from the POS menu (website prices never trusted), BD phone normalized, unavailable items/bad phone/no address rejected with counts. Status changes queue offline and retry until acked.
- `order.html`: standalone mobile-first ordering page — `?api=<API link>` loads live menu (photo/portion prices/delivery info), cart, COD checkout (name/phone/address), posts placeOrder; WhatsApp order button fallback; paste-link setup if opened without the link.
- Backend `apps-script/Code.gs` v3: WebsiteMenu/OnlineOrders/ApiKeys tabs; pushMenu (first push registers key hash, later must match), GET menu, placeOrder (idempotent), pullOrders, updateOnlineStatus. NOT yet deployed (Sheet step in DATABASE-PLAN.md) — honest limit stated in UI: polling ~20s while POS open, no instant push; JSON import + WhatsApp work today.
- Full EN/BN (241 keys parity), cache-bust v15, service worker restaurant-pos-v15 precaches online.js + order.html.
- Tests: 266 Node checks pass (44 new: transitions/roles, key/link round-trip, menu payload privacy, repricing, delivery/free threshold, phone, dedupe, queue, order.html, Code.gs actions). Headless screenshots mobile+desktop (demo online order ON-1) in screenshots/.
- Publish: pending parent browser upload. Files: index.html, order.html, online.js, app.js, i18n.js, accounts.js, styles.css, sw.js, backend.html, tests/test.js, apps-script/Code.gs, README.md, UPGRADE-LOG.md, DATABASE-PLAN.md. Super Shop POS untouched.
