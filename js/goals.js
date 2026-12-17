"use strict";
/* Goals and hero stats (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== الأهداف ======================
   Goals are the player's own direction. Progress is explicit (ticked steps / "I reached it");
   silence is never read as completion, and a passed date never shames. */
const goalPct = g => { const m=g.milestones||[]; return g.done?100:(m.length?Math.round(m.filter(x=>x.done).length/m.length*100):0); };
function goalHabitDays(g){
  const since=addDays(today(),-13), ids=new Set(g.habitIds||[]);
  return new Set(state.log.filter(e=>ids.has(e.habitId)&&["done","resist"].includes(e.type)&&e.date>=since).map(e=>e.date)).size;
}
function goalCard(g){
  const m=g.milestones||[], pass=g.due&&!g.done&&g.due<today(), hd=(g.habitIds||[]).length?goalHabitDays(g):null;
  return `<div class="card goal ${g.done?"gdone":""}"><div class="row"><div class="grow"><b>${esc(g.title)}</b><div class="muted">${attrIcon(g.attr)} ${attrName(g.attr)}${g.due?` · ${t("gl_due",{d:nice(g.due)})}`:""}</div></div>
    <button class="btn icon" data-a="goalForm" data-id="${g.id}" aria-label="${t("h_edit")}">${ico("vdots")}</button></div>
    ${m.length?`<div class="pb"><i style="width:${goalPct(g)}%"></i></div>`:""}
    ${m.map(x=>`<label class="opt ms"><input type="checkbox" data-a="goalMs" data-id="${g.id}" data-m="${x.id}" ${x.done?"checked":""} ${g.done?"disabled":""}><span>${esc(x.text)}</span></label>`).join("")}
    ${hd!==null?`<div class="muted">${t("gl_days",{n:hd})}</div>`:""}
    ${pass?`<p class="muted">${t("gl_passed")}</p>`:""}
    <div class="acts">${g.done?`<span class="chip">${ico("check")} ${t("gl_finished",{d:nice(g.done)})}</span>`:`<button class="btn gold sm" data-a="goalDone" data-id="${g.id}">${t("gl_finish")}</button>`}</div></div>`;
}
function vGoals(){
  const gs=state.goals, open=gs.filter(g=>!g.done), done=gs.filter(g=>g.done);
  let h=`<div class="acts" style="margin:0 0 12px"><button class="btn gold" data-a="goalForm">${ico("plus")} ${t("gl_add")}</button></div>`;
  if(!gs.length){
    h+=`<div class="card"><p class="muted">${t("gl_empty")}</p>${state.char&&state.char.quest?`<div class="acts"><button class="btn sm" data-a="goalFromQuest">${t("gl_fromQuest",{q:esc(state.char.quest)})}</button></div>`:""}</div>`;
  }
  h+=open.map(goalCard).join("");
  const bad=state.habits.filter(x=>x.type==="bad"&&!x.archived);
  if(bad.length) h+=`<div class="card"><h3>${t("gl_overcome")}</h3>${bad.map(x=>`<div class="muted">${attrIcon(x.attr)} ${esc(x.name)}</div>`).join("")}<p class="muted">${t("gl_overcomeNote")}</p></div>`;
  if(done.length) h+=`<h3 style="margin:14px 2px 8px">${t("gl_doneT")}</h3>`+done.map(goalCard).join("");
  return h;
}
/* inline brand calendar for a goal's date (future days), so the form's typed text is never lost */
function goalDatePicker(F,initial){
  let val=initial, m=(val||today()).slice(0,7); const box=$("gf_cal"), btn=$("gf_dbtn"), hid=F.elements.due, td=today(), maxD=addDays(td,730);
  const show=()=>{ btn.querySelector("span").textContent=val?dateOf(val).toLocaleDateString(locale(),{weekday:"long",day:"numeric",month:"long",year:"numeric"}):t("gl_noDue"); hid.value=val; };
  const draw=()=>{
    const [y,mo]=m.split("-").map(Number), ws=lang==="ar"?6:0, first=new Date(y,mo-1,1), dim=new Date(y,mo,0).getDate(), lead=(first.getDay()-ws+7)%7;
    let cells=""; for(let i=0;i<7;i++) cells+=`<div class="wd">${new Date(2024,0,7+((ws+i)%7)).toLocaleDateString(locale(),{weekday:"short"})}</div>`;
    for(let i=0;i<lead;i++) cells+=`<span></span>`;
    for(let d=1;d<=dim;d++){ const ds=`${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`;
      cells+=`<button type="button" class="cd ${ds===td?"today":""} ${ds===val?"sel":""}" data-d="${ds}" ${ds<td||ds>maxD?"disabled":""}>${d.toLocaleString(locale())}</button>`; }
    box.innerHTML=`<div class="calhead"><button type="button" class="btn icon" data-m="-1" aria-label="${t("cal_pm")}" ${m<=td.slice(0,7)?"disabled":""}>${arrL()}</button><b>${first.toLocaleDateString(locale(),{month:"long",year:"numeric"})}</b><button type="button" class="btn icon" data-m="1" aria-label="${t("cal_nm")}" ${m>=maxD.slice(0,7)?"disabled":""}>${arrR()}</button></div><div class="calgrid">${cells}</div><div class="acts" style="margin-top:8px"><button type="button" class="btn sm" data-clear="1">${t("gl_noDue")}</button></div>`;
    box.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{ const n=new Date(y,mo-1+Number(b.dataset.m),1); m=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}`; draw(); });
    box.querySelectorAll("[data-d]").forEach(b=>b.onclick=()=>{ val=b.dataset.d; show(); box.hidden=true; });
    box.querySelector("[data-clear]").onclick=()=>{ val=""; show(); box.hidden=true; };
  };
  btn.onclick=()=>{ box.hidden=!box.hidden; if(!box.hidden) draw(); };
  show();
}
function goalForm(id){
  const g=state.goals.find(x=>x.id===id)||{title:"",attr:"work",due:"",milestones:[],habitIds:[]};
  const habs=state.habits.filter(x=>!x.archived);
  openModal(`<h2>${id?t("gl_edit"):t("gl_new")}</h2><form id="gf">
    <label for="gf_t">${t("gl_title")}</label><input id="gf_t" name="title" required maxlength="80" value="${esc(g.title)}" placeholder="${t("gl_titlePh")}" autocomplete="off">
    <div class="fsec"><span class="fl">${t("hf_attr")}</span><div class="achips" role="radiogroup">${ATTRS.map(a=>optRadio("attr",a.id,g.attr===a.id,`${a.icon}<span>${attrName(a.id)}</span>`)).join("")}</div></div>
    <span class="fl">${t("gl_dueL")}</span><input type="hidden" name="due" value="${esc(g.due||"")}"><button type="button" class="datebtn" id="gf_dbtn">${ico("calendar")} <span></span></button><div id="gf_cal" class="cal" hidden></div>
    <label for="gf_m">${t("gl_ms")}</label><textarea id="gf_m" name="ms" rows="4" placeholder="${t("gl_msPh")}">${esc((g.milestones||[]).map(x=>x.text).join("\n"))}</textarea>
    ${habs.length?`<div class="fsec"><span class="fl">${t("gl_habits")}</span>${habs.map(x=>`<label class="opt ms"><input type="checkbox" name="hab" value="${x.id}" ${(g.habitIds||[]).includes(x.id)?"checked":""}><span>${esc(x.name)}</span></label>`).join("")}</div>`:""}
    <div class="acts"><button class="btn gold" type="submit">${t("hf_save")}</button><button class="btn" type="button" data-a="close">${t("m_cancel")}</button></div>
    ${id?`<div class="fdanger"><button class="btn soft sm" type="button" data-a="goalDel" data-id="${id}">${t("sf_del")}</button></div>`:""}</form>`);
  goalDatePicker($("gf"),g.due||"");
  if(!id) $("gf_t").focus();
  $("gf").onsubmit=ev=>{
    ev.preventDefault(); const f=new FormData(ev.target), old=new Map((g.milestones||[]).map(m=>[m.text,m]));
    const ms=String(f.get("ms")||"").split(/\n+/).map(x=>x.trim()).filter(Boolean).slice(0,8).map(x=>old.get(x)||{id:uid(),text:x,done:false});
    const o={title:String(f.get("title")).trim(),attr:f.get("attr")||"work",due:f.get("due")||"",milestones:ms,habitIds:f.getAll("hab")};
    if(id) Object.assign(state.goals.find(x=>x.id===id),o); else state.goals.push(Object.assign({id:uid(),done:null,ts:Date.now()},o));
    closeModal(); save(); render();
  };
}
function goalsCardHome(){
  const open=state.goals.filter(g=>!g.done).slice(0,3);
  if(!open.length) return state.goals.length?"":`<div class="card"><h3>${t("gl_homeT")}</h3><p class="muted">${t("gl_homeEmpty")}</p><div class="acts"><button class="btn sm" data-a="tab" data-v="goals">${t("gl_add")}</button></div></div>`;
  return `<div class="card"><div class="row"><h3 class="grow">${t("gl_homeT")}</h3><button class="btn sm" data-a="tab" data-v="goals">${t("tab_goals")}</button></div>`+open.map(g=>`<div class="item"><div class="row"><span>${attrIcon(g.attr)}</span><b class="grow">${esc(g.title)}</b><span class="muted">${goalPct(g)}%</span></div>${(g.milestones||[]).length?`<div class="pb"><i style="width:${goalPct(g)}%"></i></div>`:""}</div>`).join("")+`</div>`;
}

/* ====================== إحصائيات البطل (للمغامرة فقط) ======================
   One-way arrow: real life -> game. Each of the six areas feeds one stat. Gear may add at most 25% of the
   life part, so at least 80% of every stat comes from real life. Stats never change XP, coins or level. */
const STAT_OF_ATTR = { health:"hp", spirit:"def", work:"atk", learning:"crit", relationships:"spd", service:"sta" };
const STAT_BASE = { hp:50, def:10, atk:10, crit:5, spd:10, sta:10 }, STAT_K = { hp:4, def:1.2, atk:1.2, crit:1, spd:1.2, sta:1.2 };
const SLOT_STAT = { body:"hp", head:"def", off:"def", main:"atk", ring:"crit", legs:"spd", bracelet:"sta" }, GEAR_MULT = { hp:4, def:1.5, atk:1.5, crit:1, spd:1.5, sta:1.5 }, GEAR_CAP = 0.25;
const ALLY_PCT = 4;
/* Percent bonuses from chosen passives, current buffs and tamed shadows (adventure only). */
function abilityPct(){
  const o={}; Object.keys(STAT_BASE).forEach(k=>o[k]=0);
  if(!ABIL) return o;
  ["passive"].forEach(k=>state.abilities[k].forEach(id=>{ const x=abItem(k,id); if(x&&x.fx) o[x.fx.stat]+=x.fx.pct; }));
  abBuffs().forEach(x=>{ if(x.fx) o[x.fx.stat]+=x.fx.pct; });
  shActiveHabits().forEach(h=>{ if(shInfo(h).ally&&STAT_OF_ATTR[h.attr]) o[STAT_OF_ATTR[h.attr]]+=ALLY_PCT; });
  return o;
}
function heroStats(){
  const xp={}; ATTRS.forEach(a=>xp[a.id]=0); state.log.forEach(e=>{ if(e.attr in xp) xp[e.attr]+=(e.xp||0); });
  const out={}, raw={}, ap=abilityPct();
  Object.entries(STAT_OF_ATTR).forEach(([a,st])=>{ out[st]={attr:a,life:Math.round(STAT_BASE[st]+STAT_K[st]*Math.sqrt(xp[a])),gear:0,abil:0,deb:0}; raw[st]=0; });
  const debp={}; shActiveHabits().forEach(h=>{ const d=shDeb(h); if(d) debp[d.stat]=Math.min(15,(debp[d.stat]||0)+d.pct); });
  if(GEAR) Object.entries(state.gear.equipped||{}).forEach(([slot,list])=>(list||[]).forEach(u=>{
    const o=state.gear.owned.find(x=>x.uid===u); if(o&&GEAR.byId[o.item]&&SLOT_STAT[slot]) grAttrs(o).forEach(a=>raw[a.stat]+=a.val);
  }));
  Object.keys(out).forEach(st=>{
    const cap=Math.floor(out[st].life*GEAR_CAP);
    out[st].gear=Math.min(Math.round(raw[st]),cap);
    out[st].abil=Math.min(Math.round(out[st].life*ap[st]/100),cap-out[st].gear);
    out[st].deb=-Math.round(out[st].life*(debp[st]||0)/100);
    out[st].total=out[st].life+out[st].gear+out[st].abil+out[st].deb;
  });
  return out;
}
/* Concrete effect of an ability, computed from your current stats. */
function fxText(x){
  const f=x.fx; if(!f) return "";
  if(f.pct!==undefined) return t("fx_pct",{n:f.pct,s:t("hs_"+f.stat)});
  const v=Math.round(heroStats()[f.stat].total*f.mult);
  return t("fx_"+f.kind,{n:v})+" · "+t(f.targets==="all"?"fx_all":"fx_one")+" · "+t("fx_cd",{n:f.cd});
}
function vHeroStats(){
  if(!ABIL&&!ABIL_ERR&&!abLoading){ abLoading=true; loadAbil(); }
  if(!GEAR&&!GEAR_ERR&&!grLoading){ grLoading=true; loadGear(); }
  const st=heroStats();
  return `<div class="card"><h3>${t("hs_title")}</h3><p class="muted">${t("hs_note")}</p><div class="hstats">`+Object.entries(st).map(([k,v])=>`<div class="hs"><span class="ic">${attrIcon(v.attr)}</span><div class="grow"><b>${t("hs_"+k)}</b><small class="muted">${t("a_"+v.attr)}</small></div><b class="gold-t">${v.total}</b>${(v.gear+v.abil)?`<small class="muted">+${v.gear+v.abil}</small>`:""}${v.deb?`<small class="muted">${v.deb}</small>`:""}</div>`).join("")+`</div></div>`;
}
