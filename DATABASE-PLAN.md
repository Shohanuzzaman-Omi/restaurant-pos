# Database clone plan (separate)

Create NEW Google Sheet `Restaurant POS — HQ` in operator account (do not reuse Super Shop sheets). Tabs: Restaurants, Tables, Menu, Orders, OrderItems, KitchenTickets, Payments, Staff, Audit. Bound Apps Script from apps-script/Code.gs, deploy Web App (Execute as Me, Anyone), put URL in restaurant settings (future), per-restaurant code + PIN like membership. Orders append-only with UUID idempotency; kitchen status updates by orderId; payments separate rows. Backup export JSON/CSV.
