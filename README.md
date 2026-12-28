# Restaurant POS (clone, separate)

Clone/tweak of Super Shop POS design language, restaurant-first: tables, dine-in/takeaway/delivery, menu categories, KOT kitchen display, VAT+service charge, bill/pay, reports, BN/EN, PWA. Retail inventory/barcode/quotation minimized/removed.

Demo data: browser localStorage `restaurant_pos_v1` only. Live Super Shop POS untouched.

Publish: new GitHub repo `restaurant-pos`, Pages main/root. See DATABASE-PLAN.md for separate Sheet/Apps Script clone.

Run 1 (2026-12-28): staff PIN login + roles (Owner/Manager/Cashier/Waiter/Kitchen), first-run owner setup with no default PIN, lockout, session expiry, audit log. See UPGRADE-LOG.md.

Run 2 (2026-12-28): complete EN/BN toggle via i18n.js (104 keys, parity-tested), English default, toggle on login screen too, no mixed-language UI. See UPGRADE-LOG.md.

Run 3 (2026-12-28): discount option (% or ৳, quick chips, billing roles only) with automation bridges — VAT/service/total/change-due/reports/CSV/audit all recalculate from one billing.js; Cashier discount cap in Settings (default 20%). See UPGRADE-LOG.md.

Run 4 (2026-12-28): exactly three account types — Owner, Billing / Reception / Order POS, Kitchen (accounts.js); legacy Manager/Cashier/Waiter migrate to Billing with PINs kept; login grouped by account type, colour account cards in Settings. See UPGRADE-LOG.md.
