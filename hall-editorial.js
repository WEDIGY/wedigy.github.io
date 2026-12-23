(function(root){
  'use strict';
  const consumerInfo='https://price.go.kr/tprice/portal/pricenewsandtpriceintro/tpriceintro/getWeddingPriceIntro.do';
  // Only records reviewed for public release belong here. Never copy internal source/memo fields.
  const priceSourcesById=Object.freeze({});
  // Operator-supplied public venue-level review URLs. These are not evidence of a specific hall's displayed price.
  const names={
    grand:['그랜드힐스턴호텔','그랜드힐스턴','그랜드힐스턴웨딩홀','그랜드힐스턴호텔웨딩홀'],
    beautiful:['아름다운웨딩홀','아름다운컨벤션','아름다운컨벤션웨딩홀','아름다운컨벤션웨딩','아름다운웨딩컨벤션','아름다운웨딩컨벤션홀','아름다운'],
    western:['더웨스턴헤라','더웨스턴헤라웨딩홀','웨스턴헤라','더웨스틴헤라','웨스틴헤라'],
    may:['더메이호텔','더메이호텔웨딩홀','더메이웨딩홀','더메이'],
    alpensia:['알펜시아','알펜시아웨딩홀','알펜시아컨벤션','알펜시아컨벤션웨딩홀','알펜시아웨딩컨벤션']
  };
  const make=(aliases,title,id,scope='업체 전체 후기',halls=null)=>({region:'전북특별자치도',city:'전주시',aliases,title,url:'https://blog.naver.com/qhals9164/'+id,scope,halls,author:'뽀밍뿌'});
  const venueReviews=[
    make(names.grand,'전주 그랜드힐스턴 그레이스홀 웨딩홀 후기','224525457854','그레이스홀 후기',['그레이스홀','그레이스']),
    make(names.beautiful,'전주 아름다운컨벤션 웨딩홀 투어 견적 상담 후기','224515520726'),
    make(names.western,'전주 더웨스턴헤라 웨딩홀 투어 · 2027년 하반기 견적','224513940567'),
    make(names.may,'전주 더메이호텔 웨딩홀 투어 · 2027년 하반기 견적','224508349283'),
    make([...names.may,...names.alpensia,...names.western,...names.grand],'전주 웨딩홀 투어 비교 · 더메이·알펜시아·웨스턴헤라·그랜드힐스턴','224497862042','여러 업체 비교 후기')
  ];
  const normalizeName=s=>String(s||'').replace(/\s+/g,'').toLowerCase();
  const normalizeHall=s=>normalizeName(s).replace(/\([^)]*\)$/,'');
  function reviews(v,region){const city=String(v.sigungu||'').trim();return venueReviews.filter(r=>r.region===region&&(city===r.city||city.startsWith(r.city+' '))&&r.aliases.includes(normalizeName(v.name))&&(!r.halls||r.halls.includes(normalizeHall(v.hallName)))).map(r=>({title:r.title,url:r.url,scope:r.scope,author:r.author}));}
  function sources(v){const row=priceSourcesById[v.id];return row&&row.name===v.name&&row.hallName===v.hallName&&!v.publicationHold?row.fields:{};}
  function reviewSearch(v,region){return 'https://search.naver.com/search.naver?where=blog&query='+encodeURIComponent([region,v.sigungu,v.name,v.hallName,'웨딩홀 후기'].filter(Boolean).join(' '));}
  root.WedigyEditorial={consumerInfo,reviews,sources,reviewSearch};
})(typeof window!=='undefined'?window:globalThis);
