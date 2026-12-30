const KEY='restaurant_pos_v1';
const seed=()=>({settings:{name:'Dhaka Dine Restaurant',vat:5,service:5,tables:12,maxDiscount:20,deliveryCharge:60,freeDeliveryAbove:1000,whatsapp:''},lang:'en',seq:1,menu:[
{id:'m1',name:'Chicken Biryani',cat:'Main',price:280,portions:{quarter:90,half:160,full:280},time:15},{id:'m2',name:'Beef Tehari',cat:'Main',price:320,portions:{quarter:100,half:180,full:320},time:15},{id:'m3',name:'Chicken Burger',cat:'Fast Food',price:220,time:10},{id:'m4',name:'French Fries',cat:'Fast Food',price:140,time:8},{id:'m5',name:'Thai Soup',cat:'Starter',price:260,portions:{quarter:80,half:140,full:260},time:12},{id:'m6',name:'Spring Roll',cat:'Starter',price:180,time:10},{id:'m7',name:'Cold Coffee',cat:'Drinks',price:160,time:5},{id:'m8',name:'Mint Lemonade',cat:'Drinks',price:120,time:5},{id:'m9',name:'Faluda',cat:'Dessert',price:200,time:7},{id:'m10',name:'Kacchi Biryani',cat:'Main',price:450,portions:{quarter:140,half:260,full:450},time:20}],
orders:[],onlineOrders:[],onlineSeq:1,websiteApi:{baseUrl:'',apiKey:'',lastSync:'',menuFingerprint:''},syncQueue:[],cart:[],selectedTable:'1',tableCarts:{},cat:'All',staff:[{...DEMO_ACCOUNT}],audit:[],discount:{type:'pct',value:0}});
// Run 7: no public account creation. Demo = one Shohan account; real
// restaurants are created only in backend.html and start blank/isolated.
const blankSeed=(name,owner)=>({settings:{name:name||'Restaurant',vat:5,service:5,tables:12,maxDiscount:20,deliveryCharge:60,freeDeliveryAbove:0,whatsapp:''},lang:'en',seq:1,menu:[],orders:[],onlineOrders:[],onlineSeq:1,websiteApi:{baseUrl:'',apiKey:'',lastSync:'',menuFingerprint:''},syncQueue:[],cart:[],selectedTable:'1',tableCarts:{},cat:'All',staff:owner?[owner]:[],audit:[],discount:{type:'pct',value:0}});
let tenantCode=DEMO_CODE, loginTenant=DEMO_CODE, loginRestaurant=null;
function normalizeState(){S.staff=S.staff||[];S.audit=S.audit||[];S.discount=S.discount||{type:'pct',value:0};S.menu=S.menu||[];S.orders=S.orders||[];S.cart=S.cart||[];S.tableCarts=S.tableCarts||{};if(S.selectedTable==null)S.selectedTable='1';S.selectedTable=String(S.selectedTable);S.tableCarts[S.selectedTable]={cart:S.cart,discount:S.discount};
if(tenantCode===DEMO_CODE&&!S.staff.some(s=>s.id===DEMO_ACCOUNT.id))S.staff.unshift({...DEMO_ACCOUNT});
S.onlineOrders=S.onlineOrders||[];S.onlineSeq=S.onlineSeq||1;S.websiteApi=S.websiteApi||{baseUrl:'',apiKey:'',lastSync:'',menuFingerprint:''};S.syncQueue=S.syncQueue||[];if(S.settings.deliveryCharge==null)S.settings.deliveryCharge=60;if(S.settings.freeDeliveryAbove==null)S.settings.freeDeliveryAbove=0;S.settings.whatsapp=S.settings.whatsapp||'';S.menu.forEach(m=>{m.portions=normalizePortions(m);m.price=m.portions.full;if(m.available==null)m.available=true;if(m.publishOnline==null)m.publishOnline=true;m.photo=m.photo||''});if(S.settings.maxDiscount==null)S.settings.maxDiscount=20;if(S.lang!=='bn')S.lang='en'}
function loadTenant(code,fallback){tenantCode=normalizeCode(code)||DEMO_CODE;loginTenant=tenantCode;
try{S=JSON.parse(localStorage.getItem(tenantKey(tenantCode)))||fallback()}catch(e){S=fallback()}
normalizeState();return S}
let S;loadTenant(DEMO_CODE,seed);
const save=()=>localStorage.setItem(tenantKey(tenantCode),JSON.stringify(S));
const $=id=>document.getElementById(id), money=n=>'৳'+Math.round(n).toLocaleString('en-IN');
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
// ---- Complete EN/BN toggle (run 2): English default, no mixed UI ----
const t=k=>(I18N[S.lang]&&I18N[S.lang][k])||I18N.en[k]||k;
const roleLabel=r=>t('role'+r), statusLabel=s=>t('status'+s[0].toUpperCase()+s.slice(1)), typeLabel=ty=>t('type'+ty[0].toUpperCase()+ty.slice(1));
function applyLang(){document.documentElement.lang=S.lang;document.querySelectorAll('[data-i18n]').forEach(e=>e.textContent=t(e.dataset.i18n));const lh=$('loginHint');if(lh)lh.textContent=t('signInHint');document.querySelectorAll('[data-i18n-ph]').forEach(e=>e.placeholder=t(e.dataset.i18nPh));$('langBtn').textContent=S.lang==='bn'?'EN':'বাংলা';const lb=$('loginLangBtn');if(lb)lb.textContent=S.lang==='bn'?'EN':'বাংলা'}
function totals(items){const sub=items.reduce((a,i)=>a+i.price*i.qty,0);return calcBill({sub,vatPct:S.settings.vat,servicePct:S.settings.service,discountType:S.discount.type,discountValue:S.discount.value,maxDiscountPct:role()==='Billing'?S.settings.maxDiscount:null})}
// Bridge: discount / paid edits update totals + change/due instantly, no full re-render (keeps input focus)
function renderTotals(){const ct=totals(S.cart);$('cartTotals').innerHTML=`${t('subtotal')} ${money(ct.sub)}<br>${ct.discount>0?`<span class="discount-line">${t('discount')} −${money(ct.discount)}</span><br>`:''}${t('vat')} ${S.settings.vat}% ${money(ct.vat)}<br>${t('service')} ${S.settings.service}% ${money(ct.service)}<br><span class="grand">${t('total')} ${money(ct.total)}</span>`;
 $('discHint').textContent=ct.capped?t('discountCapped'):role()==='Billing'?t('discountLimit')+S.settings.maxDiscount+'%':'';
 const paid=+$('paidAmt').value;const cd=changeDue(ct.total,paid);
 $('payHint').textContent=paid>0?(cd.due>0?t('due')+' '+money(cd.due):t('change')+' '+money(cd.change)):''}
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
const openOrder=n=>S.orders.find(o=>o.table==n&&o.status!=='paid'&&o.status!=='closed');
function tableState(n){const o=openOrder(n);return o?o.status:'free'}
// Cart is bound to a table: each table keeps its own parked cart+discount,
// so switching tables can never add food to the previous table's order.
// (Root cause of the bug: render() rebuilt the table <select>, wiping the
// chosen table back to Table 1, and the cart had no table binding at all.)
function parkCart(){S.tableCarts=S.tableCarts||{};S.tableCarts[S.selectedTable]={cart:S.cart,discount:S.discount}}
function switchTable(n){n=String(n==null?'':n);if(n===S.selectedTable){render();return}
 parkCart();S.selectedTable=n;const p=S.tableCarts[n];
 S.cart=p&&p.cart?p.cart:[];S.discount=p&&p.discount?p.discount:{type:'pct',value:0};
 const pa=$('paidAmt');if(pa)pa.value='';render()}

