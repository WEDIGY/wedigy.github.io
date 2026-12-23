(function(root){
const moods=[["hotel","어두운 홀(호텔식·조명 집중)"],["bright","밝은 홀(자연광·화이트톤)"],["garden","가든·하우스 홀"],["outdoor","야외 홀"],["chapel","채플홀"],["modern","모던·스몰웨딩 홀"]];
const meals=["뷔페","코스","양식 코스","뷔페/코스","코스/뷔페","한정식","한상(세미뷔페 병행)","양식 코스/한식 퓨전","뷔페/한정식","한정식/코스","한정식 코스","한정식/양식 코스","한상","세미뷔페"];
const tiers=["실속·가성비급","가성비·실속급","표준·균형급","프리미엄·컨벤션급","하이엔드·호텔급","럭셔리·하이엔드급","호텔·프리미엄급"];
const txt=x=>String(x??"").trim();
function num(x,min=0,max=Infinity){if(x==null||txt(x)==="")return null;const n=Number(txt(x).replace(/,/g,""));return Number.isFinite(n)&&n>=min&&n<=max?n:null;}
const esc=x=>txt(x).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function mood(x){const s=txt(x);if(/채플/.test(s))return"chapel";if(/야외/.test(s)&&!/가든 느낌/.test(s))return"outdoor";if(/가든|하우스/.test(s))return"garden";if(/어두운|호텔식/.test(s))return"hotel";if(/밝은|화이트톤/.test(s))return"bright";if(/모던|미니멀/.test(s))return"modern";return"";}
function mealMatches(x,k){const s=txt(x);if(k==="none"||!k)return true;if(!s)return false;if(k==="buffet")return /뷔페/.test(s.replace(/세미\s*뷔페/g,""));if(k==="course")return /코스|정찬/.test(s);if(k==="korean")return /한정식|한상/.test(s);if(k==="semi")return /세미\s*뷔페|\/|혼합|병행/.test(s);return false;}
const normalizeMood=x=>moods.find(m=>m[0]===mood(x))?.[1]||txt(x);
const rent=v=>v?.publicationHold?null:num(v?.rentalFee??v?.adminPrivate?.baseRentalFee??v?.adminPrivate?.samedayRentalFee);
const mealPrice=v=>v?.publicationHold?null:num(v?.mealPriceAdult??v?.adminPrivate?.mealPriceAdult,1);
const guarantee=v=>num(v?.minGuarantee,1);
const small=v=>rent(v)!==null&&rent(v)>0&&rent(v)<=100;
function total(v,guests,sdm=0){const g=num(guests,1),r=rent(v),m=mealPrice(v);return g===null||r===null||r===0||m===null?null:r+Math.max(g,guarantee(v)||g)*m/10000+sdm;}
const holdPattern=/비공개|외부\s*(공개|유출)|공개\s*(전|금지|주의)|재배포\s*금지|내부\s*검토용/;
const isHold=v=>Boolean(v?.publicationHold||v?.adminPrivate?.publicationHold||holdPattern.test(txt(v?.memo)+" "+txt(v?.adminPrivate?.adminMemo)+" "+txt(v?.verificationStatus)));
const cleanId=(id,fallback)=>/^[A-Za-z0-9_-]+$/.test(txt(id))?txt(id):fallback;
function publicVenue(v){
 const p=v.adminPrivate||{},hold=isHold(v);
 return {id:txt(v.id),region:txt(v.sido||v.region),sido:txt(v.sido||v.region),sigungu:txt(v.sigungu),name:txt(v.name),hallName:txt(v.hallName),tierGrade:txt(v.tierGrade),address:txt(v.address),floor:txt(v.floor),minGuarantee:hold?null:guarantee(v),interiorStyle:normalizeMood(v.interiorStyle),foodType:txt(v.foodType),rentalFee:hold?null:num(p.baseRentalFee??v.rentalFee??p.samedayRentalFee),mealPriceAdult:hold?null:num(p.mealPriceAdult??v.mealPriceAdult,1),parkingSpaces:num(v.parkingSpaces),transitLevel:num(v.transitLevel,1,5),foodScore:num(v.foodScore,1,5),lastVerified:txt(v.lastVerified),publicationHold:hold};
}
function privateVenue(v){const p=v.adminPrivate||{};return {adminMemo:txt(p.adminMemo??v.memo),promoBenefitText:txt(p.promoBenefitText),promoActive:!!p.promoActive,baseRentalFee:num(p.baseRentalFee??v.rentalFee),mealPriceAdult:num(p.mealPriceAdult??v.mealPriceAdult,1),minGuarantee:guarantee(v),publicationHold:isHold(v),verificationStatus:txt(v.verificationStatus),source:txt(v.source),photoUrl:txt(v.photoUrl)};}
function mergePrivate(v,p){const i=p||v.adminPrivate||{};return {...v,publicationHold:!!(v.publicationHold||i.publicationHold),minGuarantee:i.minGuarantee??v.minGuarantee??null,memo:txt(i.adminMemo??v.memo),verificationStatus:txt(i.verificationStatus),source:txt(i.source),photoUrl:txt(i.photoUrl),adminPrivate:{...i,baseRentalFee:i.baseRentalFee??v.rentalFee??null,mealPriceAdult:i.mealPriceAdult??v.mealPriceAdult??null}};}
// Public, approved hall photographs are independent of pricing and private metadata.
const photoKeys=["cover","extra1","extra2","extra3","extra4"];
const photoSources=["업체 공식 제공","직접 촬영","이용 허가받은 사진"];
let photoRecords={};
function photoUrl(value){const s=txt(value);if(s.length>1000||!/^https:\/\/(ik\.imagekit\.io|res\.cloudinary\.com)\//.test(s)||/[\s<>"']/.test(s))return "";try{const u=new URL(s);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port?u.href:"";}catch{return "";}}
function photoIdentity(v){return {name:txt(v.name),hallName:txt(v.hallName),sido:txt(v.sido||v.region),sigungu:txt(v.sigungu)};}
function photoRecord(v,records=photoRecords){const id=cleanId(v?.id,"");if(!id||!Object.hasOwn(records||{},id))return null;const r=records[id];if(!r||!photoSources.includes(r.source)||!photoUrl(r.cover)||!Object.entries(photoIdentity(v)).every(([k,val])=>r[k]===val))return null;return r;}
async function loadPhotos(){try{photoRecords=(await root.wedigyDb.ref("hallPhotos").once("value")).val()||{};}catch{photoRecords={};}}
function photoImage(url,alt,style){return '<img src="'+esc(photoUrl(url))+'" alt="'+esc(alt)+'" loading="lazy" decoding="async" referrerpolicy="no-referrer" style="'+style+'" onerror="this.remove()">';}
function examplePhoto(v,compact=false){const key=mood(v?.interiorStyle);if(!moods.some(m=>m[0]===key))return "";return '<figure style="margin:0 0 12px;' +(compact?"max-width:360px;":"")+'"><img src="mood-'+key+'.webp" alt="AI 생성 분위기 예시" loading="lazy" decoding="async" style="width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;display:block" onerror="this.closest(\'figure\').remove()"><figcaption style="font-size:11px;color:#6d665f;margin-top:4px">AI 생성 예시 이미지 · 실제 홀 사진이 아닙니다.</figcaption></figure>';}
function photoCard(v,compact=false){const r=photoRecord(v);return r?photoImage(r.cover,v.name+" "+v.hallName,"width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;margin-bottom:10px;display:block;"+(compact?"max-width:360px;":"")):examplePhoto(v,compact);}
function photoGallery(v){const r=photoRecord(v);if(!r)return examplePhoto(v);const urls=[...new Set(photoKeys.map(k=>photoUrl(r[k])).filter(Boolean))];return '<section style="margin-bottom:20px"><h2>홀 사진</h2><div style="display:flex;gap:10px;overflow-x:auto;scroll-snap-type:x mandatory;padding-bottom:8px" aria-label="홀 사진 가로 목록">'+urls.map((u,i)=>'<a href="'+esc(u)+'" target="_blank" rel="noopener noreferrer" style="flex:0 0 min(85%,580px);scroll-snap-align:start">'+photoImage(u,v.name+" "+v.hallName+" 사진 "+(i+1),"width:100%;aspect-ratio:16/9;object-fit:cover;border-radius:12px;display:block;")+'</a>').join("")+'</div><p class="muted">사진 '+urls.length+'장 · 출처: '+esc(r.source)+' · 좌우로 이동하거나 사진을 눌러 원본을 확인하세요.</p></section>';}
root.WedigySchema={photoKeys,photoSources,photoUrl,photoIdentity,photoRecord,loadPhotos,photoCard,photoGallery,moods,meals,tiers,txt,num,esc,mood,normalizeMood,mealMatches,rent,mealPrice,guarantee,small,total,isHold,cleanId,publicVenue,privateVenue,mergePrivate};
})(typeof window!=="undefined"?window:globalThis);
