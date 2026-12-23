(()=>{
'use strict';
const $=id=>document.getElementById(id),db=window.wedigyDb,auth=window.wedigyAuth;
const boards={quotes:'웨딩홀 견적 공유',tours:'웨딩홀 투어 후기',questions:'결혼 준비 고민'};
const key=new URLSearchParams(location.search).get('board'),board=Object.hasOwn(boards,key)?key:'quotes';
const admins=new Set(['cHIBYR1VZ1VBdzbt62Spw3m5Qqy2','8jk4etaBgYVN2mgeeRquV3kksAG2']);
const reasons=['광고·도배','욕설·비방','개인정보·비공개 정보','허위·기타'];
const root='community/',validId=id=>typeof id==='string'&&/^[A-Za-z0-9_-]{20}$/.test(id);
let rows=[],connected=false,busy=false,lastWrite=0,user=null,nickname='';
try{nickname=sessionStorage.getItem('wedigyCommunityNickname')||'';}catch{}
const admin=()=>!!user&&admins.has(user.uid);
const own=v=>!!user&&v?.uid===user.uid;
const timestamp=()=>firebase.database.ServerValue.TIMESTAMP;
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn,cls='btn community-small')=>{const b=el('button',text,cls);b.type='button';b.onclick=fn;return b;};
const styleBody=t=>el('p',String(t||''),'community-body');
const time=v=>Number.isFinite(v)?new Date(v).toLocaleString('ko-KR',{timeZone:'Asia/Seoul',month:'short',day:'numeric',hour:'2-digit',minute:'2-digit'}):'';
const notice=t=>{$('board-status').textContent=t;};
const feedback=(node,t)=>{node.textContent=t;};
const errText=e=>e?.code==='auth/operation-not-allowed'?'익명 글쓰기 설정이 아직 준비되지 않았습니다.':/permission.denied|PERMISSION_DENIED/i.test(String(e?.code||e?.message))?'글쓰기 권한 또는 작성 간격을 확인해 주세요. 잠시 후 다시 시도해 주세요.':'연결에 실패했습니다. 잠시 후 다시 시도해 주세요.';
const storeNick=n=>{nickname=n;try{sessionStorage.setItem('wedigyCommunityNickname',n);}catch{}};
$('board-title').textContent=boards[board];
for(const a of document.querySelectorAll('[data-board]'))if(a.dataset.board===board)a.setAttribute('aria-current','page');
if(!db||!auth){notice('게시판 연결 설정을 확인하는 중입니다.');return;}
const ready=new Promise(resolve=>{let first=true;auth.onAuthStateChanged(u=>{user=u;$('moderation-panel').hidden=!admin();if(first){first=false;resolve();}if(connected&&!busy)render();});});
async function guest(){
 await ready;
 if(auth.currentUser){
   if(!auth.currentUser.isAnonymous)throw new Error('관리자 계정은 게시판 관리만 할 수 있습니다. 일반 글쓰기는 별도 브라우저에서 이용해 주세요.');
   return auth.currentUser;
 }
 await auth.setPersistence(firebase.auth.Auth.Persistence.LOCAL);
 return (await auth.signInAnonymously()).user;
}
async function write(target,fields){
 if(!connected||busy)throw new Error('잠시 후 다시 시도해 주세요.');
 if(Date.now()-lastWrite<20000)throw new Error('도배 방지를 위해 20초 뒤에 다시 작성해 주세요.');
 busy=true;
 try{
   const u=await guest();
   const updates={};
   updates[root+target]={...fields,uid:u.uid,createdAt:timestamp()};
   updates[root+'rate/'+u.uid]={at:timestamp(),target};
   await db.ref().update(updates);
   lastWrite=Date.now();return true;
 }finally{busy=false;}
}
const fail=(node,e)=>feedback(node,e?.code?errText(e):String(e?.message||'요청에 실패했습니다.'));
function field(form,labelText,name,max,textarea=false,value=''){
 const l=el('label',labelText),i=el(textarea?'textarea':'input');i.name=name;i.maxLength=max;i.required=true;i.value=value;if(textarea)i.rows=3;l.append(i);form.append(l);return i;
}
function consent(form){
 const l=el('label',undefined,'community-consent'),c=el('input');c.type='checkbox';c.required=true;l.append(c,document.createTextNode(' 개인정보·비공개 정보가 없으며 공개에 동의합니다.'));form.append(l);
}
function statusNode(){const n=el('p','','muted');n.setAttribute('role','status');return n;}
function submitButton(t){const b=el('button',t,'btn primary');b.type='submit';return b;}
function clean(value,max){const s=String(value||'').trim();if(!s||s.length>max)throw new Error('입력 내용을 확인해 주세요.');return s;}
function safeNickname(n){if(/^(관리자|운영자|웨디지|wedigy)/i.test(n))throw new Error('운영자를 사칭하는 닉네임은 사용할 수 없습니다.');return n;}
function reportBox(target,post,comment,host){
 const old=host.querySelector(':scope > .inline-report');if(old){old.remove();return;}
 const f=el('form',undefined,'community-form inline-report'),label=el('label','신고 사유'),sel=el('select');for(const reason of reasons)sel.add(new Option(reason,reason));label.append(sel);f.append(label);
 const b=submitButton('신고 접수'),s=statusNode();f.append(b,s);
 f.onsubmit=async ev=>{ev.preventDefault();b.disabled=true;try{const id=db.ref(root+'reports').push().key;await write('reports/'+id,{board,post,comment:comment||'none',reason:sel.value});feedback(s,'신고가 접수되었습니다.');sel.disabled=true;}catch(e){fail(s,e);b.disabled=false;}};
 host.append(f);
}
async function removePost(post,v){if(!(own(v)||admin())||!confirm('게시글을 삭제할까요?'))return;try{const updates={[root+'posts/'+board+'/'+post]:null};if(admin())updates[root+'comments/'+board+'/'+post]=null;await db.ref().update(updates);await loadPosts();}catch(e){notice(errText(e));}}
async function removeComment(post,id,v,host){if(!(own(v)||admin())||!confirm('댓글을 삭제할까요?'))return;try{await db.ref(root+'comments/'+board+'/'+post+'/'+id).remove();await loadReplies(post,host);}catch(e){host.prepend(el('p',errText(e),'muted'));}}
async function loadReplies(post,host){
 host.replaceChildren(el('p','댓글 불러오는 중…','muted'));
 try{
  const snap=await db.ref(root+'comments/'+board+'/'+post).orderByKey().limitToLast(50).once('value');host.replaceChildren();
  const items=[];snap.forEach(c=>items.push([c.key,c.val()]));if(!items.length)host.append(el('p','첫 댓글을 남겨주세요.','muted'));
  for(const [id,v] of items){if(!validId(id)||!v)continue;const item=el('div',undefined,'community-reply');item.append(el('strong',String(v.nickname||'익명')),el('span',' · '+time(v.createdAt),'community-meta'),styleBody(v.body));const actions=el('div',undefined,'community-actions');actions.append(button('신고',()=>reportBox(v,post,id,item)));if(own(v)||admin())actions.append(button('삭제',()=>removeComment(post,id,v,host)));item.append(actions);host.append(item);}
  const f=el('form',undefined,'community-form'),n=field(f,'닉네임','nickname',20,false,nickname),msg=field(f,'댓글','body',800,true);consent(f);const send=submitButton('댓글 남기기'),s=statusNode();f.append(send,s);
  f.onsubmit=async e=>{e.preventDefault();send.disabled=true;try{const nick=safeNickname(clean(n.value,20)),body=clean(msg.value,800);const id=db.ref(root+'comments/'+board+'/'+post).push().key;await write('comments/'+board+'/'+post+'/'+id,{nickname:nick,body});storeNick(nick);await loadReplies(post,host);}catch(e){fail(s,e);send.disabled=false;}};host.append(f);
 }catch(e){host.replaceChildren(el('p','댓글을 불러오지 못했습니다.','muted'));}
}
function render(){
 const list=$('community-list');list.replaceChildren();
 const q=$('post-search').value.trim().toLowerCase();
 const filtered=rows.filter(([id,v])=>validId(id)&&v&&[v.title,v.body,v.nickname].join(' ').toLowerCase().includes(q));
 if(!filtered.length){list.append(el('p',q?'검색 결과가 없습니다.':'아직 게시글이 없습니다. 첫 글을 남겨보세요!','community-empty'));return;}
 for(const [id,v] of filtered){
  const article=el('article',undefined,'community-post');article.append(el('h3',String(v.title||'')),el('div',String(v.nickname||'익명')+' · '+time(v.createdAt),'community-meta'),styleBody(v.body));
  const actions=el('div',undefined,'community-actions'),replies=el('div',undefined,'community-replies');replies.hidden=true;
  const toggle=button('댓글 보기 · 남기기',async()=>{replies.hidden=!replies.hidden;toggle.textContent=replies.hidden?'댓글 보기 · 남기기':'댓글 닫기';if(!replies.hidden)await loadReplies(id,replies);});actions.append(toggle,button('신고',()=>reportBox(v,id,null,article)));
  if(own(v)||admin())actions.append(button('삭제',()=>removePost(id,v)));article.append(actions,replies);list.append(article);
 }
}
async function loadPosts(){
 try{await ready;const snap=await db.ref(root+'posts/'+board).orderByKey().limitToLast(50).once('value');rows=[];snap.forEach(c=>rows.push([c.key,c.val()]));rows.reverse();connected=true;$('new-post').disabled=false;notice('최근 게시글 '+rows.length+'개 · 새 글은 목록 새로고침으로 확인하세요.');render();}
 catch(e){connected=false;$('new-post').disabled=true;notice('게시판 연결 준비 중입니다. 운영자가 Firebase 설정을 완료하면 글쓰기가 열립니다.');$('community-list').replaceChildren();}
}
$('new-post').onclick=()=>{const f=$('post-form');f.hidden=false;f.elements.nickname.value=nickname;f.elements.nickname.focus();};
$('cancel-post').onclick=()=>{$('post-form').hidden=true;};
$('post-search').oninput=render;$('refresh-posts').onclick=loadPosts;
$('post-form').onsubmit=async e=>{e.preventDefault();const f=e.currentTarget,b=f.querySelector('[type=submit]');let s=f.querySelector('[role=status]');if(!s){s=statusNode();f.append(s);}b.disabled=true;try{const n=safeNickname(clean(f.elements.nickname.value,20)),title=clean(f.elements.title.value,80),body=clean(f.elements.body.value,2000),id=db.ref(root+'posts/'+board).push().key;await write('posts/'+board+'/'+id,{nickname:n,title,body});storeNick(n);f.reset();f.hidden=true;await loadPosts();}catch(err){fail(s,err);}finally{b.disabled=false;}};
async function loadReports(){
 if(!admin())return;const out=$('report-list');out.replaceChildren(el('p','신고 확인 중…','muted'));
 try{const snap=await db.ref(root+'reports').orderByKey().limitToLast(50).once('value');out.replaceChildren();const items=[];snap.forEach(x=>items.push([x.key,x.val()]));if(!items.length)out.append(el('p','접수된 신고가 없습니다.','muted'));
 for(const [id,r] of items.reverse()){if(!validId(id)||!r||!Object.hasOwn(boards,r.board)||!validId(r.post)||(r.comment!=='none'&&!validId(r.comment)))continue;const card=el('article',undefined,'community-report'),isComment=r.comment!=='none',path=root+(isComment?'comments/'+r.board+'/'+r.post+'/'+r.comment:'posts/'+r.board+'/'+r.post);card.append(el('strong',boards[r.board]+' · '+r.reason),el('p',time(r.createdAt)+' · '+(isComment?'댓글':'게시글'),'muted'));const target=el('div'),actions=el('div',undefined,'community-actions');
  actions.append(button('내용 확인',async()=>{try{const s=await db.ref(path).once('value'),v=s.val();target.replaceChildren(v?el('strong',String(v.title||v.nickname||'')):el('p','대상이 이미 삭제되었습니다.'));if(v){target.append(styleBody(v.body));if(typeof v.uid==='string'&&/^[A-Za-z0-9_-]{1,128}$/.test(v.uid)&&!admins.has(v.uid))target.append(button('작성자 차단',async()=>{if(!confirm('이 익명 계정의 추가 작성을 차단할까요?'))return;try{await db.ref(root+'blocked/'+v.uid).set(true);target.append(el('p','차단 완료','muted'));}catch(e){target.append(el('p',errText(e),'muted'));}}));}}catch(e){target.replaceChildren(el('p',errText(e)));}}),
 button('대상 삭제 및 신고 종결',async()=>{if(!confirm('신고된 내용을 삭제하고 신고를 종결할까요?'))return;try{const changes={[path]:null,[root+'reports/'+id]:null};if(!isComment)changes[root+'comments/'+r.board+'/'+r.post]=null;await db.ref().update(changes);await loadReports();if(board===r.board)await loadPosts();}catch(e){target.append(el('p',errText(e)));}}),
 button('삭제 없이 종결',async()=>{if(!confirm('게시물은 유지하고 신고만 종결할까요?'))return;try{await db.ref(root+'reports/'+id).remove();await loadReports();}catch(e){target.append(el('p',errText(e)));}}));
 card.append(actions,target);out.append(card);
 }
 }catch(e){out.replaceChildren(el('p','신고 목록을 불러오지 못했습니다.','muted'));}
}
$('load-reports').onclick=loadReports;loadPosts();
})();