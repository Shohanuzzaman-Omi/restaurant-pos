// Menu portion pricing: quarter / half / full plate, each with its own price.
// Full plate is the default; quarter/half are optional per item.
const PORTIONS=['quarter','half','full'];
function normalizePortions(item){
 const p=(item&&item.portions)||{};
 const full=+p.full||+item.price||0;
 const clean=v=>{v=+v;return v>0&&v<full?v:null};
 return {quarter:clean(p.quarter),half:clean(p.half),full};
}
function portionPrice(item,portion){
 const p=normalizePortions(item);
 return PORTIONS.includes(portion)&&p[portion]?p[portion]:p.full;
}
function availablePortions(item){
 const p=normalizePortions(item);
 return PORTIONS.filter(k=>p[k]).map(k=>({key:k,price:p[k]}));
}
const cartKey=(id,portion)=>id+':'+(PORTIONS.includes(portion)?portion:'full');
if(typeof module!=='undefined')module.exports={PORTIONS,normalizePortions,portionPrice,availablePortions,cartKey};
