"use strict";
/* Tabs, render(), Today, report, shop views (part of Saai; loaded in order by index.html, shared globals, no build step) */
const TAB_KEYS = ["home","adv","char","shop","more","report","log","settings","referral","friends","notifs"];
const NAV_ITEMS = [["home","sun"],["adv","compass"],["char","person"],["shop","bag"],["more","dots"]], MORE_KEYS = ["more","goals","report","log","settings","referral","friends"];
function vMore(){
  return `<div class="morelist">`+[["goals","work"],["friends","users"],["referral","gift"],["report","report"],["log","log"],["settings","settings"]].map(([k,ic])=>`<button data-a="tab" data-v="${k}">${ico(ic)}<span>${t("tab_"+k)}</span></button>`).join("")+`</div>`;
}
function render(){
  const app=$("app");
  if(!lang||!user) return;
  if(!state.char){ app.innerHTML = ""; openOnboarding(); return; }
  if(autoAssign()) save();
  if(!ui.tracked){ ui.tracked=1; track("app_open"); }
  const xp=xpTotal(), li=levelInfo(xp), p=Math.round(li.rem/li.need*100);
  let h = `<header class="top">
    <div class="lvl" style="--p:${p}%"><span>${li.lvl}</span></div>
    <div class="who"><div class="nm"><b>${esc(state.char.name)}</b><span class="rank r${rankTier(li.lvl)}">${lifeTitle(li.lvl)}</span></div><small>${li.rem}/${li.need} ${t("xp")}</small></div>
    ${(ui.tab==="home"||ui.tab==="adv"||ui.tab==="char"||ui.tab==="shop")?"":`<div class="coins">${ico("coin")} ${coins()}</div>`}${bellBtn()}</header>`;
  if(!persistOK) h+=`<div class="banner">${t("b_persist")}</div>`;
  const inMore = MORE_KEYS.includes(ui.tab);
  const nav = `<nav class="nav" aria-label="${t("appTitle")}"><div class="brand">${ico("lantern")}<span>${lang==="ar"?"سعي":"Saai"}</span></div>`+
    NAV_ITEMS.map(([k,ic])=>`<button data-a="tab" data-v="${k}" class="${(ui.tab===k||(k==="more"&&inMore))?"on":""}" ${(ui.tab===k)?'aria-current="page"':""}>${ico(ic)}<span>${t("tab_"+k)}</span></button>`).join("")+`</nav>`;
  const view = ({home:vHome,adv:vAdventure,goals:vGoals,more:vMore,report:vReport,shop:vShop,char:vChar,log:vLog,settings:vSettings,referral:vReferral,friends:vFriends,notifs:vNotifs}[ui.tab]||vHome)();
  h = `<div class="shell">${nav}<main class="main">${h}${ui.tab==="home"?"":`<h1 class="pagetitle">${t("tab_"+ui.tab)}</h1>`}${view}</main></div>`;
  app.innerHTML=h;
}
const attrChip = id => `<span class="chip ac a-${id}">${attrIcon(id)}<span>${attrName(id)}</span></span>`;
function diffBars(k){
  const n=Object.keys(DIFF).indexOf(k)+1;
  return `<svg class="dbars" viewBox="0 0 14 14" aria-hidden="true">${[0,1,2,3].map(i=>`<rect x="${i*4}" y="${13-(i+1)*3}" width="3" height="${(i+1)*3}" rx="1" fill="currentColor"${i<n?"":' opacity=".25"'}/>`).join("")}</svg>`;
}
function diffChip(diff,withXp){
  const k=DIFF[diff]?diff:"routine";
  return `<span class="chip ac d-${k}">${diffBars(k)}<span>${t("d_"+k)}${withXp?" · "+t("xpShort",{xp:DIFF[k].xp}):""}</span></span>`;
}
const attrName = id => ATTRS.some(a=>a.id===id) ? t("a_"+id) : "—";
const attrIcon = id => (ATTRS.find(a=>a.id===id)||{icon:""}).icon;

