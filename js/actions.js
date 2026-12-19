"use strict";
/* Player actions (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== الإجراءات ====================== */
function addEntry(e){ e.id=uid(); e.ts=Date.now(); e.date=viewDay(); if(e.date!==today()) e.late=true; state.log.push(e); return e; }
function toast(msg){
  const el=document.getElementById("toast"); el.textContent=msg; el.classList.add("show");
  clearTimeout(toast._t); toast._t=setTimeout(()=>el.classList.remove("show"),2600);
}
function maybeReturnBonus(){
  if(viewDay()!==today()) return false;
  const last = lastEarnDate();
  if(last && daysBetween(last,today())>=3 && !state.log.some(e=>e.date===today()&&e.type==="recovery")){
    addEntry({type:"recovery",label:"",xp:15,coins:8});
    return true;
  }
  return false;
}
function doGood(id){
  const h=state.habits.find(x=>x.id===id); if(!h) return;
  if(todayEntries(id,"done").length>=h.target){ toast(t("tt_goalDone")); return; }
  const back = maybeReturnBonus();
  const dd = DIFF[h.diff]||DIFF.routine;
  const st = streakOf(h,viewDay());
  const mult = 1+Math.min(Math.floor(st/7),4)*0.05;
  const xp = Math.round(dd.xp*mult);
  addEntry({type:"done",habitId:id,attr:h.attr,label:h.name,xp,coins:dd.coins});
  toast(t("tt_gain",{xp,c:dd.coins})+(back?t("tt_backBonus"):""));
  afterChange();
}
/* Private good deeds: as many as you like up to a gentle daily cap, each with a size (same four sizes and rewards as a habit's
   difficulty). Always the service area, no name, no text, never shown to anyone. Only today's count is shown, with undo of the last one. */
const KHAIR_CAP = 5;
const khairToday = () => state.log.filter(x=>x.type==="khair"&&x.date===viewDay());
function doKhair(size){
  const d=DIFF[size]; if(!d) return;
  if(khairToday().length>=KHAIR_CAP){ toast(t("kh_cap",{n:KHAIR_CAP})); return; }
  addEntry({type:"khair",attr:"service",label:"",diff:size,xp:d.xp,coins:d.coins});
  toast(t("kh_toast",{xp:d.xp,c:d.coins})); afterChange();
}
function undoKhair(){ const l=khairToday().sort((a,b)=>(b.ts||0)-(a.ts||0))[0]; if(l) undo(l.id); }
function doResist(id){
  const h=state.habits.find(x=>x.id===id); if(!h) return;
  if(todayEntries(id,"resist").length){ toast(t("tt_alreadyResist")); return; }
  const back = maybeReturnBonus();
  const dd = DIFF[h.diff]||DIFF.routine;
  const recent = state.log.some(e=>e.habitId===id&&e.type==="slip"&&daysBetween(e.date,viewDay())>=0&&daysBetween(e.date,viewDay())<=2);
  const f = recent?1.5:1;
  const xp=Math.round(dd.xp*f), c=Math.round(dd.coins*f);
  addEntry({type:"resist",habitId:id,attr:h.attr,label:h.name,rec:recent,xp,coins:c});
  toast(t("tt_gain",{xp,c})+(recent?t("tt_recBonus"):"")+(back?t("tt_backBonus"):""));
  afterChange();
}
function doSlip(id){
  const h=state.habits.find(x=>x.id===id); if(!h) return;
  if(todayEntries(id,"slip").length){ toast(t("tt_slipAlready")); return; }
  const dd = DIFF[h.diff]||DIFF.routine;
  const cost = Math.min(dd.coins, coins());
  addEntry({type:"slip",habitId:id,attr:null,label:h.name,xp:0,coins:-cost});
  toast(t("tt_slip"));
  afterChange();
}
function undo(entryId){
  const e=state.log.find(x=>x.id===entryId); if(!e) return;
  if((e.date!==today()&&!e.late) || !["done","resist","slip","goal","khair"].includes(e.type)){ toast(t("tt_undoToday")); return; }
  if(coins()-(e.coins||0)<0){ toast(t("tt_undoNeg")); return; }
  state.log = state.log.filter(x=>x.id!==entryId); state.tomb.push(entryId);
  afterChange(); toast(t("tt_undone"));
}
function buy(id){
  const it=state.shop.find(x=>x.id===id); if(!it) return;
  if(coins()<it.price){ toast(t("tt_notEnough")); return; }
  addEntry({type:"buy",label:shopName(it),xp:0,coins:-it.price});
  state.inventory.push({id:uid(),name:shopName(it),icon:it.icon,bought:today(),used:null});
  toast(t("tt_bought"));
  afterChange();
}
function useItem(id){
  const it=state.inventory.find(x=>x.id===id); if(!it||it.used) return;
  it.used=today(); addEntry({type:"use",label:it.name,xp:0,coins:0});
  toast(t("tt_used")); afterChange();
}