// ---- Security: staff PIN login + roles (run 1) ----
// Three account types only (accounts.js): Owner / Billing / Kitchen.
const migratedAccounts=migrateStaff(S.staff);
let session=null;try{session=JSON.parse(sessionStorage.getItem('restaurant_pos_session'));if(session)session.role=normalizeRole(session.role)}catch(e){}
const validSession=()=>session&&session.expiresAt>Date.now()&&(session.tenantCode||DEMO_CODE)===tenantCode&&S.staff.some(s=>s.id===session.staffId&&s.active!==false);
const role=()=>validSession()?session.role:null;
const canTab=t=>!!role()&&ROLE_TABS[role()].includes(t);
const canBill=()=>['Owner','Billing'].includes(role());
const canMenu=()=>role()==='Owner';
function audit(action){S.audit.unshift({at:new Date().toISOString(),by:session?session.name+' ('+session.role+')':'system',action});S.audit=S.audit.slice(0,200)}
async function hashPin(salt,pin){const data=salt+':'+pin;if(crypto&&crypto.subtle){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}let h=5381;for(const c of data)h=((h*33)^c.charCodeAt(0))>>>0;return 'fnv'+h.toString(16)}
const newSalt=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
const pinOk=p=>/^\d{4,6}$/.test(p||'');
async function makeStaff(name,roleName,pin){const salt=newSalt();return{id:'s'+Date.now()+Math.floor(Math.random()*999),name,role:roleName,salt,pinHash:await hashPin(salt,pin),active:true,createdAt:new Date().toISOString()}}
function startSession(st){session={staffId:st.id,name:st.name,role:st.role,tenantCode,expiresAt:Date.now()+SESSION_HOURS[st.role]*3600e3};sessionStorage.setItem('restaurant_pos_session',JSON.stringify(session));audit('Signed in');save();enterApp()}
function showLogin(msg){$('loginOverlay').hidden=false;$('loginShop').textContent=tenantCode===DEMO_CODE?t('demoStaffHint'):S.settings.name;$('loginHint').textContent=t('signInHint');applyLang();
$('loginStaff').innerHTML=ACCOUNT_TYPES.map(r=>{const list=S.staff.filter(s=>s.active!==false&&s.pinHash&&s.role===r);return list.length?`<optgroup label="${roleLabel(r)}">`+list.map(s=>`<option value="${s.id}">${s.name}</option>`).join('')+'</optgroup>':''}).join('');
$('loginBox').hidden=!$('loginStaff').innerHTML;$('loginMsg').textContent=msg||'';$('loginPin').value=''}
function enterDemo(){loadTenant(DEMO_CODE,seed);loginRestaurant=null;$('codeMsg').textContent='';
const st=S.staff.find(s=>s.id===DEMO_ACCOUNT.id);startSession(st);toast(t('welcome')+st.name)}
function verifyRestaurantCode(){const code=normalizeCode($('restCode').value);
if(!code||isDemoCode(code)){loadTenant(DEMO_CODE,seed);loginRestaurant=null;$('codeMsg').textContent='';return showLogin()}
const r=findRestaurant(localStorage,code);
if(!r){$('codeMsg').textContent=t('codeNotFound');return}
const st=membershipStatus(r);
if(st==='expired'){$('codeMsg').textContent=t('membershipExpired');return}
if(st==='inactive'){$('codeMsg').textContent=t('membershipInactive');return}
// First sign-in creates this restaurant's blank, isolated POS data with
// only the backend-created Owner account — no demo menu/orders/staff.
loadTenant(code,()=>blankSeed(r.name,{id:'owner-'+code,name:r.ownerName,role:'Owner',salt:r.ownerSalt,pinHash:r.ownerPinHash,active:true,createdAt:r.createdAt}));
loginRestaurant=r;save();
$('codeMsg').textContent=t('codeVerified')+r.name+' · '+t('membershipUntil')+new Date(r.expiresAt).toLocaleDateString()+(st==='grace'?' · '+t('graceWarning'):'');
showLogin()}
function enterApp(){$('loginOverlay').hidden=true;applyGates();render();const first=ROLE_TABS[role()][0];switchTab(first)}
function applyGates(){document.querySelectorAll('#tabs button').forEach(b=>b.hidden=!canTab(b.dataset.tab));$('staffChip').textContent=session?session.name+' · '+roleLabel(session.role):'';$('staffCard').style.display=role()==='Owner'?'':'none';$('auditCard').style.display=role()==='Owner'?'':'none';document.querySelector('.pay').style.display=canBill()?'':'none';$('discountBox').style.display=canBill()?'':'none';$('payHint').style.display=canBill()?'':'none';$('sendKitchen').style.display=role()==='Kitchen'?'none':'';$('resetDemo').style.display=tenantCode===DEMO_CODE?'':'none';const wc=$('websiteApiCard');if(wc)wc.style.display=role()==='Owner'?'':'none'}
let failCount=0,lockUntil=0;
$('demoBtn').onclick=enterDemo;
$('verifyCodeBtn').onclick=verifyRestaurantCode;
$('restCode').addEventListener('keydown',e=>{if(e.key==='Enter')verifyRestaurantCode()});
$('loginBtn').onclick=async()=>{if(Date.now()<lockUntil)return showLogin(t('tooManyWait')+Math.ceil((lockUntil-Date.now())/1000)+t('seconds'));const st=S.staff.find(s=>s.id===$('loginStaff').value&&s.active!==false&&s.pinHash);if(!st)return showLogin(t('noActiveStaff'));if(await hashPin(st.salt,$('loginPin').value)!==st.pinHash){failCount++;audit('Wrong PIN for '+st.name);save();if(failCount>=5){lockUntil=Date.now()+60000;failCount=0;return showLogin(t('locked60'))}return showLogin(t('wrongPin')+' ('+failCount+'/5)')}failCount=0;startSession(st)};
$('loginPin').addEventListener('keydown',e=>{if(e.key==='Enter')$('loginBtn').click()});
$('lockBtn').onclick=()=>{audit('Locked');save();session=null;sessionStorage.removeItem('restaurant_pos_session');showLogin(t('lockedMsg'))};
setInterval(()=>{if(session&&!validSession()){session=null;sessionStorage.removeItem('restaurant_pos_session');showLogin(t('sessionExpired'))}},60000);
function renderStaff(){const icons={Owner:'👑',Billing:'🧾',Kitchen:'👨‍🍳'};$('accountCards').innerHTML=ACCOUNT_TYPES.map(r=>`<div class="account-card acct-${r.toLowerCase()}"><b>${icons[r]} ${roleLabel(r)}</b><span>${S.staff.filter(s=>s.role===r&&s.active!==false).length} ${t('activeAccounts')}</span><small>${t('acct'+r+'Desc')}</small></div>`).join('');$('staffList').innerHTML=S.staff.map(s=>`<div class="staff-row"><span><b>${s.name}</b> <span class="role-badge">${roleLabel(s.role)}</span>${s.active===false?' · '+t('inactive'):''}</span><span>${s.demo?'':`<button onclick="resetPin('${s.id}')">${t('resetPin')}</button> <button onclick="toggleStaff('${s.id}')">${s.active===false?t('activate'):t('deactivate')}</button>`}</span></div>`).join('')||'<p class="muted">'+t('noStaff')+'</p>'}
function renderAudit(){$('auditList').innerHTML=S.audit.slice(0,30).map(a=>`<div class="audit-row"><span>${a.action}<br><small class="muted">${a.by}</small></span><small>${new Date(a.at).toLocaleString()}</small></div>`).join('')||'<p class="muted">'+t('noActivity')+'</p>'}
window.toggleStaff=id=>{if(role()!=='Owner'||id===DEMO_ACCOUNT.id)return toast(t('ownerOnly'));const s=S.staff.find(x=>x.id===id);if(s.id===session.staffId)return toast(t('cannotDeactivateSelf'));if(s.role==='Owner'&&s.active!==false&&S.staff.filter(x=>x.role==='Owner'&&x.active!==false).length<2)return toast(t('keepOneOwner'));s.active=s.active===false?true:false;audit((s.active?'Activated ':'Deactivated ')+s.name);render()};
window.resetPin=async id=>{if(role()!=='Owner'||id===DEMO_ACCOUNT.id)return toast(t('ownerOnly'));const s=S.staff.find(x=>x.id===id);const p=prompt(t('newPinFor')+s.name+' (4–6)');if(p===null)return;if(!pinOk(p))return toast(t('pinDigits'));s.salt=newSalt();s.pinHash=await hashPin(s.salt,p);audit('PIN reset for '+s.name);render();toast(t('pinUpdated'))};
$('addStaff').onclick=async()=>{if(role()!=='Owner')return toast(t('ownerOnly'));const name=$('staffName').value.trim(),pin=$('staffPin').value;if(!name)return toast(t('enterStaffName'));if(!pinOk(pin))return toast(t('pinDigits'));S.staff.push(await makeStaff(name,$('staffRole').value,pin));audit('Staff added: '+name+' ('+$('staffRole').value+')');$('staffName').value='';$('staffPin').value='';render();toast(t('staffAdded'))};

