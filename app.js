const KEY='restaurant_pos_v1';
const seed=()=>({settings:{name:'Dhaka Dine Restaurant',vat:5,service:5,tables:12},lang:'en',seq:1,menu:[
{id:'m1',name:'Chicken Biryani',cat:'Main',price:280,time:15},{id:'m2',name:'Beef Tehari',cat:'Main',price:320,time:15},{id:'m3',name:'Chicken Burger',cat:'Fast Food',price:220,time:10},{id:'m4',name:'French Fries',cat:'Fast Food',price:140,time:8},{id:'m5',name:'Thai Soup',cat:'Starter',price:260,time:12},{id:'m6',name:'Spring Roll',cat:'Starter',price:180,time:10},{id:'m7',name:'Cold Coffee',cat:'Drinks',price:160,time:5},{id:'m8',name:'Mint Lemonade',cat:'Drinks',price:120,time:5},{id:'m9',name:'Faluda',cat:'Dessert',price:200,time:7},{id:'m10',name:'Kacchi Biryani',cat:'Main',price:450,time:20}],
orders:[],cart:[],cat:'All',staff:[],audit:[]});
let S;try{S=JSON.parse(localStorage.getItem(KEY))||seed()}catch(e){S=seed()} S.staff=S.staff||[];S.audit=S.audit||[];
const save=()=>localStorage.setItem(KEY,JSON.stringify(S));
const $=id=>document.getElementById(id), money=n=>'৳'+Math.round(n).toLocaleString('en-IN');
function totals(items){const sub=items.reduce((a,i)=>a+i.price*i.qty,0);const vat=sub*S.settings.vat/100,service=sub*S.settings.service/100;return{sub,vat,service,total:sub+vat+service}}
function toast(m){const t=$('toast');t.textContent=m;t.style.display='block';setTimeout(()=>t.style.display='none',2200)}
function tableState(n){const o=S.orders.find(o=>o.table==n&&o.status!=='paid');return o?o.status:'free'}

