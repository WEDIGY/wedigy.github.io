(function(root){
  'use strict';
  const OPEN_CHAT='https://open.kakao.com/o/sApnNP1i';
  const alias={'slot-top-banner':0,'slot-bottom-banner':1,'slot-result-infeed-1':2,'slot-result-infeed-2':3,'slot-side-skyscraper':4,'slot-side-square-1':5,'slot-side-square-2':6,'slot-side-square-3':7,'slot-side-tall-bottom':8};
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function url(value,allowRelative=false){
    const s=String(value||'').trim();
    if(!s||/[\u0000-\u0020<>"']/.test(s))return '';
    if(allowRelative&&/^(?:\.\/|\/)?[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:png|jpe?g|webp|gif)$/i.test(s))return s;
    try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
  }
  function render(slots,id,layout=''){const arr=Array.isArray(slots)?slots:Object.values(slots||{});const n=typeof id==='number'?id:alias[id];const slot=arr.find(s=>s&&s.id===id)||arr.find(s=>s&&s.id==='slot-'+n);
    if(!slot||slot.enabled!==true||slot.type!=='banner')return '';
    const img=url(slot.codeOrImg,true);if(!img)return '';
    const link=url(slot.linkUrl)||OPEN_CHAT;
    return '<aside class="wedigy-ad '+esc(layout)+'" aria-label="광고"><span class="wedigy-ad-label">광고</span><a href="'+esc(link)+'" target="_blank" rel="noopener noreferrer sponsored"><img src="'+esc(img)+'" alt="'+esc(slot.label||'웨디지 광고')+'" loading="lazy"></a></aside>';
  }
  async function load(){if(!root.wedigyDb)return [];const snap=await root.wedigyDb.ref('adSlots').once('value');return snap.val()||[];}
  root.WedigyAds={OPEN_CHAT,url,render,load};
})(typeof window!=='undefined'?window:globalThis);
