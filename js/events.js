"use strict";
/* Event handlers (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== الأحداث ====================== */
document.addEventListener("submit",ev=>{ const f=ev.target; if(f&&(f.id==="refForm"||f.id==="frForm")){ ev.preventDefault(); const b=f.querySelector("[data-a]"); if(b) b.click(); } });
document.addEventListener("change",ev=>{
  if(ev.target&&ev.target.dataset&&ev.target.dataset.a==="notifOn"){ state.notif.on=!!ev.target.checked; save(); render(); return; }
  if(ev.target&&ev.target.dataset&&ev.target.dataset.a==="frShare"){ soc.share=!!ev.target.checked; profilePush(true); return; }
  const gm=ev.target&&ev.target.dataset&&ev.target.dataset.a==="goalMs"?ev.target:null;
  if(gm){ const g=state.goals.find(x=>x.id===gm.dataset.id), m=g&&g.milestones.find(x=>x.id===gm.dataset.m); if(m){ m.done=gm.checked; save(); render(); } return; }
});
document.addEventListener("click",ev=>{
  const el=ev.target.closest("[data-a]"); if(!el) return;
  const a=el.dataset.a, id=el.dataset.id;
  switch(a){
    case "setLang": setLang(el.dataset.v); break;
    case "refTab": ui.refTab=el.dataset.v; render(); break;
    case "socRetry": socLoad(true); break;
    case "codeCopy": copyText(soc.code?codeFmt(soc.code):"",()=>toast(t("rf_copied"))); break;
    case "codeShare": { const txt=t("rf_shareText",{code:codeFmt(soc.code),url:location.origin+location.pathname}); if(navigator.share){ navigator.share({text:txt}).catch(()=>{}); } else copyText(txt,()=>toast(t("rf_copied"))); break; }
    case "codeNew": confirmBox(t("fr_newCodeQ"),async()=>{ closeModal(); try{ soc.code=await rpc("profile_new_code"); toast(t("fr_codeChanged")); }catch(e){ toast(t("soc_err")); } render(); }); break;
    case "giftClaim": giftClaim(+el.dataset.n); break;
    case "refSend": socCodeAction("refCode","refMsg","referral_claim","rs_",()=>socLoad(true)); break;
    case "frAdd": socCodeAction("frCode","frMsg","friend_add","rs_",()=>socLoad(true)); break;
    case "frOpen": { const f=soc.friends.find(x=>x.friend_id===id); if(!f) break; if(!f.card){ toast(t("fr_private")); break; } friendCardModal(f); break; }
    case "frRemove": (async()=>{ try{ await rpc("friend_remove",{p_friend:id}); closeModal(); await socLoad(true); }catch(e){ toast(t("soc_err")); } })(); break;
    case "dayPrev": if(viewDay()>minDay()){ ui.day=addDays(viewDay(),-1); render(); } break;
    case "dayNext": { const n=addDays(viewDay(),1); ui.day=n>=today()?null:n; render(); break; }
    case "dayToday": ui.day=null; render(); break;
    case "dayOpen": openCal(); break;
    case "calMonth": { const [y,m]=(ui.calM||viewDay().slice(0,7)).split("-").map(Number), n=new Date(y,m-1+Number(el.dataset.v),1); ui.calM=`${n.getFullYear()}-${String(n.getMonth()+1).padStart(2,"0")}`; if(ui.calM>today().slice(0,7)) ui.calM=today().slice(0,7); if(ui.calM<minDay().slice(0,7)) ui.calM=minDay().slice(0,7); $("modalRoot").querySelector(".modal").innerHTML=calHTML(); break; }
    case "calPick": { const v=el.dataset.v; ui.day=(/^\d{4}-\d\d-\d\d$/.test(v)&&v<today()&&v>=minDay())?v:null; closeModal(); render(); break; }
    case "calToday": ui.day=null; closeModal(); render(); break;
    case "tab": openTab(el.dataset.v); break;
    case "introNext": openIntro(Math.min(INTRO_ART.length-1,+el.dataset.n||0)); break;
    case "introSkip": introDone(!!el.dataset.n); break;
    case "notifGo": notifGo(id); break;
    case "notifAll": notifRead(notifUnread().map(n=>n.id)); render(); break;
    case "notifOn": break;
    case "goalForm": goalForm(id); break;
    case "goalDone": { const g=state.goals.find(x=>x.id===id); if(g&&!g.done) goalFinish(g); break; }
    case "goalWork": goalWork(id); break;
    case "khair": doKhair(el.dataset.s); break;
    case "scenePlay": ui.playNode=(state.adventure.pos||ADV.start); render(); break;
    case "khairUndo": undoKhair(); break;
    case "goalDel": confirmBox(t("gl_delQ"),()=>{ state.goals=state.goals.filter(x=>x.id!==id); state.tomb.push(id); closeModal(); save(); render(); }); break;
    case "goalFromQuest": state.goals.push({id:uid(),title:state.char.quest,attr:guessAttr(state.char.quest),due:"",milestones:[],habitIds:[],done:null,ts:Date.now()}); save(); render(); break;
    case "trialStart": { const n=ADV&&ADV.byId[id]; if(n&&n.trial){ ui.fight=fightInit(n); render(); } break; }
    case "fightAct": if(ui.fight){ fightAct(ui.fight,id); render(); } break;
    case "trialEnd": if(ui.fight&&ui.fight.done==="win"){ advCollect({type:"trial",id:ui.fight.node}); save(); } ui.fight=null; render(); break;
    case "trialLeave": ui.fight=null; render(); break;
    case "card": showCard(id); break;
    case "grBuy": grBuy(id); break;
    case "grGift": grGift(id); break;
    case "grEquip": closeModal(); grEquip(id); break;
    case "flt": ui.flt=ui.flt||{}; ui.more=ui.more||{}; ui.flt[el.dataset.k]=el.dataset.v; ui.more[el.dataset.k]=0; render(); break;
    case "moreBtn": ui.more=ui.more||{}; ui.more[el.dataset.k]=((ui.more[el.dataset.k])||15)+15; render(); break;
    case "custToggle": ui.custOpen=!ui.custOpen; render(); break;
    case "meSec": ui.meSec=ui.meSec===id?null:id; render(); break;
    case "titleEq": state.char.title=state.char.title===id?"":id; closeModal(); save(); render(); break;
    case "titleOpen": titleModal(el.dataset.id); break;
    case "slotOpen": slotPicker(el.dataset.v,+el.dataset.i||0); break;
    case "charView": ui.charView=el.dataset.v; render(); window.scrollTo(0,0); break;
    case "shopView": ui.shopView=el.dataset.v; ui.grReveal=null; render(); window.scrollTo(0,0); break;
    case "undoHab": { const ty=el.dataset.t; const e=[...state.log].reverse().find(x=>x.habitId===id&&x.type===ty&&x.date===viewDay()); if(e) undo(e.id); break; }
    case "good": doGood(id); break;
    case "resist": doResist(id); break;
    case "slip": doSlip(id); break;
    case "shPick": if(state.shadows.length<SH_MAX&&!state.shadows.includes(id)){ state.shadows.push(id); save(); render(); } break;
    case "shDrop": closeModal(); state.shadows=state.shadows.filter(x=>x!==id); save(); render(); break;
    case "shOpen": shDetail(id); break;
    case "shSwap": { const i=state.shadows.indexOf(id); if(i>=0&&!state.shadows.includes(el.dataset.r)) state.shadows[i]=el.dataset.r; closeModal(); save(); render(); break; }
    case "abPick": closeModal(); abPick(el.dataset.k,el.dataset.id); break;
    case "abOpen": abDetail(el.dataset.k,el.dataset.id,el.dataset.offer==="1"); break;
    case "abReplace": closeModal(); abPick(el.dataset.k,el.dataset.id,el.dataset.r); break;
    case "abSkip": abSkip(el.dataset.k); break;
    case "advGo": advGo(el.dataset.n,el.dataset.c); break;
    case "advView": ui.advView=el.dataset.v; if(ui.advView==="story") ui.playNode=state.adventure.pos||ADV.start; render(); window.scrollTo(0,0); break;
    case "advHub": advHub(); break;
    case "advQuest": closeModal(); advQuestStart(id); break;
    case "ptGo": closeModal(); ui.advView="story"; ui.playNode=state.adventure.pos||ADV.start; render(); break;
    case "ptOpen": ptModal(el.dataset.n,el.dataset.c); break;
    case "mapBack": ui.mapRegion=null; render(); break;
    case "advHome": ui.advView="home"; ui.mapRegion=null; render(); break;
    case "frRoomGo": { const f=ui.visit&&soc.friends.find(x=>x.friend_id===ui.visit.id); if(f&&f.card) friendWorldModal(f,el.dataset.r||"0_0"); break; }
    case "frRoomExit": { const f=ui.visit&&soc.friends.find(x=>x.friend_id===ui.visit.id); if(f&&f.card) friendWorldModal(f); break; }
    case "frWorld": { const f=soc.friends.find(x=>x.friend_id===id); if(f&&f.card) friendWorldModal(f); break; }
    case "wbuy": worldBuy(id); break;
    case "lkBuy": lookBuy(id); break;
    case "lkWear": lookWear(id); break;
    case "lkShop": ui.shopView="looks"; ui.tab="shop"; render(); window.scrollTo(0,0); break;
    case "worldOpen": ui.advView="world"; if(ui.world) ui.world.room=null; render(); window.scrollTo(0,0); break;
    case "wpick": ui.world=ui.world||{sel:null}; ui.world.sel=ui.world.sel===el.dataset.k?null:el.dataset.k; render(); break;
    case "wcell": { const k=ui.world&&ui.world.sel; if(k) worldPlace(+el.dataset.x,+el.dataset.y,k==="erase"?"":k,ui.world.room||undefined); break; }
    case "houseOpen": ui.world=ui.world||{sel:null}; ui.world.room="0_0"; ui.world.sel=null; render(); window.scrollTo(0,0); break;
    case "houseExit": ui.world.room=null; ui.world.sel=null; render(); window.scrollTo(0,0); break;
    case "roomGo": ui.world.room=el.dataset.r; ui.world.sel=null; render(); break;
    case "advWorld": if(!state.char.faith){ faithModal(); break; } ui.advView="map"; ui.mapRegion=null; render(); break;
    case "faithPick": ui.faithPick=el.dataset.v; faithModal(); break;
    case "faithGo": setFaith(ui.faithPick||"islam"); closeModal(); ui.advView="map"; ui.mapRegion=null; save(); render(); break;
    case "dlgNext": if(ui.dlg){ ui.dlg.i++; render(); } break;
    case "dlgPlay": ui.dlg={id:el.dataset.id,i:0}; render(); break;
    case "dlgDone": if(!advHas("dlg",el.dataset.id)){ state.adventure.items.push({type:"dlg",id:el.dataset.id,ts:Date.now()}); save(); } ui.dlg=null; render(); window.scrollTo(0,0); break;
    case "advSoon": toast(t("adv_soon")); break;
    case "raidOpen": ui.advView="raid"; ui.raid=null; ui.raidFx=null; socLoad(); render(); window.scrollTo(0,0); break;
    case "raidBoss": ui.raidBoss=id; ui.raidPick=ui.raidPick||[]; render(); break;
    case "raidPick": { const a=(ui.raidPick||[]).slice(); const i=a.indexOf(id); if(i>=0) a.splice(i,1); else if(a.length<3) a.push(id); else toast(t("rd_max")); ui.raidPick=a; render(); break; }
    case "raidStart": { const fr=(ui.raidPick||[]).map(i=>soc.friends.find(f=>f.friend_id===i)).filter(f=>f&&f.card); if(!ui.raidBoss||!fr.length||raidLeft()<=0||!RAID||!ABIL||!GEAR) break; ui.raid=raidInit(ui.raidBoss,fr); ui.raidFx=null; ui.advView="raidfight"; render(); window.scrollTo(0,0); break; }
    case "raidAct": { const r=ui.raid; if(!r||raidTurn(r)!==r.party[0]||!raidAct(r,id)) break; ui.raidFx=raidFx(r); if(r.done) raidFinish(r); render(); if(!r.done) raidStep(r); break; }
    case "arenaOpen": ui.advView="arena"; ui.duel=null; ui.duelFx=null; socLoad(); render(); window.scrollTo(0,0); break;
    case "duelsOpen": ui.advView="duels"; render(); window.scrollTo(0,0); break;
    case "duelOpen": { const x=(state.duels||[]).find(q=>q.id===id); if(x) duelModal(x); break; }
    case "duelStart": { const f=soc.friends.find(q=>q.friend_id===id); if(!f||!f.card||!ABIL||!GEAR) break; ui.duelFoe=f; ui.duel=duelInit(f.card,f.name); ui.duelFx=null; ui.advView="duel"; render(); window.scrollTo(0,0); break; }
    case "duelAct": { const d=ui.duel; if(!d||!duelAct(d,"me",id)) break; ui.duelFx=duelFx(d); if(d.done) duelSave(d); render(); if(!d.done) duelStep(d); break; }
    case "mapRegion": { const i=+id, r=ADV_REGIONS[i];
      if(!r||!advRegionHas(i)){ toast(t("adv_rgSoon")); break; }
      if(!advRegionOpen(i)){ toast(t("adv_gateLevel",{n:r.lv[0]})); break; }
      if(!advSeen(r.hub)){ ui.advView="story"; ui.fight=null; state.adventure.pos=r.start; advMark(r.start); save(); render(); window.scrollTo(0,0); break; }   // the first visit plays the region intro
      ui.mapRegion=i; render(); break; }
    case "forgot": ev.preventDefault(); authMode="forgot"; showAuth(); break;
    case "google": if(authMode==="signup" && !($("agree")&&$("agree").checked)){ const m=$("authmsg"); if(m){ m.className="minus"; m.textContent=t("au_agreeNeed"); } break; } clearReset(); (async()=>{ try{ const {error}=await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname+(ENV==="dev"?"?env=dev":"")}}); if(error) throw error; }catch(e){ const m=$("authmsg"); if(m){ m.className="minus"; m.textContent=authError(e); } } })(); break;
    case "undo": undo(id); break;
    case "buy": buy(id); break;
    case "use": useItem(id); break;
    case "habitForm": habitForm(id,el.dataset.type); break;
    case "homeOpen": ui.homeView=el.dataset.v; render(); window.scrollTo(0,0); break;
    case "homeBack": ui.homeView=null; render(); window.scrollTo(0,0); break;
    case "charBack": ui.charView=null; render(); window.scrollTo(0,0); break;
    case "shopBack": ui.shopView=null; ui.grReveal=null; render(); window.scrollTo(0,0); break;
    case "shopForm": shopForm(id); break;
    case "profileForm": profileForm(); break;
    case "close": closeModal(); break;
    case "archiveHabit": confirmBox(t("hf_hideQ"),()=>{ state.habits.find(x=>x.id===id).archived=true; save(); render(); }); break;
    case "delShop": state.shop=state.shop.filter(x=>x.id!==id); state.tomb.push(id); closeModal(); save(); render(); break;
    case "addTip": { state.habits.push({id:uid(),name:t("tip_"+id),type:"good",attr:id,diff:"routine",target:1}); save(); render(); toast(t("tt_habitAdded")); break; }
    case "setc": { const k=el.dataset.k; let v=el.dataset.v; if(k==="cover") v=v==="1"; else if(k==="skin"||k==="robe") v=+v; state.char[k]=v; save(); render(); break; }
    case "saveRefl": state.reflections[today()]=($("refl").value||"").slice(0,2000); save(); toast(t("tt_saved")); break;
    case "authTab": authMode=el.dataset.v; showAuth(); break;
    case "signout": signOut(); break;
    case "reload": location.reload(); break;
    case "delAcc": confirmBox(t("m_delAccQ"),async()=>{
      try{ const {error}=await sb.functions.invoke("delete-account"); if(error) throw error; }catch(e){ toast(t("au_err_net")); return; }
      try{ localStorage.removeItem(cacheKey()); }catch(e){}
      const u=user; user=null; state=freshState(); remoteRev=null; try{ await sb.auth.signOut(); }catch(e){}
      authMode="signup"; showAuth(t("au_deleted"),false); }); break;
    case "reset": confirmBox(t("m_resetQ"),async()=>{ try{ await repo.clear(); }catch(e){ toast(t("au_err_net")); return; } state=freshState(); ui.tab="home"; render(); }); break;
  }
});
