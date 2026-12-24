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
 form.addEventListener('reset',()=>setTimeout(update,0));byId('lp-print').addEventListener('click',()=>window.print());update();
}
if(typeof document!=='undefined')init();
})();