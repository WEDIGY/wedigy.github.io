/* WEDIGY A4 export — runs locally, no network or external libraries. */
(function(root){
'use strict';
const W=794,H=1123,M=48,RIGHT=W-M,CW=W-2*M, SCALE=2.5;
const FONT='"Noto Sans KR","Apple SD Gothic Neo","Malgun Gothic","Noto Sans CJK KR",sans-serif';
const C={ink:'#2d2824',muted:'#776b61',gold:'#96764f',wine:'#8d4959',wineBg:'#f7ecef',green:'#527052',greenBg:'#edf4e9',line:'#e4ddd5',pale:'#f7f4ef',white:'#ffffff',bad:'#a43442'};
const font=(size,bold=false)=>(bold?'700 ':'400 ')+size+'px '+FONT;
function text(ctx,s,x,y,size=15,col=C.ink,bold=false,align='left'){
  ctx.font=font(size,bold);ctx.fillStyle=col;ctx.textAlign=align;ctx.textBaseline='top';ctx.fillText(String(s??''),x,y);
}
function box(ctx,x,y,w,h,fill,stroke){
  ctx.fillStyle=fill;ctx.fillRect(x,y,w,h);
  if(stroke){ctx.strokeStyle=stroke;ctx.lineWidth=1;ctx.strokeRect(x+.5,y+.5,w-1,h-1);}
}
function line(ctx,x1,y1,x2,y2,col=C.line){ctx.strokeStyle=col;ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.stroke();}
function wrap(ctx,s,width,size=14,bold=false,maxLines=Infinity){
  ctx.font=font(size,bold);
  const out=[];let ln='';
  for(const ch of Array.from(String(s??'').replace(/\r/g,''))){
    if(ch==='\n'){out.push(ln.trim());ln='';continue;}
    if(ln && ctx.measureText(ln+ch).width>width){out.push(ln.trim());ln=ch===' '?'':ch;}else ln+=ch;
  }
  if(ln||!out.length)out.push(ln.trim());
  if(out.length>maxLines){out.length=maxLines;let last=out[maxLines-1];while(last&&ctx.measureText(last+'…').width>width)last=last.slice(0,-1);out[maxLines-1]=last+'…';}
  return out;
}
function multiline(ctx,lines,x,y,size=14,lh=22,col=C.muted,bold=false){lines.forEach((v,i)=>text(ctx,v,x,y+i*lh,size,col,bold));return y+lines.length*lh;}
function canvas(){
  const c=document.createElement('canvas');c.width=Math.round(W*SCALE);c.height=Math.round(H*SCALE);
  const ctx=c.getContext('2d',{alpha:false});if(!ctx)throw Error('Canvas unavailable');
  ctx.scale(c.width/W,c.height/H);box(ctx,0,0,W,H,C.white);return {c,ctx};
}
function balance(n){return Math.abs(n)+'일'+(n<0?' 부족':'');}
const days=n=>n+'일';
function common(ctx,snapshot,number,count,section){
  text(ctx,'WEDIGY',M,32,23,C.gold,true);
  text(ctx,'웨디지 결혼 준비 연차 플래너',RIGHT,41,12,C.muted,false,'right');
  line(ctx,M,70,RIGHT,70);
  line(ctx,M,1064,RIGHT,1064);
  text(ctx,'wedigy.github.io  ·  입력한 계획 기준 예상치',M,1077,11,C.muted);
  text(ctx,section+'  |  '+number+' / '+count,RIGHT,1077,11,C.muted,true,'right');
}
function summary(ctx,snapshot,num,count){
  common(ctx,snapshot,num,count,'연차 종합 결과');
  text(ctx,'결혼 준비 연차 종합 결과',M,92,31,C.ink,true);
  text(ctx,'예식일  '+snapshot.date+'   ·   작성일  '+snapshot.created,M,138,14,C.muted);
  if(snapshot.trip)text(ctx,'신혼여행  '+snapshot.trip,M,158,12,C.muted);
  const bw=(CW-14)/2;
  snapshot.people.forEach((p,i)=>{
    const x=M+i*(bw+14),remain=p.remain;
    box(ctx,x,177,bw,157,remain<0?C.wineBg:C.greenBg,C.line);
    text(ctx,p.name,x+16,191,18,C.ink,true);
    text(ctx,p.mode,x+bw-16,196,13,C.muted,false,'right');
    text(ctx,p.incomplete?'확인된 일정 기준 잔여 연차':'예상 잔여 연차',x+16,225,13,C.muted);
    text(ctx,balance(remain),x+16,251,34,remain<0?C.bad:C.green,true);
    text(ctx,'결혼 관련 사용 연차 '+days(p.planned),x+16,301,14,C.ink,true);
  });
  text(ctx,'연차 계산 내역',M,354,20,C.ink,true);
  const rowDefs=[
    ['총 일반 연차',p=>days(p.total),''],['결혼 경조휴가 (별도)',p=>days(p.special),'special'],
    ['이미 사용한 연차',p=>days(p.spent),''],['결혼 준비 연차',p=>days(p.prep),''],
    ['예식 당일 연차',p=>days(p.ceremony),''],['신혼여행 추가 연차',p=>days(p.travel),''],
    ['사용 연차 합계',p=>days(p.planned),'total'],
    ['예상 잔여 연차',p=>balance(p.remain),'remain'],
    ['예비 연차 확보 후',p=>Math.abs(p.remain-p.reserve)+'일 '+(p.remain<p.reserve?'부족':'여유'),'']
  ];
  let y=391;
  const cx=[M+CW*.51,M+CW*.755];
  box(ctx,M,y,CW,35,C.pale,C.line);
  text(ctx,'구분',M+13,y+10,14,C.muted,true);
  text(ctx,'신랑',M+CW*.635,y+10,14,C.muted,true,'center');
  text(ctx,'신부',M+CW*.88,y+10,14,C.muted,true,'center');y+=35;
  rowDefs.forEach(([label,fn,kind])=>{
    const h=kind==='total'?54:38;
    box(ctx,M,y,CW,h,kind==='total'?C.wineBg:kind==='remain'?C.greenBg:kind==='special'?C.pale:C.white,C.line);
    line(ctx,cx[0],y,cx[0],y+h);line(ctx,cx[1],y,cx[1],y+h);
    let color=kind==='total'?C.wine:kind==='remain'?C.green:C.ink;
    text(ctx,label,M+13,y+11,15,color,true);
    if(kind==='total')text(ctx,'결혼 준비 + 예식 당일 + 신혼여행 추가',M+13,y+33,11,C.muted);
    snapshot.people.forEach((p,i)=>text(ctx,fn(p),M+CW*(i===0?.635:.88),y+(kind==='total'?18:10),kind==='remain'?19:15,kind==='remain'&&p.remain<0?C.bad:color,true,'center'));
    y+=h;
  });
  y+=20;
  y=multiline(ctx,wrap(ctx,'잔여 연차 = 총 일반 연차 − 이미 사용한 연차 − 사용 연차 합계. 결혼 경조휴가는 별도이며, 예비 연차는 잔여 연차에 포함됩니다.',CW,13),M,y,13,19,C.muted)+10;
  if(snapshot.warning){
    const warn=wrap(ctx,snapshot.warning,CW-26,12,false,4);box(ctx,M,y,CW,warn.length*18+22,C.pale);
    multiline(ctx,warn,M+13,y+11,12,18,C.muted);
  }
}
const X=[M,M+285,M+552,RIGHT-70,RIGHT],ROW_START=184,BOTTOM=1030;
function calcRow(ctx,r){
  const name=wrap(ctx,r.name,X[1]-X[0]-22,14,true,6);
  const left=[...name,...wrap(ctx,r.date,X[1]-X[0]-22,12,false,2)];
  const details=wrap(ctx,r.methods,X[2]-X[1]-22,13,false,6);
  const second=[...details,...wrap(ctx,r.party+' · '+r.status,X[2]-X[1]-22,12,false,2)];
  return {r,name,left,details,second,h:Math.max(48,left.length*19+16,second.length*19+16)};
}
function headingHeight(ctx,g,continued){
  const title=wrap(ctx,g.title+(continued?' (계속)':''),CW-24,15,true,2);
  const range=g.range?wrap(ctx,g.range,CW-24,12,false,2):[];
  return {title,range,h:Math.max(38, title.length*19+range.length*16+13)};
}
function scheduleLayout(ctx,groups){
  const pages=[];let current=[],y=ROW_START;
  function push(){if(current.length)pages.push(current);current=[];y=ROW_START;}
  for(const g of groups){
    if(!g.rows.length)continue;
    let continued=false,hdr=headingHeight(ctx,g,false);
    for(let k=0;k<g.rows.length;k++){
      const row=calcRow(ctx,g.rows[k]);
      if(k===0||continued){
        hdr=headingHeight(ctx,g,k>0);
        if(y+hdr.h+row.h>BOTTOM)push();
        current.push({kind:'heading',...hdr,y});y+=hdr.h;continued=false;
      }else if(y+row.h>BOTTOM){
        push();hdr=headingHeight(ctx,g,true);current.push({kind:'heading',...hdr,y});y+=hdr.h;
      }
      current.push({kind:'row',...row,y});y+=row.h;
    }
  }
  push();return pages;
}
function schedule(ctx,snapshot,items,num,count){
  common(ctx,snapshot,num,count,'결혼 준비 일정');
  text(ctx,'결혼 준비 일정표',M,86,29,C.ink,true);
  text(ctx,'선택한 일정 · 미정 날짜는 실제 예약 전 확인하세요.',M,126,13,C.muted);
  box(ctx,M,153,CW,31,C.pale,C.line);
  text(ctx,'준비 항목 / 방문일',X[0]+11,162,13,C.muted,true);
  text(ctx,'일정 방식 / 참여 / 상태',X[1]+11,162,13,C.muted,true);
  text(ctx,'신랑',X[2]+(X[3]-X[2])/2,162,13,C.muted,true,'center');
  text(ctx,'신부',X[3]+(X[4]-X[3])/2,162,13,C.muted,true,'center');
  for(const item of items){
    if(item.kind==='heading'){
      box(ctx,M,item.y,CW,item.h,'#f0eae2',C.line);
      const y=multiline(ctx,item.title,M+11,item.y+7,15,19,C.gold,true);
      multiline(ctx,item.range,M+11,y,12,16,C.muted);continue;
    }
    const {r,y,h,name,left,details,second}=item;
    box(ctx,M,y,CW,h,r.status==='진행 예정'?C.white:'#f9f8f6',C.line);
    [X[1],X[2],X[3]].forEach(x=>line(ctx,x,y,x,y+h));
    multiline(ctx,name,X[0]+11,y+9,14,19,C.ink,true);
    multiline(ctx,left.slice(name.length),X[0]+11,y+9+name.length*19,12,19,C.muted);
    multiline(ctx,details,X[1]+11,y+9,13,19,C.ink);
    multiline(ctx,second.slice(details.length),X[1]+11,y+9+details.length*19,12,19,C.muted);
    r.leave.forEach((v,i)=>text(ctx,v==null?'—':days(v), (X[i+2]+X[i+3])/2,y+12,14,v>0?C.wine:C.muted,true,'center'));
  }
  text(ctx,'* 일정별 연차 표시입니다. 같은 날짜의 일반 연차는 종합 계산에서 하루 최대 1일로 반영됩니다.',M,1040,11,C.muted);
}
function images(snapshot){
  const measure=canvas(), layout=scheduleLayout(measure.ctx,snapshot.groups);measure.c.width=0;measure.c.height=0;
  const all=[],count=1+layout.length;
  for(let i=0;i<count;i++){
    const {c,ctx}=canvas();if(i===0)summary(ctx,snapshot,1,count);else schedule(ctx,snapshot,layout[i-1],i+1,count);
    all.push({url:c.toDataURL('image/jpeg',.92),width:c.width,height:c.height});c.width=0;c.height=0;
  }
  return all;
}
function decode(dataUrl){const raw=atob(dataUrl.split(',')[1]),v=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)v[i]=raw.charCodeAt(i);return v;}
function pdfBlob(pages){
  const enc=new TextEncoder(),parts=[],offsets=[0];let size=0;
  function add(s){const b=typeof s==='string'?enc.encode(s):s;parts.push(b);size+=b.length;}
  function start(n){offsets[n]=size;add(n+' 0 obj\n');}
  function end(){add('\nendobj\n');}
  add('%PDF-1.4\n');add(new Uint8Array([37,226,227,207,211,10]));
  start(1);add('<< /Type /Catalog /Pages 2 0 R >>');end();
  start(2);add('<< /Type /Pages /Count '+pages.length+' /Kids ['+pages.map((_,i)=>(3+i*3)+' 0 R').join(' ')+'] >>');end();
  pages.forEach((p,i)=>{
    const n=3+i*3,im=n+1,con=n+2,bytes=decode(p.url);
    start(n);add('<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595.28 841.89] /Resources << /XObject << /Im0 '+im+' 0 R >> >> /Contents '+con+' 0 R >>');end();
    start(im);add('<< /Type /XObject /Subtype /Image /Width '+p.width+' /Height '+p.height+' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length '+bytes.length+' >>\nstream\n');add(bytes);add('\nendstream');end();
    const stream='q\n595.28 0 0 841.89 0 0 cm\n/Im0 Do\nQ\n';
    start(con);add('<< /Length '+enc.encode(stream).length+' >>\nstream\n'+stream+'endstream');end();
  });
  const pos=size;add('xref\n0 '+offsets.length+'\n0000000000 65535 f \n');
  for(let i=1;i<offsets.length;i++)add(String(offsets[i]).padStart(10,'0')+' 00000 n \n');
  add('trailer\n<< /Size '+offsets.length+' /Root 1 0 R >>\nstartxref\n'+pos+'\n%%EOF\n');
  return new Blob(parts,{type:'application/pdf'});
}
let recentUrl=null,recentFile=null;
function save(snapshot){
  const pages=images(snapshot),blob=pdfBlob(pages),filename='WEDIGY-leave-plan-'+snapshot.iso+'.pdf';
  if(recentUrl)URL.revokeObjectURL(recentUrl);
  recentUrl=URL.createObjectURL(blob);recentFile=null;try{recentFile=new File([blob],filename,{type:blob.type});}catch{}
  const output=document.getElementById('pdf-export-status'),open=document.getElementById('pdf-open'),share=document.getElementById('pdf-share'),msg=document.getElementById('pdf-export-message');
  open.href=recentUrl;open.hidden=false;output.hidden=false;msg.textContent=pages.length+'쪽 PDF가 준비됐어요. 다운로드가 안 되면 PDF 열기 또는 공유를 이용하세요.';
  let canShare=false;try{canShare=!!(recentFile&&navigator.canShare&&navigator.canShare({files:[recentFile]}));}catch{}
  share.hidden=!canShare;share.onclick=async()=>{try{await navigator.share({files:[recentFile],title:'웨디지 결혼 준비 연차 계획'});}catch(e){if(e.name!=='AbortError')msg.textContent='공유를 열 수 없어요. PDF 열기로 이동한 다음 파일로 저장해 주세요.';}};
  const a=document.createElement('a');a.href=recentUrl;a.download=filename;document.body.appendChild(a);a.click();a.remove();
}
async function print(snapshot){
  const pages=images(snapshot);document.getElementById('wedigy-print-root')?.remove();
  const el=document.createElement('div');el.id='wedigy-print-root';
  for(const p of pages){const page=document.createElement('div');page.className='wedigy-print-sheet';const img=document.createElement('img');img.alt='WEDIGY 결혼 준비 연차 계획';img.src=p.url;page.appendChild(img);el.appendChild(page);}
  document.body.appendChild(el);document.body.classList.add('wedigy-printing');
  window.addEventListener('afterprint',()=>{el.remove();document.body.classList.remove('wedigy-printing');},{once:true});
  try{await Promise.all([...el.querySelectorAll('img')].map(img=>img.decode?img.decode():new Promise(resolve=>{if(img.complete)resolve();else{img.onload=resolve;img.onerror=resolve;}})));window.print();}catch(e){el.remove();document.body.classList.remove('wedigy-printing');throw e;}
}
root.WedigyLeaveExport={images,pdfBlob,save,print};
})(typeof window!=='undefined'?window:globalThis);