function weakestAttr(){
  const since = addDays(today(),-13);
  let best=null;
  ATTRS.forEach(a=>{
    const v=state.log.filter(e=>e.attr===a.id&&e.date>=since).reduce((s,e)=>s+(e.xp||0),0);
    if(!best||v<best.v) best={a,v};
  });
  return best&&best.a;
}
/* Where the day picker lives: "head" = arrows around the date title; "row" = a separate row under it. */
const DATE_UI="head";
const arrL=()=>lang==="ar"?"›":"‹", arrR=()=>lang==="ar"?"‹":"›";
function dayBar(){
  const d=viewDay(), late=d!==today();
  const row = DATE_UI==="row" ? `<div class="daybar"><button class="btn icon" data-a="dayPrev" aria-label="${t("dy_prev")}" ${d<=minDay()?"disabled":""}>${arrL()}</button>
    <button class="datebtn" data-a="dayOpen" aria-label="${t("dy_pick")}">${ico("calendar")} ${esc(nice(d))}</button>
    <button class="btn icon" data-a="dayNext" aria-label="${t("dy_next")}" ${late?"":"disabled"}>${arrR()}</button>
    ${late?`<button class="btn sm" data-a="dayToday">${t("dy_today")}</button>`:""}</div>`
    : (late?`<div class="daybar"><button class="btn sm" data-a="dayToday">${t("dy_today")}</button></div>`:"");
  return row+(late?`<p class="muted dyn">${t("dy_banner",{d:nice(d)})}</p>`:"");
}
function dayTitle(){
  const d=viewDay(), late=d!==today();
  if(DATE_UI==="row") return `<h1 class="pagetitle" style="margin:0">${nice(d)}</h1>`;
  return `<h1 class="pagetitle datehead"><button class="dnav" data-a="dayPrev" aria-label="${t("dy_prev")}" ${d<=minDay()?"disabled":""}>${arrL()}</button><button class="dtitle" data-a="dayOpen" aria-label="${t("dy_pick")}">${ico("calendar")} ${nice(d)}</button><button class="dnav" data-a="dayNext" aria-label="${t("dy_next")}" ${late?"":"disabled"}>${arrR()}</button></h1>`;
}
/* Brand-coloured calendar (replaces the browser's white date picker). Past days only. */
function calHTML(){
  const m=ui.calM||viewDay().slice(0,7), [y,mo]=m.split("-").map(Number), td=today();
  const ws=lang==="ar"?6:0, first=new Date(y,mo-1,1), dim=new Date(y,mo,0).getDate(), lead=(first.getDay()-ws+7)%7;
  const has=new Set(state.log.map(e=>e.date)), sel=viewDay(), atCur=m>=td.slice(0,7);
  let cells="";
  for(let i=0;i<7;i++) cells+=`<div class="wd">${new Date(2024,0,7+((ws+i)%7)).toLocaleDateString(locale(),{weekday:"short"})}</div>`;
  for(let i=0;i<lead;i++) cells+=`<span></span>`;
  for(let d=1;d<=dim;d++){
    const ds=`${y}-${String(mo).padStart(2,"0")}-${String(d).padStart(2,"0")}`, fut=ds>td||ds<minDay();
    cells+=`<button class="cd ${ds===td?"today":""} ${ds===sel?"sel":""} ${has.has(ds)?"has":""}" data-a="calPick" data-v="${ds}" ${fut?"disabled":""}>${d.toLocaleString(locale())}</button>`;
  }
  return `<div class="cal"><h3 style="margin:0 0 10px">${ico("compass")} ${t("dy_pick")}</h3>
    <div class="calhead"><button class="btn icon" data-a="calMonth" data-v="-1" aria-label="${t("cal_pm")}" ${m<=minDay().slice(0,7)?"disabled":""}>${arrL()}</button><b>${first.toLocaleDateString(locale(),{month:"long",year:"numeric"})}</b>
    <button class="btn icon" data-a="calMonth" data-v="1" aria-label="${t("cal_nm")}" ${atCur?"disabled":""}>${arrR()}</button></div>
    <div class="calgrid">${cells}</div>
    <p class="muted" style="text-align:center;margin:10px 0 0;font-size:.82rem">${t("cal_limit")}</p>
    <div class="acts" style="margin-top:12px"><button class="btn sm" data-a="calToday">${t("dy_today")}</button><button class="btn sm" data-a="close">${t("m_cancel")}</button></div></div>`;
}
function openCal(){ ui.calM=viewDay().slice(0,7); openModal(calHTML()); }
function vHome(){
  const good=state.habits.filter(h=>h.type==="good"&&!h.archived), bad=state.habits.filter(h=>h.type==="bad"&&!h.archived);
  const nDone=good.filter(x=>todayEntries(x.id,"done").length>=x.target).length+bad.filter(x=>todayEntries(x.id,"resist").length>0).length, nAll=good.length+bad.length;
  let h=`<div class="row homehead" style="margin:6px 2px 12px"><div class="grow">${dayTitle()}</div><button class="btn gold" data-a="habitForm">${ico("plus")} ${t("h_add")}</button></div>`;
  h+=dayBar();
  if(viewDay()===today()) h+=goalsCardHome();
  if(!state.habits.length) h+=`<div class="card"><p class="muted">${t("h_noHabits")}</p></div>`;
  if(good.length){
    h+=`<div class="card"><h3>${ico("plus")} ${t("h_build")}</h3>`;
    good.forEach(x=>{
      const n=todayEntries(x.id,"done").length, full=n>=x.target, st=streakOf(x), dd=DIFF[x.diff]||DIFF.routine;
      h+=`<div class="hab ${full?"done":""} ${ui.just===x.id?"ignite":""}">
        <button class="round" data-a="${full?"undoHab":"good"}" data-t="done" data-id="${x.id}" aria-label="${full?t("h_undoMark"):t("h_done")}" ${full?`aria-pressed="true"`:""}>${ico("check")}</button>
        <div class="grow"><div class="nm">${esc(x.name)}</div>
          ${attrChip(x.attr)}${diffChip(x.diff,true)}
          ${x.target>1?(n>0&&!full?`<button class="chip cnt" data-a="undoHab" data-t="done" data-id="${x.id}" aria-label="${t("h_undoMark")}">${n}/${x.target} ${ico("undo")}</button>`:`<span class="chip">${n}/${x.target}</span>`):""}${st>1?`<span class="chip fire">${ico("flame")} ${st}</span>`:""}</div>
        <button class="btn icon" data-a="habitForm" data-id="${x.id}" aria-label="${t("h_edit")}">${ico("vdots")}</button></div>`;
    });
    if(good.some(x=>todayEntries(x.id,"done").length>0)) h+=`<p class="muted" style="margin:6px 2px 0;font-size:.85rem">${t("h_undoHint")}</p>`;
    h+=`</div>`;
  }
  if(bad.length){
    h+=`<div class="card"><h3>${ico("shield")} ${t("h_quit")}</h3>`;
    bad.forEach(x=>{
      const r=todayEntries(x.id,"resist").length>0, sl=todayEntries(x.id,"slip").length>0, st=streakOf(x);
      h+=`<div class="hab bad ${r?"done":""} ${ui.just===x.id?"ignite":""}">
        <div class="grow"><div class="nm">${esc(x.name)}</div>
          ${attrChip(x.attr)}${diffChip(x.diff,true)}
          ${st>1?`<span class="chip fire">${ico("flame")} ${st}</span>`:""}${sl?`<span class="chip">${t("h_slipToday")}</span>`:""}</div>
        <button class="btn teal sm" data-a="${r?"undoHab":"resist"}" data-t="resist" data-id="${x.id}" ${r?`aria-pressed="true" aria-label="${t("h_undoMark")}"`:""}>${r?t("h_resisted"):t("h_resist")}</button>
        <button class="btn soft sm" data-a="${sl?"undoHab":"slip"}" data-t="slip" data-id="${x.id}">${sl?t("h_slipUndo"):t("h_slip")}</button>
        <button class="btn icon" data-a="habitForm" data-id="${x.id}" aria-label="${t("h_edit")}">${ico("vdots")}</button></div>`;
    });
    h+=`<p class="muted">${t("h_slipNote")}</p></div>`;
  }
  { const n=khairToday().length;
    h+=`<div class="card khair"><h3>${ico("service")} ${t("kh_title")}</h3><p class="muted" style="margin-top:0">${t("kh_note")}</p>
      <div class="kgrid" role="group" aria-label="${t("kh_sizeL")}">${Object.keys(DIFF).map(k=>`<button class="btn kbtn d-${k}" data-a="khair" data-s="${k}" ${n>=KHAIR_CAP?"disabled":""}>${diffBars(k)}<b>${t("kh_s_"+k)}</b><small>${DIFF[k].xp} ${t("xp")}</small></button>`).join("")}</div>
      ${n?`<div class="row kfoot"><span class="chip">${ico("check")} <span>${t("kh_today",{n})}</span></span><button class="btn soft sm" data-a="khairUndo">${t("kh_undo")}</button></div>`:""}</div>`; }
  const w=weakestAttr();
  if(state.log.length>3&&w) h+=`<div class="card"><h3>${ico("spark")} ${t("h_growth")}</h3><p class="muted">${t("h_growthTxt",{a:`<b style="color:var(--gold2)">${w.icon} ${attrName(w.id)}</b>`,tip:t("tip_"+w.id)})}</p>
    <div class="acts"><button class="btn gold sm" data-a="addTip" data-id="${w.id}">${t("h_addTip")}</button></div></div>`;
  ui.just=null; return h;
}
function vReport(){
  const d0=today();
  const ents=state.log.filter(e=>e.date===d0), xpd=ents.reduce((a,e)=>a+(e.xp||0),0), cd=ents.reduce((a,e)=>a+Math.max(e.coins||0,0),0);
  let h=`<div class="card"><h3>${ico("report")} ${t("rp_title",{d:nice(d0)})}</h3><p>${t("rp_gained",{xp:`<b class="plus">${xpd} ${t("xp")}</b>`,c:`<b class="plus">${cd} ${ico("coin")}</b>`})}</p></div>`;
  h+=`<div class="card"><h3>${ico("chart")} ${t("rp_status")}</h3>`;
  if(!state.habits.length) h+=`<p class="muted">${t("rp_none")}</p>`;
  state.habits.filter(x=>!x.archived).forEach(x=>{
    let st, cl="off";
    if(x.type==="good"){ const n=todayEntries(x.id,"done").length; if(n>=x.target){ st=t("rp_full"); cl="lit"; } else if(n>0){ st=t("rp_part",{n,m:x.target}); cl="part"; } else st=t("rp_unlogged"); }
    else if(todayEntries(x.id,"resist").length){ st=t("rp_won"); cl="lit"; }
    else if(todayEntries(x.id,"slip").length){ st=t("rp_slipS"); cl="rest"; }
    else st=t("rp_unlogged");
    h+=`<div class="ent"><span class="grow">${esc(x.name)}</span><span class="stat"><i class="dot ${cl}"></i>${st}</span></div>`;
  });
  h+=`<p class="muted">${t("rp_honest")}</p></div>`;
  const days=[...Array(7)].map((_,i)=>addDays(d0,i-6)), vals=days.map(d=>state.log.filter(e=>e.date===d).reduce((a,e)=>a+(e.xp||0),0)), mx=Math.max(1,...vals);
  h+=`<div class="card"><h3>${ico("chart")} ${t("rp_week")}</h3><div class="dbars">${days.map((d,i)=>
     `<div><small>${vals[i]}</small><i style="height:${Math.round(vals[i]/mx*80)}%"></i><small>${dateOf(d).toLocaleDateString(locale(),{weekday:"short"})}</small></div>`).join("")}</div></div>`;
  const w=weakestAttr();
  h+=`<div class="card"><h3>${ico("spirit")} ${t("rp_refl")}</h3><textarea id="refl" placeholder="${t("rp_reflPh")}">${esc(state.reflections[d0]||"")}</textarea>
    <div class="acts"><button class="btn gold sm" data-a="saveRefl">${t("rp_save")}</button></div>
    ${w?`<p class="muted" style="margin-top:8px">${t("rp_next",{tip:`${w.icon} ${t("tip_"+w.id)}`})}</p>`:""}</div>`;
  return h;
}
function vShop(){
  const view=["adv","world","looks"].includes(ui.shopView)?ui.shopView:"treats";
  const tabs=viewTabs("shopView",view,[["treats",t("sh_treats")],["adv",t("sh_adv")],["looks",t("lk_tab")],["world",t("wd_tile")]]);
  return tabs+(view==="adv"?vBoxes():view==="world"?vWorldShop():view==="looks"?vLooksShop():vTreats());
}
function vTreats(){
  const c=coins();
  let h=`<div class="card"><div class="row"><h3 class="grow">${ico("bag")} ${t("sh_title")}</h3><span class="coins" aria-label="${t("coinWord")}">${ico("coin")} <b>${c}</b></span><button class="btn gold sm" data-a="shopForm">${t("sh_add")}</button></div>
    <p class="muted">${t("sh_balance")}</p><div class="grid" style="margin-top:10px">`;
  state.shop.forEach(it=>{
    const p=Math.min(100,Math.round(c/it.price*100));
    h+=`<div class="item"><div class="row"><span class="ic">${esc(it.icon||"🎁")}</span><b class="grow">${esc(shopName(it))}</b><button class="btn icon" data-a="shopForm" data-id="${it.id}" aria-label="${t("h_edit")}">${ico("vdots")}</button></div>
      <div class="pb"><i style="width:${p}%"></i></div><div class="row"><span class="muted grow">${c}/${it.price} ${ico("coin")}</span>
      <button class="btn gold sm" data-a="buy" data-id="${it.id}" ${c<it.price?"disabled":""}>${t("sh_buy")}</button></div></div>`;
  });
  h+=`</div></div><div class="card"><h3>${ico("bag")} ${t("sh_inv")}</h3>`;
  if(!state.inventory.length) h+=`<p class="muted">${t("sh_empty")}</p>`;
  state.inventory.slice().reverse().forEach(it=>{
    h+=`<div class="ent ${it.used?"locked":""}"><span>${esc(it.icon||"🎁")}</span><span class="grow">${esc(it.name)} <span class="muted">· ${t("sh_boughtOn",{d:nice(it.bought)})}</span></span>
      ${it.used?`<span class="muted">${t("sh_usedS")}</span>`:`<button class="btn teal sm" data-a="use" data-id="${it.id}">${t("sh_use")}</button>`}</div>`;
  });
  return h+`</div>`;
}
function seg(k,cur,opts){ return `<div class="seg">${opts.map(([v,label])=>`<button data-a="setc" data-k="${k}" data-v="${v}" class="${cur===v?"on":""}">${label}</button>`).join("")}</div>`; }
