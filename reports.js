// Restaurant POS reports (run 8): daily / monthly filtering + summaries.
// Pure functions — dates use the device's local day/month, matching how a
// restaurant closes its day. Order timestamps are ISO strings in `at`.
function dayKey(d){const x=d instanceof Date?d:new Date(d);if(isNaN(x))return '';return x.getFullYear()+'-'+String(x.getMonth()+1).padStart(2,'0')+'-'+String(x.getDate()).padStart(2,'0')}
function monthKey(d){return dayKey(d).slice(0,7)}
// mode: 'day' | 'month' | 'all'; anchor: 'YYYY-MM-DD' (day) or 'YYYY-MM' (month)
function filterOrders(orders,mode,anchor){
  const list=(orders||[]).filter(o=>o&&o.at);
  if(mode==='day')return list.filter(o=>dayKey(o.at)===anchor);
  if(mode==='month')return list.filter(o=>monthKey(o.at)===String(anchor||'').slice(0,7));
  return list.slice();
}
function summarize(orders){
  const paid=(orders||[]).filter(o=>o.status==='paid');
  const sum=f=>paid.reduce((a,o)=>a+(f(o)||0),0);
  return{orders:(orders||[]).length,paidCount:paid.length,unpaidCount:(orders||[]).filter(o=>o.status!=='paid'&&o.status!=='closed').length,
    sales:sum(o=>o.total),subtotal:sum(o=>o.sub),discount:sum(o=>o.discount),vat:sum(o=>o.vat),service:sum(o=>o.service),
    avgBill:paid.length?sum(o=>o.total)/paid.length:0};
}
function paymentBreakdown(orders){
  const map={};
  (orders||[]).filter(o=>o.status==='paid').forEach(o=>{const m=o.method||'Cash';map[m]=map[m]||{method:m,count:0,total:0};map[m].count++;map[m].total+=o.total||0});
  return Object.values(map).sort((a,b)=>b.total-a.total);
}
function topItems(orders,limit){
  const map={};
  (orders||[]).filter(o=>o.status==='paid').forEach(o=>(o.items||[]).forEach(i=>{
    const key=i.name+(i.hasPortions?' ('+(i.portion||'full')+')':'');
    map[key]=map[key]||{name:key,qty:0,total:0};map[key].qty+=i.qty||0;map[key].total+=(i.price||0)*(i.qty||0)}));
  return Object.values(map).sort((a,b)=>b.qty-a.qty||b.total-a.total).slice(0,limit||5);
}
if(typeof module!=='undefined')module.exports={dayKey,monthKey,filterOrders,summarize,paymentBreakdown,topItems};
