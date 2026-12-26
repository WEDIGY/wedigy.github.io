(function(root){
'use strict';
const positive=n=>typeof n==='number'&&Number.isSafeInteger(n)&&n>0;
const integer=(s,min,max)=>{const v=String(s??'').trim();if(!/^\d+$/.test(v))return null;const n=Number(v);return Number.isSafeInteger(n)&&n>=min&&n<=max?n:null;};
function hallCosts(hall,guests){
 const rental=hall&&!hall.publicationHold&&Number.isFinite(hall.rentalFee)&&hall.rentalFee>0?Math.round(hall.rentalFee*10000):null;
 const meal=hall&&!hall.publicationHold&&positive(hall.mealPriceAdult)?hall.mealPriceAdult:null;
 const guarantee=hall&&!hall.publicationHold&&positive(hall.minGuarantee)?hall.minGuarantee:null;
 const bill=positive(guests)?Math.max(guests,guarantee||guests):null;
 return {rental,meal,bill,guarantee,mealTotal:meal!==null&&bill!==null?meal*bill:null};
}
function sum(lines){const known=lines.filter(x=>Number.isSafeInteger(x.amount)&&x.amount>=0&&x.state!=='excluded');const pending=lines.filter(x=>x.state==='pending');return {total:known.length?known.reduce((s,x)=>s+x.amount,0):null,known:known.length,pending,complete:pending.length===0};}
root.WedigyQuoteMath={positive,integer,hallCosts,sum};
})(typeof window!=='undefined'?window:globalThis);