// ---- Security: staff PIN login + roles (run 1) ----
const ROLE_TABS={Owner:['tables','order','kitchen','menu','reports','settings'],Manager:['tables','order','kitchen','menu','reports','settings'],Cashier:['tables','order','kitchen','reports'],Waiter:['tables','order','kitchen'],Kitchen:['kitchen']};
const SESSION_HOURS={Owner:8,Manager:8,Cashier:12,Waiter:12,Kitchen:12};
let session=null;try{session=JSON.parse(sessionStorage.getItem('restaurant_pos_session'))}catch(e){}
const validSession=()=>session&&session.expiresAt>Date.now()&&S.staff.some(s=>s.id===session.staffId&&s.active!==false);
const role=()=>validSession()?session.role:null;
const canTab=t=>!!role()&&ROLE_TABS[role()].includes(t);
const canBill=()=>['Owner','Manager','Cashier'].includes(role());
const canMenu=()=>['Owner','Manager'].includes(role());
function audit(action){S.audit.unshift({at:new Date().toISOString(),by:session?session.name+' ('+session.role+')':'system',action});S.audit=S.audit.slice(0,200)}
async function hashPin(salt,pin){const data=salt+':'+pin;if(crypto&&crypto.subtle){const buf=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(data));return [...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('')}let h=5381;for(const c of data)h=((h*33)^c.charCodeAt(0))>>>0;return 'fnv'+h.toString(16)}
const newSalt=()=>Math.random().toString(36).slice(2)+Date.now().toString(36);
const pinOk=p=>/^\d{4,6}$/.test(p||'');
async function makeStaff(name,roleName,pin){const salt=newSalt();return{id:'s'+Date.now()+Math.floor(Math.random()*999),name,role:roleName,salt,pinHash:await hashPin(salt,pin),active:true,createdAt:new Date().toISOString()}}
function startSession(st){session={staffId:st.id,name:st.name,role:st.role,expiresAt:Date.now()+SESSION_HOURS[st.role]*3600e3};sessionStorage.setItem('restaurant_pos_session',JSON.stringify(session));audit('Signed in');save();enterApp()}
function showLogin(msg){$('loginOverlay').hidden=false;$('loginShop').textContent=S.settings.name;const setup=!S.staff.length;$('setupBox').hidden=!setup;$('loginBox').hidden=setup;$('loginHint').textContent=setup?'First setup — create the owner account':'Sign in with your staff PIN';$('loginStaff').innerHTML=S.staff.filter(s=>s.active!==false).map(s=>`<option value="${s.id}">${s.name} · ${s.role}</option>`).join('');$('loginMsg').textContent=msg||'';$('loginPin').value=''}
function enterApp(){$('loginOverlay').hidden=true;applyGates();render();const first=ROLE_TABS[role()][0];switchTab(first)}
function applyGates(){document.querySelectorAll('#tabs button').forEach(b=>b.hidden=!canTab(b.dataset.tab));$('staffChip').textContent=session?session.name+' · '+session.role:'';$('staffCard').style.display=role()==='Owner'?'':'none';$('auditCard').style.display=['Owner','Manager'].includes(role())?'':'none';document.querySelector('.pay').style.display=canBill()?'':'none';$('sendKitchen').style.display=role()==='Kitchen'?'none':''}
let failCount=0,lockUntil=0;
$('setupBtn').onclick=async()=>{const name=$('setupName').value.trim(),p1=$('setupPin').value,p2=$('setupPin2').value;if(!name)return toast('Enter owner name');if(!pinOk(p1))return toast('PIN must be 4–6 digits');if(p1!==p2)return toast('PINs do not match');const st=await makeStaff(name,'Owner',p1);S.staff.push(st);audit('Owner account created: '+name);save();startSession(st);toast('Welcome, '+name)};
$('loginBtn').onclick=async()=>{if(Date.now()<lockUntil)return showLogin('Too many wrong PINs. Wait '+Math.ceil((lockUntil-Date.now())/1000)+'s');const st=S.staff.find(s=>s.id===$('loginStaff').value&&s.active!==false);if(!st)return showLogin('No active staff selected');if(await hashPin(st.salt,$('loginPin').value)!==st.pinHash){failCount++;audit('Wrong PIN for '+st.name);save();if(failCount>=5){lockUntil=Date.now()+60000;failCount=0;return showLogin('Too many wrong PINs. Locked for 60 seconds')}return showLogin('Wrong PIN ('+failCount+'/5)')}failCount=0;startSession(st)};
$('loginPin').addEventListener('keydown',e=>{if(e.key==='Enter')$('loginBtn').click()});
$('lockBtn').onclick=()=>{audit('Locked');save();session=null;sessionStorage.removeItem('restaurant_pos_session');showLogin('Locked. Sign in again.')};
setInterval(()=>{if(session&&!validSession()){session=null;sessionStorage.removeItem('restaurant_pos_session');showLogin('Session expired. Sign in again.')}},60000);
function renderStaff(){$('staffList').innerHTML=S.staff.map(s=>`<div class="staff-row"><span><b>${s.name}</b> <span class="role-badge">${s.role}</span>${s.active===false?' · inactive':''}</span><span><button onclick="resetPin('${s.id}')">Reset PIN</button> <button onclick="toggleStaff('${s.id}')">${s.active===false?'Activate':'Deactivate'}</button></span></div>`).join('')||'<p class="muted">No staff yet</p>'}
function renderAudit(){$('auditList').innerHTML=S.audit.slice(0,30).map(a=>`<div class="audit-row"><span>${a.action}<br><small class="muted">${a.by}</small></span><small>${new Date(a.at).toLocaleString()}</small></div>`).join('')||'<p class="muted">No activity yet</p>'}
window.toggleStaff=id=>{if(role()!=='Owner')return toast('Owner only');const s=S.staff.find(x=>x.id===id);if(s.id===session.staffId)return toast('You cannot deactivate yourself');if(s.role==='Owner'&&s.active!==false&&S.staff.filter(x=>x.role==='Owner'&&x.active!==false).length<2)return toast('Keep at least one active owner');s.active=s.active===false?true:false;audit((s.active?'Activated ':'Deactivated ')+s.name);render()};
window.resetPin=async id=>{if(role()!=='Owner')return toast('Owner only');const s=S.staff.find(x=>x.id===id);const p=prompt('New PIN for '+s.name+' (4–6 digits)');if(p===null)return;if(!pinOk(p))return toast('PIN must be 4–6 digits');s.salt=newSalt();s.pinHash=await hashPin(s.salt,p);audit('PIN reset for '+s.name);render();toast('PIN updated')};
$('addStaff').onclick=async()=>{if(role()!=='Owner')return toast('Owner only');const name=$('staffName').value.trim(),pin=$('staffPin').value;if(!name)return toast('Enter staff name');if(!pinOk(pin))return toast('PIN must be 4–6 digits');S.staff.push(await makeStaff(name,$('staffRole').value,pin));audit('Staff added: '+name+' ('+$('staffRole').value+')');$('staffName').value='';$('staffPin').value='';render();toast('Staff added')};

