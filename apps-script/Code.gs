// Restaurant POS database clone — deploy on a NEW Sheet only.
const TABS=['Restaurants','Tables','Menu','Orders','OrderItems','KitchenTickets','Payments','Staff','Audit'];
function setup(){const ss=SpreadsheetApp.getActive();TABS.forEach(t=>{if(!ss.getSheetByName(t))ss.insertSheet(t)});return 'ok'}
function doGet(){return ContentService.createTextOutput(JSON.stringify({ok:true,service:'restaurant-pos',version:1})).setMimeType(ContentService.MimeType.JSON)}
function doPost(e){const d=JSON.parse(e.postData.contents||'{}');const ss=SpreadsheetApp.getActive();const lock=LockService.getScriptLock();lock.waitLock(10000);try{if(d.action==='order'){ss.getSheetByName('Orders').appendRow([d.id,d.restaurantCode,d.table,d.type,d.total,d.status,new Date()]);(d.items||[]).forEach(i=>ss.getSheetByName('OrderItems').appendRow([d.id,i.name,i.qty,i.price]));}return ContentService.createTextOutput(JSON.stringify({ok:true})).setMimeType(ContentService.MimeType.JSON)}finally{lock.releaseLock()}}
