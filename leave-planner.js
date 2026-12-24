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
function compute(rows,date,off,honeymoon,special,buffer){const prep=round(rows.reduce((sum,r)=>sum+r.weekday*r.cost,0));const weekends=rows.reduce((sum,r)=>sum+r.weekend,0);const ceremony=date&&!off&&date.getUTCDay()!==0&&date.getUTCDay()!==6?1:0;const used=Math.min(ceremony+honeymoon,special);const all=round(prep+ceremony+honeymoon-used);return {prep,weekends,ceremony,used,all,recommended:round(all+buffer)};}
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
  const rows=tasks.map(el=>{const id=el.dataset.task,from=Number(el.dataset.from),to=Number(el.dataset.to);const weekend=read(id+'-weekend',30,1),weekday=read(id+'-weekday',30,1),cost=read(id+'-cost',1,0.5);
    show(id+'-total',(weekday*cost)+'일');let end=null;
    if(validDate){const start=from?moveMonths(validDate,-from):moveDays(validDate,-7);end=from?moveMonths(validDate,-to):moveDays(validDate,-1);show(id+'-window',fmt(start)+' ~ '+fmt(end));}else{show(id+'-window',from?'예식 '+from+'~'+to+'개월 전':'예식 1주 전');}
    byId(id+'-past').hidden=!(end&&end<today());return {weekend,weekday,cost};
  });
  const honeymoon=read('lp-honeymoon',100,.5),special=read('lp-special',100,.5),buffer=read('lp-buffer',30,.5);
  const r=compute(rows,validDate,byId('lp-ceremony-off').checked,honeymoon,special,buffer);
  show('lp-ceremony',validDate?r.ceremony+'일':'날짜 미선택');
  show('lp-min',r.prep);show('lp-prep',r.prep+'일');show('lp-all',r.all+'일');show('lp-recommended',r.recommended);show('lp-weekends',r.weekends+'회');
  show('lp-result-note',(validDate?'예식일 '+r.ceremony+'일':'예식일 미선택 (예식일 연차 미포함)')+' · 신혼여행 '+honeymoon+'일 · 경조휴가 '+r.used+'일 차감 · 예비 연차 '+buffer+'일');
  const input=byId('lp-available');const available=read('lp-available',365,.5);const diff=round(available-r.recommended);
  show('lp-balance',input.value===''?'연차를 입력해 보세요':diff>=0?diff+'일 여유':(-diff)+'일 부족');
 }
 form.addEventListener('input',update);form.addEventListener('change',e=>{if(e.target.type==='number'&&e.target.value!==''){const t=e.target;t.value=amount(t.value,Number(t.max),Number(t.step));}update();});
 form.addEventListener('submit',e=>e.preventDefault());
 form.addEventListener('reset',()=>setTimeout(update,0));byId('lp-print').addEventListener('click',()=>window.print());update();
}
if(typeof document!=='undefined')init();
})();