(function(root){
  'use strict';
  const OPEN_CHAT='https://open.kakao.com/o/sApnNP1i';
  const alias={'slot-top-banner':0,'slot-bottom-banner':1,'slot-result-infeed-1':2,'slot-result-infeed-2':3,'slot-side-skyscraper':4,'slot-side-square-1':5,'slot-side-square-2':6,'slot-side-square-3':7,'slot-side-tall-bottom':8};
  const REGIONS=['서울특별시','경기도','인천광역시','부산광역시','대구광역시','대전광역시','광주광역시','울산광역시','세종특별자치시','강원특별자치도','충청북도','충청남도','전북특별자치도','전라남도','경상북도','경상남도','제주특별자치도'];
  const regionAliases={'서울':'서울특별시','경기':'경기도','인천':'인천광역시','부산':'부산광역시','대구':'대구광역시','대전':'대전광역시','광주':'광주광역시','울산':'울산광역시','세종':'세종특별자치시','강원':'강원특별자치도','강원도':'강원특별자치도','충북':'충청북도','충남':'충청남도','전북':'전북특별자치도','전라북도':'전북특별자치도','전남':'전라남도','경북':'경상북도','경남':'경상남도','제주':'제주특별자치도'};
  const rows=slots=>(Array.isArray(slots)?slots:Object.values(slots||{})).filter(s=>s&&typeof s==='object');
  const isRegional=s=>s?.scope==='regional';
  function regionName(s){s=String(s||'').trim();return regionAliases[s]||s;}
  function cityName(sido,city){const r=regionName(sido),c=String(city||'').trim();if(!c||c==='전체'||r==='세종특별자치시')return '';const parts=c.split(/\s+/);if(r.endsWith('도')){const first=parts[0];if(/[시군]$/.test(first))return first;const m=first.match(/^(.+시)[^\s]+구$/);return m?m[1]:first;}return parts[0];}
  function target(sido,city){const s=regionName(sido);return REGIONS.includes(s)?{sido:s,sigungu:cityName(s,city)}:null;}
  function matches(s,t){return !!t&&isRegional(s)&&regionName(s.sido)===t.sido&&cityName(s.sido,s.sigungu)===t.sigungu;}
  function regionalId(t,position){return 'region-'+encodeURIComponent(t.sido)+'-'+encodeURIComponent(t.sigungu||'all')+'-'+position;}
  function getRegional(slots,sido,city){const t=target(sido,city);if(!t)return [];const byPosition=new Map();for(const s of rows(slots)){if(matches(s,t)&&Number.isInteger(s.position)&&s.position>=1&&s.position<=4&&!byPosition.has(s.position))byPosition.set(s.position,s);}return [...byPosition.values()].sort((a,b)=>a.position-b.position);}
  function mergeRegion(current,sido,city,replacement){const t=target(sido,city);if(!t)throw Error('지역 선택 필요');const incoming=getRegional(replacement,t.sido,t.sigungu);return [...rows(current).filter(s=>!matches(s,t)),...incoming];}
  function mergeGlobal(current,replacement){const incoming=rows(replacement).filter(s=>!isRegional(s));const ids=new Set(incoming.map(s=>s.id));return [...rows(current).filter(s=>isRegional(s)||!ids.has(s.id)),...incoming];}
  function active(s,now=Date.now()){if(!s||s.enabled!==true||s.type!=='banner')return false;const date=new Date(now+9*60*60*1000).toISOString().slice(0,10);for(const v of [s.startDate,s.endDate])if(v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;return (!s.startDate||date>=s.startDate)&&(!s.endDate||date<=s.endDate);}
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function url(value,allowRelative=false){
    const s=String(value||'').trim();
    if(!s||/[\u0000-\u0020<>"']/.test(s))return '';
    if(allowRelative&&/^(?:\.\/|\/)?[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:png|jpe?g|webp|gif)$/i.test(s))return s;
    try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
  }
  function banner(slot,layout=''){
    if(!active(slot))return '';
    const img=url(slot.codeOrImg,true);if(!img)return '';
    const link=url(slot.linkUrl)||OPEN_CHAT;
    return '<aside class="wedigy-ad '+esc(layout)+'" aria-label="광고"><span class="wedigy-ad-label">광고</span><a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer sponsored"><img src="'+esc(img)+'" alt="'+esc(slot.label||'웨디지 광고')+'" loading="lazy"></a></aside>';
  }
  function render(slots,id,layout=''){const arr=rows(slots).filter(s=>!isRegional(s));const n=typeof id==='number'?id:alias[id];return banner(arr.find(s=>s.id===id)||arr.find(s=>s.id==='slot-'+n),layout);}
  function renderRegional(slots,sido,city){const t=target(sido,city);if(!t)return '';const cards=getRegional(slots,t.sido,t.sigungu).map(s=>banner(s,'regional-banner')).filter(Boolean);if(!cards.length)return '';return '<section class="regional-ad-section"><div class="regional-ad-title"><h2>'+esc(t.sigungu||t.sido)+' 지역 광고</h2><span>유료 제휴 광고</span></div><div class="regional-ad-grid">'+cards.join('')+'</div></section>';}
  async function load(){if(!root.wedigyDb)return [];const snap=await root.wedigyDb.ref('adSlots').once('value');return snap.val()||[];}
  root.WedigyAds={OPEN_CHAT,REGIONS,url,rows,isRegional,target,regionName,cityName,regionalId,getRegional,mergeRegion,mergeGlobal,active,render,renderRegional,load};
})(typeof window!=='undefined'?window:globalThis);