function render(){ $('shopName').textContent=S.settings.name;
 const busy=[...Array(S.settings.tables)].filter((_,i)=>tableState(i+1)!=='free').length;
 $('tableStats').innerHTML=`<div class="stat"><b>${S.settings.tables-busy}</b>Free tables</div><div class="stat"><b>${busy}</b>Busy</div><div class="stat"><b>${S.orders.filter(o=>o.status==='kitchen').length}</b>In kitchen</div><div class="stat"><b>${money(S.orders.filter(o=>o.status==='paid').reduce((a,o)=>a+o.total,0))}</b>Sales</div>`;
 $('tableGrid').innerHTML=[...Array(S.settings.tables)].map((_,i)=>{const n=i+1,st=tableState(n),o=S.orders.find(o=>o.table==n&&o.status!=='paid');return `<div class="table-card ${st==='free'?'free':st==='ready'?'ready':'busy'}" onclick="pickTable(${n})"><h3>🪑 Table ${n}</h3><p>${st==='free'?'✅ Free':st==='ready'?'🛎️ Ready to serve':'👨‍🍳 '+st}</p>${o?`<b>${money(o.total)}</b> · ${o.items.reduce((a,i)=>a+i.qty,0)} items`:''}</div>`}).join('');
 $('orderTable').innerHTML=[...Array(S.settings.tables)].map((_,i)=>`<option value="${i+1}">Table ${i+1}</option>`).join('')+'<option value="">No table</option>';
 const cats=['All',...new Set(S.menu.map(m=>m.cat))];
 $('catRow').innerHTML=cats.map(c=>`<button class="chip ${S.cat===c?'active':''}" onclick="setCat('${c}')">${c}</button>`).join('');
 const q=($('menuSearch').value||'').toLowerCase();
 $('menuGrid').innerHTML=S.menu.filter(m=>(S.cat==='All'||m.cat===S.cat)&&m.name.toLowerCase().includes(q)).map(m=>`<button class="menu-item" onclick="addCart('${m.id}')"><b>${m.name}</b><small>${m.cat} · ⏱ ${m.time} min</small><div class="price">${money(m.price)}</div></button>`).join('');
 $('cartItems').innerHTML=S.cart.length?S.cart.map((i,x)=>`<div class="cart-line"><span>${i.name}<br><small>${money(i.price)}</small></span><span class="qty"><button onclick="chg(${x},-1)">−</button> ${i.qty} <button onclick="chg(${x},1)">+</button></span><b>${money(i.price*i.qty)}</b></div>`).join(''):'<p class="muted">Menu থেকে item বাছুন</p>';
 const t=totals(S.cart);$('cartTotals').innerHTML=`Subtotal ${money(t.sub)}<br>VAT ${S.settings.vat}% ${money(t.vat)}<br>Service ${S.settings.service}% ${money(t.service)}<br>Total ${money(t.total)}`;
 const kots=S.orders.filter(o=>o.status==='kitchen'||o.status==='ready');
 $('kotBadge').textContent=kots.length?'('+kots.length+')':'';
 $('kitchenList').innerHTML=kots.length?kots.map(o=>`<div class="kot"><h3>KOT-${o.id} · ${o.table?'Table '+o.table:o.type}</h3><p>${o.items.map(i=>i.qty+' × '+i.name).join('<br>')}</p><p>📝 ${o.note||'-'} · ⏱ ~${Math.max(...o.items.map(i=>i.time||10))} min</p><button class="primary" onclick="kotDone(${o.id})">${o.status==='kitchen'?'✅ Ready':'🛎️ Served'}</button></div>`).join(''):'<p>No kitchen orders</p>';
 $('menuList').innerHTML=S.menu.map(m=>`<div class="cart-line"><span><b>${m.name}</b> · ${m.cat}</span><b>${money(m.price)}</b><button onclick="delMenu('${m.id}')">Delete</button></div>`).join('');
 const paid=S.orders.filter(o=>o.status==='paid');
 $('reportStats').innerHTML=`<div class="stat"><b>${S.orders.length}</b>Orders</div><div class="stat"><b>${money(paid.reduce((a,o)=>a+o.total,0))}</b>Paid sales</div><div class="stat"><b>${paid.length?money(paid.reduce((a,o)=>a+o.total,0)/paid.length):'৳0'}</b>Avg bill</div>`;
 $('orderList').innerHTML=S.orders.slice().reverse().map(o=>`<div class="cart-line"><span>#${o.id} ${o.table?'Table '+o.table:o.type} · ${o.status}</span><b>${money(o.total)}</b></div>`).join('')||'<p>No orders yet</p>';
 $('setName').value=S.settings.name;$('setVat').value=S.settings.vat;$('setService').value=S.settings.service;$('setTables').value=S.settings.tables;
 renderStaff();renderAudit();applyGates();
 document.querySelectorAll('[data-bn]').forEach(e=>e.textContent=S.lang==='bn'?e.dataset.bn:e.dataset.en);$('langBtn').textContent=S.lang==='bn'?'EN':'বাংলা';
 save();}