/* ألقاب الحياة (دائمة) */
const xpReal = () => state.log.reduce((a,e)=>a+(e.type==="title"?0:(e.xp||0)),0);   // titles never count toward the tests that unlock titles
const realAttr = id => state.log.some(e=>e.attr===id&&e.xp>0&&e.type!=="title");
const nT = type => state.log.filter(e=>e.type===type&&(e.xp>0||e.coins>0||type==="buy")).length;
const goalsWorked = () => state.goals.filter(g=>g.done&&state.log.some(e=>e.goalId===g.id&&e.type==="goal"));
const nDays = () => new Set(state.log.filter(e=>e.type==="done"||e.type==="resist").map(e=>e.date)).size;
const TITLES = [
  {id:"first",ic:"spark",rw:[["work",20]],test:()=>state.log.some(e=>e.type!=="title"&&e.xp>0)},
  {id:"streak7",ic:"flame",rw:[["health",40]],test:()=>state.habits.some(h=>streakOf(h)>=7)},
  {id:"lvl5",ic:"person",rw:[["learning",50]],test:()=>levelInfo(xpReal()).lvl>=5},
  {id:"lvl10",ic:"compass",rw:[["work",80]],test:()=>levelInfo(xpReal()).lvl>=10},
  {id:"recover",ic:"undo",rw:[["spirit",40]],test:()=>state.log.some(e=>e.type==="recovery"||e.rec)},
  {id:"reward",ic:"coin",rw:[["relationships",20]],test:()=>state.log.some(e=>e.type==="buy")},
  {id:"balance",ic:"sun",rw:ATTRS.map(a=>[a.id,15]),test:()=>ATTRS.every(a=>realAttr(a.id))},
  {id:"done10",ic:"check",rw:[["work",15]],test:()=>nT("done")>=10},
  {id:"done50",ic:"check",rw:[["work",30]],test:()=>nT("done")>=50},
  {id:"done200",ic:"check",rw:[["work",60]],test:()=>nT("done")>=200},
  {id:"done500",ic:"star",rw:[["work",100]],test:()=>nT("done")>=500},
  {id:"resist5",ic:"shield",rw:[["spirit",20]],test:()=>nT("resist")>=5},
  {id:"resist25",ic:"shield",rw:[["spirit",40]],test:()=>nT("resist")>=25},
  {id:"resist100",ic:"shield",rw:[["spirit",80]],test:()=>nT("resist")>=100},
  {id:"khair3",ic:"health",rw:[["service",20]],test:()=>nT("khair")>=3},
  {id:"khair20",ic:"health",rw:[["service",40]],test:()=>nT("khair")>=20},
  {id:"khair60",ic:"health",rw:[["service",80]],test:()=>nT("khair")>=60},
  {id:"goal1",ic:"compass",rw:[["work",30]],test:()=>goalsWorked().length>=1},
  {id:"goal5",ic:"compass",rw:[["work",80]],test:()=>goalsWorked().length>=5},
  {id:"streak3",ic:"flame",rw:[["health",15]],test:()=>state.habits.some(h=>streakOf(h)>=3)},
  {id:"streak14",ic:"flame",rw:[["health",50]],test:()=>state.habits.some(h=>streakOf(h)>=14)},
  {id:"streak30",ic:"flame",rw:[["health",90]],test:()=>state.habits.some(h=>streakOf(h)>=30)},
  {id:"days7",ic:"sun",rw:[["spirit",20]],test:()=>nDays()>=7},
  {id:"days30",ic:"sun",rw:[["spirit",50]],test:()=>nDays()>=30},
  {id:"days100",ic:"sun",rw:[["spirit",100]],test:()=>nDays()>=100},
  {id:"lvl3",ic:"person",rw:[["learning",20]],test:()=>levelInfo(xpReal()).lvl>=3},
  {id:"lvl15",ic:"compass",rw:[["work",100]],test:()=>levelInfo(xpReal()).lvl>=15},
  {id:"lvl20",ic:"star",rw:[["learning",120]],test:()=>levelInfo(xpReal()).lvl>=20},
  {id:"habits5",ic:"routine",rw:[["learning",20]],test:()=>state.habits.filter(h=>!h.archived).length>=5},
  {id:"buy5",ic:"coin",rw:[["relationships",30]],test:()=>nT("buy")>=5}
];
/* a title gives a small one-time XP gift in the attribute(s) it names; the entry id is fixed so two devices never double it */
function grantTitle(x,date){
  x.rw.forEach(([a,xp])=>{ const id="title:"+x.id+":"+a;
    if(!state.log.some(e=>e.id===id)) state.log.push({id,ts:Date.now(),date,type:"title",titleId:x.id,attr:a,xp,coins:0,label:""}); });
}
function checkTitles(){
  TITLES.forEach(x=>{
    let e=state.titles.find(y=>y.id===x.id);
    if(!e && x.test()){
      e={id:x.id,date:today()}; state.titles.push(e);
      setTimeout(()=>toast(t("tt_title",{n:t("ti_"+x.id)})),900);
    }
    if(e) grantTitle(x,e.date||today());
  });
}
function titleModal(id){
  const x=TITLES.find(y=>y.id===id); if(!x) return; const e=state.titles.find(y=>y.id===id);
  openModal(`<div class="tm"><div class="big">${e?ico(x.ic):ico("lock")}</div><h2>${t("ti_"+id)}</h2><p>${t("td_"+id)}</p>
    <h3>${ico("gold")} ${t("tm_reward")}</h3><div class="rw">${x.rw.map(([a,v])=>`<span class="chip ac a-${a}">${ico(a)}<span>+${v} ${t("xp")} · ${attrName(a)}</span></span>`).join("")}</div>
    <p class="muted">${e?t("tm_earned",{d:nice(e.date)}):t("tm_locked")}</p></div><div class="acts">${e?`<button class="btn gold" data-a="titleEq" data-id="${id}">${state.char.title===id?t("ti_unwear"):t("ti_wear")}</button>`:""}<button class="btn" data-a="close">${t("m_cancel")}</button></div>`);
}
function afterChange(){ checkTitles(); checkRelics(); save(); render(); }