function render(){ $('shopName').textContent=S.settings.name;
 const mb=$('memberBanner');
 if(tenantCode!==DEMO_CODE&&loginRestaurant){const ms=membershipStatus(loginRestaurant);mb.hidden=false;mb.textContent=(ms==='grace'?t('graceWarning')+' ':'')+t('membershipUntil')+new Date(loginRestaurant.expiresAt).toLocaleDateString()}else mb.hidden=true;
 const busy=[...Array(S.settings.tables)].filter((_,i)=>tableState(i+1)!=='free').length;
 $('tableStats').innerHTML=`<div class="stat"><b>${S.settings.tables-busy}</b>${t('freeTables')}</div><div class="stat"><b>${busy}</b>${t('busy')}</div><div class="stat"><b>${S.orders.filter(o=>o.status==='kitchen').length}</b>${t('inKitchen')}</div><div class="stat"><b>${money(S.orders.filter(o=>o.status==='paid').reduce((a,o)=>a+o.total,0))}</b>${t('sales')}</div>`;
 $('tableGrid').innerHTML=[...Array(S.settings.tables)].map((_,i)=>{const n=i+1,st=tableState(n),o=openOrder(n);const served=st==='served';return `<div class="table-card ${st==='free'?'free':served?'served':st==='ready'?'ready':'busy'}" onclick="pickTable(${n})"><div class="table-top"><h3>🪑 ${t('table')} ${n}</h3><span class="status-pill ${st}">${st==='free'?t('free'):served?t('served'):st==='ready'?t('readyServe'):t('reserved')}</span></div><p class="table-note">${st==='free'?t('tapToOrder'):served?t('guestEating'):'👨‍🍳 '+statusLabel(st)}</p>${o?`<div class="table-amount"><b>${money(o.total)}</b><span>${o.items.reduce((a,i)=>a+i.qty,0)} ${t('items')}</span></div><button type="button" class="free-table-btn${served?' highlight':''}" onclick="event.stopPropagation();freeTable(${n})">${t('freeTable')}</button>`:''}</div>`}).join('');
 if(S.selectedTable!==''&&(+S.selectedTable<1||+S.selectedTable>S.settings.tables)){parkCart();S.selectedTable='';const p=S.tableCarts[''];S.cart=p&&p.cart?p.cart:[];S.discount=p&&p.discount?p.discount:{type:'pct',value:0}}
 $('orderTable').innerHTML=[...Array(S.settings.tables)].map((_,i)=>`<option value="${i+1}">${t('table')} ${i+1}</option>`).join('')+'<option value="">'+t('noTable')+'</option>';
 $('orderTable').value=S.selectedTable;
 const ctl=$('cartTableLabel');if(ctl)ctl.textContent=S.selectedTable?t('table')+' '+S.selectedTable:t('noTable');
 const cats=['All',...new Set(S.menu.map(m=>m.cat))];
 $('catRow').innerHTML=cats.map(c=>`<button class="chip ${S.cat===c?'active':''}" onclick="setCat('${c}')">${c==='All'?t('all'):c}</button>`).join('');
 const q=($('menuSearch').value||'').toLowerCase();
 $('menuGrid').innerHTML=S.menu.filter(m=>(S.cat==='All'||m.cat===S.cat)&&m.name.toLowerCase().includes(q)).map(m=>{const ps=availablePortions(m);return `<div class="menu-item" onclick="addCart('${m.id}','full')" title="${t('portionHint')}"><b>${m.name}</b><small>${m.cat} · ⏱ ${m.time} ${t('min')}</small><div class="price">${money(m.portions.full)}${ps.length>1?' <small class="muted">'+t('full')+'</small>':''}</div>${ps.length>1?'<div class="portion-row">'+ps.map(p=>`<button class="portion-chip${p.key==='full'?' default':''}" onclick="event.stopPropagation();addCart('${m.id}','${p.key}')"><span>${t(p.key)}</span><b>${money(p.price)}</b></button>`).join('')+'</div>':''}</div>`}).join('');
 $('cartItems').innerHTML=S.cart.length?S.cart.map((i,x)=>`<div class="cart-line"><span>${i.name}${i.hasPortions?' <span class="portion-tag">'+t(i.portion||'full')+'</span>':''}<br><small>${money(i.price)}</small></span><span class="qty"><button onclick="chg(${x},-1)">−</button> ${i.qty} <button onclick="chg(${x},1)">+</button></span><b>${money(i.price*i.qty)}</b></div>`).join(''):'<p class="muted">'+t('pickItem')+'</p>';
 if(document.activeElement!==$('discValue'))$('discValue').value=S.discount.value||'';
 $('discType').value=S.discount.type;renderTotals();
 const kots=S.orders.filter(o=>o.status==='kitchen'||o.status==='ready');
 const onlineKots=(S.onlineOrders||[]).filter(o=>o.status==='confirmed'||o.status==='preparing');
 $('kotBadge').textContent=(kots.length+onlineKots.length)?'('+(kots.length+onlineKots.length)+')':'';
 const newOnline=(S.onlineOrders||[]).filter(o=>o.status==='new').length;const ob=$('onlineBadge');if(ob)ob.textContent=newOnline?'('+newOnline+')':'';
 $('kitchenList').innerHTML=kots.length?kots.map(o=>`<div class="kot"><h3>KOT-${o.id} · ${o.table?t('table')+' '+o.table:typeLabel(o.type)}</h3><p>${o.items.map(i=>i.qty+' × '+i.name+(i.hasPortions?' ('+t(i.portion||'full')+')':'')).join('<br>')}</p><p>📝 ${o.note||'-'} · ⏱ ~${Math.max(...o.items.map(i=>i.time||10))} ${t('min')}</p><button class="primary" onclick="kotDone(${o.id})">${o.status==='kitchen'?t('ready'):t('served')}</button></div>`).join(''):(onlineKots.length?'':'<p>'+t('noKitchenOrders')+'</p>');
 if(onlineKots.length)$('kitchenList').innerHTML+=onlineKots.map(o=>`<div class="kot online-kot"><h3>${t('onlineBadge')} ${esc(o.id)} · ${t('online'+o.status[0].toUpperCase()+o.status.slice(1))}</h3><p>${o.items.map(i=>i.qty+' × '+esc(i.name)+(i.hasPortions?' ('+t(i.portion||'full')+')':'')).join('<br>')}</p><p>📝 ${esc(o.note||'-')}</p>${o.status==='confirmed'?`<button class="primary" onclick="onlineAction('${o.id}','preparing')">${t('actPreparing')}</button>`:''}</div>`).join('');
 const mq=($('menuManageSearch')&&$('menuManageSearch').value||'').toLowerCase();
 const menuShown=S.menu.filter(m=>m.name.toLowerCase().includes(mq)||(m.cat||'').toLowerCase().includes(mq));
 $('menuList').innerHTML=[...new Set(menuShown.map(m=>m.cat||'Main'))].map(cat=>`<div class="menu-group"><h3>${cat} <span>${menuShown.filter(m=>(m.cat||'Main')===cat).length} ${t('itemsCount')}</span></h3>`+menuShown.filter(m=>(m.cat||'Main')===cat).map(m=>`<div class="menu-row"><span class="menu-row-main"><b>${m.name}</b><small>⏱ ${m.time} ${t('min')}</small><span class="portion-pills">${m.available===false?`<em class="unavail">${t('unavailable')}</em>`:''}${m.publishOnline!==false?`<em>${t('onlineBadge')}</em>`:''}${availablePortions(m).map(p=>`<em class="${p.key==='full'?'default':''}">${t(p.key)} ${money(p.price)}</em>`).join('')}</span></span><b class="menu-row-price">${money(m.portions.full)}</b><span class="menu-row-actions"><button class="edit-soft" onclick="editMenu('${m.id}')">${t('edit')}</button><button class="danger-soft" onclick="delMenu('${m.id}')">${t('delete')}</button></span></div>`).join('')+'</div>').join('')||'<p class="muted">'+t('noOrders')+'</p>';
 renderOnline();renderReports();
 [['setName',S.settings.name],['setVat',S.settings.vat],['setService',S.settings.service],['setTables',S.settings.tables],['setMaxDiscount',S.settings.maxDiscount]].forEach(([id,v])=>{if(document.activeElement!==$(id))$(id).value=v});
 renderStaff();renderAudit();applyGates();
 applyLang();
 save();}
