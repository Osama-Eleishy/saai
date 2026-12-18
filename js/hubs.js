"use strict";
/* Hub pages (owner, 2026-12-18): My habits, Character and Shop open on picture tiles, like the Journey. Each section then shows a
   header with its title at the start and the gold back button at the far end. */
const HUB_SVG = (bg,inner) => `<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="90" fill="${bg}"/>${inner}</svg>`;
const HUB_ART = {
  build:()=>HUB_SVG("#13170e",`<circle class="pu" cx="122" cy="26" r="26" fill="#52964a" opacity=".12"/><path d="M10 80h34V64h30V48h30V32h34V90H10z" fill="#1b2214"/><path d="M10 80h34V64h30V48h30V32h34" fill="none" stroke="#e8b04a" stroke-opacity=".55" stroke-width="2.5" stroke-linejoin="round"/><g class="sw"><path d="M123 31v-9" stroke="#3f7a3a" stroke-width="2.2" stroke-linecap="round"/><path d="M123 24c-9-1-13-8-11-16 9 1 13 8 11 16z" fill="#5fae54"/><path d="M123 24c9-1 13-8 11-16-9 1-13 8-11 16z" fill="#4a9444"/></g><circle class="climb" cx="26" cy="73" r="4.5" fill="#f6d38a"/><circle class="tw" cx="40" cy="24" r="2" fill="#e8b04a"/><circle class="tw d2" cx="70" cy="16" r="2.5" fill="#e8b04a"/><circle class="tw d3" cx="96" cy="12" r="2" fill="#e8b04a"/>`),
  quit:()=>HUB_SVG("#10151a",`<circle class="pu" cx="80" cy="46" r="38" fill="#7fa6d1" opacity=".12"/><path d="M80 12l32 12v22c0 20-14 32-32 38-18-6-32-18-32-38V24z" fill="#16202a" stroke="#7fa6d1" stroke-width="2.5"/><path class="shine" d="M70 12l12 0-14 72h-12z" fill="#bcd6f0" opacity=".16"/><path class="dr" d="M64 46l11 11 22-24" fill="none" stroke="#86b79a" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round" pathLength="100"/><circle class="ri" cx="26" cy="70" r="3" fill="#7fa6d1" opacity=".6"/><circle class="ri d2" cx="136" cy="64" r="2.5" fill="#7fa6d1" opacity=".6"/><circle class="ri d3" cx="146" cy="40" r="2" fill="#7fa6d1" opacity=".6"/>`),
  goals:()=>HUB_SVG("#17130d",`<circle class="pu" cx="90" cy="14" r="26" fill="#e8b04a" opacity=".1"/><path d="M0 90V70l30-22 26 16 34-40 36 32 34-14v48z" fill="#1f1a12" stroke="#5b4a30" stroke-width="1.4"/><path class="dr" d="M14 80Q40 70 56 62T90 26" fill="none" stroke="#e8b04a" stroke-opacity=".6" stroke-width="1.8" stroke-dasharray="3 4"/><path d="M90 26V6" stroke="#e8b04a" stroke-width="2.5" stroke-linecap="round"/><path class="wv" d="M90 6l20 6-20 6z" fill="#e8b04a"/><circle cx="90" cy="26" r="3.5" fill="#e8b04a"/><circle class="tw" cx="30" cy="20" r="2" fill="#f6d38a"/><circle class="tw d2" cx="140" cy="18" r="2.5" fill="#f6d38a"/><circle class="tw d3" cx="124" cy="40" r="2" fill="#f6d38a"/>`),
  khair:()=>HUB_SVG("#13171a",`<circle class="pu" cx="80" cy="44" r="38" fill="#6cb8b0" opacity=".12"/><path class="bt" d="M80 68C52 52 46 32 59 23c9-6 18 0 21 8 3-8 12-14 21-8 13 9 7 29-21 45z" fill="#1d2a2a" stroke="#6cb8b0" stroke-width="2.5" stroke-linejoin="round"/><path class="bt" d="M62 32c2-4 7-5 10-2" fill="none" stroke="#bfe7e2" stroke-width="2" stroke-linecap="round" opacity=".6"/><path class="ri" d="M36 70c-3-3-1-6 2-5 3-1 5 2 2 5l-2 2z" fill="#e8b04a"/><path class="ri d2" d="M128 74c-3-3-1-6 2-5 3-1 5 2 2 5l-2 2z" fill="#e8b04a"/><circle class="tw" cx="38" cy="22" r="2.5" fill="#e8b04a"/><circle class="tw d2" cx="128" cy="26" r="2" fill="#e8b04a"/><circle class="tw d3" cx="118" cy="62" r="2.5" fill="#e8b04a"/>`),
  me:()=>HUB_SVG("#15110a",`<circle class="pu" cx="80" cy="48" r="38" fill="#e8b04a" opacity=".1"/><path d="M52 90V46a28 28 0 0 1 56 0v44z" fill="#1b150c" stroke="#8a7440" stroke-width="2"/><g class="b"><circle cx="80" cy="36" r="10" fill="#d9b48a"/><path d="M62 90l5-36h26l5 36z" fill="#456b8c"/><path d="M74 90V70M86 90V70" stroke="#2f4a63" stroke-width="2"/></g><path class="tw" d="M30 24l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f6d38a"/><path class="tw d2" d="M130 30l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f6d38a"/><circle class="tw d3" cx="124" cy="70" r="2.5" fill="#e8b04a"/>`),
  hero:()=>HUB_SVG("#140f0a",`<circle class="pu" cx="80" cy="46" r="36" fill="#e8b04a" opacity=".12"/><g class="cl1"><path d="M52 18l56 56" stroke="#e8b04a" stroke-width="5" stroke-linecap="round"/><path d="M46 80l12-12" stroke="#8a7440" stroke-width="5" stroke-linecap="round"/></g><g class="cl2"><path d="M108 18L52 74" stroke="#f6d38a" stroke-width="5" stroke-linecap="round"/><path d="M114 80l-12-12" stroke="#8a7440" stroke-width="5" stroke-linecap="round"/></g><path class="sp" d="M80 30l4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1z" fill="#e8b04a"/><circle class="tw" cx="28" cy="26" r="2.5" fill="#f6d38a"/><circle class="tw d2" cx="136" cy="68" r="2.5" fill="#f6d38a"/>`),
  treats:()=>HUB_SVG("#17130d",`<circle class="pu" cx="80" cy="48" r="36" fill="#e8b04a" opacity=".1"/><rect x="46" y="42" width="68" height="40" rx="5" fill="#2a2010" stroke="#8a7440" stroke-width="2"/><path d="M80 42v40" stroke="#e8b04a" stroke-width="6"/><g class="lid"><rect x="40" y="30" width="80" height="16" rx="4" fill="#1d1a14" stroke="#8a7440" stroke-width="2"/><path d="M80 30v16" stroke="#e8b04a" stroke-width="6"/><path class="sw" d="M80 30c-14-18-32-4-16 0zM80 30c14-18 32-4 16 0z" fill="none" stroke="#e8b04a" stroke-width="2.5"/></g><g class="flip"><circle cx="24" cy="66" r="9" fill="none" stroke="#e8b04a" stroke-width="2.5"/><path d="M24 60v12" stroke="#e8b04a" stroke-width="2"/></g><g class="flip d2"><circle cx="136" cy="62" r="9" fill="none" stroke="#e8b04a" stroke-width="2.5"/><path d="M136 56v12" stroke="#e8b04a" stroke-width="2"/></g><circle class="tw" cx="60" cy="14" r="2" fill="#f6d38a"/><circle class="tw d2" cx="104" cy="12" r="2.5" fill="#f6d38a"/>`),
  adv:()=>HUB_SVG("#140f0a",`<path class="pu" d="M80 56L30 90h100z" fill="#f6d38a" opacity=".12"/><circle class="pu" cx="80" cy="52" r="36" fill="#dba84a" opacity=".1"/><path d="M40 52v22h80V52z" fill="#2a2013" stroke="#8a7440" stroke-width="2.5"/><g class="lid2"><path d="M40 52a40 24 0 0 1 80 0z" fill="#2a2013" stroke="#8a7440" stroke-width="2.5"/></g><rect x="72" y="50" width="16" height="16" rx="3" fill="#e8b04a"/><circle cx="80" cy="58" r="2.5" fill="#2a2013"/><path class="ri" d="M80 40l2 5 5 2-5 2-2 5-2-5-5-2 5-2z" fill="#f6d38a"/><path class="ri d2" d="M52 42l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#f6d38a"/><path class="ri d3" d="M110 44l1.5 4 4 1.5-4 1.5-1.5 4-1.5-4-4-1.5 4-1.5z" fill="#f6d38a"/>`),
  looks:()=>HUB_SVG("#150f14",`<circle class="pu" cx="80" cy="48" r="36" fill="#d98f9b" opacity=".1"/><path d="M20 14h120" stroke="#8a7440" stroke-width="2.5" stroke-linecap="round"/><g class="sg"><path d="M80 14v6" stroke="#e8b04a" stroke-width="2.5"/><path d="M50 36l18-8h24l18 8-8 14-10-4v38H68V46l-10 4z" fill="#2a1f2a" stroke="#d98f9b" stroke-width="2.5" stroke-linejoin="round"/></g><g class="b"><path d="M120 66h22l-3 10h-16z" fill="#e8b04a" opacity=".85"/></g><circle class="tw" cx="26" cy="50" r="2.5" fill="#f6d38a"/><circle class="tw d2" cx="136" cy="40" r="2" fill="#f6d38a"/>`)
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
