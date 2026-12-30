# Restaurant POS (clone, separate)

Clone/tweak of Super Shop POS design language, restaurant-first: tables, dine-in/takeaway/delivery, menu categories, KOT kitchen display, VAT+service charge, bill/pay, reports, BN/EN, PWA. Retail inventory/barcode/quotation minimized/removed.

Demo data: browser localStorage `restaurant_pos_v1` only. Live Super Shop POS untouched.

Publish: new GitHub repo `restaurant-pos`, Pages main/root. See DATABASE-PLAN.md for separate Sheet/Apps Script clone.

Run 1 (2026-12-28): staff PIN login + roles (Owner/Manager/Cashier/Waiter/Kitchen), first-run owner setup with no default PIN, lockout, session expiry, audit log. See UPGRADE-LOG.md.

Run 2 (2026-12-28): complete EN/BN toggle via i18n.js (104 keys, parity-tested), English default, toggle on login screen too, no mixed-language UI. See UPGRADE-LOG.md.

Run 3 (2026-12-28): discount option (% or ৳, quick chips, billing roles only) with automation bridges — VAT/service/total/change-due/reports/CSV/audit all recalculate from one billing.js; Cashier discount cap in Settings (default 20%). See UPGRADE-LOG.md.

Run 4 (2026-12-28): exactly three account types — Owner, Billing / Reception / Order POS, Kitchen (accounts.js); legacy Manager/Cashier/Waiter migrate to Billing with PINs kept; login grouped by account type, colour account cards in Settings. See UPGRADE-LOG.md.

Run 5 (2026-12-28): menu portion pricing quarter/half/full, full default. Run 6: urgent mobile responsive fix. See UPGRADE-LOG.md.

Run 7 (2026-12-28): no public account creation — public POS carries exactly one demo account (Shohan, Owner, demo data only, sync off). Real restaurant access is created only in the separate backend management page (`backend.html`, operator PIN): restaurant code + first Owner PIN + plan 1/3/6/12/24 months, 7-day grace, extend/reduce/reset PIN/activate, search, stats, JSON export without PINs. POS verifies restaurant code + membership before staff PIN; each real restaurant starts blank and isolated under its own storage key; expired membership shows a renewal message with no data behind it. Online database code upgraded in `apps-script/Code.gs` (admin actions, verify, idempotent order sync, ADMIN_KEY in Script Properties only) ready to deploy on a new Sheet — not yet deployed, so backend + POS currently share one browser. See UPGRADE-LOG.md.

v15 (2026-12-30, অমি direct order): Online Sales + website sync — own online food orders, no Foodpanda needed. Online inbox New→Confirmed→Preparing→Delivered/Cancelled (COD, delivery charge, free-delivery threshold), Website API per-restaurant key/link (menu price/photo/availability publish with fingerprint auto-sync, ~20s polling while POS open — not instant push), JSON order import with dedupe + POS-menu repricing, offline status queue with retry, kitchen sees confirmed/preparing online orders, delivered bridges into reports as paid COD, embeddable mobile-first `order.html` (menu from API link, COD checkout, WhatsApp fallback). Apps Script v3 adds WebsiteMenu/OnlineOrders/ApiKeys + pushMenu/menu/placeOrder/pullOrders/updateOnlineStatus — still needs the Sheet deploy in DATABASE-PLAN.md before live sync; until then JSON import + WhatsApp fallback work. See UPGRADE-LOG.md.
