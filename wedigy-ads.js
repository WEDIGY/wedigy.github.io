(function(root){
  'use strict';
  const OPEN_CHAT='https://open.kakao.com/o/sApnNP1i';
  const alias={'slot-top-banner':0,'slot-bottom-banner':1,'slot-result-infeed-1':2,'slot-result-infeed-2':3,'slot-side-skyscraper':4,'slot-side-square-1':5,'slot-side-square-2':6,'slot-side-square-3':7,'slot-side-tall-bottom':8};
  const REGIONS=['서울특별시','경기도','인천광역시','부산광역시','대구광역시','대전광역시','광주광역시','울산광역시','세종특별자치시','강원특별자치도','충청북도','충청남도','전북특별자치도','전라남도','경상북도','경상남도','제주특별자치도'];
  const regionAliases={'서울':'서울특별시','경기':'경기도','인천':'인천광역시','부산':'부산광역시','대구':'대구광역시','대전':'대전광역시','광주':'광주광역시','울산':'울산광역시','세종':'세종특별자치시','강원':'강원특별자치도','강원도':'강원특별자치도','충북':'충청북도','충남':'충청남도','전북':'전북특별자치도','전라북도':'전북특별자치도','전남':'전라남도','경북':'경상북도','경남':'경상남도','제주':'제주특별자치도'};
  const rows=slots=>(Array.isArray(slots)?slots:Object.values(slots||{})).filter(s=>s&&typeof s==='object');
  const isRegional=s=>s?.scope==='regional';
  const isVenue=s=>s?.scope==='venue';
  const isPage=s=>s?.scope==='page';
  const PAGES={index:'홈',survey:'웨딩홀 설문',venues:'전국 웨딩홀',prices:'지역별 가격',community:'커뮤니티',submit:'정보 제보',partners:'제휴 서비스',region:'지역 웨딩홀 상세 목록',hall:'업체 상세 정보',leave:'웨딩 D-DAY 연차 계산기','guide-contract':'결혼 가이드 · 계약','guide-budget':'결혼 가이드 · 예산','guide-mood':'결혼 가이드 · 홀 분위기','guide-estimate':'결혼 가이드 · 견적','guide-meal':'결혼 가이드 · 식사','guide-jeonju':'결혼 가이드 · 전주 투어'};
  function pageTarget(page,sido='',city='',venue=null){if(!Object.hasOwn(PAGES,page))return null;const r=target(sido,city);if(page==='region'&&!r||page==='hall'&&!venue||page==='survey'&&sido&&sido!=='전체'&&!r)return null;const scope=(page==='region'||page==='survey')&&r?r:null;return {page,key:JSON.stringify([page,scope?.sido||'',scope?.sigungu||'',page==='hall'?venue.key:'']),label:PAGES[page]+(scope?' · '+[scope.sido,scope.sigungu||'전체'].join(' '):page==='hall'?' · '+venue.name+' · '+[venue.sido,venue.sigungu,venue.address||venue.hallName].filter(Boolean).join(' '):page==='survey'?' · 지역 미선택':'')};}
  function pagePositions(t){return t?.page==='survey'?['top1','top2','side1','side2']:['top1','top2'];}
  function pageId(t,pos){return 'page-'+encodeURIComponent(t.key)+'-'+pos;}
  function getPage(slots,t){if(!t)return [];const allowed=pagePositions(t),seen=new Map();for(const s of rows(slots)){if(isPage(s)&&s.pageKey===t.key&&allowed.includes(s.position)&&!seen.has(s.position))seen.set(s.position,s);}return allowed.map(pos=>seen.get(pos)).filter(Boolean);}
  function mergePage(current,t,replacement){if(!t)throw Error('페이지 선택 필요');return [...rows(current).filter(s=>!(isPage(s)&&s.pageKey===t.key)),...getPage(replacement,t)];}
  function renderPage(slots,t,area='top'){if(!t||!['top','side'].includes(area))return '';const list=getPage(slots,t);const cards=[1,2].map(n=>{const layout=area==='top'?'page-top-banner':'side-banner';return banner(list.find(s=>s.position===area+n),layout)||demoBanner(slots,pageDemo(t.page,n,area),layout);});if(!cards.some(Boolean))return '';return area==='top'?'<div class="page-top-ad-grid" aria-label="페이지 광고">'+cards.map(x=>'<div>'+x+'</div>').join('')+'</div>':cards.filter(Boolean).join('');}
  function mountPageTop(slots,t){let root=document.getElementById('page-top-ad-root');if(!root){const header=document.querySelector('.site-header');if(!header)return;root=document.createElement('div');root.id='page-top-ad-root';root.className='wrap';header.insertAdjacentElement('afterend',root);}root.innerHTML=renderPage(slots,t);}
  const isGlobal=s=>!s?.scope||s.scope==='global';
  const clean=x=>String(x??'').trim().replace(/\s+/g,' ');
  function venueTarget(v){const t=target(v?.sido||v?.region,v?.sigungu),name=clean(v?.name),address=clean(v?.address);if(!t||!name||!clean(v?.id))return null;return {key:JSON.stringify([t.sido,t.sigungu,name,address,address?'':clean(v.id)]),sido:t.sido,sigungu:t.sigungu,name,address,hallName:clean(v.hallName),hallId:clean(v.id)};}
  function venueId(t){return 'venue-'+encodeURIComponent(t.key);}
  function getVenue(slots,t){return t?rows(slots).find(s=>isVenue(s)&&s.venueKey===t.key):undefined;}
  function mergeVenue(current,t,replacement){if(!t||!isVenue(replacement)||replacement.venueKey!==t.key)throw Error('업체 선택 확인 필요');return [...rows(current).filter(s=>!(isVenue(s)&&s.venueKey===t.key)),replacement];}
  function regionName(s){s=String(s||'').trim();return regionAliases[s]||s;}
  function cityName(sido,city){const r=regionName(sido),c=String(city||'').trim();if(!c||c==='전체'||r==='세종특별자치시')return '';const parts=c.split(/\s+/);if(r.endsWith('도')){const first=parts[0];if(/[시군]$/.test(first))return first;const m=first.match(/^(.+시)[^\s]+구$/);return m?m[1]:first;}return parts[0];}
  function target(sido,city){const s=regionName(sido);return REGIONS.includes(s)?{sido:s,sigungu:cityName(s,city)}:null;}
  function matches(s,t){return !!t&&isRegional(s)&&regionName(s.sido)===t.sido&&cityName(s.sido,s.sigungu)===t.sigungu;}
  function regionalId(t,position){return 'region-'+encodeURIComponent(t.sido)+'-'+encodeURIComponent(t.sigungu||'all')+'-'+position;}
  function getRegional(slots,sido,city){const t=target(sido,city);if(!t)return [];const byPosition=new Map();for(const s of rows(slots)){if(matches(s,t)&&Number.isInteger(s.position)&&s.position>=1&&s.position<=4&&!byPosition.has(s.position))byPosition.set(s.position,s);}return [...byPosition.values()].sort((a,b)=>a.position-b.position);}
  function mergeRegion(current,sido,city,replacement){const t=target(sido,city);if(!t)throw Error('지역 선택 필요');const incoming=getRegional(replacement,t.sido,t.sigungu);return [...rows(current).filter(s=>!matches(s,t)),...incoming];}
  function mergeGlobal(current,replacement){const incoming=rows(replacement).filter(isGlobal);const ids=new Set(incoming.map(s=>s.id));return [...rows(current).filter(s=>!isGlobal(s)||!ids.has(s.id)),...incoming];}
  function active(s,now=Date.now()){if(!s||s.enabled!==true||s.type!=='banner')return false;const date=new Date(now+9*60*60*1000).toISOString().slice(0,10);for(const v of [s.startDate,s.endDate])if(v&&!/^\d{4}-\d{2}-\d{2}$/.test(v))return false;return (!s.startDate||date>=s.startDate)&&(!s.endDate||date<=s.endDate);}
  const esc=x=>String(x??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  function url(value,allowRelative=false){
    const s=String(value||'').trim();
    if(!s||/[\u0000-\u0020<>"']/.test(s))return '';
    if(allowRelative&&/^(?:\.\/|\/)?[a-zA-Z0-9_-]+(?:\/[a-zA-Z0-9_-]+)*\.(?:png|jpe?g|webp|gif)$/i.test(s))return s;
    try{const u=new URL(s);return u.protocol==='https:'&&!u.username&&!u.password?u.href:'';}catch{return '';}
  }
  // Preview-only creatives: no advertiser identity, discount or paid destination.
  // They are generated at display time and are never written into advertiser records.
  const isDemoConfig=s=>s?.scope==='demo-config'&&s.id==='wedigy-demo-config';
  function demoEnabled(slots){const config=rows(slots).find(isDemoConfig);return config?config.enabled===true:true;}
  function mergeDemo(slots,enabled){return [...rows(slots).filter(s=>!isDemoConfig(s)),{id:'wedigy-demo-config',scope:'demo-config',enabled:enabled===true}];}
  const creative={
    hall:['웨딩홀','우리의 예식, 원하는 분위기로','웨딩홀 상담·투어 광고 예시','wine','mood-hotel.webp'],
    garden:['웨딩홀','빛과 꽃이 함께하는 예식','홀 투어·예식 상담 광고 예시','green','mood-garden.webp'],
    venue:['업체 전용','예식 상담 및 예약 안내','해당 업체 전용 광고 자리','wine',''],
    venue2:['업체 전용','우리 홀의 예식 프로모션','실제 혜택 및 업체 제공 내용 등록 예정','sand',''],
    studio:['스튜디오·스냅','두 사람의 순간을 기록하다','웨딩 촬영 상담 광고 예시','sand','wedding-dday.webp'],
    dress:['드레스·메이크업','나에게 어울리는 웨딩 스타일','드레스·메이크업 제휴 광고 예시','rose','guide-mood.webp'],
    appliances:['신혼가전','둘이 함께하는 새로운 일상','냉장고·세탁기·생활가전 광고 예시','green',''],
    furniture:['신혼가구','우리 집을 채우는 첫 가구','침대·소파·혼수 가구 광고 예시','sand',''],
    flowers:['부케·꽃 장식','하루를 기억하는 작은 꽃','본식 부케·플라워 광고 예시','rose','mood-garden.webp'],
    meal:['피로연·식사','소중한 하객을 위한 한 끼','웨딩 연회 상담 광고 예시','green','guide-meal.webp'],
    consult:['결혼 준비','두 사람에게 맞는 결혼 준비','웨딩 상담·패키지 광고 예시','rose','guide-contract.webp']
  };
  const pagePair={index:['hall','consult'],survey:['hall','dress'],leave:['studio','dress'],community:['appliances','furniture'],submit:['hall','dress'],venues:['hall','garden'],prices:['hall','garden'],region:['hall','garden'],hall:['venue','venue2'],partners:['studio','dress'],'guide-contract':['hall','consult'],'guide-budget':['consult','dress'],'guide-mood':['hall','garden'],'guide-estimate':['hall','consult'],'guide-meal':['meal','hall'],'guide-jeonju':['hall','garden']};
  function pageDemo(page,n,area){const keys=area==='side'&&page==='survey'?['garden','studio']:pagePair[page];return keys?.[n-1];}
  function ensureDemoCss(){const doc=root.document;if(!doc||doc.getElementById('wedigy-ad-preview-css'))return;const link=doc.createElement('link');link.id='wedigy-ad-preview-css';link.rel='stylesheet';link.href='wedigy-ad-preview.css?v=20261224b';doc.head.append(link);}
  function demoBanner(slots,key,layout='',context=''){
    if(!demoEnabled(slots)||!Object.hasOwn(creative,key))return '';
    ensureDemoCss();const [category,title,description,tone,img]=creative[key];
    const headline=context?context+' · '+title:title;
    return '<aside class="wedigy-ad wedigy-demo '+esc(layout)+' demo-'+esc(tone)+(img?' demo-with-image':'')+'" aria-label="광고 예시, 실제 제휴 아님"><div class="demo-copy"><span class="demo-tag">광고 예시 · 실제 제휴 아님</span><span class="demo-category">'+esc(category)+'</span><strong class="demo-headline">'+esc(headline)+'</strong><span class="demo-description">'+esc(description)+'</span></div>'+(img?'<img class="demo-image" src="'+esc(img)+'" alt="" loading="lazy" aria-hidden="true">':'')+'</aside>';
  }
  function banner(slot,layout=''){
    if(!active(slot))return '';
    const img=url(slot.codeOrImg,true);if(!img)return '';
    ensureDemoCss();
    const link=url(slot.linkUrl)||OPEN_CHAT;
    // Direct video assets use the same existing media URL field as image banners.
    // Playback is user-initiated and muted by default, with native controls.
    const video=/\.(?:mp4|webm)$/i.test(new URL(img,'https://wedigy.github.io/').pathname);
    const name=esc(slot.label||'웨디지 광고'), href=esc(link);
    if(video)return '<aside class="wedigy-ad wedigy-paid wedigy-video '+esc(layout)+'" aria-label="광고"><div class="wedigy-media-label"><span class="wedigy-ad-label">광고</span><a href="'+href+'" target="_blank" rel="noopener noreferrer sponsored">업체 보기 →</a></div><video class="wedigy-ad-media" src="'+esc(img)+'" aria-label="'+name+'" controls muted playsinline preload="metadata"></video></aside>';
    return '<aside class="wedigy-ad wedigy-paid '+esc(layout)+'" aria-label="광고"><span class="wedigy-ad-label">광고</span><a class="wedigy-media-link" href="'+esc(link)+'" target="_blank" rel="noopener noreferrer sponsored"><img class="wedigy-ad-media" src="'+esc(img)+'" alt="'+esc(slot.label||'웨디지 광고')+'" loading="lazy"></a></aside>';
  }
  function render(slots,id,layout=''){const arr=rows(slots).filter(isGlobal);const n=typeof id==='number'?id:alias[id];return banner(arr.find(s=>s.id===id)||arr.find(s=>s.id==='slot-'+n),layout)||demoBanner(slots,n%2===0?'hall':'dress',layout);}
  function renderRegional(slots,sido,city){const t=target(sido,city);if(!t)return '';const real=getRegional(slots,t.sido,t.sigungu);const cards=[1,2,3,4].map(n=>banner(real.find(s=>s.position===n),'regional-banner')||demoBanner(slots,n%2===1?'hall':'garden','regional-banner',t.sigungu||t.sido)).filter(Boolean);if(!cards.length)return '';return '<section class="regional-ad-section"><div class="regional-ad-title"><h2>'+esc(t.sigungu||t.sido)+' 지역 광고</h2><span>'+(demoEnabled(slots)?'제휴 광고 · 예시 포함':'유료 제휴 광고')+'</span></div><div class="regional-ad-grid">'+cards.join('')+'</div></section>';}
  function renderVenue(slots,t){const s=getVenue(slots,t);if(!active(s)||!url(s.codeOrImg,true)||!url(s.linkUrl)){if(!t||!demoEnabled(slots))return '';return '<section class="venue-promo demo-promo" aria-label="업체 전용 광고 예시"><div class="venue-promo-head"><h2>업체 전용 제휴 광고</h2><span class="promo-label">예시</span></div>'+demoBanner(slots,'venue','venue-promo-banner')+'<p class="source-note">실제 업체 혜택이 아닙니다. 제휴 등록 시 업체가 승인한 광고만 표시됩니다.</p></section>';}return '<section class="venue-promo" aria-label="업체 유료 광고"><div class="venue-promo-head"><h2>'+esc(t.name)+' 제휴 혜택</h2><span class="promo-label">유료 광고</span></div>'+banner(s,'venue-promo-banner')+'<div class="venue-promo-copy"><h3>'+esc(s.label||'업체 프로모션')+'</h3>'+(s.promoText?'<p>'+esc(s.promoText)+'</p>':'')+'<a class="btn primary" href="'+esc(url(s.linkUrl))+'" target="_blank" rel="noopener noreferrer sponsored">혜택 및 상담 문의 →</a><p class="source-note">업체 제공 광고입니다. 혜택과 적용 조건은 업체에 확인해 주세요. 설문 결과 및 가격 비교와 무관합니다.</p></div></section>';}
  async function load(){if(!root.wedigyDb)return [];const snap=await root.wedigyDb.ref('adSlots').once('value');return snap.val()||[];}
  root.WedigyAds={demoEnabled,mergeDemo,OPEN_CHAT,REGIONS,url,rows,isRegional,isVenue,isPage,isGlobal,PAGES,pageTarget,pagePositions,pageId,getPage,mergePage,renderPage,mountPageTop,venueTarget,venueId,getVenue,mergeVenue,renderVenue,target,regionName,cityName,regionalId,getRegional,mergeRegion,mergeGlobal,active,render,renderRegional,load};
})(typeof window!=='undefined'?window:globalThis);
