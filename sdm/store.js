(function(){
const cats=['스냅','드레스','메이크업','스튜디오','스드메 패키지'],regions=['서울','경기','인천','부산','대구','대전','울산','광주','세종','강원','충북','충남','전북','전남','경북','경남','제주','미확인'];
const valid=n=>Number.isFinite(n)&&n>0;
const seed=()=>window.VENDORS.map(v=>({...v,id:'external-'+v.id,recordType:'외부 공개자료',edited:false})).concat(window.CHAM.map(v=>({id:'cham-'+v.key,name:v.name,category:'미분류',region:v.region.startsWith('서울')?'서울':regions.includes(v.region)?v.region:'미확인',chamRegion:v.region,location:v.address||'',phone:v.phone||'',price:null,scope:'서비스 구성 확인 필요',details:'참가격 결혼준비대행 공개 게시물. 업체별 서비스와 가격표 검수 필요.',extras:'미확인',vat:'원문 확인',source:'한국소비자원 참가격',url:v.sourceUrl,note:'개별 가격표 검수 필요',checked:v.checked,recordType:'참가격 공개 게시물',edited:false})));

function normalize(raw){const providers=[],products=[];raw.forEach(r=>{const id=r.providerId||r.id;if(!providers.some(x=>x.id===id))providers.push({id,name:r.name,region:r.region,location:r.location||'',phone:r.phone||'',chamRegion:r.chamRegion||'',website:r.website||'',source:r.source||'사용자 입력',url:r.url||'',recordType:r.recordType||'직접 입력',note:r.note||'',checked:r.checked||'',status:'published',edited:!!r.edited});if(cats.includes(r.category)){let variants=Array.isArray(r.productVariants)&&r.productVariants.length?r.productVariants:[{id:r.id,category:r.category,scope:r.scope,price:r.price,details:r.details,extras:r.extras,vat:r.vat,source:r.source,url:r.url,checked:r.checked,isReference:true,status:'published'}];variants.forEach(v=>{if(!products.some(x=>x.id===v.id))products.push({...v,providerId:id,category:r.category,status:v.status||'published',isReference:!!v.isReference});});}});return {providers,products};}
function flatten(db){const result=[];for(const v of db.providers.filter(x=>x.status==='published')){const all=db.products.filter(x=>x.providerId===v.id&&x.status==='published');for(const c of cats){const group=all.filter(x=>x.category===c);if(!group.length)continue;const ref=group.find(x=>x.isReference),p=ref||group[0];result.push({...v,id:p.id,providerId:v.id,category:c,price:ref&&valid(ref.price)?ref.price:null,scope:ref?p.scope:'평균 기준 상품 미지정',details:p.details||'',extras:p.extras||'',vat:p.vat||'원문 확인',source:p.source||v.source,url:p.url||v.url,checked:p.checked||v.checked,edited:!!(v.edited||p.edited),productVariants:group});}
if(!all.length&&v.recordType==='참가격 공개 게시물')result.push({...v,providerId:v.id,id:v.id,category:'미분류',price:null,scope:'서비스 구성 확인 필요',details:'참가격 결혼준비대행 공개 게시물. 개별 가격 검수 필요.',extras:'미확인',vat:'원문 확인'});}
return result;}

let pub=normalize(seed()),work=structuredClone(pub),revision=0;
function checked(x){return x&&Array.isArray(x.providers)&&Array.isArray(x.products)?x:null;}
function decode(x){return x&&Array.isArray(x.providers)&&Array.isArray(x.products)?x:x&&typeof x==='object'?{providers:Object.values(x.providers||{}),products:Object.values(x.products||{})}:null;}
function publicData(x){return x&&x.schemaVersion===1?decode(x):null;}
function published(){return pub;}
function draft(){return structuredClone(work);}
function rows(){return flatten(pub);}
function watchPublic(cb){if(!window.wedigyDb)return;window.wedigyDb.ref('weddingServices/published').on('value',snap=>{const v=publicData(snap.val());if(v){pub=v;cb();}},()=>{});}
const allowed=new Set(['cHIBYR1VZ1VBdzbt62Spw3m5Qqy2','8jk4etaBgYVN2mgeeRquV3kksAG2']);
function authorized(){return !!window.wedigyAuth?.currentUser&&allowed.has(window.wedigyAuth.currentUser.uid);}
let activeRef=null,activeListener=null;
async function connect(){if(!authorized())throw Error('기존 관리자 계정으로 로그인해 주세요.');if(activeRef&&activeListener)activeRef.off('value',activeListener);activeRef=window.wedigyDb.ref('weddingServices');const snap=await new Promise((resolve,reject)=>{activeListener=s=>resolve(s);activeRef.on('value',activeListener,reject);});const v=snap.val()||{};pub=publicData(v.published)||normalize(seed());work=publicData(v.draft)||structuredClone(pub);revision=Number(v.revision)||0;}
function cleanPublished(v){return {providers:v.providers.filter(x=>x.status==='published').map(({note,...x})=>x),products:v.products.filter(x=>x.status==='published'&&v.providers.some(p=>p.id===x.providerId&&p.status==='published'))};}
const encode=x=>({schemaVersion:1,providers:x.providers,products:x.products});
async function commit(db,id){if(!authorized())throw Error('관리자 로그인 필요');const ref=activeRef;if(!ref)throw Error('관리자 DB 연결 필요');const latest=await ref.once('value');if((Number(latest.val()?.revision)||0)!==revision)throw Error('다른 관리자가 변경했습니다. JSON 백업 후 새로고침하세요.');let next=pub;if(id){const p=db.providers.find(x=>x.id===id);if(!p)throw Error('업체 선택 필요');next=structuredClone(pub);next.providers=next.providers.filter(x=>x.id!==id);next.products=next.products.filter(x=>x.providerId!==id);next.providers.push(p);next.products.push(...db.products.filter(x=>x.providerId===id));next=cleanPublished(next);}
const result=await ref.transaction(old=>{if((Number(old?.revision)||0)!==revision)return;return {...(old||{}),revision:revision+1,draft:encode(db),...(id?{published:encode(next)}:{})};},undefined,false);
if(!result.committed)throw Error('다른 관리자가 변경했습니다. 현재 편집본을 JSON으로 백업하고 새로고침하세요.');
revision++;work=structuredClone(db);if(id)pub=next;return pub;}
window.WEDIGYSTORE={cats,regions,valid,seed,rows,published,draft,saveDraft:db=>commit(db,null),publishProvider:(db,id)=>commit(db,id),flatten,watchPublic,connect,authorized};
})();
