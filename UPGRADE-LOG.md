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
- Publish: pending GitHub upload + live verify in this run.