// ---- Reports (run 8): daily / monthly filter, breakdowns, print/PDF ----
// Default view is today; picking a day/month bridges stats, breakdowns,
// order list, CSV and the printed report to the same period.
let reportMode='day';
const reportAnchor=()=>reportMode==='month'?($('reportMonth').value||monthKey(new Date())):($('reportDate').value||dayKey(new Date()));
const filteredOrders=()=>filterOrders(S.orders,reportMode,reportAnchor());
window.setReportMode=m=>{reportMode=m;if(m==='day'&&!$('reportDate').value)$('reportDate').value=dayKey(new Date());if(m==='month'&&!$('reportMonth').value)$('reportMonth').value=monthKey(new Date());renderReports()};
function renderReports(){
 if(!$('reportDate').value)$('reportDate').value=dayKey(new Date());
 if(!$('reportMonth').value)$('reportMonth').value=monthKey(new Date());
 document.querySelectorAll('[data-report-mode]').forEach(b=>b.classList.toggle('active',b.dataset.reportMode===reportMode));
 $('reportDate').disabled=reportMode!=='day';$('reportMonth').disabled=reportMode!=='month';
 const list=filteredOrders(),sum=summarize(list);
 $('reportPeriod').textContent=t('reportPeriod')+': '+(reportMode==='all'?t('reportAll'):reportAnchor())+' · '+S.settings.name;
 $('reportStats').innerHTML=`<div class="stat"><b>${sum.orders}</b>${t('orders')}</div><div class="stat"><b>${money(sum.sales)}</b>${t('paidSales')}</div><div class="stat"><b>${money(sum.avgBill)}</b>${t('avgBill')}</div><div class="stat"><b>${money(sum.discount)}</b>${t('totalDiscount')}</div><div class="stat"><b>${sum.unpaidCount}</b>${t('unpaid')}</div><div class="stat"><b>${money(sum.vat+sum.service)}</b>${t('vat')} + ${t('service')}</div><div class="stat"><b>${money(onlineSummary(filterOrders(S.onlineOrders||[],reportMode,reportAnchor())).deliveredTotal)}</b>${t('onlineTotal')}</div>`;
 const pb=paymentBreakdown(list);
 $('payBreakdown').innerHTML=pb.length?pb.map(p=>`<div class="cart-line"><span>${p.method} · ${p.count} ${t('orders')}</span><b>${money(p.total)}</b></div>`).join(''):'<p class="muted">'+t('noPaidOrders')+'</p>';
 const ti=topItems(list,5);
 $('topItems').innerHTML=ti.length?ti.map(i=>`<div class="cart-line"><span>${i.name}<br><small class="muted">${i.qty} ${t('soldQty')}</small></span><b>${money(i.total)}</b></div>`).join(''):'<p class="muted">'+t('noPaidOrders')+'</p>';
 $('orderList').innerHTML=list.slice().reverse().map(o=>`<div class="cart-line"><span>#${o.id} ${o.table?t('table')+' '+o.table:typeLabel(o.type)} · ${statusLabel(o.status)}${o.discount>0?' · '+t('discount')+' −'+money(o.discount):''}${o.method?' · '+o.method:''}<br><small class="muted">${new Date(o.at).toLocaleString()}</small></span><b>${money(o.total)}</b></div>`).join('')||'<p>'+t('noOrders')+'</p>';
}
$('reportDate').onchange=()=>{reportMode='day';renderReports()};
$('reportMonth').onchange=()=>{reportMode='month';renderReports()};
$('printReport').onclick=()=>{if(!canBill())return toast(t('notAllowedRole'));audit('Report printed ('+reportMode+' '+reportAnchor()+')');save();window.print()};
window.pickTable=n=>{switchTable(n);switchTab('order')};
$('orderTable').onchange=()=>switchTable($('orderTable').value);
// Manual Free Table: served does NOT auto-free (guest eating time is
// unknown). Staff tap the highlighted button when the guest finishes;
// busy/unpaid tables ask first. The order is closed, never deleted, and
// the action is audited.
window.freeTable=n=>{if(!ACCOUNT_TYPES.includes(role()))return toast(t('notAllowedRole'));const o=openOrder(n);if(!o)return toast(t('free'));
 const msg=(o.status==='served'?t('freeConfirmServed'):t('freeConfirmBusy'))+n+'?'+(o.status==='served'?'':t('freeConfirmTail'));
 if(!confirm(msg))return;
 o.status='closed';o.freedAt=new Date().toISOString();o.freedBy=session?session.name+' ('+session.role+')':'';
 if(S.tableCarts)delete S.tableCarts[String(n)];if(S.selectedTable===String(n)){S.cart=[];S.discount={type:'pct',value:0}}
 audit('Table '+n+' freed (order #'+o.id+' closed)');render();toast(t('tableFreed')+t('table')+' '+n)};
