(function(){
const $=id=>document.getElementById(id),db=window.wedigyDb,auth=window.wedigyAuth,allowed=new Set(['cHIBYR1VZ1VBdzbt62Spw3m5Qqy2','8jk4etaBgYVN2mgeeRquV3kksAG2']);
const isAdmin=()=>!!auth?.currentUser&&allowed.has(auth.currentUser.uid);
const arr=x=>Array.isArray(x)?x:Object.values(x||{});
const pick=(x,keys)=>Object.fromEntries(keys.filter(k=>x[k]!==undefined).map(k=>[k,x[k]]));
function sanitized(pub){
 const cats=['스냅','드레스','메이크업','스튜디오','스드메 패키지'];
 const eligible=arr(pub.providers).filter(x=>x&&x.status==='published'),ids=new Set(eligible.map(x=>x.id));
 const products=arr(pub.products).filter(x=>x&&x.status==='published'&&cats.includes(x.category)&&ids.has(x.providerId)).map(x=>pick(x,['id','providerId','category','scope','price','details','extras','vat','source','url','checked','isReference','status','edited']));
 const withProduct=new Set(products.map(x=>x.providerId));
 return {schemaVersion:1,providers:eligible.filter(x=>withProduct.has(x.id)).map(x=>pick(x,['id','name','region','location','website','source','url','checked','recordType','status','edited','chamRegion'])),products};
}
async function inspect(){
 if(!isAdmin()){ $('gate').textContent='관리자 계정 로그인 필요';$('run').disabled=true;return; }
 const data=(await db.ref('weddingServices').once('value')).val();
 if(!data?.draft||!data?.published)throw Error('기존 DB 확인 필요');
 const archived=arr(data.draft.chamArchive?.vendors);
 $('gate').textContent='검수본 '+arr(data.draft.providers).length+'개 · 게시본 '+arr(data.published.providers).length+'개 · 비공개 원본 '+archived.length+'건';
 $('run').disabled=archived.length===133;
}
auth?.onAuthStateChanged(async()=>{try{await inspect()}catch(e){$('gate').textContent='관리자 권한 또는 DB 확인 실패';}});
$('run').onclick=async()=>{
 if(!isAdmin()||!confirm('참가격 수집 원본을 관리자 전용 경로에 보관한 뒤 미분류 원본만 공개 게시본에서 제외합니다. 기존 검수본과 공개 상품의 가격은 그대로 유지합니다. 진행할까요?'))return;
 $('run').disabled=true;
 try{
  const [vr,sr]=await Promise.all([fetch('champrice-vendors.json',{cache:'no-store'}),fetch('champrice-stats.json',{cache:'no-store'})]);if(!vr.ok||!sr.ok)throw Error('수집 원본 확인 실패');
  const [vendors,stats]=await Promise.all([vr.json(),sr.json()]);if(vendors.length!==133||stats.length!==17)throw Error('원본 건수 불일치');
  const ref=db.ref('weddingServices');
  const current=(await ref.once('value')).val();
  if(!current?.draft||!current?.published||current.draft.chamArchive?.vendors)throw Error('기존 원본 또는 이관 여부 확인 필요');
  const next=sanitized(current.published),before=arr(current.published.products);
  if(!next.providers.length||!next.products.length||next.products.length!==before.length)throw Error('공개 상품 보존 검증 실패: '+next.providers.length+'개 업체, '+next.products.length+'/'+before.length+'개 상품');
  const latest=(await ref.once('value')).val();
  if(latest?.revision!==current.revision||latest?.draft?.chamArchive?.vendors)throw Error('다른 변경이 있어 이관 중단');
  await ref.update({'draft/chamArchive':{vendors,stats,archivedAt:new Date().toISOString(),publishedBeforePrivacy:current.published,vendorsJson:JSON.stringify(vendors),statsJson:JSON.stringify(stats)},published:next,revision:Number(current.revision||0)+1});
  const x=(await ref.once('value')).val(),archive=arr(x.draft.chamArchive.vendors);
  if(archive.length!==133||arr(x.draft.chamArchive.stats).length!==17||arr(x.published.products).length!==before.length)throw Error('이관 확인 실패');
  $('gate').textContent='완료 · 비공개 원본 '+archive.length+'건 · 검수본 '+arr(x.draft.providers).length+'개 유지 · 공개 업체 '+arr(x.published.providers).length+'개 · 상품 '+arr(x.published.products).length+'개';
 }catch(e){$('gate').textContent='오류: '+e.message;$('run').disabled=false;}
};
})();