'use strict';
(function(){
const byId = id => document.getElementById(id);
const round = n => Math.round(n*2)/2;
const amount = (n,max,step=0.5) => { const v=Number(n); return Number.isFinite(v)?Math.min(max,Math.max(0,Math.round(v/step)*step)):0; };
const parseISO = s => {if(!/^\d{4}-\d{2}-\d{2}$/.test(s||''))return null; const d=new Date(s+'T00:00:00Z');return Number.isFinite(d.getTime())&&d.toISOString().slice(0,10)===s?d:null;};
function moveMonths(d,n){const x=new Date(d);const day=x.getUTCDate();x.setUTCDate(1);x.setUTCMonth(x.getUTCMonth()+n);const last=new Date(x);last.setUTCMonth(last.getUTCMonth()+1,0);x.setUTCDate(Math.min(day,last.getUTCDate()));return x;}
function moveDays(d,n){const x=new Date(d);x.setUTCDate(x.getUTCDate()+n);return x;}
const fmt=d=>d.getUTCFullYear()+'. '+(d.getUTCMonth()+1)+'. '+d.getUTCDate()+'.';
const today=()=>parseISO(new Date(Date.now()+9*3600000).toISOString().slice(0,10));
function compute(rows,date,off,special,annualHoney,buffer,total,spent){
 const prep=rows.reduce((sum,r)=>sum+(r.done?0:r.full),0);
 const weekends=rows.reduce((sum,r)=>sum+(r.done?0:r.weekend),0);
 const ceremony=date&&!off&&date.getUTCDay()!==0&&date.getUTCDay()!==6?1:0;
 const all=round(prep+ceremony+annualHoney),used=round(spent+all);
 const recommended=round(all+buffer);
 const remain=total===null?null:round(total-used);
 const reserveRemain=remain===null?null:round(remain-buffer);
 return {prep,weekends,ceremony,special,annualHoney,all,used,recommended,remain,reserveRemain};
}
function init(){
 const form=byId('lp-form');if(!form)return;
 const tasks=Array.from(form.querySelectorAll('[data-task]'));
 const dateInput=byId('lp-date');dateInput.min=today().toISOString().slice(0,10);
 const read=(id,max,step)=>amount(byId(id).value,max,step);
 const readChoice=id=>{const select=byId(id),manual=byId(id+'-manual'),isManual=select.value==='manual';manual.hidden=!isManual;manual.disabled=select.disabled||!isManual;const half=byId(id+'-half');if(half)half.disabled=select.disabled;return amount(isManual?manual.value:select.value,Number(select.dataset.max),Number(select.dataset.step||1))+(half&&half.checked&&!half.disabled?0.5:0);};
 const show=(id,s)=>{byId(id).textContent=s;};
 function update(){
  const date=parseISO(dateInput.value),past=date&&date<today();
  const validDate=date&&!past?date:null;
  show('lp-date-status',past?'이미 지난 날짜입니다. 오늘 이후 예식일을 선택해 주세요.':validDate?fmt(validDate)+' ('+'일월화수목금토'[validDate.getUTCDay()]+') 예식 예정':'예식 날짜를 선택해 주세요.');
  for (const el of form.querySelectorAll('[data-stage]')){
    const id=el.dataset.stage;
    let end=null;
    if(validDate){
      const month='from' in el.dataset;
      const start=month?moveMonths(validDate,-Number(el.dataset.from)):moveDays(validDate,-Number(el.dataset.fromDays));
      end=month?moveMonths(validDate,-Number(el.dataset.to)):moveDays(validDate,-Number(el.dataset.toDays));
      show(id+'-window',start.getTime()===end.getTime()?fmt(start):fmt(start)+' ~ '+fmt(end));
    }else show(id+'-window','예식일 선택 후 표시');
    byId(id+'-past').hidden=!(end&&end<today());
  }
  const rows=tasks.map(el=>{
    const id=el.dataset.task,done=byId(id+'-done').checked;
    for(const key of ['weekend','full','online'])byId(id+'-'+key).disabled=done;
    const weekend=readChoice(id+'-weekend'),full=readChoice(id+'-full');readChoice(id+'-online');
    el.classList.toggle('is-done',done);
    show(id+'-total',(done?0:full)+'일');
    return {weekend,full,done};
  });
  show('lp-completed',rows.filter(r=>r.done).length+' / '+rows.length);
  const honeymoon=readChoice('lp-honeymoon'),special=readChoice('lp-special'),annualHoney=readChoice('lp-honey-extra'),buffer=readChoice('lp-buffer');
  const input=byId('lp-available'),total=input.value===''?null:read('lp-available',365,.5),spent=read('lp-spent',365,.5);
  const r=compute(rows,validDate,byId('lp-ceremony-off').checked,special,annualHoney,buffer,total,spent);
  const days=n=>n===null?'미입력':n+'일';
  const balance=n=>n===null?'총 연차를 입력해 보세요':n>=0?n+'일 여유':(-n)+'일 부족';
  show('lp-total',days(total));show('lp-used',days(r.used));show('lp-used-detail','이미 사용 '+spent+'일 · 예정 '+r.all+'일');
  show('lp-remain',r.remain===null?'미입력':r.remain<0?(-r.remain)+'일 부족':days(r.remain));
  show('lp-honey-note',(honeymoon?'여행 기간 '+honeymoon+'일 · ':'')+'결혼 경조휴가 '+special+'일은 별도이며, 신혼여행 추가 일반 연차 '+annualHoney+'일만 일반 연차에 반영됩니다. 실제 사용은 회사의 연속 사용·휴무일 산정 기준을 확인하세요.');
  show('lp-final-total',days(total));show('lp-final-special',days(special));show('lp-final-used',days(r.used));
  show('lp-final-used-prep',days(r.prep));show('lp-final-used-honey',days(r.annualHoney));show('lp-final-used-ceremony',days(r.ceremony));show('lp-final-used-spent',days(spent));
  byId('lp-final-used-ceremony-row').hidden=r.ceremony===0;byId('lp-final-used-spent-row').hidden=spent===0;
  show('lp-final-remain',r.remain===null?'미입력':r.remain<0?(-r.remain)+'일 부족':days(r.remain));
  byId('lp-final-remain').parentElement.classList.toggle('lp-negative',r.remain!==null&&r.remain<0);
  show('lp-final-spent',days(spent));show('lp-final-prep',days(r.prep));show('lp-final-ceremony',validDate?days(r.ceremony):'날짜 미선택');show('lp-final-extra',days(r.annualHoney));show('lp-final-planned',days(r.all));
  show('lp-final-message',total===null?'총 연차를 입력하면 예상 잔여 연차를 확인할 수 있어요.':r.remain<0?'선택한 일정 기준 일반 연차가 '+(-r.remain)+'일 부족해요. 주말에 가능한 방문 일정을 조정해 보세요.':'총 일반 연차 '+total+'일 중 기존 사용 '+spent+'일과 앞으로 필요한 '+r.all+'일을 합해 '+r.used+'일 사용 예정입니다. 결혼 경조휴가 '+special+'일은 별도이며, 일반 연차는 '+r.remain+'일 남습니다.');
  show('lp-final-reserve','앞으로 최소 '+r.all+'일의 일반 연차가 필요하며 예비 연차 '+buffer+'일 포함 권장 확보량은 '+r.recommended+'일입니다.'+(r.reserveRemain===null?'':' 예비 연차까지 확보하면 '+balance(r.reserveRemain)+'입니다.')+(validDate?'':' 예식일을 선택하면 당일 연차도 반영됩니다.'));
  show('lp-ceremony',validDate?r.ceremony+'일':'날짜 미선택');
  show('lp-min',r.prep);show('lp-prep',r.prep+'일');show('lp-all',r.all+'일');show('lp-recommended',r.recommended);show('lp-weekends',r.weekends+'회');
  show('lp-result-note',(validDate?'예식일 일반 연차 '+r.ceremony+'일':'예식일 미선택 (예식일 연차 미포함)')+' · 신혼여행 추가 일반 연차 '+r.annualHoney+'일 · 별도 경조휴가 '+special+'일 (일반 연차 미차감)');
 }
 form.addEventListener('input',update);form.addEventListener('change',e=>{if(e.target.type==='number'&&e.target.value!==''){const t=e.target;t.value=amount(t.value,Number(t.max),Number(t.step));}update();if(e.target.matches('[data-count-choice]')&&e.target.value==='manual')byId(e.target.id+'-manual').focus();});
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('reset',()=>setTimeout(update,0)); // Export the current calculated schedule as an image; no server or third-party library.
 const saveButton=byId('lp-save'),saveStatus=byId('lp-save-status'),saveLink=byId('lp-save-preview'),shareButton=byId('lp-share');
 let imageUrl='',imageFile=null;
 function scheduleImage(){
  update();
  const canvas=document.createElement('canvas'),W=900,margin=40,inner=W-margin*2;
  canvas.width=W;
  const ctx=canvas.getContext('2d');if(!ctx)throw Error('canvas unavailable');
  const family='-apple-system,BlinkMacSystemFont,"Apple SD Gothic Neo","Noto Sans KR",sans-serif';
  const actions=[];let y=42;
  function line(text,size=24,color='#292522',weight=400,x=margin,max=inner){
   ctx.font=weight+' '+size+'px '+family;
   let part='';const lines=[];
   for(const ch of String(text||'')){if(part&&ctx.measureText(part+ch).width>max){lines.push(part.trimEnd());part=ch.trimStart();}else part+=ch;}
   if(part)lines.push(part);
   for(const str of lines){actions.push({str,x,y,size,color,weight});y+=Math.ceil(size*1.5);}
  }
  function gap(n=12){y+=n;}
  function rule(){actions.push({rule:true,y:y+5});y+=22;}
  const val=id=>byId(id).textContent.trim();
  line('WEDIGY',20,'#8b7355',700);line('웨딩 D-DAY 연차 일정표',42,'#292522',750);
  line(val('lp-date-status'),26,'#8f4a58',650);gap();
  line('내 연차 종합 결론',30,'#8f4a58',700);
  line('총 일반 연차 '+val('lp-final-total')+'  |  경조휴가 '+val('lp-final-special'));
  line('실제 사용 연차 '+val('lp-final-used')+'  |  예상 잔여 연차 '+val('lp-final-remain'),27,'#405b39',700);
  line('예식 준비 '+val('lp-final-used-prep')+' · 신혼여행 '+val('lp-final-used-honey')+' · 예식 당일 '+val('lp-final-used-ceremony')+' · 기존 사용 '+val('lp-final-used-spent'),23);
  line(val('lp-honey-note'),22,'#665e57');line(val('lp-final-reserve'),22,'#665e57');rule();
  for(const stage of form.querySelectorAll('[data-stage]')){
   const id=stage.dataset.stage;
   line(stage.querySelector('.lp-period').textContent+'  |  '+val(id+'-window'),23,'#8f4a58',700);
   if(!byId(id+'-past').hidden)line('권장 시기 지나감',20,'#8f4a58');
   line(stage.querySelector('h3').textContent,28,'#292522',700);
   line(stage.querySelector('.lp-stage-instruction').textContent,22,'#665e57');gap(4);
   for(const task of stage.querySelectorAll('[data-task]')){
    const t=task.dataset.task,done=byId(t+'-done').checked;
    line((done?'완료·생략 | ':'')+task.querySelector('.lp-task-title strong').textContent,25,'#292522',650);
    if(!done)line('주말·휴무 '+readChoice(t+'-weekend')+'회  ·  평일 연차 '+val(t+'-total')+'  ·  온라인·퇴근 후 '+readChoice(t+'-online')+'회',22,'#665e57',400,margin+8,inner-8);
    else line('필요 연차 0일',22,'#665e57',400,margin+8,inner-8);
    gap(5);
   }
   rule();
  }
  // Repeat the final totals at the end so the saved image is useful even
  // when someone scrolls directly to the bottom of the schedule.
  line('종합 결론 · 내 결혼 준비 연차',32,'#8f4a58',750);gap(8);
  function summaryRow(items){
   const startY=y,gutter=14,w=(inner-gutter)/2,panels=[],ends=[];
   items.forEach((item,i)=>{
    const x=margin+i*(w+gutter);
    const panel={panel:true,x,y:startY,w,h:0,color:item.background||'#ffffff'};
    actions.push(panel);panels.push(panel);y=startY+18;
    line(item.label,22,'#665e57',650,x+18,w-36);
    line(item.value,38,item.color||'#8f4a58',750,x+18,w-36);
    for(const detail of item.details||[])line(detail,20,'#514a44',400,x+18,w-36);
    ends.push(y+16);
   });
   y=Math.max(...ends);
   for(const panel of panels)panel.h=y-startY;
   gap(gutter);
  }
  const remaining=val('lp-final-remain');
  summaryRow([
   {label:'총 일반 연차',value:val('lp-final-total')},
   {label:'결혼 경조휴가 (별도)',value:val('lp-final-special')}
  ]);
  summaryRow([
   {label:'실제 사용 연차 (기존 + 예정)',value:val('lp-final-used'),background:'#f6ebed',details:[
    '예식 준비 '+val('lp-final-used-prep'),
    '신혼여행 '+val('lp-final-used-honey'),
    '예식 당일 '+val('lp-final-used-ceremony'),
    '기존 사용 '+val('lp-final-used-spent')
   ]},
   {label:'최종 잔여 연차',value:remaining,color:remaining.includes('부족')?'#9b303b':remaining==='미입력'?'#665e57':'#405b39',background:remaining.includes('부족')?'#f9ebeb':remaining==='미입력'?'#f0ede9':'#eaf1e7',details:['예비 연차는 미차감']}
  ]);
  line(val('lp-final-message'),22,'#514a44');
  line(val('lp-final-reserve'),22,'#665e57');rule();
  line('계획용 권장 일정이며 업체 일정 및 회사 휴가 기준에 따라 달라질 수 있습니다.',21,'#665e57');
  line('wedigy.github.io/guide-leave.html',20,'#8b7355');gap(26);
  // Keep the long schedule within conservative mobile canvas dimensions.
  const scale=Math.min(1,4000/y);
  canvas.width=Math.floor(W*scale);canvas.height=Math.ceil(y*scale);
  ctx.scale(scale,scale);
  ctx.fillStyle='#faf8f4';ctx.fillRect(0,0,W,y);
  ctx.textBaseline='top';
  for(const a of actions){
   if(a.panel){ctx.fillStyle=a.color;ctx.fillRect(a.x,a.y,a.w,a.h);continue;}
   if(a.rule){ctx.fillStyle='#e3dcd3';ctx.fillRect(margin,a.y,inner,2);continue;}
   ctx.font=a.weight+' '+a.size+'px '+family;ctx.fillStyle=a.color;ctx.fillText(a.str,a.x,a.y);
  }
  return canvas;
 }
 saveButton.addEventListener('click',()=>{
  saveButton.disabled=true;saveStatus.textContent='일정표 이미지 만드는 중…';
  try{
   const canvas=scheduleImage();
   canvas.toBlob(blob=>{
    saveButton.disabled=false;
    if(!blob){saveStatus.textContent='이미지를 만들지 못했습니다. 인쇄 기능을 이용해 주세요.';return;}
    if(imageUrl)URL.revokeObjectURL(imageUrl);
    imageUrl=URL.createObjectURL(blob);
    const name='WEDIGY-결혼준비-일정표'+(dateInput.value?'-'+dateInput.value:'')+'.png';
    imageFile=typeof File==='function'?new File([blob],name,{type:'image/png'}):null;
    saveLink.href=imageUrl;saveLink.hidden=false;
    shareButton.hidden=true;
    try{shareButton.hidden=!(imageFile&&navigator.canShare&&navigator.canShare({files:[imageFile]}));}catch{}
    const a=document.createElement('a');a.href=imageUrl;a.download=name;document.body.append(a);a.click();a.remove();
    saveStatus.textContent='이미지가 생성되었습니다. 다운로드가 보이지 않으면 이미지 열기 또는 공유를 이용해 주세요.';
   },'image/png');
  }catch{saveButton.disabled=false;saveStatus.textContent='이미지를 만들지 못했습니다. 인쇄 기능을 이용해 주세요.';}
 });
 shareButton.addEventListener('click',async()=>{if(!imageFile)return;try{await navigator.share({files:[imageFile],title:'웨딩 D-DAY 연차 일정표'});}catch(e){if(e.name!=='AbortError')saveStatus.textContent='공유할 수 없습니다. 이미지 열기를 이용해 주세요.';}});
 byId('lp-print').addEventListener('click',()=>window.print());update();
}
if(typeof document!=='undefined')init();
})();