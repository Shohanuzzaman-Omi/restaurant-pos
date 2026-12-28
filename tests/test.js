const fs=require('fs');
const html=fs.readFileSync(__dirname+'/../index.html','utf8'),js=fs.readFileSync(__dirname+'/../app.js','utf8'),css=fs.readFileSync(__dirname+'/../styles.css','utf8');
let n=0;const ok=(c,m)=>{if(!c)throw Error(m);n++};
['tables','order','kitchen','menu','reports','settings'].forEach(t=>ok(html.includes('tab-'+t),t));
ok(js.includes('restaurant_pos_v1'),'separate key');
ok(!js.includes('supershop_pos'),'no live key');
ok(js.includes('Send to Kitchen')||html.includes('Send to Kitchen'),'kot');
ok(js.includes('service'),'service charge');
// Run 1: security / PIN roles
ok(html.includes('loginOverlay')&&html.includes('demoBtn'),'demo sign-in (run 7 replaced public setup)');
ok(js.includes("lang:'en'"),'English default for new installs');
ok(!/pin\s*[:=]\s*['"]\d{4,6}['"]/.test(js),'no default PIN in code');
ok(js.includes('pinHash')&&js.includes('SHA-256'),'PINs hashed with salt');
ok(js.includes('salt'),'per-staff salt');
const acct=require('../accounts.js');
ok(JSON.stringify(acct.ACCOUNT_TYPES)===JSON.stringify(['Owner','Billing','Kitchen']),'exactly three account types');
ok(JSON.stringify(acct.ROLE_TABS.Kitchen)===JSON.stringify(['kitchen']),'kitchen sees kitchen only');
ok(!acct.ROLE_TABS.Billing.includes('settings')&&!acct.ROLE_TABS.Billing.includes('menu'),'billing has no menu/settings');
ok(acct.ROLE_TABS.Owner.length===6,'owner sees everything');
ok(js.includes('failCount>=5')&&js.includes('lockUntil'),'wrong-PIN lockout');
ok(js.includes('SESSION_HOURS')&&js.includes('expiresAt'),'session expiry');
ok(js.includes('restaurant_pos_session'),'separate session key');
ok(js.includes('canBill')&&js.includes('canMenu'),'action role guards');
ok(html.includes('staffCard')&&html.includes('auditCard'),'staff + audit UI');
ok(js.includes('audit('),'audit logging');
ok(css.includes('#loginOverlay'),'login overlay styled');
ok(html.includes('app.js?v=9')&&html.includes('styles.css?v=9'),'cache-busted v9 reports');
// Run 2: complete EN/BN toggle, English default, no mixed UI
const {I18N}=require('../i18n.js');
const enK=Object.keys(I18N.en).sort(),bnK=Object.keys(I18N.bn).sort();
ok(JSON.stringify(enK)===JSON.stringify(bnK),'EN/BN dictionary key parity ('+enK.length+' keys)');
ok(enK.every(k=>I18N.en[k]&&I18N.bn[k]),'no empty translation');
ok((html.match(/data-i18n=/g)||[]).length>=50,'static UI tagged for translation');
ok((html.match(/data-i18n-ph=/g)||[]).length>=10,'placeholders tagged for translation');
const used=[...new Set([...(html+js).matchAll(/(?:data-i18n(?:-ph)?="|\bt\(')([A-Za-z0-9]+)/g)].map(m=>m[1]))].filter(k=>!['role','status','type','acct'].includes(k));
ok(used.every(k=>k in I18N.en),'every used key exists: '+used.filter(k=>!(k in I18N.en)).join(','));
ok(!html.includes('data-bn'),'old tab-only translation removed');
ok(!js.includes('Menu থেকে'),'no mixed-language cart hint');
ok(html.includes('loginLangBtn'),'language toggle on login screen too');
ok(js.includes("if(S.lang!=='bn')S.lang='en'"),'English default enforced');
ok(js.includes('roleLabel')&&js.includes('statusLabel')&&js.includes('typeLabel'),'roles/status/order-type labels translated');
ok(!/toast\('[A-Z]/.test(js),'no hardcoded English toast');
['Owner','Billing','Kitchen'].forEach(r=>ok('role'+r in I18N.en&&'role'+r in I18N.bn,'role label '+r));
ok(!('roleManager' in I18N.en)&&!('roleCashier' in I18N.en)&&!('roleWaiter' in I18N.en),'legacy role labels gone');
['Kitchen','Ready','Served','Paid'].forEach(s=>ok('status'+s in I18N.bn,'status label '+s));
['Dine','Takeaway','Delivery'].forEach(s=>ok('type'+s in I18N.bn,'type label '+s));
// Run 3: discount option + automation bridges
const {calcBill,changeDue}=require('../billing.js');
const near=(a,b)=>Math.abs(a-b)<0.01;
let b=calcBill({sub:1000,vatPct:5,servicePct:5,discountType:'pct',discountValue:10,maxDiscountPct:null});
ok(near(b.discount,100)&&near(b.vat,45)&&near(b.service,45)&&near(b.total,990),'10% discount bridges VAT/service/total');
b=calcBill({sub:1000,vatPct:5,servicePct:5,discountType:'amt',discountValue:250,maxDiscountPct:null});
ok(near(b.discount,250)&&near(b.total,825),'fixed-amount discount');
b=calcBill({sub:1000,vatPct:5,servicePct:5,discountType:'pct',discountValue:50,maxDiscountPct:20});
ok(near(b.discount,200)&&b.capped,'billing cap 20% enforced + flagged');
b=calcBill({sub:1000,vatPct:0,servicePct:0,discountType:'amt',discountValue:9999,maxDiscountPct:null});
ok(near(b.discount,1000)&&near(b.total,0),'discount never exceeds subtotal');
b=calcBill({sub:500,vatPct:5,servicePct:5,discountType:'pct',discountValue:0,maxDiscountPct:20});
ok(near(b.discount,0)&&near(b.total,550)&&!b.capped,'no discount = plain VAT+service');
ok(near(changeDue(990,1000).change,10)&&near(changeDue(990,900).due,90),'change/due bridge');
ok(html.includes('discountBox')&&html.includes('discType')&&html.includes('setDiscPct(10)'),'discount UI + quick chips');
ok(html.includes('setMaxDiscount'),'cashier max discount in settings');
ok(js.includes("role()==='Billing'?S.settings.maxDiscount:null"),'cap applies to billing only');
ok(js.includes("$('discountBox').style.display=canBill()"),'discount gated to billing roles');
ok(js.includes('renderTotals')&&js.includes("$('paidAmt').oninput=renderTotals"),'live totals + change/due bridge');
ok(js.includes('totalDiscount')&&js.includes('subtotal,discount,vat,service,total,method'),'reports + CSV carry discount');
ok(js.includes("S.discount={type:'pct',value:0}"),'discount resets after order/clear');
['discount','percent','amountTk','maxDiscountPct','totalDiscount','change','due'].forEach(k=>ok(k in I18N.en&&k in I18N.bn,'discount label '+k));

// Run 4: three account types (Owner / Billing / Kitchen)
ok(acct.normalizeRole('Manager')==='Billing'&&acct.normalizeRole('Cashier')==='Billing'&&acct.normalizeRole('Waiter')==='Billing','legacy roles migrate to Billing');
ok(acct.normalizeRole('Owner')==='Owner'&&acct.normalizeRole('Kitchen')==='Kitchen'&&acct.normalizeRole('Billing')==='Billing','current roles unchanged');
ok(acct.normalizeRole('Bogus')==='Kitchen','unknown role = least privilege');
const legacy=[{name:'A',role:'Manager'},{name:'B',role:'Cashier'},{name:'C',role:'Waiter'},{name:'D',role:'Owner'},{name:'E',role:'Kitchen'}];
ok(acct.migrateStaff(legacy)===3&&legacy.map(x=>x.role).join()=== 'Billing,Billing,Billing,Owner,Kitchen','staff migration keeps PIN logins, 3 changed');
ok(acct.SESSION_HOURS.Owner===8&&acct.SESSION_HOURS.Billing===12&&acct.SESSION_HOURS.Kitchen===12,'session hours per account type');
ok(html.includes('accountCards')&&html.includes('value="Billing"')&&!html.includes('value="Manager"')&&!html.includes('value="Waiter"'),'staff form offers only three account types');
ok(js.includes('optgroup')&&js.includes('ACCOUNT_TYPES.map'),'login grouped by account type');
ok(js.includes("const canBill=()=>['Owner','Billing'].includes(role())"),'billing + owner can bill');
ok(js.includes("const canMenu=()=>role()==='Owner'"),'menu is owner only now');
ok(!/Manager|Cashier|Waiter/.test(js+html),'no legacy role names in app/html');
['roleBilling','acctOwnerDesc','acctBillingDesc','acctKitchenDesc','activeAccounts','billingOnly'].forEach(k=>ok(k in I18N.en&&k in I18N.bn,'account label '+k));
ok(css.includes('.account-cards')&&css.includes('@media(max-width:640px){.account-cards'),'account cards responsive');

// Run 5: menu portion pricing (quarter/half/full, default full)
const por=require('../portions.js');
ok(por.portionPrice({price:280,portions:{quarter:90,half:160,full:280}},'quarter')===90,'quarter price');
ok(por.portionPrice({price:280,portions:{quarter:90,half:160,full:280}},'half')===160,'half price');
ok(por.portionPrice({price:280,portions:{quarter:90,half:160,full:280}},'full')===280,'full price');
ok(por.portionPrice({price:160},'quarter')===160,'no portions -> full price fallback');
ok(por.portionPrice({price:280,portions:{quarter:999,full:280}},'quarter')===280,'invalid quarter >= full ignored');
ok(por.availablePortions({price:280,portions:{quarter:90,full:280}}).map(x=>x.key).join()==='quarter,full','available portions list');
ok(por.cartKey('m1','half')!==por.cartKey('m1','full')&&por.cartKey('m1','bogus')==='m1:full','cart lines split by portion, default full');
ok(js.includes("addCart('${m.id}','full')")&&js.includes('portion-chip'),'menu card defaults to full, portion chips selectable');
ok(js.includes('newPriceQ')&&html.includes('newPriceQ')&&html.includes('newPriceH'),'menu form quarter/half/full prices');
ok(js.includes('portionOrder')&&js.includes('hasPortions'),'portion validation + cart/kitchen portion labels');
['quarter','half','full','quarterPrice','halfPrice','fullPrice','portionHint','portionOrder'].forEach(k=>ok(k in I18N.en&&k in I18N.bn,'portion label '+k));

// Run 6: urgent mobile responsive fix (compact nav/header, no overlap)
const mob=css.slice(css.indexOf('Run 6'));
ok(mob.includes('@media(max-width:700px)'),'mobile breakpoint present');
ok(mob.includes('overflow-x:clip'),'no horizontal overflow');
ok(mob.includes('nav button span{display:block'),'bottom nav icon-over-label, labels cannot overlap');
ok(mob.includes('nav button{flex:1 1 0;min-width:0'),'six nav tabs share phone width equally');
ok(mob.includes('header h1{font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'),'compact one-line header title');
ok(mob.includes('.staff-chip{display:none}'),'staff chip hidden on phone header');
ok(mob.includes('.grid{grid-template-columns:repeat(2,1fr)'),'tables 2 per row on phone');
ok(mob.includes('.menu-grid{grid-template-columns:repeat(2,1fr)'),'menu 2 per row on phone');
ok(mob.includes('.stats{grid-template-columns:1fr 1fr'),'stats 2x2 on phone');
ok(mob.includes('.row>*{flex:1 1 44%}'),'form inputs 2 per row, not squeezed 4-across');
ok(mob.includes('#catRow{flex-wrap:nowrap;overflow-x:auto'),'category chips scroll sideways');
ok(mob.includes('#kitchenList{grid-template-columns:1fr'),'kitchen cards full width on phone');
ok(mob.includes('font-size:16px'),'16px inputs stop phone auto-zoom');
ok(mob.includes('env(safe-area-inset-bottom)'),'bottom nav respects phone safe area');
ok(mob.includes('@media(max-width:380px)'),'small-phone (360px) tweaks');
ok(html.includes('width=device-width,initial-scale=1'),'viewport meta present');


// Run 7: no public account creation, one Shohan demo, backend membership
const mem=require('../membership.js');
const backendHtml=fs.readFileSync(__dirname+'/../backend.html','utf8');
const backendJs=fs.readFileSync(__dirname+'/../backend.js','utf8');
const codeGs=fs.readFileSync(__dirname+'/../apps-script/Code.gs','utf8');
ok(!html.includes('setupBox')&&!js.includes('setupBtn'),'no public account creation form');
ok(mem.DEMO_ACCOUNT.name==='Shohan'&&mem.DEMO_ACCOUNT.role==='Owner','exactly one demo account: Shohan Owner');
ok(js.includes('DEMO_ACCOUNT')&&html.includes('demoBtn'),'demo entry wired');
ok(mem.tenantKey('DEMO')==='restaurant_pos_v1'&&mem.tenantKey('madina-01')==='restaurant_pos_tenant_MADINA-01','demo/tenant storage isolation');
ok(mem.normalizeCode(' madina 01! ')==='MADINA01','code normalized');
ok(JSON.stringify(mem.PLAN_MONTHS)===JSON.stringify([1,3,6,12,24]),'plan terms 1/3/6/12/24 months');
const jan31=new Date(2026,0,31);ok(mem.addMonths(jan31,1).getMonth()===1&&mem.addMonths(jan31,1).getDate()===28,'month-end expiry clamp');
const now=new Date('2026-12-28T12:00:00');
ok(mem.membershipStatus({active:true,expiresAt:'2027-01-28T00:00:00'},now)==='active','membership active');
ok(mem.membershipStatus({active:true,expiresAt:'2026-12-25T00:00:00'},now)==='grace','7-day grace after expiry');
ok(mem.membershipStatus({active:true,expiresAt:'2026-12-01T00:00:00'},now)==='expired','expired after grace blocked');
ok(mem.membershipStatus({active:false,expiresAt:'2027-06-01T00:00:00'},now)==='inactive','deactivated blocked');
const localDay=iso=>{const d=new Date(iso);return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
ok(localDay(mem.extendExpiry({expiresAt:'2027-01-28T00:00:00'},1,now))==='2027-02-28','early renewal keeps remaining days');
ok(localDay(mem.extendExpiry({expiresAt:'2026-12-01T00:00:00'},1,now))==='2027-01-28','late renewal starts today');
ok(backendHtml.includes('Create restaurant access')&&backendHtml.includes('Operator'),'separate backend management page');
ok(backendJs.includes('restaurant_pos_backend_v1')||backendJs.includes('BACKEND_KEY'),'backend registry own key');
ok(backendJs.includes('restExtend')&&backendJs.includes('restReduce')&&backendJs.includes('restResetPin'),'backend extend/reduce/PIN reset');
ok(backendJs.includes('ownerSalt, ownerPinHash, ...r'),'export strips PIN hashes');
ok(js.includes('blankSeed')&&js.includes('findRestaurant'),'real restaurant starts blank from backend record');
ok(js.includes('membershipExpired')&&js.includes('verifyRestaurantCode'),'POS verifies code + membership before PIN');
ok(codeGs.includes("getProperty('ADMIN_KEY')")&&!/ADMIN_KEY\s*=\s*['"]/.test(codeGs),'Apps Script admin key in Script Properties only');
ok(codeGs.includes('adminCreateRestaurant')&&codeGs.includes('syncOrder')&&codeGs.includes('duplicate'),'online DB: admin create + idempotent sync');
ok(codeGs.includes('LockService'),'Apps Script locked writes');
['demoEnter','demoNote','restaurantCode','verifyCode','codeNotFound','membershipExpired','graceWarning'].forEach(k=>ok(k in I18N.en&&k in I18N.bn,'membership label '+k));

// Run 8: reports daily/monthly filter + PDF print/export
const rep=require('../reports.js');
const mk=(at,status,total,method,items)=>({at,status,total,method,items:items||[],sub:total,discount:10,vat:5,service:5});
const orders=[
 mk(new Date(2026,11,28,10).toISOString(),'paid',550,'Cash',[{name:'Chicken Biryani',qty:2,price:280,hasPortions:true,portion:'full'}]),
 mk(new Date(2026,11,28,20).toISOString(),'paid',220,'bKash',[{name:'Chicken Burger',qty:1,price:220}]),
 mk(new Date(2026,11,28,21).toISOString(),'served',330,'',[{name:'Beef Tehari',qty:1,price:330}]),
 mk(new Date(2026,11,5,12).toISOString(),'paid',110,'Cash',[{name:'Mint Lemonade',qty:1,price:110}]),
 mk(new Date(2026,10,30,12).toISOString(),'paid',999,'Card',[{name:'Kacchi Biryani',qty:2,price:450}])];
ok(rep.dayKey(new Date(2026,11,28))==='2026-12-28'&&rep.monthKey(new Date(2026,11,28))==='2026-12','local day/month keys');
ok(rep.filterOrders(orders,'day','2026-12-28').length===3,'daily filter = that day only');
ok(rep.filterOrders(orders,'month','2026-12').length===4,'monthly filter = that month only');
ok(rep.filterOrders(orders,'all','').length===5,'all-time filter');
ok(rep.filterOrders(orders,'day','2026-12-27').length===0,'empty day = no orders');
const daySum=rep.summarize(rep.filterOrders(orders,'day','2026-12-28'));
ok(daySum.orders===3&&daySum.paidCount===2&&daySum.unpaidCount===1,'summary counts paid/unpaid');
ok(daySum.sales===770&&daySum.avgBill===385&&daySum.discount===20,'summary sales/avg/discount from paid only');
const pb=rep.paymentBreakdown(rep.filterOrders(orders,'month','2026-12'));
ok(pb[0].method==='Cash'&&pb[0].count===2&&pb[0].total===660&&pb[1].method==='bKash','payment breakdown by method');
const ti=rep.topItems(orders,2);
ok(ti[0].name==='Kacchi Biryani'&&ti[0].qty===2&&ti[1].name==='Chicken Biryani (full)','top items by qty then value, portion shown');
ok(html.includes('reportDate')&&html.includes('reportMonth')&&html.includes('printReport'),'report filter + print UI');
ok(js.includes('setReportMode')&&js.includes('filteredOrders()')&&js.includes('window.print()'),'filter bridges stats/CSV/print');
ok(js.includes("restaurant-report-'"),'CSV filename carries the period');
ok(css.includes('@media print')&&css.includes('#tab-reports{display:block!important}'),'print/PDF shows reports only');
['reportToday','reportMonth','reportAll','printPdf','paymentBreakdown','topItems','unpaid'].forEach(k=>ok(k in I18N.en&&k in I18N.bn,'report label '+k));

console.log(n+' tests pass');
