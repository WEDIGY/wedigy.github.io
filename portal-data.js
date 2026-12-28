(function(root){
  'use strict';
  const regions=[['seoul','서울특별시','서울'],['gyeonggi','경기도','경기'],['incheon','인천광역시','인천'],['busan','부산광역시','부산'],['daegu','대구광역시','대구'],['daejeon','대전광역시','대전'],['gwangju','광주광역시','광주'],['ulsan','울산광역시','울산'],['sejong','세종특별자치시','세종'],['gangwon','강원특별자치도','강원'],['chungbuk','충청북도','충북'],['chungnam','충청남도','충남'],['jeonbuk','전북특별자치도','전북'],['jeonnam','전라남도','전남'],['gyeongbuk','경상북도','경북'],['gyeongnam','경상남도','경남'],['jeju','제주특별자치도','제주']];
  const aliases={'강원도':'강원특별자치도','전라북도':'전북특별자치도'};
  function regionName(value){const s=String(value||'').trim();return aliases[s]||regions.find(r=>r[1]===s||r[2]===s)?.[1]||s;}
  function normalizeRows(data){const rows=Array.isArray(data)?data:Object.values(data||{});return rows.filter(x=>x&&typeof x==='object').map(root.WedigySchema.publicVenue).filter(x=>x.name&&x.hallName);}
  function uniqueRows(rows){const m=new Map();for(const r of rows){const k=[regionName(r.sido),r.sigungu,r.name,r.hallName].map(x=>String(x).trim().toLowerCase()).join('|');if(!m.has(k))m.set(k,r);else {const prev=m.get(k);if(r.publicationHold||prev.publicationHold)m.set(k,{...prev,publicationHold:true,rentalFee:null,mealPriceAdult:null,minGuarantee:null});else m.set(k,{...prev,rentalFee:prev.rentalFee===r.rentalFee?prev.rentalFee:null,mealPriceAdult:prev.mealPriceAdult===r.mealPriceAdult?prev.mealPriceAdult:null});}}return [...m.values()];}
  function byRegion(rows,region){return rows.filter(r=>regionName(r.sido)===region);}
  function stats(rows){const rents=[],meals=[];for(const r of uniqueRows(rows)){if(r.publicationHold)continue;const rental=root.WedigySchema.rent(r),meal=root.WedigySchema.mealPrice(r);if(rental!==null&&rental>0)rents.push(rental);if(meal!==null&&meal>0)meals.push(meal);}const avg=arr=>arr.length?arr.reduce((a,b)=>a+b,0)/arr.length:null;return {count:uniqueRows(rows).length,rental:avg(rents),rentalN:rents.length,meal:avg(meals),mealN:meals.length};}
  const API="https://wedigy-survey-api.wedigy-api.workers.dev";
  async function api(action,input){const r=await fetch(API+"/v1/catalogue/"+action,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(input),credentials:"omit",cache:"no-store"});if(!r.ok)throw Error("데이터 연결 오류");return r.json();}
  root.WedigyPortal={regions,regionName,normalizeRows,uniqueRows,byRegion,stats,api};
})(typeof window!=='undefined'?window:globalThis);
