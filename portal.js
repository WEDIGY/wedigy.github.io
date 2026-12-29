(function(){
  'use strict';
  const P=window.WedigyPortal,S=window.WedigySchema,el=id=>document.getElementById(id);
  const esc=S.esc, fmt=n=>Math.round(n).toLocaleString('ko-KR');
  let adSlots=[],adTarget=null,adRoot=null,venueAdTarget=null;
  function showRegionalAds(sido,city){adTarget={sido,city};if(!adRoot){const anchor=el('region-stats')?.parentElement||el('hall-reviews');if(!anchor)return;adRoot=document.createElement('div');adRoot.id='regional-ad-root';anchor.insertAdjacentElement('afterend',adRoot);}adRoot.innerHTML=window.WedigyAds?window.WedigyAds.renderRegional(adSlots,sido,city):'';if(window.WedigyAds)window.WedigyAds.mountPageTop(adSlots,window.WedigyAds.pageTarget('region',sido,city));}
  function showVenueAd(v){venueAdTarget=v;const root=el('venue-promo-root');if(root)root.innerHTML=window.WedigyAds?window.WedigyAds.renderVenue(adSlots,window.WedigyAds.venueTarget(v)):'';if(window.WedigyAds)window.WedigyAds.mountPageTop(adSlots,window.WedigyAds.pageTarget('hall','','',window.WedigyAds.venueTarget(v)));}
  async function ensureAds(){if(window.WedigyAds)return;await new Promise((resolve,reject)=>{const script=document.createElement('script');script.src='wedigy-ads.js?v=20261224ads3';script.onload=resolve;script.onerror=reject;document.head.append(script);});}
  const rent=v=>S.priceLabel(v,'rental');
  const meal=v=>S.priceLabel(v,'meal');
  const known=(v,suffix='')=>v===null||v===undefined||v===''?'미확인':esc(v)+suffix;
  // Keep the existing pilot URL; every uniquely identified public hall now has a canonical URL.
  const editorialPilot={id:'WD-0284',region:'전북특별자치도',city:'전주시 완산구',name:'그랜드힐스턴호텔',hall:'그레이스홀',path:'hall-WD-0284.html'};
  const pilotIdentity=v=>v&&v.id===editorialPilot.id&&v.name===editorialPilot.name&&v.hallName===editorialPilot.hall&&P.regionName(v.sido)===editorialPilot.region&&v.sigungu===editorialPilot.city;
  const validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]+$/.test(id);
  let indexableIds=new Set();
  function collectIndexableIds(rows){const count=new Map();for(const v of rows)if(validId(v.id))count.set(v.id,(count.get(v.id)||0)+1);return new Set(rows.filter(v=>validId(v.id)&&count.get(v.id)===1&&v.name&&v.hallName&&P.regions.some(r=>r[1]===P.regionName(v.sido))).map(v=>v.id));}
  function setNoIndex(){const tag=document.querySelector('meta[name="robots"]');if(tag)tag.content='noindex,follow';document.querySelector('link[rel="canonical"]')?.remove();}
  const identityHref=v=>'hall.html?id='+encodeURIComponent(v.id)+'&region='+encodeURIComponent(P.regionName(v.sido))+'&name='+encodeURIComponent(v.name)+'&hall='+encodeURIComponent(v.hallName);
  const href=v=>indexableIds.has(v.id)?(pilotIdentity(v)?editorialPilot.path:'hall.html?id='+encodeURIComponent(v.id)):identityHref(v);
  function setCanonical(v){if(!indexableIds.has(v.id)){setNoIndex();return;}let link=document.querySelector('link[rel="canonical"]');if(!link){link=document.createElement('link');link.rel='canonical';document.head.append(link);}link.href=new URL(href(v),'https://wedigy.github.io/').href;}
  function resolveHall(rows,q,isPilot){
    const id=isPilot?editorialPilot.id:q.get('id');
    if(!validId(id))return null;
    const candidates=rows.filter(x=>x.id===id);
    if(isPilot){const matches=candidates.filter(pilotIdentity);return matches.length===1?matches[0]:null;}
    if(['region','name','hall'].some(k=>q.has(k))){const matches=candidates.filter(x=>P.regionName(x.sido)===q.get('region')&&x.name===q.get('name')&&x.hallName===q.get('hall'));return matches.length===1?matches[0]:null;}
    return candidates.length===1?candidates[0]:null;
  }
  function setupDirectory(rows){
    const host=el('hall-directory');if(!host)return;
    const eligible=rows.filter(v=>indexableIds.has(v.id));
    host.innerHTML=P.regions.map(r=>{const items=P.byRegion(eligible,r[1]).sort((a,b)=>a.sigungu.localeCompare(b.sigungu,'ko')||a.name.localeCompare(b.name,'ko')||a.hallName.localeCompare(b.hallName,'ko'));return '<section class="card section"><h2><a href="region-'+r[0]+'.html">'+esc(r[1])+' 웨딩홀</a> <span class="muted">'+items.length+'개 홀</span></h2><ul style="columns:2 280px;padding-left:22px;margin-bottom:0">'+items.map(v=>'<li style="break-inside:avoid;margin:0 0 8px"><a href="'+esc(href(v))+'">'+esc(v.name)+' · '+esc(v.hallName)+' <small class="muted">'+esc(v.sigungu)+'</small></a></li>').join('')+'</ul></section>';}).join('');
    el('directory-count').textContent=fmt(eligible.length)+'개 공개 홀';
  }
  const card=v=>'<article class="card hall">'+(S.photoCard?.(v)||'')+'<div class="venue-location">'+esc(P.regionName(v.sido))+' '+esc(v.sigungu)+'</div><h3>'+esc(v.name)+' <span class="muted">'+esc(v.hallName)+'</span></h3><p class="muted">'+known(v.interiorStyle)+' · '+known(v.foodType)+'</p><dl><div><dt>대관료</dt><dd>'+rent(v)+'</dd></div><div><dt>성인 1인 식대</dt><dd>'+meal(v)+'</dd></div><div><dt>최소보증인원</dt><dd>'+known(S.guarantee(v),'명')+'</dd></div><div><dt>확인일</dt><dd>'+known(v.lastVerified)+'</dd></div></dl><a class="btn" href="'+esc(href(v))+'">개별 홀 정보 보기 →</a></article>';
  function moodItems(rows,key){return rows.filter(v=>S.mood(v.interiorStyle)===key);}
  function setupMoodShowcase(summary){
    const host=el('mood-showcase');if(!host)return;
    for(const card of host.querySelectorAll('[data-mood]')){
      const key=card.dataset.mood,count=card.querySelector('.mood-count'),credit=card.querySelector('.mood-photo-credit');
      if(count)count.textContent=fmt(summary.moods[key]||0)+'개 홀';
      const image=document.createElement('img');image.src='mood-'+key+'.webp';image.alt='';image.loading='lazy';image.decoding='async';image.onerror=()=>{card.classList.remove('has-photo');image.remove();};
      if(credit)credit.textContent='예시';card.classList.add('has-photo');card.prepend(image);
    }
  }
  function setupList(summary){
    const region=document.body.dataset.region||'',list=el('hall-list'),q=el('venue-query'),city=el('venue-city'),more=el('more-halls'),status=el('list-status');
    let offset=0,sequence=0,timer,items=[];
    const mood=document.createElement('select');mood.id='venue-mood';mood.setAttribute('aria-label','홀 분위기');mood.add(new Option('홀 분위기 전체',''));
    for(const [key,label] of S.moods)mood.add(new Option(label,key));
    const selectedMood=new URLSearchParams(location.search).get('mood');if(S.moods.some(([key])=>key===selectedMood))mood.value=selectedMood;
    q.closest('.filters')?.append(mood);
    const syncMoodLinks=()=>{for(const a of document.querySelectorAll('#region-counts a.region')){const u=new URL(a.href,location.href);if(mood.value)u.searchParams.set('mood',mood.value);else u.searchParams.delete('mood');a.href=u.href;}};syncMoodLinks();
    if(city){const options=region?summary.regions[region]?.cities||[]:[...new Set(Object.values(summary.regions).flatMap(x=>x.cities))].sort((a,b)=>a.localeCompare(b,'ko'));for(const name of options){const o=document.createElement('option');o.value=name;o.textContent=name;city.append(o);}}
    async function render(append=false){
      const serial=++sequence,c=city?.value||'',start=append?offset:0;
      if(!append){items=[];offset=0;}more.disabled=true;
      if(region)showRegionalAds(region,c);
      try{
        const d=await P.api('list',{region,city:c,mood:mood.value,search:q.value.trim(),offset:start});
        if(serial!==sequence)return;
        for(const v of d.items){if(v.indexable)indexableIds.add(v.id);else indexableIds.delete(v.id);}
        items=append?[...items,...d.items]:d.items;offset=start+24;
        status.textContent='검색 결과 '+fmt(d.count)+'개 홀';
        list.innerHTML=items.length?items.map(card).join(''):'<p class="empty">조건에 맞는 등록 홀이 없습니다.</p>';
        more.hidden=!d.more;
      }catch(e){
        if(serial!==sequence)return;
        status.textContent='연결 실패 · 다시 시도해 주세요.';
        if(!append)list.textContent='데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';
      }finally{if(serial===sequence)more.disabled=false;}
    }
    function reset(){sequence++;clearTimeout(timer);more.disabled=true;timer=setTimeout(()=>render(),160);}
    q.addEventListener('input',reset);city?.addEventListener('change',reset);mood.addEventListener('change',()=>{syncMoodLinks();const u=new URL(location.href);if(mood.value)u.searchParams.set('mood',mood.value);else u.searchParams.delete('mood');history.replaceState(null,'',u.href);reset()});more.addEventListener('click',()=>render(true));render();
    const m=region?summary.regions[region]:summary.national;if(el('region-stats')&&m)el('region-stats').innerHTML=metrics(m);
  }
  function metrics(m){return '<div class="metric"><small>등록된 개별 홀</small><b>'+fmt(m.count)+'개</b></div><div class="metric"><small>평균 대관료 · '+m.rentalN+'개 기준</small><b>'+(m.rental===null?'미확인':fmt(m.rental)+'만 원')+'</b></div><div class="metric"><small>평균 성인 식대 · '+m.mealN+'개 기준</small><b>'+(m.meal===null?'미확인':fmt(m.meal)+'원')+'</b></div>';}
  function setupPrices(summary){el('price-summary').innerHTML=metrics(summary.national);const body=el('price-rows');body.innerHTML=P.regions.map(r=>{const m=summary.regions[r[1]];return '<tr><td><a href="region-'+r[0]+'.html">'+r[1]+'</a></td><td>'+m.count+'</td><td>'+(m.rental===null?'미확인':fmt(m.rental)+'만 원')+'</td><td>'+m.rentalN+'</td><td>'+(m.meal===null?'미확인':fmt(m.meal)+'원')+'</td><td>'+m.mealN+'</td></tr>';}).join('');}
  function hallLocation(v){
    const tidy=x=>String(x??'').trim().replace(/\s+/g,' ');
    const starts=(s,p)=>Boolean(p)&&(s===p||s.startsWith(p+' '));
    const region=tidy(P.regionName(v.sido)), city=tidy(v.sigungu),address=tidy(v.address);
    const locality=starts(city,region)?city:[region,city].filter(Boolean).join(' ');
    if(!address)return locality;
    if(!locality||starts(address,locality))return address;
    // An address often already contains the region and district. Do not concatenate them twice.
    if(region&&P.regionName(address.split(' ')[0])===region)return address.includes(' ')?address:locality;
    if(starts(address,city))return [starts(city,region)?'':region,address].filter(Boolean).join(' ');
    return [locality,address].filter(Boolean).join(' ');
  }
  function ratingValue(value){
    const n=S.num(value,1,5);
    if(n===null)return '미확인';
    const pct=n/5*100;
    return '<span aria-hidden="true" style="display:inline-block;position:relative;line-height:1.3;white-space:nowrap;color:#c8beb3;font-size:18px;letter-spacing:1px">★★★★★<span style="position:absolute;left:0;top:0;overflow:hidden;white-space:nowrap;width:'+pct+'%;color:#8f4a58">★★★★★</span></span><span style="display:block">'+esc(n)+' / 5점</span>';
  }
  function criteriaTable(caption,headers,rows){
    const cell='padding:7px 8px;border-bottom:1px solid var(--line);text-align:left;vertical-align:top;overflow-wrap:anywhere';
    return '<table style="width:100%;border-collapse:collapse;font-size:13px;line-height:1.6;margin:0 0 12px"><caption style="text-align:left;font-weight:700;color:var(--ink);padding:10px 0 6px;font-size:14px">'+esc(caption)+'</caption><thead><tr>'+headers.map(h=>'<th scope="col" style="'+cell+';background:var(--surface-2)">'+esc(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map((v,i)=>i===0?'<th scope="row" style="'+cell+'">'+esc(v)+'</th>':'<td style="'+cell+'">'+esc(v)+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
  }
  function ratingCriteria(){
    return '<section style="grid-column:1/-1;min-width:0;border:1px solid var(--line);border-radius:12px;padding:12px 14px;background:#fffdfb"><details><summary style="cursor:pointer;font-weight:700;color:var(--accent);font-size:14px;padding:4px 0">웨디지 평가 산정 기준 보기</summary>'+
      criteriaTable('음식 평가 기준',['점수','산정 기준'],[['5점','복수의 직접적인 긍정 식사 후기'],['4점','한 출처의 직접적인 긍정 식사 후기'],['3점','후기 혼재 또는 정보 부족'],['2점','반복적인 부정 식사 후기'],['1점','심각한 식사 관련 불만']])+
      '<p class="muted" style="margin:0 0 8px">실제 하객·시식 후기를 참고하며 광고성 후기, 호텔 조식 및 전언은 제외합니다.</p>'+
      criteriaTable('교통 평가 기준 (대중교통 60% · 차량 40%)',['점수','역·정류장 도보','IC·전용도로 차량 이동'],[['5점','10분 이내','15분 이내'],['4점','15분 이내','20분 이내'],['3점','20분 이내','30분 이내'],['2점','30분 이내','40분 이내'],['1점','30분 초과','40분 초과']])+
      '<p class="muted" style="margin:0 0 8px">각 구간은 가장 짧은 해당 시간대의 점수를 적용하며, 대중교통 점수 × 60% + 차량 점수 × 40%를 반영합니다. 확인되지 않은 정보에는 잠정 3점이 부여될 수 있습니다. 현재 표시 점수만으로 잠정 평가 여부를 구분할 수 없는 경우가 있습니다.</p></details><p class="source-note" style="margin:8px 0 0">웨디지 자체 검수 기준이며 한국소비자원의 공식 평가 점수가 아닙니다.</p></section>';
  }
  function renderHallPlanning(v){
    const host=el('hall-planning');if(!host)return;
    const mood=S.mood(v.interiorStyle),tips={
      hotel:'어두운 호텔식 조명과 입장 연출을 선호한다면 후보로 살펴보세요. 예식과 동일한 조명으로 시연할 수 있는지, 하객석 밝기와 촬영 결과를 확인하세요.',
      bright:'화이트톤과 화사한 분위기를 선호한다면 후보로 살펴보세요. 실제 예식 시간대에 조명이 어떻게 보이는지, 자연광 유무와 꽃 장식 구성을 확인하세요.',
      garden:'꽃과 식물 장식이 어우러진 가든형 분위기를 선호한다면 검토해 보세요. 실내·실외 여부와 기본 꽃 장식의 포함 범위를 상담 때 확인하세요.',
      outdoor:'야외 예식을 선호한다면 후보로 살펴보세요. 우천·강풍 시 대체 장소와 진행 조건을 반드시 확인하세요.',
      chapel:'채플형의 차분하고 정돈된 분위기를 선호한다면 검토해 보세요. 천장 높이, 좌석 시야, 입장 동선을 직접 확인하세요.',
      modern:'깔끔한 디자인과 소규모 예식을 선호한다면 검토해 보세요. 실제 수용인원과 보증인원이 원하는 하객 규모에 맞는지 확인하세요.'
    };
    const food=String(v.foodType||'').trim(),mealTip=/세미|\/|병행/.test(food)?'식사 방식이 여러 형태로 표시되어 있으므로 희망 예식 시간에 실제 제공되는 형태와 포함 메뉴를 확인하세요.':/뷔페/.test(food)?'뷔페라면 연회장 공유 여부, 음식 보충, 좌석 규모와 소인 식대 기준을 확인하세요.':/코스|한상|한정식/.test(food)?'착석 식사라면 메뉴 구성, 제공 시간과 늦게 오는 하객의 식사 가능 여부를 확인하세요.':'식사 형태와 실제 제공 메뉴를 별도로 문의하세요.';
    const items=[mealTip,'희망 예식일 기준 대관료·필수 옵션 및 보증인원 변경 기한을 서면으로 확인하세요.',v.parkingSpaces!=null&&Number(v.parkingSpaces)>0?'등록된 주차대수는 '+esc(v.parkingSpaces)+'대입니다. 예식 당일 실제 이용 가능 대수와 할인·정산 조건을 문의하세요.':'주차 공간 및 만차 시 대체 주차장, 대중교통 접근 경로를 문의하세요.'];
    host.innerHTML='<h2>이 홀을 선택하기 전에</h2><p class="muted">공개 등록 정보를 기준으로 구성한 취향 안내입니다. 실제 시설과 계약 조건은 상담으로 확인해 주세요.</p>'+(tips[mood]?'<h3>이런 분위기를 좋아한다면</h3><p>'+tips[mood]+'</p>':'')+'<h3>상담 전 확인사항</h3><ul>'+items.map(x=>'<li>'+x+'</li>').join('')+'</ul><div class="guide-actions regional-guide-actions"><a class="btn" href="guide-contract.html">계약 체크리스트 →</a><a class="btn" href="guide-estimate.html">견적서 보는 법 →</a></div>';host.hidden=false;
  }
  function setupDetail(rows){
    const q=new URLSearchParams(location.search),isPilot=document.body.dataset.editorialHall===editorialPilot.id;
    if(q.get('from')==='survey'){const intro=el('hall-title')?.closest('.page-intro');if(intro){const back=document.createElement('a');back.className='btn';back.href='survey.html?resume=1';back.textContent='← 내 설문 TOP 5로 돌아가기';intro.append(back);}}
    const v=resolveHall(rows,q,isPilot);
    if(!v){setNoIndex();el('hall-title').textContent='개별 웨딩홀 상세 정보';el('hall-location').textContent='지역별 목록에서 확인해 주세요.';document.title='웨딩홀 정보 확인 필요 | 웨디지';el('hall-detail').textContent='해당 홀을 찾을 수 없습니다. 지역별 목록에서 다시 확인해 주세요.';return;}
    setCanonical(v);
    el('hall-title').textContent=v.name+' · '+v.hallName;
    document.title=[P.regionName(v.sido),v.sigungu,v.name,v.hallName,'웨딩홀 정보 | 웨디지'].filter(Boolean).join(' ');
    el('hall-location').textContent=hallLocation(v);
    const meta=document.querySelector('meta[name="description"]');if(meta)meta.content=[hallLocation(v),v.name,v.hallName,v.interiorStyle,v.foodType,'웨디지 공개 정보 및 상담 체크리스트'].filter(Boolean).join(' · ');
    renderHallPlanning(v);
    const reportUrl='submit.html?'+new URLSearchParams({type:'correction',region:[P.regionName(v.sido),v.sigungu].filter(Boolean).join(' '),hall:[v.name,v.hallName].filter(Boolean).join(' · ')}).toString();
    const reportLink=el('hall-report-link');if(reportLink)reportLink.href=reportUrl;
    const E=window.WedigyEditorial,src=E.sources(v),knownSource=key=>{const field=src[key];if(!field||!['한국소비자원 공개가격','실제 상담 견적','사용자 제보 검수 완료','업체 공식 가격'].includes(field.label))return '출처 확인 중';return esc(field.label)+(field.date?' · '+esc(field.date):'');};
    const provenance=key=>'<span class="provenance">'+(v.publicationHold?'비공개 견적':knownSource(key))+'</span>';
    const fields=[['대관료',rent(v),(!v.publicationHold&&S.priceNote(v,'rental')?'<small>'+esc(S.priceNote(v,'rental'))+'</small>':'')+provenance('rentalFee')],['성인 1인 식대',meal(v),(!v.publicationHold&&S.priceNote(v,'meal')?'<small>'+esc(S.priceNote(v,'meal'))+'</small>':'')+provenance('mealPriceAdult')],['홀 분위기',known(v.interiorStyle),''],['식사 형태',known(v.foodType),''],['최소보증인원',known(S.guarantee(v),'명'),''],['주차대수',known(v.parkingSpaces,'대'),''],['음식 평가 (5점 만점)',ratingValue(v.foodScore),'<span class="provenance">하객 식사 및 시식 후기 기반</span>'],['교통 평가 (5점 만점)',ratingValue(v.transitLevel),'<span class="provenance">대중교통 60% · 차량 접근성 40%</span>'],['확인일',known(v.lastVerified),'']];
    el('hall-detail').innerHTML=(S.photoGallery?.(v)||'')+'<div class="detail-grid">'+fields.map(([k,val,source],i)=>'<div><small>'+esc(k)+'</small><b>'+val+'</b>'+source+'</div>'+(i===7?ratingCriteria():'')).join('')+'</div><p class="notice" style="margin:16px 0 0">가격은 등록된 참고값이며 최종 계약 가격이 아닙니다. 미확인 값과 비공개 견적은 공개하지 않습니다. <a href="'+esc(E.consumerInfo)+'" target="_blank" rel="noopener noreferrer">한국소비자원 공개 가격 안내</a> (참고 자료)</p><p class="notice" style="margin:10px 0 0">등록 정보는 실제와 다를 수 있습니다. 잘못된 분위기·가격·시설 정보는 <a href="'+esc(reportUrl)+'">정보 수정 제보하기 →</a>로 알려주세요.</p>';
    function canonicalBlogUrl(value){try{const u=new URL(String(value||'').trim());if(u.protocol!=='https:'||!['blog.naver.com','m.blog.naver.com'].includes(u.hostname)||u.username||u.password||u.port)return '';const m=u.pathname.match(/^\/([A-Za-z0-9_-]+)\/([0-9]+)\/?$/);if(m)return 'https://blog.naver.com/'+m[1]+'/'+m[2];if(u.pathname==='/PostView.naver'&&/^[A-Za-z0-9_-]+$/.test(u.searchParams.get('blogId')||'')&&/^[0-9]+$/.test(u.searchParams.get('logNo')||''))return 'https://blog.naver.com/'+u.searchParams.get('blogId')+'/'+u.searchParams.get('logNo');return '';}catch{return '';}}
    const reviews=E.reviews(v,P.regionName(v.sido));const reviewsRoot=el('hall-reviews');
    reviewsRoot.hidden=false;showVenueAd(v);
    const link=(url,title,sub,sponsored=false)=>'<a class="review-link" href="'+esc(url)+'" target="_blank" rel="noopener noreferrer'+(sponsored?' sponsored':'')+'">'+esc(title)+'<small>'+esc(sub)+'</small></a>';
    reviewsRoot.innerHTML='<h2>웨딩홀 이용 후기</h2><p class="muted">업체 전체에 관한 후기일 수 있으며, 개별 홀과 예식일이 같은지 확인해 주세요.</p><div class="review-list">'+reviews.map(r=>link(r.url,r.title,r.author?'운영진 블로그 · '+r.author+' · '+r.scope:'운영자가 제공한 블로그 링크')).join('')+'<div id="collab-blog-links" class="review-list" hidden></div>'+link(E.reviewSearch(v,P.regionName(v.sido)),'네이버 블로그 후기 찾아보기','검색 결과로 연결 · 웨디지가 검증한 후기 아님')+'</div><p class="source-note">블로그 후기는 현재 표시된 가격의 출처나 보증이 아닙니다.</p>';
    if(window.wedigyDb){window.wedigyDb.ref('hallReviews/'+v.id).once('value').then(snap=>{const host=el('collab-blog-links');if(!host)return;const seen=new Set(reviews.map(r=>canonicalBlogUrl(r.url)));const links=[];for(const [slot,r] of Object.entries(snap.val()||{})){if(!/^(?:[1-9]|10)$/.test(slot)||!r||r.name!==v.name||r.hallName!==v.hallName||typeof r.title!=='string'||typeof r.author!=='string'||!['none','sponsored'].includes(r.disclosure))continue;const url=canonicalBlogUrl(r.url);if(!url||seen.has(url))continue;seen.add(url);links.push(link(url,r.title,'협업 블로그 · '+r.author+(r.disclosure==='sponsored'?' · 광고·협찬':' · 대가성 없음'),r.disclosure==='sponsored'));}host.innerHTML=links.join('');host.hidden=!links.length;}).catch(()=>{});}
  }
  async function loadAds(){if(!document.body.dataset.region&&!el('hall-detail')&&!el('home-summary')&&!el('price-rows')&&!el('hall-list'))return;try{await ensureAds();adSlots=await window.WedigyAds.load();const page=el('home-summary')?'index':el('hall-list')&&!document.body.dataset.region?(location.pathname.endsWith('/prices.html')?'prices':'venues'):el('price-rows')?'prices':null;if(page)window.WedigyAds.mountPageTop(adSlots,window.WedigyAds.pageTarget(page));for(const target of document.querySelectorAll('[data-ad-slot]')){if(el('hall-detail')||el('home-summary'))continue;target.innerHTML=window.WedigyAds.render(adSlots,Number(target.dataset.adSlot));}if(adTarget)showRegionalAds(adTarget.sido,adTarget.city);if(venueAdTarget)showVenueAd(venueAdTarget);}catch(e){/* ads never block data */}}
  loadAds();
  async function boot(){try{
      const photos=(el('hall-list')||el('hall-detail')||el('mood-showcase'))?S.loadPhotos?.():null;
      if(el('hall-directory')){
        const d=await P.api('directory',{});indexableIds=new Set(d.rows.filter(v=>v.indexable).map(v=>v.id));setupDirectory(d.rows);
      }else if(el('hall-detail')){
        const q=new URLSearchParams(location.search),pilot=document.body.dataset.editorialHall===editorialPilot.id;
        const params=pilot?{id:editorialPilot.id,region:editorialPilot.region,name:editorialPilot.name,hall:editorialPilot.hall}:{id:q.get('id')||''};
        if(!pilot&&['region','name','hall'].some(k=>q.has(k)))for(const k of ['region','name','hall'])params[k]=q.get(k);
        const d=await P.api('detail',params);await photos;indexableIds=new Set(d.hall?.indexable?[d.hall.id]:[]);setupDetail(d.hall?[d.hall]:[]);
      }else{
        const summary=await P.api('summary',{});await photos;
        if(el('home-summary'))el('home-summary').innerHTML=metrics(summary.national);
        if(el('region-counts'))for(const n of el('region-counts').querySelectorAll('[data-region-count]'))n.textContent=(summary.regions[n.dataset.regionCount]?.count||0)+'개';
        if(el('mood-showcase'))setupMoodShowcase(summary);
        if(el('hall-list'))setupList(summary);
        if(el('price-rows'))setupPrices(summary);
      }
    }catch(e){console.error('WEDIGY page load failure:',e.name,e.message);if(el('hall-detail')||el('hall-directory'))setNoIndex();if(el('directory-count'))el('directory-count').textContent='데이터 연결 실패 · 새로고침해 주세요.';for(const id of ['home-summary','hall-list','price-summary','region-stats','hall-detail','hall-directory']){const n=el(id);if(n)n.textContent='데이터를 불러오지 못했습니다. 잠시 후 새로고침해 주세요.';}if(el('list-status'))el('list-status').textContent='연결 실패';if(el('price-rows'))el('price-rows').innerHTML='<tr><td colspan="6">데이터 연결 실패 · 새로고침해 주세요.</td></tr>';}}
  boot();
})();
