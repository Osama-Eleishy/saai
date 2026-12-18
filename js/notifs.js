"use strict";
/* Notifications: a small in-app centre with a gold bell in the header. The list is derived from the state (nothing is stored but
   which ones were read), so it can never drift or pile up. Texts are generic on purpose (no habit, goal or practice names):
   a notification must be safe to see over someone's shoulder. Reminders show when the app is opened; real push is a later step. */
const NOTIF_HOUR = 18;
function notifList(){
  const out=[]; if(!state.char||!state.notif||!state.notif.on) return out;
  const td=today(), acted=state.log.some(e=>e.date===td&&(e.type==="done"||e.type==="resist"));
  out.push({id:"welcome",ico:"lantern",key:"nt_welcome",go:{tab:"home"}});
  if(!acted&&new Date().getHours()>=NOTIF_HOUR) out.push({id:"nudge:"+td,ico:"sun",key:"nt_nudge",go:{tab:"home"}});
  const steps=advTotal(advAvail()); if(steps>0) out.push({id:"steps:"+td,ico:"compass",key:"nt_steps",p:{n:steps},go:{tab:"adv"}});
  if(soc.loaded) REF_GIFTS.forEach(g=>{ if(soc.count>=g.n&&!advHas("gift","ref"+g.n)) out.push({id:"gift:"+g.n,ico:"gift",key:"nt_gift",p:{n:g.n},go:{tab:"referral"}}); });
  (state.goals||[]).forEach(g=>{ if(!g.done&&g.due){ const d=daysBetween(td,g.due); if(d>=0&&d<=3) out.push({id:"goal:"+g.id+":"+g.due,ico:"compass",key:"nt_goal",p:{n:d},go:{tab:"goals"}}); } });
  return out;
}
const notifUnread = () => notifList().filter(n=>!state.notif.read[n.id]);
function notifRead(ids){
  const r=state.notif.read, now=Date.now(); ids.forEach(i=>{ r[i]=now; });
  Object.keys(r).forEach(k=>{ if(now-r[k]>60*864e5) delete r[k]; });   // forget old reads after 60 days
  save();
}
/* the gold bell in the header: a count when something is new */
function bellBtn(){
  if(!state.notif.on) return "";
  if(user&&!soc.loaded&&!soc.loading&&!soc.err) socLoad();   // invite gifts need the server count
  const n=notifUnread().length; ui.bellN=n;
  return `<button class="bell ${n?"has":""}" data-a="tab" data-v="notifs" aria-label="${t("tab_notifs")}${n?" ("+n+")":""}">${ico("bell")}${n?`<b>${n>9?"9+":n}</b>`:""}</button>`;
}
function vNotifs(){
  if(!state.notif.on) return `<div class="card"><p class="muted">${t("nt_off")}</p><div class="acts"><button class="btn gold" data-a="tab" data-v="settings">${t("tab_settings")}</button></div></div>`;
  const L=notifList(), unread=L.filter(n=>!state.notif.read[n.id]);
  return `<div class="card"><div class="row"><h3 class="grow" style="margin:0">${ico("bell")} ${t("nt_title")}</h3>${unread.length?`<button class="btn sm" data-a="notifAll">${t("nt_readAll")}</button>`:""}</div>
    ${L.length?`<div class="nlist">${L.map(n=>`<button class="nrow ${state.notif.read[n.id]?"":"new"}" data-a="notifGo" data-id="${esc(n.id)}"><span class="ni">${ico(n.ico)}</span><span class="nt">${t(n.key,n.p||{})}</span></button>`).join("")}</div>`:`<p class="muted">${t("nt_none")}</p>`}</div>`;
}
function notifGo(id){
  const n=notifList().find(x=>x.id===id); if(!n) return; notifRead([id]);
  if(n.go&&n.go.tab) openTab(n.go.tab); else render();
}
function openTab(v){
  if(v==="notifs") track("notif_open");
  if(v==="gear"){ ui.tab="char"; ui.charView="hero"; render(); return; }
  if(v==="goals"){ ui.tab="home"; ui.homeView="goals"; ui.day=null; render(); window.scrollTo(0,0); return; }
  ui.grReveal=null; ui.day=null; ui.fight=null; ui.tab=v;
  if(v==="home") ui.homeView=null; if(v==="char") ui.charView=null; if(v==="shop") ui.shopView=null;
  if(ui.tab==="referral"||ui.tab==="friends"||(ui.tab==="adv"&&(ui.advView==="arena"||ui.advView==="raid"))) socLoad(true);
  if(ui.tab==="adv"&&ADV) ui.playNode=state.adventure.pos||ADV.start;
  render(); window.scrollTo(0,0);
}
