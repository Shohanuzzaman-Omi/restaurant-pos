// Restaurant POS billing math (run 3): discount with automation bridges.
// Pure functions — discount change auto-recalculates VAT, service charge,
// total, change/due, reports and CSV from the same numbers.
// Discount applies to the subtotal; VAT + service charge apply to the
// discounted amount. maxDiscountPct caps the discount (Cashier limit);
// null means no cap (Owner/Manager). Discount never exceeds the subtotal.
function calcBill(o) {
  const sub = Math.max(0, +o.sub || 0);
  const type = o.discountType === 'amt' ? 'amt' : 'pct';
  const value = Math.max(0, +o.discountValue || 0);
  let discount = type === 'amt' ? value : sub * value / 100;
  let capped = false;
  if (o.maxDiscountPct != null) {
    const maxDisc = sub * Math.max(0, +o.maxDiscountPct || 0) / 100;
    if (discount > maxDisc + 1e-9) capped = true;
    discount = Math.min(discount, maxDisc);
  }
  if (discount > sub) { capped = true; discount = sub; }
  const taxable = sub - discount;
  const vat = taxable * (+o.vatPct || 0) / 100;
  const service = taxable * (+o.servicePct || 0) / 100;
  return { sub, discount, discountType: type, discountValue: value, capped, vat, service, total: taxable + vat + service };
}
function changeDue(total, paid) {
  const p = +paid || 0;
  return { change: Math.max(0, p - total), due: Math.max(0, total - p) };
}
if (typeof module !== 'undefined') module.exports = { calcBill, changeDue };
