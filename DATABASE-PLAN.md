# Database plan (separate from Super Shop POS)

Status after Run 7 (2026-12-28): backend management (`backend.html`) and
membership logic (`membership.js`) are live in the app; the online Sheet
database code (`apps-script/Code.gs` v2) is ready to deploy but NOT yet
deployed — until then backend + POS share one browser's storage.

## Tenancy rules (already enforced in the app)
- Public POS: no account creation form. Exactly one demo account, Shohan
  (Owner), demo data only, sync off, storage key `restaurant_pos_v1`.
- Real restaurants: created only in backend management (operator PIN).
  Code + first Owner PIN + plan 1/3/6/12/24 months; 7-day grace after
  expiry, then blocked with a renewal message and no data shown.
- Each restaurant starts blank and isolated: storage key
  `restaurant_pos_tenant_<CODE>`; demo menu/orders/staff never leak in.
  First sign-in is Owner only; owner adds Billing/Kitchen inside the POS.
- Backend registry key `restaurant_pos_backend_v1`; PINs stored only as
  salted SHA-256 hashes; JSON export strips salts/hashes.

## Online database (deploy next)
1. Create a NEW Google Sheet `Restaurant POS — HQ` in the operator account
   (never reuse Super Shop sheets). Extensions > Apps Script, paste
   `apps-script/Code.gs`.
2. Script Properties: set `ADMIN_KEY` to a long secret (only there — never
   in repo, POS, backend page, or chat).
3. Run `setup()` — tabs: Restaurants, Staff, Orders, OrderItems, Payments,
   Audit, SyncLog (headers written automatically).
4. Deploy Web App (Execute as Me, Access Anyone); store the URL in backend
   management. Actions: `adminCreateRestaurant`, `adminExtend`,
   `adminList` (admin key), `verify` (code + owner PIN, membership status),
   `syncOrder` (append-only, idempotent by eventId, locked writes).
5. Then wire POS order sync queue + backend to the endpoint and run the
   tenant acceptance protocol on the live URLs: create a fresh restaurant
   in backend, grant 1 month, verify code on POS, sign in as Owner, check
   blank menu/orders, exercise tables/order/kitchen/bill/reports at phone
   width, and confirm demo data appears nowhere in the new restaurant.

## Website API / online orders (v15 code ready, deploy with the Sheet)
- New tabs (setup() creates): WebsiteMenu, OnlineOrders, ApiKeys (key hash only).
- POS Owner sets API base URL = the Web App /exec, generates the restaurant
  key, Publish menu — first push registers the key hash for that code.
  Key rotation after that needs the operator to clear the ApiKeys row for
  the code, then the POS pushes again with the new key.
- Order page link: order.html?api=<copied API link>. Customers order COD;
  POS polls pullOrders ~20s while open (no instant push), status changes
  queue offline. Until deployed: JSON import + WhatsApp fallback only.