window.setCat=c=>{S.cat=c;render()};
window.addCart=(id,portion='full')=>{const m=S.menu.find(x=>x.id===id);if(!m)return;const p=availablePortions(m).some(x=>x.key===portion)?portion:'full';const f=S.cart.find(x=>cartKey(x.id,x.portion)===cartKey(id,p));f?f.qty++:S.cart.push({...m,portion:p,price:portionPrice(m,p),hasPortions:availablePortions(m).length>1,qty:1});render()};
window.chg=(x,d)=>{S.cart[x].qty+=d;if(S.cart[x].qty<1)S.cart.splice(x,1);render()};
let editingMenuId=null;
function clearMenuForm(){editingMenuId=null;['newName','newCat','newPrice','newPriceQ','newPriceH','newTime','newPhoto'].forEach(id=>$(id).value='');$('newAvailable').checked=true;$('newPublish').checked=true;$('addMenu').textContent=t('add');$('cancelEdit').hidden=true;$('editingNote').hidden=true}
window.editMenu=id=>{if(!canMenu())return toast(t('ownerOnly'));const m=S.menu.find(x=>x.id===id);if(!m)return;editingMenuId=id;
 $('newName').value=m.name;$('newCat').value=m.cat||'';$('newTime').value=m.time||10;
 $('newPhoto').value=m.photo||'';$('newAvailable').checked=m.available!==false;$('newPublish').checked=m.publishOnline!==false;$('newPriceQ').value=m.portions&&m.portions.quarter?m.portions.quarter:'';$('newPriceH').value=m.portions&&m.portions.half?m.portions.half:'';$('newPrice').value=m.portions?m.portions.full:m.price;
 $('addMenu').textContent=t('updateItem');$('cancelEdit').hidden=false;$('editingNote').hidden=false;$('editingNote').textContent=t('editingItem')+m.name;
 document.querySelector('.menu-add-card').scrollIntoView({behavior:'smooth',block:'start'});$('newName').focus()};
