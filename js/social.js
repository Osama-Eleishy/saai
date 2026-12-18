"use strict";
/* Friends and invites (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== الأصدقاء والدعوات ======================
   كل حاجة بتعدّي على دوال في السيرفر (RPC) مربوطة بحساب اللاعب. الصاحب بيشوف الاسم وبطاقة المغامر بس
   (العتاد والقدرات وعدد الظلال)، عمره ما بيشوف عادات أو يوميات. الهدايا للمغامرة بس (ذهب ومعدات)
   ومش بتغيّر المستوى ولا الخبرة. */
const REF_GIFTS = [{n:5,gold:20},{n:10,gold:30,tier:"uncommon"},{n:20,gold:50,tier:"rare"},{n:50,gold:80,tier:"epic"},{n:100,gold:100,tier:"legendary"}];
const FRIENDS_MAX = 200;
let soc = {code:null,share:true,count:0,invitedBy:null,claimed:false,friends:[],loaded:false,loading:false,err:false};
const socView = () => ui.tab==="referral"||ui.tab==="friends"||(ui.tab==="adv"&&(ui.advView==="arena"||ui.advView==="raid"));
const codeFmt = c => c ? c.slice(0,4)+"-"+c.slice(4) : "";
async function rpc(name,args){ const {data,error}=await sb.rpc(name,args||{}); if(error) throw error; return data; }
async function socLoad(force){
  if(!user||!sb||soc.loading||(soc.loaded&&!force)) return;
  soc.loading=true; soc.err=false; if(socView()) render();
  try{
    await profilePush();
    const [me,st,fl]=await Promise.all([rpc("my_profile"),rpc("referral_stats"),rpc("friend_list")]);
    soc.code=me.code; soc.share=me.share!==false; soc.count=+st.count||0; soc.invitedBy=st.invitedBy||null; soc.claimed=!!st.claimed; soc.friends=Array.isArray(fl)?fl:[]; soc.loaded=true;
  }catch(e){ soc.err=true; }
  soc.loading=false; if(socView()||(state.notif&&state.notif.on&&notifUnread().length!==ui.bellN)) render();
}
/* بطاقة المغامر: ids بس، والترجمة والرسم بيحصلوا عند اللي بيشوفها */
/* only ids of what is worn (and valid for the current gender); nothing about what is owned or its price */
function lookCard(){ const o={}; LOOK_SLOTS.forEach(sl=>{ const it=lookWorn(sl); if(it) o[sl]=it.id; }); return o; }
function myCard(){
  if(!state.char) return null;
  const g=state.gear||{owned:[],equipped:{}}, eq={};
  Object.keys(g.equipped||{}).forEach(sl=>{ const ids=(g.equipped[sl]||[]).map(u=>(g.owned.find(o=>o.uid===u)||{}).item).filter(Boolean); if(ids.length) eq[sl]=ids; });
  const ab=state.abilities||{}, abl={}; AB_KINDS.forEach(k=>{ abl[k]=(ab[k]||[]).slice(); });
  const ax={}; ATTRS.forEach(a=>ax[a.id]=0); state.log.forEach(e=>{ if(e.attr in ax) ax[e.attr]+=(e.xp||0); });
  return {v:1,xp:xpTotal(),ax,char:{gender:state.char.gender,skin:state.char.skin||0,robe:state.char.robe||0},eq,ab:abl,sh:shActiveHabits().length,wd:worldForCard(),hs:worldHouseStage(),wr:worldRoomsForCard().slice(0,120),lk:lookCard()};
}
let lastCardJson=null, cardTimer=null;
async function profilePush(force){
  clearTimeout(cardTimer); cardTimer=null;
  if(!user||!sb||!state.char) return;
  const card=myCard(), key=JSON.stringify([state.char.name,card,soc.share]);
  if(!force&&key===lastCardJson) return;
  try{ await rpc("profile_sync",{p_name:state.char.name,p_card:card,p_share:soc.share}); lastCardJson=key; }catch(e){}
}
/* a stand-in state built from a friend's card (ids only), so avatarSVG / heroStats can read it; never saved, never touches the real state */
function cardState(card){
  const owned=[], equipped={}, ax=card.ax||{}, log=[];
  Object.keys(card.eq||{}).forEach(sl=>{ equipped[sl]=card.eq[sl].map(id=>{ owned.push({uid:"f:"+id,item:id,lvl:1,ts:0}); return "f:"+id; }); });
  const known=ATTRS.filter(a=>ax[a.id]>0);
  (known.length?known.map(a=>[a.id,ax[a.id]]):[["work",+card.xp||0]]).forEach(([attr,xp])=>log.push({id:"f"+attr,ts:1,date:"2000-01-01",type:"done",habitId:"f",attr,label:"f",xp,coins:0}));
  const ab=card.ab||{};
  const worn={}; Object.keys(card.lk||{}).forEach(sl=>{ if(typeof card.lk[sl]==="string") worn[sl]={id:card.lk[sl],ts:1}; });
  return {looks:{owned:[],worn},world:{cells:{},bought:[]},char:Object.assign({},card.char),log,gear:{owned,equipped,buys:[]},adventure:{pos:null,items:[],spent:[],visited:[]},habits:[],shadows:[],titles:[],goals:[],abilities:{passive:(ab.passive||[]).slice(),active:(ab.active||[]).slice(),ultimate:(ab.ultimate||[]).slice(),handled:{}}};
}
function withCard(card,fn){ const keep=state; try{ state=cardState(card); return fn(); } finally{ state=keep; } }
function friendMeAvatar(card){ try{ return withCard(card,()=>avatarSVG("me")); }catch(e){ return ""; } }
function friendAvatar(card){ try{ return withCard(card,()=>avatarSVG("hero")); }catch(e){ return ""; } }
function friendCardModal(f){
  const c=f.card; if(!c) return;
  const lvl=levelInfo(+c.xp||0).lvl;
  const gearList=Object.keys(c.eq||{}).flatMap(sl=>c.eq[sl]).map(id=>GEAR&&GEAR.byId[id]).filter(Boolean);
  const abl=AB_KINDS.flatMap(k=>((c.ab||{})[k]||[]).map(id=>ABIL&&abItem(k,id)).filter(Boolean).map(x=>({k,x})));
  openModal(`<div class="tm fcard"><div class="fav">${friendAvatar(c)}</div><h2>${esc(f.name||"")}</h2>
    <div class="rw"><span class="chip">${t("fr_lvl",{n:lvl})}</span><span class="chip">${ico("shadow")}<span>${t("fr_cardSh",{n:+c.sh||0})}</span></span></div>
    <h3>${ico("shield")} ${t("fr_cardGear")}</h3>${gearList.length?`<div class="rw">${gearList.map(it=>`<span class="chip" style="border-color:${TIER_COL[it.tier]||"var(--line)"}">${esc(grName(it))}</span>`).join("")}</div>`:`<p class="muted">${t("fr_noGear")}</p>`}
    <h3>${ico("bolt")} ${t("fr_cardAb")}</h3>${abl.length?`<div class="rw">${abl.map(({k,x})=>`<span class="chip ac a-${x.attr}">${attrIcon(x.attr)}<span>${esc(advTxt(x.name))}</span></span>`).join("")}</div>`:`<p class="muted">${t("fr_noAb")}</p>`}</div>
    <div class="acts"><button class="btn gold" data-a="frWorld" data-id="${esc(f.friend_id)}">${t("wd_visit")}</button><button class="btn" data-a="frRemove" data-id="${esc(f.friend_id)}">${t("fr_remove")}</button><button class="btn gold" data-a="close">${t("ab_cancel")}</button></div>`);
}
function friendWorldModal(f,room){
  const c=f.card; if(!c) return;
  if(room){
    const rooms=(ROOMS_BY_STAGE[c.hs]||ROOMS_BY_STAGE.tent), idx=ROOM_KEYS.indexOf(room);
    const rl=(Array.isArray(c.wr)?c.wr:[]).filter(a=>Array.isArray(a)&&a.length===4&&a[0]===idx).map(a=>[a[1],a[2],a[3]]);
    openModal(`<div class="tm fcard"><h2>${t("wd_visitRoomT",{n:esc(f.name||""),r:t("wd_room_"+ROOM_NAME[room])})}</h2>${roomNav(room,rooms,rl,friendMeAvatar(c),false,"frRoomGo","frRoomExit")}${rl.length?"":`<p class="muted">${t("wd_visitRoomEmpty")}</p>`}<p class="muted">${t("wd_visitNote")}</p></div>
    <div class="acts"><button class="btn gold" data-a="close">${t("ab_cancel")}</button></div>`);
    ui.visit={id:f.friend_id,room}; return;
  }
  ui.visit={id:f.friend_id,room:null};
  const list=Array.isArray(c.wd)?c.wd.filter(a=>Array.isArray(a)&&a.length===4):[];
  openModal(`<div class="tm fcard"><h2>${t("wd_visitT",{n:esc(f.name||"")})}</h2>${worldBox(list,c.hs,friendMeAvatar(c),false,"frRoomGo")}${list.length?"":`<p class="muted">${t("wd_visitEmpty")}</p>`}<p class="muted">${t("wd_visitNote")}</p></div>
    <div class="acts"><button class="btn gold" data-a="close">${t("ab_cancel")}</button></div>`);
}
const socWait = () => soc.err?`<div class="card"><p class="muted">${t("soc_err")}</p><div class="acts"><button class="btn gold" data-a="socRetry">${t("au_retry")}</button></div></div>`:`<div class="card"><p class="muted">${t("au_loading")}</p></div>`;
function codeBox(){
  return `<div class="codebox"><span class="code" dir="ltr">${codeFmt(soc.code)}</span><button class="btn sm" data-a="codeCopy">${ico("log")} ${t("rf_copy")}</button></div>`;
}
function giftText(g){ return `${t("rf_goldN",{n:g.gold})}${g.tier?" + "+t("rf_gearTier",{x:t("gr_t_"+g.tier)}):""}`; }
function vReferral(){
  if(!soc.loaded) { socLoad(); return socWait(); }
  const tab=ui.refTab||"mine", c=soc.count, top=REF_GIFTS[REF_GIFTS.length-1].n, pct=Math.min(100,Math.round(c/top*100));
  let h=`<div class="seg rgseg" role="tablist">${[["mine",t("rf_tabMine")],["enter",t("rf_tabEnter")]].map(([k,l])=>`<button data-a="refTab" data-v="${k}" class="${tab===k?"on":""}" role="tab">${l}</button>`).join("")}</div>`;
  if(tab==="mine"){
    h+=`<div class="card"><h3>${ico("key")} ${t("rf_codeT")}</h3><p class="muted" style="margin-top:0">${t("rf_codeNote")}</p>${codeBox()}<div class="acts"><button class="btn gold" data-a="codeShare">${ico("gift")} ${t("rf_share")}</button></div></div>
    <div class="card"><h3>${ico("gift")} ${t("rf_giftsT")}</h3><p class="muted" style="margin-top:0">${t("rf_giftsNote")}</p>
      <div class="rfbar" role="progressbar" aria-valuenow="${c}" aria-valuemax="${top}"><i style="width:${pct}%"></i></div><p><b>${t("rf_count",{n:c})}</b></p>
      <div class="rfgifts">${REF_GIFTS.map(g=>{ const got=advHas("gift","ref"+g.n), can=c>=g.n&&!got;
        return `<div class="rfg ${got?"got":can?"can":""}"><span class="rfn">${t("rf_friendsN",{n:g.n})}</span><span class="rft">${giftText(g)}</span>${got?`<span class="chip qdone">${ico("check")}<span>${t("rf_got")}</span></span>`:can?`<button class="btn gold sm" data-a="giftClaim" data-n="${g.n}">${t("rf_claim")}</button>`:`<small class="muted">${t("rf_left",{n:g.n-c})}</small>`}</div>`; }).join("")}</div></div>`;
  } else {
    h+=`<div class="card"><h3>${ico("key")} ${t("rf_enterT")}</h3>${soc.claimed?`<p>${ico("check")} ${soc.invitedBy?t("rf_by",{n:esc(soc.invitedBy)}):t("rf_byAnon")}</p>`
      :`<p class="muted" style="margin-top:0">${t("rf_enterNote")}</p><form id="refForm" class="codeform" autocomplete="off"><input id="refCode" dir="ltr" maxlength="12" placeholder="${t("rf_ph")}" autocapitalize="characters" spellcheck="false"><button class="btn gold" data-a="refSend" type="button">${t("rf_enterBtn")}</button></form>`}<p id="refMsg" class="muted" role="status"></p></div>`;
  }
  return h;
}
function vFriends(){
  if(!soc.loaded){ socLoad(); return socWait(); }
  const fl=soc.friends;
  return `<div class="card"><h3>${ico("users")} ${t("fr_addT")}</h3><p class="muted" style="margin-top:0">${t("fr_addNote")}</p>
    <form id="frForm" class="codeform" autocomplete="off"><input id="frCode" dir="ltr" maxlength="12" placeholder="${t("rf_ph")}" autocapitalize="characters" spellcheck="false"><button class="btn gold" data-a="frAdd" type="button">${t("fr_add")}</button></form><p id="frMsg" class="muted" role="status"></p></div>
  <div class="card"><h3>${t("fr_listT")} <small class="muted">${fl.length}/${FRIENDS_MAX}</small></h3>${fl.length?`<div class="frlist">${fl.map(f=>`<button class="frrow" data-a="frOpen" data-id="${esc(f.friend_id)}"><span class="fn">${esc(f.name||"—")}</span><small class="muted">${f.card?t("fr_lvl",{n:levelInfo(+f.card.xp||0).lvl}):t("fr_private")}</small></button>`).join("")}</div>`:`<p class="muted">${t("fr_none")}</p>`}</div>
  <div class="card"><h3>${ico("lock")} ${t("fr_privT")}</h3><p class="muted" style="margin-top:0">${t("fr_privNote")}</p>
    <label class="swt"><input type="checkbox" id="frShare" data-a="frShare" ${soc.share?"checked":""}><span>${t("fr_privSw")}</span></label>
    <h4 style="margin:14px 0 4px">${t("fr_myCode")}</h4>${codeBox()}<div class="acts"><button class="btn sm" data-a="codeNew">${t("fr_newCode")}</button></div></div>`;
}
function copyText(txt,done){
  const ok=()=>{ if(done) done(); };
  try{ if(navigator.clipboard&&navigator.clipboard.writeText){ navigator.clipboard.writeText(txt).then(ok,()=>{}); return; } }catch(e){}
  try{ const ta=document.createElement("textarea"); ta.value=txt; document.body.appendChild(ta); ta.select(); document.execCommand("copy"); ta.remove(); ok(); }catch(e){}
}
async function socCodeAction(inputId,msgId,fn,pre,after){
  const inp=$(inputId); if(!inp||!$(msgId)) return;
  const code=inp.value.trim(); if(!code){ inp.focus(); return; }
  /* the page can be redrawn while we wait (sync, notifications): always write to the element that is on screen now */
  const say=txt=>{ const m=$(msgId); if(m) m.textContent=txt; };
  say(t("au_loading"));
  try{
    const r=await rpc(fn,{p_code:code});
    const key=r==="ok"&&fn==="friend_add"?"added":r;
    say(t(pre+(["ok","added","not_found","self","already","mutual","exists","full","locked"].includes(key)?key:"err")));
    if(r==="ok"){ const i2=$(inputId); if(i2) i2.value=""; track(fn==="friend_add"?"friend_added":"referral_claimed"); if(after) await after(); }
  }catch(e){ say(t(pre+"err")); }
}
async function giftClaim(n){
  const g=REF_GIFTS.find(x=>x.n===n); if(!g||soc.count<n||advHas("gift","ref"+n)) return;
  const rw=[{type:"gold",id:"ref"+n+"g",amt:g.gold}]; if(g.tier&&GEAR) rw.push({type:"gear",id:"ref"+n,tier:g.tier});
  rw.push({type:"gift",id:"ref"+n}); advCollect(rw); toast(t("rf_gotToast")); save(); render();
}
