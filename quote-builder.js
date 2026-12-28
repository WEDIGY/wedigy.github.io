(function(){
'use strict';
const $=id=>document.getElementById(id),M=window.WedigyQuoteMath,S=window.WedigySchema,P=window.WedigyPortal;
const defs=[['snap','스냅','본식 스냅'],['studio','스튜디오','촬영 스튜디오'],['dress','드레스','드레스'],['makeup','메이크업','메이크업']];
const regionOptions=[...P.regions.map(x=>x[2]),'미확인'];const manual='__manual',excluded='__excluded';
let halls=[],products=[],hallDetails=new Map(),detailRequest=0,hallState='loading',sdmState='loading',lastLines=[],lastTotals=null,guaranteeAssumption=false;
const node=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=String(text);if(cls)e.className=cls;return e;};
const won=n=>Number.isSafeInteger(n)&&n>=0?n.toLocaleString('ko-KR')+'원':'미확인';
const options=(select,items)=>{select.replaceChildren(...items.map(([value,label])=>new Option(label,value)));};
const hallName=h=>h.name+' · '+h.hallName;
const hallKey=h=>'h:'+JSON.stringify([h.id,h.sido,h.sigungu,h.name,h.hallName]);
const priceLabel=n=>M.positive(n)?won(n):'가격 미확인';
const arr=x=>Array.isArray(x)?x.filter(Boolean):Object.values(x||{}).filter(Boolean);
const normalized=s=>String(s??'').toLocaleLowerCase('ko-KR').replace(/\s/g,'');
const matches=(q,fields)=>!q||normalized(fields.join(' ')).includes(normalized(q));
function link(text,url){const a=node('a',text,'quote-link');a.href=url;return a;}
function externalUrl(x){try{const u=new URL(String(x||''));if(u.protocol==='https:'&&!u.username&&!u.password)return u.href;}catch{}return '';}
function dataPoint(name,value){const p=node('span',name);p.append(node('b',value));return p;}
function selectWithKeep(select,visible,all,head){
 const prior=select.value;
 const hold=all.find(x=>x[0]===prior);
 const choices=hold&&!visible.some(x=>x[0]===prior)?[...visible,[hold[0],hold[1]+' (선택 유지)']]:visible;
 options(select,[...head,...choices]);
 if([...select.options].some(x=>x.value===prior))select.value=prior;
}
for(const [key,category,label] of defs){
 const card=node('article',undefined,'quote-service');card.id='service-'+key;card.append(node('h3',label));
 const filters=node('div',undefined,'quote-field-grid'),regLab=node('label','지역'),reg=node('select');reg.id=key+'-region';reg.setAttribute('aria-label',label+' 지역');options(reg,[['','전국'],...regionOptions.map(r=>[r,r])]);regLab.append(reg);
 const searchLab=node('label','업체 검색'),search=node('input');search.type='search';search.id=key+'-search';search.placeholder='업체·상품명';search.setAttribute('aria-label',label+' 업체·상품 검색');searchLab.append(search);filters.append(regLab,searchLab);card.append(filters);
 const labelEl=node('label','업체 및 상품 선택','quote-field'),select=node('select');select.id=key+'-select';select.setAttribute('aria-label',label+' 업체 및 상품 선택');options(select,[['','선택해 주세요'],[manual,'직접 견적 입력'],[excluded,'선택하지 않음 (제외)']]);labelEl.append(select);card.append(labelEl);
 const state=node('span','가격 데이터 연결 중…','quote-state');state.id=key+'-state';card.append(state);
 const info=node('div',undefined,'quote-selected');info.id=key+'-info';info.hidden=true;card.append(info);
 const m=node('div',undefined,'quote-manual');m.id=key+'-manual';m.hidden=true;
 const nameLab=node('label','업체명·상품명 (선택)'),name=node('input');name.id=key+'-name';name.maxLength=120;name.placeholder='직접 받은 견적의 업체명';nameLab.append(name);
 const priceLab=node('label','받은 기본 견적 (원)'),price=node('input');price.type='number';price.id=key+'-price';price.min='1';price.max='100000000';price.step='1';price.placeholder='예: 700000';priceLab.append(price);m.append(nameLab,priceLab);card.append(m);$('services').append(card);
 reg.addEventListener('change',()=>refreshService(key,category));search.addEventListener('input',()=>refreshService(key,category));select.addEventListener('change',render);name.addEventListener('input',render);price.addEventListener('input',render);
}
options($('hall-region'),[['','전국 전체'],...P.regions.map(x=>[x[1],x[1]])]);
function hallOptions(){
 const q=$('hall-search').value,r=$('hall-region').value;
 const all=halls.map(h=>[hallKey(h),hallName(h)+' · '+[P.regionName(h.sido),h.sigungu].filter(Boolean).join(' ')]);
 const f=halls.filter(h=>(!r||P.regionName(h.sido)===r)&&matches(q,[h.name,h.hallName,h.sido,h.sigungu]));
 const visible=f.map(h=>[hallKey(h),hallName(h)+' · '+[P.regionName(h.sido),h.sigungu].filter(Boolean).join(' ')]);
 selectWithKeep($('hall-select'),visible,all,[['','웨딩홀을 선택해 주세요']]);render();
}
function productLabel(p){return p.provider.name+' · '+(p.scope||'상품')+' / '+p.provider.region+' / '+priceLabel(p.price);}
function refreshService(key,category,shouldRender=true){
 const q=$(key+'-search').value,r=$(key+'-region').value;
 const all=products.filter(p=>p.category===category);
 const visible=all.filter(p=>(!r||p.provider.region===r)&&matches(q,[p.provider.name,p.scope,p.provider.region,p.provider.location]));
 const sel=$(key+'-select');selectWithKeep(sel,visible.map(p=>[p.key,productLabel(p)]),all.map(p=>[p.key,productLabel(p)]),[['','선택해 주세요'],[manual,'직접 견적 입력'],[excluded,'선택하지 않음 (제외)']]);
 const states=sdmState==='loading'?'자료 연결 중…':sdmState==='error'?'공개 업체 연결 실패 · 직접 견적 입력 가능':visible.length?visible.length+'개 상품 · '+visible.filter(p=>M.positive(p.price)).length+'개 가격 확인':'해당 상품은 자료 수집 중 · 직접 입력 가능';
 $(key+'-state').textContent=states;if(shouldRender)render();
}
function loadProducts(raw){
 const providers=new Map(arr(raw?.providers).filter(p=>p.status==='published'&&p.id&&p.name).map(p=>[p.id,p]));
 products=arr(raw?.products).filter(p=>p.status==='published'&&defs.some(x=>x[1]===p.category)&&p.id&&providers.has(p.providerId)).map(p=>({...p,key:'p:'+JSON.stringify([p.providerId,p.id]),provider:providers.get(p.providerId)})).sort((a,b)=>a.provider.name.localeCompare(b.provider.name,'ko')||String(a.scope||'').localeCompare(String(b.scope||''),'ko'));
 sdmState='ready';for(const [key,category] of defs)refreshService(key,category,false);connection();render();
}
function connection(){
 const h=hallState==='ready'?'웨딩홀 '+halls.length+'개':hallState==='error'?'웨딩홀 연결 실패':'웨딩홀 연결 중';
 const p=sdmState==='ready'?'스드메·스냅 상품 '+products.length+'개':sdmState==='error'?'스드메·스냅 연결 실패':'스드메·스냅 연결 중';
 $('connection').textContent=h+' · '+p+' · 관리자 게시 데이터와 연동';
}
function renderHall(lines){
 const selected=$('hall-select').value, hall=hallDetails.get(selected)||halls.find(h=>hallKey(h)===selected), guests=M.integer($('guests').value,1,10000),cost=M.hallCosts(hall,guests), info=$('hall-info');
 info.hidden=!hall;info.replaceChildren();guaranteeAssumption=!!hall&&!hall.publicationHold&&cost.guarantee===null&&cost.mealTotal!==null;
 if(hall){
 info.append(node('strong',hallName(hall)));const row=node('div',undefined,'quote-data');row.append(dataPoint('대관료',won(cost.rental)),dataPoint('성인 1인 식대',won(cost.meal)),dataPoint('최소 보증인원',cost.guarantee===null?'미확인':cost.guarantee+'명'));info.append(row);
 info.append(node('p',hall.publicationHold?'해당 홀 가격은 비공개입니다. 직접 상담이 필요합니다.':cost.bill===null?'예상 유료 하객을 입력하세요.':'결제 인원 '+cost.bill.toLocaleString('ko-KR')+'명 기준'+(cost.guarantee===null?' · 보증인원 미확인으로 하객 수 적용':' · 하객 수와 보증인원 중 큰 값 적용')));
 if(S.cleanId(hall.id,''))info.append(link('웨딩홀 상세 보기','/hall.html?id='+encodeURIComponent(hall.id)));
 }
 const holder=hall?hallName(hall):'웨딩홀 미선택';
 lines.push({label:'웨딩홀 대관료',desc:holder,amount:cost.rental,state:cost.rental===null?'pending':'known'});
 lines.push({label:'식사 비용',desc:hall?cost.meal!==null&&cost.bill!==null?won(cost.meal)+' × '+cost.bill.toLocaleString('ko-KR')+'명':'식대 또는 인원 확인 필요':'웨딩홀 미선택',amount:cost.mealTotal,state:cost.mealTotal===null?'pending':'known'});
}
function renderService(key,category,label,lines){
 const choice=$(key+'-select').value,info=$(key+'-info'),manualBox=$(key+'-manual');info.hidden=true;info.replaceChildren();manualBox.hidden=choice!==manual;
 if(choice===excluded){lines.push({label,desc:'선택에서 제외',amount:null,state:'excluded'});return;}
 if(choice===manual){const name=$(key+'-name').value.trim()||'직접 입력',n=M.integer($(key+'-price').value,1,100000000);lines.push({label,desc:name+' · 사용자 입력',amount:n,state:n===null?'pending':'known'});return;}
 const p=products.find(p=>p.key===choice&&p.category===category);
 if(!p){lines.push({label,desc:'업체·상품 미선택',amount:null,state:'pending'});return;}
 const price=M.positive(p.price)?p.price:null;info.hidden=false;info.append(node('strong',p.provider.name+' · '+(p.scope||'상품')),node('p',priceLabel(price)+' · '+(p.vat||'VAT 확인 필요')));
 if(p.details)info.append(node('p',p.details));if(p.extras)info.append(node('p','추가 비용 안내: '+p.extras));
 const url=externalUrl(p.provider.website);if(url){const a=link('업체 공식 홈페이지',url);a.target='_blank';a.rel='noopener noreferrer';info.append(a);}
 lines.push({label,desc:p.provider.name+' · '+(p.scope||'상품'),amount:price,state:price===null?'pending':'known'});
}
function render(){
 const lines=[];renderHall(lines);for(const [key,c,label] of defs)renderService(key,c,label,lines);
 const extraRaw=$('other-cost').value,extra=M.integer(extraRaw,0,100000000);if(extraRaw!=='')lines.push({label:'추가 예상 비용',desc:'사용자 입력',amount:extra,state:extra===null?'pending':'known'});
 const totals=M.sum(lines);lastLines=lines;lastTotals=totals;
 $('total-label').textContent=totals.complete?'선택 항목 기본 가견적':'확인된 항목 합계';
 $('total').textContent=totals.total===null?'—':won(totals.total);
 $('total-note').textContent=totals.complete?'선택·직접 입력한 금액 기준 · 실제 계약가 아님':totals.pending.length+'개 항목의 가격 또는 선택이 미확인입니다.';
 const box=$('breakdown');box.replaceChildren();for(const line of lines){const row=node('div',undefined,'quote-line'),left=node('div');left.append(node('strong',line.label),node('small',line.desc));const value=node('span',line.state==='excluded'?'제외':won(line.amount),'quote-value'+(line.state==='known'?'':' pending'));row.append(left,value);box.append(row);}
 const notes=[];if(totals.pending.length)notes.push('미확인 항목: '+totals.pending.map(x=>x.label).join(' · '));if(guaranteeAssumption)notes.push('보증인원이 미확인된 홀은 입력 하객 수로 식비를 계산했습니다. 실제 보증인원을 확인하세요.');notes.push('미확인 항목은 0원으로 간주하지 않습니다.');$('missing').textContent=notes.join('\n');
}
$('hall-region').addEventListener('change',hallOptions);$('hall-search').addEventListener('input',hallOptions);$('hall-select').addEventListener('change',refreshSelectedHall);$('guests').addEventListener('input',render);$('other-cost').addEventListener('input',render);
$('reset').addEventListener('click',()=>{for(const id of ['hall-region','hall-search','hall-select','other-cost'])$(id).value='';$('guests').value='250';for(const [key,c] of defs){for(const id of ['region','search','select','name','price'])$(key+'-'+id).value='';refreshService(key,c,false);}hallOptions();$('copy-status').textContent='';});
$('copy-quote').addEventListener('click',async()=>{if(!lastTotals)return;const content=['WEDIGY 맞춤 가견적',...lastLines.map(x=>x.label+' | '+x.desc+' | '+(x.state==='excluded'?'제외':won(x.amount))),$('total-label').textContent+': '+(lastTotals.total===null?'미확인':won(lastTotals.total)),$('missing').textContent,'표시 가격은 참고용 · VAT/옵션 및 실제 계약 조건 별도 확인'].join('\n');try{await navigator.clipboard.writeText(content);$('copy-status').textContent='가견적을 복사했습니다.';}catch{$('copy-status').textContent='복사할 수 없습니다. 인쇄 기능을 이용해 주세요.';}});
$('print-quote').onclick=()=>window.print();
async function refreshSelectedHall(){
 const serial=++detailRequest,selected=$('hall-select').value,candidate=halls.find(h=>hallKey(h)===selected);
 if(!candidate){render();return;}
 try{
  const d=await P.api('detail',{id:candidate.id,region:P.regionName(candidate.sido),name:candidate.name,hall:candidate.hallName});
  if(serial!==detailRequest||$('hall-select').value!==selected)return;
  if(d.hall)hallDetails.set(selected,d.hall);else hallDetails.delete(selected);
 }catch{if(serial!==detailRequest)return;hallDetails.delete(selected);}
 render();
}
async function refreshDirectory(){
 try{
  const d=await P.api('directory',{});halls=d.rows.sort((a,b)=>P.regionName(a.sido).localeCompare(P.regionName(b.sido),'ko')||a.name.localeCompare(b.name,'ko')||a.hallName.localeCompare(b.hallName,'ko'));hallState='ready';hallOptions();connection();refreshSelectedHall();
 }catch{hallState='error';connection();}
}
render();connection();
refreshDirectory();
setInterval(()=>{if(!document.hidden)refreshDirectory();},60000);
if(window.wedigyDb){
 window.wedigyDb.ref('weddingServices/published').on('value',snap=>{try{const raw=snap.val();if(raw?.schemaVersion!==1)throw Error('schema');loadProducts(raw);}catch{sdmState='error';for(const [key,c] of defs)refreshService(key,c,false);connection();render();}},()=>{sdmState='error';for(const [key,c] of defs)refreshService(key,c,false);connection();render();});
}else{hallState=sdmState='error';for(const [key,c] of defs)refreshService(key,c,false);connection();}
})();