window.delMenu=id=>{if(!canMenu())return toast(t('ownerOnly'));audit('Menu item deleted');S.menu=S.menu.filter(m=>m.id!==id);if(editingMenuId===id)clearMenuForm();render()};
window.kotDone=id=>{if(!ACCOUNT_TYPES.includes(role()))return toast(t('notAllowedRole'));const o=S.orders.find(o=>o.id===id);o.status=o.status==='kitchen'?'ready':'served';render();toast(t('updated'))};
function switchTab(name){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='tab-'+name));document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));window.scrollTo(0,0)}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
$('menuSearch').oninput=render;if($('menuManageSearch'))$('menuManageSearch').oninput=render;$('clearCart').onclick=()=>{S.cart=[];S.discount={type:'pct',value:0};if(S.tableCarts)delete S.tableCarts[S.selectedTable];$('paidAmt').value='';render()};
$('discType').onchange=()=>{S.discount.type=$('discType').value;save();renderTotals()};
$('discValue').oninput=()=>{S.discount.value=Math.max(0,+$('discValue').value||0);save();renderTotals()};
$('paidAmt').oninput=renderTotals;
window.setDiscPct=n=>{if(!canBill())return toast(t('billingOnly'));S.discount={type:'pct',value:n};save();render()};
function makeOrder(status){if(!S.cart.length)return toast(t('cartEmpty'));const t=totals(S.cart);const o={id:S.seq++,table:S.selectedTable,type:$('orderType').value,customer:$('custName').value,phone:$('custPhone').value,note:$('orderNote').value,items:JSON.parse(JSON.stringify(S.cart)),...t,status,at:new Date().toISOString(),by:session?session.name+' ('+session.role+')':''};S.orders.push(o);S.cart=[];S.discount={type:'pct',value:0};if(S.tableCarts)delete S.tableCarts[S.selectedTable];$('paidAmt').value='';return o}
$('sendKitchen').onclick=()=>{const o=makeOrder('kitchen');if(o){render();switchTab('kitchen');audit('KOT sent #'+o.id);toast(t('kotSent'))}};
$('checkout').onclick=()=>{if(!canBill())return toast(t('billingOnly'));const ct=totals(S.cart);const paid=+$('paidAmt').value||ct.total;if(paid<ct.total)return toast(t('paidLess'));const o=makeOrder('paid');if(o){o.method=$('payMethod').value;const prior=o.table?S.orders.find(x=>x.id!==o.id&&x.table==o.table&&x.status==='served'):null;if(prior){prior.status='closed';prior.freedAt=new Date().toISOString();prior.freedBy='bill paid #'+o.id}audit('Bill paid #'+o.id+' '+money(o.total)+' via '+o.method+(o.discount>0?' · discount −'+money(o.discount):''));o.paid=paid;o.change=paid-o.total;render();toast(t('billPaidChange')+money(o.change))}};
$('addMenu').onclick=()=>{if(!canMenu())return toast(t('ownerOnly'));if(!$('newName').value||!$('newPrice').value)return toast(t('namePrice'));const full=+$('newPrice').value,quarter=+$('newPriceQ').value||null,half=+$('newPriceH').value||null;if((quarter&&quarter>=full)||(half&&half>=full)||(quarter&&half&&quarter>=half))return toast(t('portionOrder'));
 const data={name:$('newName').value.trim(),cat:$('newCat').value.trim()||'Main',price:full,portions:{quarter,half,full},time:+$('newTime').value||10,photo:/^https?:\/\//.test($('newPhoto').value.trim())?$('newPhoto').value.trim():'',available:$('newAvailable').checked,publishOnline:$('newPublish').checked};
 if(editingMenuId){const m=S.menu.find(x=>x.id===editingMenuId);if(m){Object.assign(m,data);audit('Menu item updated: '+data.name)}clearMenuForm();render();toast(t('itemUpdated'));return}
 S.menu.push({id:'m'+Date.now(),...data});clearMenuForm();audit('Menu item added');render()};
$('cancelEdit').onclick=()=>clearMenuForm();
$('saveSettings').onclick=()=>{if(role()!=='Owner')return toast(t('ownerOnly'));audit('Settings saved');S.settings={...S.settings,name:$('setName').value,vat:+$('setVat').value,service:+$('setService').value,tables:Math.min(60,Math.max(1,+$('setTables').value||12)),maxDiscount:Math.min(100,Math.max(0,+$('setMaxDiscount').value||0))};render();toast(t('saved'))};
$('resetDemo').onclick=()=>{if(role()!=='Owner'||tenantCode!==DEMO_CODE)return toast(t('ownerOnly'));if(confirm(t('resetConfirm'))){S=seed();session=null;sessionStorage.removeItem('restaurant_pos_session');save();showLogin(t('resetDone'))}};
$('langBtn').onclick=()=>{S.lang=S.lang==='bn'?'en':'bn';save();if(!$('loginOverlay').hidden)showLogin();else render()};
$('loginLangBtn').onclick=()=>{S.lang=S.lang==='bn'?'en':'bn';save();showLogin()};
$('exportCsv').onclick=()=>{if(!canBill())return toast(t('notAllowedRole'));const csv='id,date,table,type,status,items,subtotal,discount,vat,service,total,method\n'+filteredOrders().map(o=>[o.id,o.at,o.table,o.type,o.status,'"'+o.items.map(i=>i.qty+' x '+i.name+(i.hasPortions?' ('+(i.portion||'full')+')':'')).join('; ').replace(/"/g,'')+'"',Math.round(o.sub||0),Math.round(o.discount||0),Math.round(o.vat||0),Math.round(o.service||0),Math.round(o.total),o.method||''].join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='restaurant-report-'+(reportMode==='all'?'all':reportAnchor())+'.csv';a.click()};
let deferred;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installBtn').hidden=false});$('installBtn').onclick=()=>deferred&&deferred.prompt();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
if(migratedAccounts){audit('Accounts migrated to Owner/Billing/Kitchen ('+migratedAccounts+')');save()}applyLang();
(function restoreSession(){
 if(session&&(session.tenantCode||DEMO_CODE)!==DEMO_CODE){
  const r=findRestaurant(localStorage,session.tenantCode);
  const ms=r?membershipStatus(r):'missing';
  if(ms==='expired'||ms==='inactive'||ms==='missing'){session=null;sessionStorage.removeItem('restaurant_pos_session');loadTenant(DEMO_CODE,seed);showLogin(t(ms==='inactive'?'membershipInactive':'membershipExpired'));return}
  loginRestaurant=r;loadTenant(session.tenantCode,()=>blankSeed(r.name,{id:'owner-'+r.code,name:r.ownerName,role:'Owner',salt:r.ownerSalt,pinHash:r.ownerPinHash,active:true,createdAt:r.createdAt}));applyLang();
 }
 if(validSession())enterApp();else showLogin();
})();

// ---- Online sales + Website API (v15) ----
// Inbox: New -> Confirmed -> Preparing -> Delivered (COD cash collected,
// bridged into reports as a paid delivery order) or Cancelled.
// Kitchen: preparing only. Billing/Owner: confirm/cancel/deliver.
function renderOnline(){
 const list=S.onlineOrders||[],sum=onlineSummary(list);
 $('onlineStats').innerHTML=`<div class="stat"><b>${sum.new}</b>${t('onlineNew')}</div><div class="stat"><b>${sum.confirmed+sum.preparing}</b>${t('onlinePreparing')}</div><div class="stat"><b>${sum.delivered}</b>${t('onlineDelivered')}</div><div class="stat"><b>${money(sum.deliveredTotal)}</b>${t('onlineTotal')}</div>`;
 const visible=role()==='Kitchen'?list.filter(o=>o.status==='confirmed'||o.status==='preparing'):list;
 $('onlineList').innerHTML=visible.length?visible.slice().reverse().map(o=>{
  const acts=onlineActionsFor(role(),o.status);
  const btn=a=>a==='confirmed'?`<button class="primary" onclick="onlineAction('${o.id}','confirmed')">${t('actConfirm')}</button>`
   :a==='preparing'?`<button class="primary" onclick="onlineAction('${o.id}','preparing')">${t('actPreparing')}</button>`
   :a==='delivered'?`<button class="primary" onclick="onlineAction('${o.id}','delivered')">${t('actDelivered')}</button>`
   :`<button class="danger-soft" onclick="onlineAction('${o.id}','cancelled')">${t('actCancel')}</button>`;
  return `<div class="kot online-card st-${o.status}"><div class="table-top"><h3>🌐 ${esc(o.id)}</h3><span class="status-pill ${o.status}">${t('online'+o.status[0].toUpperCase()+o.status.slice(1))}</span></div>
  <p><b>${esc(o.customer)}</b> · 📞 ${esc(o.phone)}<br>📍 ${esc(o.address)}${o.note?'<br>📝 '+esc(o.note):''}</p>
  <p>${o.items.map(i=>i.qty+' × '+esc(i.name)+(i.hasPortions?' ('+t(i.portion||'full')+')':'')+' — '+money(i.price*i.qty)).join('<br>')}</p>
  <p>${t('subtotal')} ${money(o.sub)} · ${t('vat')} ${money(o.vat)} · ${t('service')} ${money(o.service)} · ${t('deliveryCharge')} ${o.delivery?money(o.delivery):t('freeDelivery')}<br><span class="grand">${t('total')} ${money(o.total)}</span> · ${t('cod')}</p>
  <small class="muted">${esc(o.source||'Website')} · ${new Date(o.at).toLocaleString()}</small>
  ${acts.length?'<div class="row wrap-row">'+acts.map(btn).join('')+'</div>':''}</div>`}).join('')
  :'<p class="muted">'+t('noOnlineOrders')+'</p>';
 const api=S.websiteApi||{};
 if(document.activeElement!==$('apiBaseUrl'))$('apiBaseUrl').value=api.baseUrl||'';
 if(document.activeElement!==$('setWhatsapp'))$('setWhatsapp').value=S.settings.whatsapp||'';
 if(document.activeElement!==$('setDeliveryCharge'))$('setDeliveryCharge').value=S.settings.deliveryCharge;
 if(document.activeElement!==$('setFreeAbove'))$('setFreeAbove').value=S.settings.freeDeliveryAbove;
 $('apiKeyShow').textContent=api.apiKey||'—';
 $('syncStatus').textContent=t('lastSync')+(api.lastSync?new Date(api.lastSync).toLocaleString():t('never'))+' · '+(S.syncQueue||[]).length+' '+t('queued');
}
window.onlineAction=(id,to)=>{
 const o=(S.onlineOrders||[]).find(x=>x.id===id);if(!o)return;
 if(!onlineActionsFor(role(),o.status).includes(to)||!canOnlineTransition(o.status,to))return toast(t('notAllowedRole'));
 if(to==='cancelled'&&!confirm(t('confirmCancelOnline')))return;
 o.status=to;o['at_'+to]=new Date().toISOString();
 if(to==='delivered'){
  // Bridge into reports/cash: a paid delivery order, COD collected.
  S.orders.push({id:S.seq++,table:'',type:'delivery',customer:o.customer,phone:o.phone,note:o.note,
   items:JSON.parse(JSON.stringify(o.items)),sub:o.sub,discount:0,vat:o.vat,service:o.service,
   delivery:o.delivery,total:o.total,status:'paid',method:'Cash',paid:o.total,change:0,
   onlineId:o.id,at:new Date().toISOString(),by:session?session.name+' ('+session.role+')':''});
 }
 audit('Online order '+id+' -> '+to);
 S.syncQueue=enqueueSync(S.syncQueue,{type:'onlineStatus',orderId:id,clientOrderId:o.clientOrderId||'',status:to,at:new Date().toISOString()});
 render();toast(t('updated'));flushSyncQueue();
};
function importOnlineRaw(raws,source){
 const r=importOnlineOrders(S.onlineOrders,raws,S.menu,S.settings,S.onlineSeq);
 S.onlineSeq=r.nextSeq;S.onlineOrders.push(...r.added);
 if(r.added.length)audit('Online orders imported: '+r.added.length+' ('+source+')');
 render();
 toast(t('onlineImported')+r.added.length+' · '+r.duplicates+t('onlineDup')+' · '+r.rejected.length+t('onlineRejected'));
 return r;
}
$('importJsonBtn').onclick=()=>{
 if(!canBill())return toast(t('billingOnly'));
 try{const d=JSON.parse($('importJsonText').value);
  const raws=Array.isArray(d)?d:(d.orders||[d]);
  importOnlineRaw(raws.map(o=>({source:'JSON import',...o})),'JSON');
  $('importJsonText').value='';
 }catch(e){toast(t('onlineRejected')+': JSON')}
};
$('saveOnline').onclick=()=>{
 if(role()!=='Owner')return toast(t('ownerOnly'));
 S.websiteApi.baseUrl=$('apiBaseUrl').value.trim();
 S.settings.whatsapp=$('setWhatsapp').value.replace(/\D/g,'');
 S.settings.deliveryCharge=Math.max(0,+$('setDeliveryCharge').value||0);
 S.settings.freeDeliveryAbove=Math.max(0,+$('setFreeAbove').value||0);
 audit('Online settings saved');render();toast(t('saved'));maybePublishMenu(true);
};
$('genApiKey').onclick=()=>{
 if(role()!=='Owner')return toast(t('ownerOnly'));
 S.websiteApi.apiKey=genApiKey();S.websiteApi.menuFingerprint='';
 audit('Website API key rotated');render();toast(t('keyRotated'));maybePublishMenu(true);
};
async function copyText(txt){try{await navigator.clipboard.writeText(txt);toast(t('linkCopied'))}catch(e){prompt(t('linkCopied'),txt)}}
const orderPageLink=()=>{const api=S.websiteApi;const link=websiteApiLink(api.baseUrl,tenantCode,api.apiKey);
 return location.origin+location.pathname.replace(/[^/]*$/,'')+'order.html'+(link?'?api='+encodeURIComponent(link):'')};
$('copyApiLink').onclick=()=>{const link=websiteApiLink(S.websiteApi.baseUrl,tenantCode,S.websiteApi.apiKey);
 if(!link)return toast(t('apiNotSet'));copyText(link)};
$('copyOrderPage').onclick=()=>copyText(orderPageLink());
// API transport: POST JSON to the Apps Script /exec (text/plain avoids
// CORS preflight, same pattern as Super Shop POS). Polling, not push.
async function apiPost(payload){
 const api=S.websiteApi;if(!api.baseUrl||!api.apiKey)throw new Error('api_not_set');
 const res=await fetch(api.baseUrl,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},
  body:JSON.stringify({code:tenantCode,key:api.apiKey,...payload})});
 const data=await res.json();if(!data.ok)throw new Error(data.error||'api_error');return data;
}
async function maybePublishMenu(force){
 const api=S.websiteApi;if(!api.baseUrl||!api.apiKey)return false;
 const payload=menuPayload(S.menu,S.settings,tenantCode);
 const fp=fingerprint(JSON.stringify(payload));
 if(!force&&fp===api.menuFingerprint)return false;
 try{await apiPost({action:'pushMenu',menu:payload});
  api.menuFingerprint=fp;api.lastSync=new Date().toISOString();save();return true;
 }catch(e){S.syncQueue=enqueueSync(S.syncQueue,{type:'pushMenu',fingerprint:fp,at:new Date().toISOString()});save();return false}
}
async function flushSyncQueue(){
 if(!(S.syncQueue||[]).length||!S.websiteApi.baseUrl||!S.websiteApi.apiKey)return;
 for(const ev of [...S.syncQueue]){
  try{
   if(ev.type==='onlineStatus')await apiPost({action:'updateOnlineStatus',clientOrderId:ev.clientOrderId,orderId:ev.orderId,status:ev.status});
   else if(ev.type==='pushMenu'){const ok=await maybePublishMenu(true);if(!ok)continue}
   S.syncQueue=ackSync(S.syncQueue,ev);
  }catch(e){/* stays queued, retried on next poll */}
 }
 save();
}
async function syncOnline(manual){
 const api=S.websiteApi;
 if(!api.baseUrl||!api.apiKey){if(manual)toast(t('apiNotSet'));return}
 try{
  await maybePublishMenu(false);
  const data=await apiPost({action:'pullOrders'});
  const fresh=(data.orders||[]).filter(o=>!['delivered','cancelled'].includes(o.status)||true);
  if(fresh.length)importOnlineRaw(fresh,'Website API');
  await flushSyncQueue();
  api.lastSync=new Date().toISOString();save();render();
  if(manual)toast(t('syncDone'));
 }catch(e){if(manual)toast(t('syncFailed'))}
}
$('syncNowBtn').onclick=()=>syncOnline(true);
$('syncMenuBtn').onclick=async()=>{const ok=await maybePublishMenu(true);toast(ok?t('syncDone'):t('syncFailed'));render()};
// Poll ~20s while signed in and tab visible; menu fingerprint checked
// each poll so price/availability changes publish automatically.
setInterval(()=>{if(validSession()&&!document.hidden)syncOnline(false)},20000);

if(typeof module!=='undefined')module.exports={totals,seed,ROLE_TABS,SESSION_HOURS,pinOk};