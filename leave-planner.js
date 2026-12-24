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
function compute(rows,date,off,honeymoon,special,buffer,chargeHoneymoon,total,spent){
 const prep=round(rows.reduce((sum,r)=>sum+(r.done?0:r.half*.5+r.full),0));
 const weekends=rows.reduce((sum,r)=>sum+(r.done?0:r.weekend),0);
 const ceremony=date&&!off&&date.getUTCDay()!==0&&date.getUTCDay()!==6?1:0;
 const specialUsed=Math.min(honeymoon,special),specialRemain=round(special-specialUsed),honeyGap=round(honeymoon-specialUsed);
 const annualHoney=chargeHoneymoon?honeyGap:0;
 const all=round(prep+ceremony+annualHoney),used=round(spent+all);
 const recommended=round(all+buffer);
 const remain=total===null?null:round(total-used);
 const reserveRemain=remain===null?null:round(remain-buffer);
 return {prep,weekends,ceremony,specialUsed,specialRemain,honeyGap,annualHoney,all,used,recommended,remain,reserveRemain};
}
function init(){
 const form=byId('lp-form');if(!form)return;
 const tasks=Array.from(form.querySelectorAll('[data-task]'));
 const dateInput=byId('lp-date');dateInput.min=today().toISOString().slice(0,10);
 const read=(id,max,step)=>amount(byId(id).value,max,step);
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
    const weekend=read(id+'-weekend',30,1),half=read(id+'-half',30,1),full=read(id+'-full',30,1);
    for(const key of ['weekend','half','full','online'])byId(id+'-'+key).disabled=done;
    el.classList.toggle('is-done',done);
    show(id+'-total',(done?0:half*.5+full)+'일');
    return {weekend,half,full,done};
  });
  show('lp-completed',rows.filter(r=>r.done).length+' / '+rows.length);
  const honeymoon=read('lp-honeymoon',100,.5),special=read('lp-special',100,.5),buffer=read('lp-buffer',30,.5);
  const input=byId('lp-available'),total=input.value===''?null:read('lp-available',365,.5),spent=read('lp-spent',365,.5);
  const charge=byId('lp-honey-annual').checked;
  const r=compute(rows,validDate,byId('lp-ceremony-off').checked,honeymoon,special,buffer,charge,total,spent);
  const days=n=>n===null?'미입력':n+'일';
  const balance=n=>n===null?'총 연차를 입력해 보세요':n>=0?n+'일 여유':(-n)+'일 부족';
  show('lp-total',days(total));show('lp-used',days(r.used));show('lp-used-detail','이미 사용 '+spent+'일 · 예정 '+r.all+'일');
  show('lp-remain',r.remain===null?'미입력':r.remain<0?(-r.remain)+'일 부족':days(r.remain));
  show('lp-special-used',days(r.specialUsed));show('lp-special-remain',days(r.specialRemain));show('lp-honey-gap',days(r.honeyGap));
  show('lp-honey-note',r.honeyGap>0?(charge?'특별휴가 초과 '+r.annualHoney+'일을 일반 연차 사용 예정에 반영했어요.':'특별휴가가 '+r.honeyGap+'일 부족해요. 일반 연차에는 아직 차감하지 않았습니다.'):'신혼여행 특별휴가는 일반 연차와 별도 계산됩니다.');
  show('lp-balance',balance(r.reserveRemain));
  show('lp-ceremony',validDate?r.ceremony+'일':'날짜 미선택');
  show('lp-min',r.prep);show('lp-prep',r.prep+'일');show('lp-all',r.all+'일');show('lp-recommended',r.recommended);show('lp-weekends',r.weekends+'회');
  show('lp-result-note',(validDate?'예식일 일반 연차 '+r.ceremony+'일':'예식일 미선택 (예식일 연차 미포함)')+' · 신혼여행 일반 연차 '+r.annualHoney+'일 · 예비 연차 '+buffer+'일 (선택 사용 전까지 잔여에서 제외하지 않음)');
 }
 form.addEventListener('input',update);form.addEventListener('change',e=>{if(e.target.type==='number'&&e.target.value!==''){const t=e.target;t.value=amount(t.value,Number(t.max),Number(t.step));}update();});
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('reset',()=>setTimeout(update,0));byId('lp-print').addEventListener('click',()=>window.print());update();
}
if(typeof document!=='undefined')init();
})();