window.pickTable=n=>{$('orderTable').value=n;switchTab('order')};
window.setCat=c=>{S.cat=c;render()};
window.addCart=id=>{const m=S.menu.find(x=>x.id===id),f=S.cart.find(x=>x.id===id);f?f.qty++:S.cart.push({...m,qty:1});render()};
window.chg=(x,d)=>{S.cart[x].qty+=d;if(S.cart[x].qty<1)S.cart.splice(x,1);render()};
window.delMenu=id=>{if(!canMenu())return toast('Manager or owner only');audit('Menu item deleted');S.menu=S.menu.filter(m=>m.id!==id);render()};
window.kotDone=id=>{if(!['Owner','Manager','Kitchen','Waiter'].includes(role()))return toast('Not allowed for your role');const o=S.orders.find(o=>o.id===id);o.status=o.status==='kitchen'?'ready':'served';render();toast('Updated')};
function switchTab(name){document.querySelectorAll('.screen').forEach(s=>s.classList.toggle('active',s.id==='tab-'+name));document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.tab===name));window.scrollTo(0,0)}
document.querySelectorAll('#tabs button').forEach(b=>b.onclick=()=>switchTab(b.dataset.tab));
$('menuSearch').oninput=render;$('clearCart').onclick=()=>{S.cart=[];render()};
function makeOrder(status){if(!S.cart.length)return toast('Cart empty');const t=totals(S.cart);const o={id:S.seq++,table:$('orderTable').value,type:$('orderType').value,customer:$('custName').value,phone:$('custPhone').value,note:$('orderNote').value,items:JSON.parse(JSON.stringify(S.cart)),...t,status,at:new Date().toISOString(),by:session?session.name+' ('+session.role+')':''};S.orders.push(o);S.cart=[];return o}
$('sendKitchen').onclick=()=>{const o=makeOrder('kitchen');if(o){render();switchTab('kitchen');audit('KOT sent #'+o.id);toast('KOT sent')}};
$('checkout').onclick=()=>{if(!canBill())return toast('Cashier, manager or owner only');const t=totals(S.cart);const paid=+$('paidAmt').value||t.total;if(paid<t.total)return toast('Paid less than total');const o=makeOrder('paid');if(o){o.method=$('payMethod').value;audit('Bill paid #'+o.id+' '+money(o.total)+' via '+o.method);o.paid=paid;o.change=paid-o.total;render();toast('Bill paid · Change '+money(o.change))}};
$('addMenu').onclick=()=>{if(!canMenu())return toast('Manager or owner only');if(!$('newName').value||!$('newPrice').value)return toast('Name + price');S.menu.push({id:'m'+Date.now(),name:$('newName').value,cat:$('newCat').value||'Main',price:+$('newPrice').value,time:+$('newTime').value||10});render()};
$('saveSettings').onclick=()=>{if(!['Owner','Manager'].includes(role()))return toast('Manager or owner only');audit('Settings saved');S.settings={name:$('setName').value,vat:+$('setVat').value,service:+$('setService').value,tables:Math.min(60,Math.max(1,+$('setTables').value||12))};render();toast('Saved')};
$('resetDemo').onclick=()=>{if(role()!=='Owner')return toast('Owner only');if(confirm('Reset demo? All staff, orders and menu will be cleared.')){S=seed();session=null;sessionStorage.removeItem('restaurant_pos_session');save();showLogin('Demo reset. Create the owner account again.')}};
$('langBtn').onclick=()=>{S.lang=S.lang==='bn'?'en':'bn';render()};
$('exportCsv').onclick=()=>{if(!['Owner','Manager','Cashier'].includes(role()))return toast('Not allowed for your role');const csv='id,table,type,status,total\n'+S.orders.map(o=>[o.id,o.table,o.type,o.status,o.total].join(',')).join('\n');const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([csv],{type:'text/csv'}));a.download='restaurant-orders.csv';a.click()};
let deferred;addEventListener('beforeinstallprompt',e=>{e.preventDefault();deferred=e;$('installBtn').hidden=false});$('installBtn').onclick=()=>deferred&&deferred.prompt();
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js');
if(validSession())enterApp();else showLogin();
if(typeof module!=='undefined')module.exports={totals,seed,ROLE_TABS,SESSION_HOURS,pinOk};