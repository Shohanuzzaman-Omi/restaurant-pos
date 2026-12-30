// Restaurant POS account types (run 4): exactly three per restaurant.
// Owner runs everything, Billing/Reception/Order POS takes orders and bills,
// Kitchen sees the kitchen display + online orders to prepare (v15). Legacy Manager/Cashier/Waiter staff
// from earlier runs migrate to Billing so nobody loses their PIN login.
const ACCOUNT_TYPES = ['Owner', 'Billing', 'Kitchen'];
const ROLE_TABS = {
  Owner: ['tables', 'order', 'online', 'kitchen', 'menu', 'reports', 'settings'],
  Billing: ['tables', 'order', 'online', 'kitchen', 'reports'],
  Kitchen: ['kitchen', 'online']
};
const SESSION_HOURS = { Owner: 8, Billing: 12, Kitchen: 12 };
const LEGACY_ROLES = { Manager: 'Billing', Cashier: 'Billing', Waiter: 'Billing' };
function normalizeRole(role) {
  if (ACCOUNT_TYPES.includes(role)) return role;
  return LEGACY_ROLES[role] || 'Kitchen'; // unknown = least privilege
}
function migrateStaff(staff) {
  let changed = 0;
  (staff || []).forEach(s => {
    const r = normalizeRole(s.role);
    if (r !== s.role) { s.role = r; changed++; }
  });
  return changed;
}
if (typeof module !== 'undefined') module.exports = { ACCOUNT_TYPES, ROLE_TABS, SESSION_HOURS, normalizeRole, migrateStaff };
