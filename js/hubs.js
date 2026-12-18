"use strict";
/* Hub pages (owner, 2026-12-18): My habits, Character and Shop open on picture tiles, like the Journey. Each section then shows a
   header with its title at the start and the gold back button at the far end. */
const HUB_SVG = (bg,inner) => `<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="90" fill="${bg}"/>${inner}</svg>`;
const HUB_ART = {
  build:()=>HUB_SVG("#13170e",`<path d="M10 80h34V64h30V48h30V32h34" fill="none" stroke="#e8b04a" stroke-opacity=".5" stroke-width="2.5" stroke-linejoin="round"/><g fill="#52964a"><path d="M122 30c-8-2-12-9-10-17 8 1 12 8 10 17z"/><path d="M124 30c8-2 12-9 10-17-8 1-12 8-10 17z"/></g><path d="M123 30v-8" stroke="#3f7a3a" stroke-width="2"/><circle cx="26" cy="72" r="4" fill="#e8b04a"/><circle cx="58" cy="56" r="4" fill="#e8b04a" opacity=".8"/><circle cx="90" cy="40" r="4" fill="#e8b04a" opacity=".6"/>`),
  quit:()=>HUB_SVG("#10151a",`<circle cx="80" cy="46" r="36" fill="#7fa6d1" opacity=".08"/><path d="M80 12l32 12v22c0 20-14 32-32 38-18-6-32-18-32-38V24z" fill="#16202a" stroke="#7fa6d1" stroke-width="2.5"/><path d="M64 46l11 11 22-24" fill="none" stroke="#86b79a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`),
  goals:()=>HUB_SVG("#17130d",`<path d="M0 90V70l30-22 26 16 34-40 36 32 34-14v48z" fill="#1f1a12" stroke="#5b4a30" stroke-width="1.4"/><path d="M90 24V6" stroke="#e8b04a" stroke-width="2.5" stroke-linecap="round"/><path d="M90 6l18 6-18 6z" fill="#e8b04a"/><circle cx="90" cy="24" r="3.5" fill="#e8b04a"/><circle cx="90" cy="14" r="26" fill="#e8b04a" opacity=".08"/>`),
  khair:()=>HUB_SVG("#13171a",`<circle cx="80" cy="44" r="38" fill="#6cb8b0" opacity=".08"/><path d="M80 66C54 50 48 32 60 24c9-6 17 0 20 7 3-7 11-13 20-7 12 8 6 26-20 42z" fill="#1d2a2a" stroke="#6cb8b0" stroke-width="2.5" stroke-linejoin="round"/><g fill="#e8b04a"><circle cx="36" cy="22" r="2.5"/><circle cx="128" cy="30" r="2"/><circle cx="118" cy="68" r="2.5"/><circle cx="40" cy="64" r="2"/></g>`),
  me:()=>HUB_SVG("#15110a",`<circle cx="80" cy="48" r="38" fill="#e8b04a" opacity=".08"/><path d="M52 90V46a28 28 0 0 1 56 0v44z" fill="#1b150c" stroke="#8a7440" stroke-width="2"/><circle cx="80" cy="36" r="10" fill="#d9b48a"/><path d="M62 90l5-36h26l5 36z" fill="#456b8c"/><path d="M74 90V70M86 90V70" stroke="#2f4a63" stroke-width="2"/>`),
  hero:()=>HUB_SVG("#140f0a",`<circle cx="80" cy="46" r="36" fill="#e8b04a" opacity=".08"/><path d="M52 18l56 56M108 18L52 74" stroke="#e8b04a" stroke-width="5" stroke-linecap="round"/><path d="M46 80l12-12M114 80l-12-12" stroke="#8a7440" stroke-width="5" stroke-linecap="round"/><path d="M80 30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#e8b04a"/>`),
  treats:()=>HUB_SVG("#17130d",`<circle cx="80" cy="48" r="36" fill="#e8b04a" opacity=".08"/><rect x="46" y="40" width="68" height="40" rx="5" fill="#2a2010" stroke="#8a7440" stroke-width="2"/><rect x="40" y="30" width="80" height="16" rx="4" fill="#1d1a14" stroke="#8a7440" stroke-width="2"/><path d="M80 30v50" stroke="#e8b04a" stroke-width="6"/><path d="M80 30c-14-18-32-4-16 0zM80 30c14-18 32-4 16 0z" fill="none" stroke="#e8b04a" stroke-width="2.5"/><circle cx="24" cy="68" r="9" fill="none" stroke="#e8b04a" stroke-width="2.5"/><circle cx="136" cy="68" r="9" fill="none" stroke="#e8b04a" stroke-width="2.5"/>`),
  adv:()=>HUB_SVG("#140f0a",`<circle cx="80" cy="50" r="36" fill="#dba84a" opacity=".08"/><path d="M40 40a40 24 0 0 1 80 0v34H40z" fill="#2a2013" stroke="#8a7440" stroke-width="2.5"/><path d="M40 52h80" stroke="#8a7440" stroke-width="2.5"/><rect x="72" y="46" width="16" height="16" rx="3" fill="#e8b04a"/><circle cx="80" cy="54" r="2.5" fill="#2a2013"/><path d="M24 24l5 6M136 22l-5 6M80 8v8" stroke="#f6d38a" stroke-width="2.5" stroke-linecap="round"/>`),
  looks:()=>HUB_SVG("#150f14",`<circle cx="80" cy="48" r="36" fill="#d98f9b" opacity=".08"/><path d="M50 30l18-8h24l18 8-8 14-10-4v38H68V40l-10 4z" fill="#2a1f2a" stroke="#d98f9b" stroke-width="2.5" stroke-linejoin="round"/><path d="M62 14h36l-6 10H68z" fill="#e8b04a" opacity=".85"/>`)
};
const hubTile = (act,v,art,title,desc,stat) => `<button class="jt" data-a="${act}" data-v="${v}"><span class="jart">${art}</span><b>${title}</b><small>${desc}</small>${stat?`<span class="jstat">${stat}</span>`:""}</button>`;
/* slim card holding just the header (title + back) for pages whose content is several cards */
const hubHead = (act,backLabel,title,extra) => `<div class="card slimhead">${bhead(act,backLabel,title)}${extra||""}</div>`;

