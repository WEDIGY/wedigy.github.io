(function(root){
  'use strict';
  const consumerInfo='https://price.go.kr/tprice/portal/pricenewsandtpriceintro/tpriceintro/getWeddingPriceIntro.do';
  // Only records reviewed for public release belong here. Never copy internal source/memo fields.
  const priceSourcesById=Object.freeze({});
  // Operator-supplied public venue-level review URLs. These are not evidence of a specific hall's displayed price.
  const venueReviews=[
    {region:'전북특별자치도',city:'전주시',aliases:['더메이호텔','더메이호텔웨딩홀','더메이웨딩홀','더메이'],title:'전주 더메이호텔 웨딩홀 투어 · 2027년 하반기 견적',url:'https://m.blog.naver.com/qhals9164/224508349283'},
    {region:'전북특별자치도',city:'전주시',aliases:['더웨스턴헤라','더웨스턴헤라웨딩홀','웨스턴헤라','더웨스틴헤라'],title:'전주 더웨스턴헤라 웨딩홀 투어 · 2027년 하반기 견적',url:'https://m.blog.naver.com/qhals9164/224513940567'}
  ];
  const normalizeName=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  function reviews(v,region){const city=String(v.sigungu||'').trim();return venueReviews.filter(r=>r.region===region&&(city===r.city||city.startsWith(r.city+' '))&&r.aliases.includes(normalizeName(v.name))).map(r=>({title:r.title,url:r.url}));}
  function sources(v){const row=priceSourcesById[v.id];return row&&row.name===v.name&&row.hallName===v.hallName&&!v.publicationHold?row.fields:{};}
  function reviewSearch(v,region){return 'https://search.naver.com/search.naver?where=blog&query='+encodeURIComponent([region,v.sigungu,v.name,v.hallName,'웨딩홀 후기'].filter(Boolean).join(' '));}
  root.WedigyEditorial={consumerInfo,reviews,sources,reviewSearch};
})(typeof window!=='undefined'?window:globalThis);