function vHomeHub(){
  const good=state.habits.filter(h=>h.type==="good"&&!h.archived), bad=state.habits.filter(h=>h.type==="bad"&&!h.archived);
  const nGood=good.filter(x=>todayEntries(x.id,"done").length>=x.target).length, nBad=bad.filter(x=>todayEntries(x.id,"resist").length>0).length;
  const open=state.goals.filter(g=>!g.done).length, kh=khairToday().length;
  let h=`<div class="jhome">
    ${hubTile("homeOpen","build",HUB_ART.build(),t("h_build"),t("hub_buildD"),good.length?t("hub_progress",{n:nGood,m:good.length}):t("hub_none"))}
    ${hubTile("homeOpen","quit",HUB_ART.quit(),t("h_quit"),t("hub_quitD"),bad.length?t("hub_resisted",{n:nBad,m:bad.length}):t("hub_none"))}
    ${hubTile("homeOpen","goals",HUB_ART.goals(),t("tab_goals"),t("hub_goalsD"),open?t("hub_goalsOpen",{n:open}):t("hub_goalsNone"))}
    ${hubTile("homeOpen","khair",HUB_ART.khair(),t("kh_title"),t("hub_khairD"),kh?t("kh_today",{n:kh}):t("hub_khairNone"))}</div>`;
  if(!state.habits.length) h+=`<div class="card"><p class="muted">${t("h_noHabits")}</p><div class="acts"><button class="btn gold" data-a="habitForm">${ico("plus")} ${t("h_add")}</button></div></div>`;
  return h;
}
/* date row shown inside every habits section */
function growthCard(){
  let h="";
  const w=weakestAttr();
  if(state.log.length>3&&w) h+=`<div class="card"><h3>${ico("spark")} ${t("h_growth")}</h3><p class="muted">${t("h_growthTxt",{a:`<b style="color:var(--gold2)">${w.icon} ${attrName(w.id)}</b>`,tip:t("tip_"+w.id)})}</p>
    <div class="acts"><button class="btn gold sm" data-a="addTip" data-id="${w.id}">${t("h_addTip")}</button></div></div>`;
  return h;
}
function addBtn(type){ return `<div class="card addrow"><button class="btn gold" data-a="habitForm" data-type="${type}">${ico("plus")} ${t("h_add")}</button></div>`; }
function secHead(v,title){
  return `<div class="card slimhead">${bhead("homeBack",t("tab_home"),title)}<div class="secdate">${dayTitle()}</div>${dayBar()}</div>`;
}
function vCharHub(){
  const li=levelInfo(xpTotal());
  return `<div class="jhome">${hubTile("charView","me",HUB_ART.me(),t("ch_me"),t("hub_meD"),t("c_level",{n:li.lvl}))}${hubTile("charView","hero",HUB_ART.hero(),t("ch_hero"),t("hub_heroD"))}</div>`;
}
function vShopHub(){
  return `<div class="jhome">
    ${hubTile("shopView","treats",HUB_ART.treats(),t("sh_treats"),t("hub_treatsD"),`${coins()} ${t("coinWord")}`)}
    ${hubTile("shopView","adv",HUB_ART.adv(),t("sh_adv"),t("hub_advD"),`${gold()} ${t("gr_gold")}`)}
    ${hubTile("shopView","looks",HUB_ART.looks(),t("lk_tab"),t("hub_looksD"),`${threads()} ${t("lk_threadWord")}`)}
    ${hubTile("shopView","world",TILE_ART.garden(),t("wd_tile"),t("hub_worldD"),`${seeds()} ${t("wd_seedWord")}`)}</div>`;
}
