"use strict";
/* Trials, Arena duels, Raid bosses (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== التجارب (قتال هادي، للمغامرة فقط) ======================
   Turn-based and deterministic (seeded crits). Uses the hero stats snapshot, chosen actives and the ultimate.
   Defeat is never a punishment: you rest at the lantern, nothing is lost, and you can try again at full health.
   Rewards are campaign-only. Nothing here touches XP, coins or level. */
const FIGHT = { ACT_COST:4, ULT_COST:8, REST:0.4, CRIT_CAP:40, ULT_CD:6 };
function fightInit(node){
  ui.fightN=(ui.fightN||0)+1; const st=heroStats();
  const sc=node.trial.scale?Math.min(2,Math.max(0.8,0.7+0.05*levelInfo(xpTotal()).lvl)):1, scl=w=>w.map(f=>Object.assign({},f,{hp:Math.round(f.hp*sc),atk:Math.max(1,Math.round(f.atk*sc)),def:Math.round(f.def*sc)}));
  return {node:node.id, kind:node.trial.kind||"fight", seed:(state.charId||"c")+":fight:"+node.id+":"+ui.fightN, turn:0, st,
    hero:{hp:st.hp.total,max:st.hp.total,sta:st.sta.total,maxSta:st.sta.total,shield:0,dodge:0},
    waves:(node.trial.waves||[node.trial.foes]).map(scl), wave:0,
    foes:scl((node.trial.waves||[node.trial.foes])[0]).map(f=>Object.assign({},f,{max:f.hp,ward:f.ward||0})), cd:{}, log:[], done:null};
}
function fightActions(f){
  const out=[{id:"strike",kind:"damage",stat:"atk",mult:1,cost:0,cd:0,targets:1,name:t("tr_strike")}];
  if(ABIL){
    state.abilities.active.forEach(id=>{ const x=abItem("active",id); if(x&&x.fx) out.push(Object.assign({id,cost:x.fx.kind==="restore"?0:FIGHT.ACT_COST,name:advTxt(x.name)},x.fx)); });
    state.abilities.ultimate.forEach(id=>{ const x=abItem("ultimate",id); if(x&&x.fx) out.push(Object.assign({id,ult:true,cost:FIGHT.ULT_COST,name:advTxt(x.name)},x.fx,{cd:Math.max(x.fx.cd,FIGHT.ULT_CD)})); });
  }
  out.push({id:"rest",kind:"rest",stat:"sta",mult:FIGHT.REST,cost:0,cd:0,targets:1,name:t("tr_rest")});
  return out;
}
const fightValue = (f,a) => Math.max(1,Math.round(f.st[a.stat].total*a.mult));
const fightFoeName = x => advTxt(x.name);
function fightCan(f,a){ return !f.done && !(f.cd[a.id]>0) && f.hero.sta>=a.cost; }
function fightAct(f,id){
  const a=fightActions(f).find(x=>x.id===id); if(!a||!fightCan(f,a)) return false;
  const h=f.hero, alive=()=>f.foes.filter(x=>x.hp>0), rng=seedRng(f.seed+":"+f.turn), crit=Math.min(FIGHT.CRIT_CAP,f.st.crit.total/2)/100;
  h.sta-=a.cost;
  if(a.kind==="damage"){
    const targets=a.targets==="all"?alive():alive().slice(0,1);
    targets.forEach(x=>{ let n=Math.max(1,fightValue(f,a)-Math.round(x.def*0.3)); const c=rng()<crit; if(c) n=Math.round(n*1.5);
      const w=Math.min(x.ward||0,n); if(w){ x.ward-=w; n-=w; f.log.push({k:"ward",n:w,foe:fightFoeName(x)}); }
      x.hp=Math.max(0,x.hp-n); if(n>0||!w) f.log.push({k:c?"crit":"hit",n,foe:fightFoeName(x)}); if(x.hp===0) f.log.push({k:"down",foe:fightFoeName(x)}); });
  } else if(a.kind==="heal"){ const n=Math.min(fightValue(f,a),h.max-h.hp); h.hp+=n; f.log.push({k:"heal",n}); }
  else if(a.kind==="shield"){ const n=fightValue(f,a); h.shield+=n; f.log.push({k:"shield",n}); }
  else if(a.kind==="restore"){ const n=Math.min(fightValue(f,a),h.maxSta-h.sta); h.sta+=n; f.log.push({k:"sta",n}); }
  else if(a.kind==="haste"){ h.dodge=2; f.log.push({k:"haste"}); }
  else if(a.kind==="rest"){ const n=Math.min(Math.ceil(h.maxSta*a.mult),h.maxSta-h.sta); h.sta+=n; f.log.push({k:"rest",n}); }
  if(!alive().length){
    if(f.wave+1<f.waves.length){ f.wave++; f.foes=f.waves[f.wave].map(x=>Object.assign({},x,{max:x.hp,ward:x.ward||0})); f.log.push({k:"wave"}); f.turn++; return true; }
    f.done="win"; f.turn++; return true; }
  alive().forEach(x=>{
    if(x.regen&&x.hp<x.max){ const g=Math.min(x.regen,x.max-x.hp); x.hp+=g; f.log.push({k:"regen",n:g,foe:fightFoeName(x)}); }
    let n=Math.max(1,Math.round(x.atk*10/(10+f.st.def.total))); if(h.dodge>0) n=Math.ceil(n/2);
    const ab=Math.min(h.shield,n); if(ab){ h.shield-=ab; n-=ab; f.log.push({k:"absorb",n:ab}); }
    if(n>0){ h.hp=Math.max(0,h.hp-n); f.log.push({k:"foe",n,foe:fightFoeName(x)}); }
  });
  if(h.dodge>0) h.dodge--;
  Object.keys(f.cd).forEach(k=>{ if(f.cd[k]>0) f.cd[k]--; });
  if(a.cd>0) f.cd[a.id]=a.cd;
  if(h.hp<=0) f.done="lose";
  f.turn++; return true;
}

/* ====================== الحلبة: مباراة ضد بوت بنسخة صاحبك ======================
   ما فيش لعب حي: البوت بيستخدم قدرات وعتاد بطاقة صاحبك، والحركات بتتحسب على جهازك، وصاحبك ما بيعرفش.
   دور ليك ودور للبوت، 30 جولة. لو محدش وقع يبقى تعادل. مفيش مكافآت ولا أي تأثير على الخبرة أو المستوى (قاعدة 1). */
const DUEL = { ROUNDS:30, ACT_COST:4, ULT_COST:8, REST:0.4, CRIT_CAP:40 };
const duelUltCd = fx => { const p=(fx.kind==="heal"?1.8:1)*fx.mult; return Math.max(5,Math.min(8,Math.round(2.6+p*2.3))); };
/* every action a fighter can take: strike, active abilities, ultimate (cooldown 5–8 by power), rest */
function duelActs(abil){
  const out=[{id:"strike",kind:"damage",stat:"atk",mult:1,cost:0,cd:0}];
  if(ABIL){
    ((abil&&abil.active)||[]).forEach(id=>{ const x=abItem("active",id); if(x&&x.fx) out.push(Object.assign({},x.fx,{id,cost:x.fx.kind==="restore"?0:DUEL.ACT_COST})); });
    ((abil&&abil.ultimate)||[]).forEach(id=>{ const x=abItem("ultimate",id); if(x&&x.fx) out.push(Object.assign({},x.fx,{id,ult:true,cost:DUEL.ULT_COST,cd:duelUltCd(x.fx)})); });
  }
  out.push({id:"rest",kind:"rest",stat:"sta",mult:DUEL.REST,cost:0,cd:0});
  return out;
}
function duelFighter(name,st,abil,lvl){
  return {name,lvl,st,abil:{active:((abil&&abil.active)||[]).slice(),ultimate:((abil&&abil.ultimate)||[]).slice()},hp:st.hp.total,max:st.hp.total,sta:st.sta.total,maxSta:st.sta.total,shield:0,dodge:0,cd:{}};
}
/* me = my real state; foe = a friend's card */
function duelInit(card,foeName){
  ui.duelN=(ui.duelN||0)+1;
  const me=duelFighter(state.char.name,heroStats(),state.abilities,levelInfo(xpTotal()).lvl);
  const foe=withCard(card,()=>duelFighter(foeName||"",heroStats(),card.ab,levelInfo(+card.xp||0).lvl));
  return {seed:(state.charId||"c")+":duel:"+ui.duelN,round:1,turn:"me",me,foe,log:[],done:null,max:DUEL.ROUNDS};
}
const duelCan = (f,a) => !(f.cd[a.id]>0) && f.sta>=a.cost;
function duelAct(d,who,id){
  if(d.done||d.turn!==who) return false;
  const A=d[who], B=d[who==="me"?"foe":"me"], a=duelActs(A.abil).find(x=>x.id===id); if(!a||!duelCan(A,a)) return false;
  const rng=seedRng(d.seed+":"+d.round+":"+who), crit=Math.min(DUEL.CRIT_CAP,A.st.crit.total/2)/100, v=Math.max(1,Math.round(A.st[a.stat].total*a.mult)), L=e=>d.log.push(Object.assign({r:d.round,w:who,a:id},e));
  A.sta-=a.cost;
  if(a.kind==="damage"){
    let n=Math.max(1,Math.round(v*10/(10+B.st.def.total))); const c=rng()<crit; if(c) n=Math.round(n*1.5);
    const ab=Math.min(B.shield,n); if(ab){ B.shield-=ab; n-=ab; L({k:"absorb",n:ab}); }
    if(B.dodge>0) n=Math.ceil(n/2);
    if(n>0||!ab){ B.hp=Math.max(0,B.hp-n); L({k:c?"crit":"hit",n}); }
  } else if(a.kind==="heal"){ const n=Math.min(v,A.max-A.hp); A.hp+=n; L({k:"heal",n}); }
  else if(a.kind==="shield"){ A.shield+=v; L({k:"shield",n:v}); }
  else if(a.kind==="restore"){ const n=Math.min(v,A.maxSta-A.sta); A.sta+=n; L({k:"sta",n}); }
  else if(a.kind==="haste"){ A.dodge=2; L({k:"haste"}); }
  else if(a.kind==="rest"){ const n=Math.min(Math.ceil(A.maxSta*a.mult),A.maxSta-A.sta); A.sta+=n; L({k:"rest",n}); }
  if(A.dodge>0&&a.kind!=="haste") A.dodge--;
  Object.keys(A.cd).forEach(k=>{ if(A.cd[k]>0) A.cd[k]--; });
  if(a.cd>0) A.cd[a.id]=a.cd;
  if(B.hp<=0){ d.done=who==="me"?"win":"lose"; return true; }
  if(who==="me") d.turn="foe"; else { d.turn="me"; d.round++; if(d.round>d.max) d.done="draw"; }
  return true;
}
/* the bot's choice: heal when low, use the ultimate and strong abilities when ready, shield early or when hurt, otherwise strike */
function duelBotPick(d){ return botPick(d.foe,d.round); }
function botPick(A,round){
  const d={round}, acts=duelActs(A.abil).filter(a=>duelCan(A,a)), by=k=>acts.filter(a=>a.kind===k).sort((x,y)=>y.mult-x.mult)[0], hpr=A.hp/A.max;
  const heal=by("heal"), shield=by("shield"), dmg=acts.filter(a=>a.kind==="damage"&&a.id!=="strike").sort((x,y)=>y.mult*A.st[y.stat].total-x.mult*A.st[x.stat].total)[0], rest=acts.find(a=>a.id==="rest"), res=by("restore"), haste=by("haste");
  const ult=acts.find(a=>a.ult);
  if(heal&&hpr<0.45&&A.hp<A.max-1) return heal.id;
  if(ult&&(ult.kind==="damage"||(ult.kind==="heal"&&hpr<0.6)||(ult.kind==="shield"&&A.shield===0&&(d.round<=4||hpr<0.7)))) return ult.id;
  if(shield&&A.shield===0&&(d.round<=3||(d.round>=10&&d.round<=16)||hpr<0.6)) return shield.id;
  if(haste&&A.dodge===0&&hpr<0.8) return haste.id;
  if(dmg) return dmg.id;
  if(res&&A.sta<DUEL.ACT_COST+1) return res.id;
  const strike=acts.find(a=>a.id==="strike"); if(strike) return strike.id;
  return rest?rest.id:"strike";
}
/* ---------- Raid boss (up to 4: you + 3 friends as bots). Computed on your device; friends are never told. ---------- */
function duelBotTurn(d){ if(!d.done&&d.turn==="foe") duelAct(d,"foe",duelBotPick(d)); }

const DUEL_KEEP = 20;
function duelActName(id){ if(id==="strike") return t("tr_strike"); if(id==="rest") return t("tr_rest"); const x=abItem("active",id)||abItem("ultimate",id); return x?advTxt(x.name):""; }
function duelLine(e,me,foe,who){
  const w=e.w==="me"?me:foe, a=duelActName(e.a);
  const eff={hit:t("du_k_hit",{n:e.n}),crit:t("du_k_crit",{n:e.n}),heal:t("du_k_heal",{n:e.n}),shield:t("du_k_shield",{n:e.n}),absorb:t("du_k_absorb",{n:e.n}),sta:t("du_k_sta",{n:e.n}),haste:t("du_k_haste"),rest:t("du_k_rest",{n:e.n})}[e.k]||"";
  return `<b>${esc(w)}</b> · ${esc(a)}: ${eff}`;
}
function duelSave(d){
  if(d.saved) return; d.saved=true;
  const lg=d.log.map(e=>({r:e.r,w:e.w==="me"?0:1,a:e.a,k:e.k,n:e.n||0}));
  track("duel_done",{res:d.done});
  state.duels=[{id:uid(),ts:Date.now(),date:today(),opp:d.foe.name,myLvl:d.me.lvl,oppLvl:d.foe.lvl,res:d.done,rounds:Math.min(d.round,d.max),log:lg}].concat(state.duels||[]).slice(0,DUEL_KEEP);
  save();
}
function duelStep(d){   // the bot answers after a short pause, so the moves can be seen
  setTimeout(()=>{ if(ui.duel!==d||d.done||d.turn!=="foe") return; duelBotTurn(d); ui.duelFx=duelFx(d); if(d.done) duelSave(d); if(ui.tab==="adv"&&ui.advView==="duel") render(); },ui.duelDelay==null?850:ui.duelDelay);
}
/* what to animate after the last move: who acted and what happened */
function duelFx(d){ const last=d.log.length?d.log[d.log.length-1]:null; if(!last) return null; const r=last.r, w=last.w, ks=d.log.filter(e=>e.r===r&&e.w===w&&e.a===last.a).map(e=>e.k); return {w,a:last.a,ks,n:d.log.length}; }
function duelSide(d,side,fx){
  const f=d[side], me=side==="me", cls=["fgt",me?"fme":"ffo"];
  if(fx){
    const hitMe=fx.ks.some(k=>k==="hit"||k==="crit"||k==="absorb");
    if(fx.w===side){ if(hitMe) cls.push("lunge"); fx.ks.forEach(k=>{ if(k==="heal") cls.push("fx-heal"); if(k==="shield") cls.push("fx-shield"); if(k==="haste") cls.push("fx-haste"); if(k==="sta"||k==="rest") cls.push("fx-sta"); }); }
    else if(hitMe) cls.push("fx-hit"+(fx.ks.includes("crit")?" crit":""));
  }
  const av=me?avatarSVG("hero"):friendAvatar(ui.duelFoe.card);
  const bar=(v,m,c="")=>`<div class="pb ${c}"><i style="width:${Math.round(Math.max(0,v)/Math.max(1,m)*100)}%"></i></div>`;
  return `<div class="${cls.join(" ")}" key="${fx?fx.n:0}"><div class="fav2">${av}<i class="spark"></i></div><b>${esc(f.name)}</b><small class="muted">${t("fr_lvl",{n:f.lvl})}</small>
    ${bar(f.hp,f.max,"hp")}<small>${t("hs_hp")} ${f.hp}/${f.max}${f.shield?` · ${t("tr_shield",{n:f.shield})}`:""}</small>${bar(f.sta,f.maxSta,"sta")}<small class="muted">${t("hs_sta")} ${f.sta}/${f.maxSta}</small></div>`;
}
/* one battle action as a coloured card: icon by kind (strike, heal, shield, rest, haste, ultimate), name, effect, cost */
const ACT_ICON = {damage:"swords",heal:"health",shield:"shield",restore:"rest",rest:"rest",haste:"bolt"};
function actCard(act,id,name,a,ok,eff,cost,extra){
  const k=a.ult?"ult":(a.kind||"damage");
  return `<button class="act fk-${k}" ${ok?"":"disabled"} data-a="${act}" data-id="${esc(id)}"><span class="ai">${ico(a.ult?"star":ACT_ICON[a.kind]||"swords")}</span><span class="at"><b>${esc(name)}</b><small>${esc(eff)}</small>${extra?`<small class="ax">${extra}</small>`:""}</span>${cost?`<span class="chip ac ac-cost">${cost}</span>`:""}</button>`;
}
function vArena(view){
  if(!ABIL&&!ABIL_ERR&&!abLoading){ abLoading=true; loadAbil(); }
  if(!GEAR&&!GEAR_ERR&&!grLoading){ grLoading=true; loadGear(); }
  if(!ABIL||!GEAR) return `<div class="card"><p class="muted">${t("adv_loading")}</p></div>`;
  if(view==="duels"){
    const L=state.duels||[];
    return `<div class="card">${bhead("arenaOpen",t("du_toArena"),t("du_histT"))}${L.length?`<div class="frlist" style="margin-top:10px">${L.map(x=>`<button class="frrow" data-a="duelOpen" data-id="${esc(x.id)}"><span class="fn">${esc(x.opp||"—")}<small class="muted"> · ${esc(x.date)}</small></span><small class="muted">${t("du_lvls",{a:x.myLvl,b:x.oppLvl})} · ${x.res==="win"?t("du_win"):x.res==="lose"?t("du_lose"):t("du_draw")}</small></button>`).join("")}</div>`:`<p class="muted">${t("du_histNone")}</p>`}</div>`;
  }
  if(view==="duel"&&ui.duel){
    const d=ui.duel, fx=ui.duelFx||null, mine=d.turn==="me"&&!d.done;
    const acts=duelActs(d.me.abil), effLabel=a=>a.kind==="rest"?t("fx_restore",{n:Math.ceil(d.me.maxSta*a.mult)}):a.kind==="haste"?t("fx_haste",{n:Math.round(a.mult*100)}):t("fx_"+a.kind,{n:Math.max(1,Math.round(d.me.st[a.stat].total*a.mult))});
    let h=`<div class="card duel">${bhead("advHome",t("adv_toHome"),t("du_title"),`<span class="chip">${t("du_round",{n:Math.min(d.round,d.max),m:d.max})}</span>`)}
      <div class="stage">${duelSide(d,"foe",fx)}<span class="vs">${t("du_vs")}</span>${duelSide(d,"me",fx)}</div>`;
    if(d.done){
      h+=`<div class="dres ${d.done}"><b>${d.done==="win"?t("du_winMsg"):d.done==="lose"?t("du_loseMsg"):t("du_drawMsg",{n:d.max})}</b><p class="muted">${t("du_noReward")}</p><div class="acts"><button class="btn gold" data-a="arenaOpen">${t("du_again")}</button><button class="btn" data-a="duelsOpen">${t("du_histT")}</button></div></div>`;
    } else {
      h+=`<p class="muted" role="status">${mine?t("du_yourTurn"):t("du_botTurn",{n:esc(d.foe.name)})}</p><div class="facts">`+acts.map(a=>{ const ok=mine&&duelCan(d.me,a), cd=d.me.cd[a.id]||0, nm=duelActName(a.id);
        return actCard("duelAct",a.id,nm,a,ok,effLabel(a),a.cost?t("tr_cost",{n:a.cost}):"",cd>0?t("fx_cd",{n:cd}):""); }).join("")+`</div>`;
    }
    const lines=d.log.slice(-8).reverse();
    h+=`<div class="dlog">${lines.map(e=>`<div>${duelLine(e,d.me.name,d.foe.name)}</div>`).join("")}</div></div>`;
    return h;
  }
  // arena: pick a friend
  if(!soc.loaded){ socLoad(); return `<div class="card">${bhead("advHome",t("adv_toHome"),t("adv_tArena"))}${soc.err?`<p class="muted">${t("soc_err")}</p><div class="acts"><button class="btn gold" data-a="socRetry">${t("au_retry")}</button></div>`:`<p class="muted">${t("au_loading")}</p>`}</div>`; }
  const fl=soc.friends;
  return `<div class="card">${bhead("advHome",t("adv_toHome"),t("adv_tArena"))}<p class="muted">${t("du_note")}</p></div>
    <div class="card"><h3>${ico("users")} ${t("du_pick")}</h3>${fl.length?`<div class="frlist">${fl.map(f=>`<div class="frrow"><span class="fn">${esc(f.name||"—")}<small class="muted"> · ${f.card?t("fr_lvl",{n:levelInfo(+f.card.xp||0).lvl}):t("fr_private")}</small></span>${f.card?`<button class="btn gold sm" data-a="duelStart" data-id="${esc(f.friend_id)}">${t("du_challenge")}</button>`:""}</div>`).join("")}</div>`:`<p class="muted">${t("du_noFriends")}</p><div class="acts"><button class="btn gold" data-a="tab" data-v="friends">${t("tab_friends")}</button></div>`}</div>
    <div class="acts"><button class="btn" data-a="duelsOpen">${t("du_histT")}${(state.duels||[]).length?` (${state.duels.length})`:""}</button></div>`;
}
function duelModal(x){
  const rounds={}; (x.log||[]).forEach(e=>{ (rounds[e.r]=rounds[e.r]||[]).push(e); });
  const me=state.char.name;
  openModal(`<div class="tm"><h2>${esc(x.opp||"")}</h2><p class="muted">${esc(x.date)} · ${t("du_lvls",{a:x.myLvl,b:x.oppLvl})} · ${x.res==="win"?t("du_win"):x.res==="lose"?t("du_lose"):t("du_draw")}</p>
    <div class="dlog tall">${Object.keys(rounds).map(r=>`<div class="drd"><small class="muted">${t("du_roundN",{n:r})}</small>${rounds[r].map(e=>`<div>${duelLine({r:e.r,w:e.w?"foe":"me",a:e.a,k:e.k,n:e.n},me,x.opp||"")}</div>`).join("")}</div>`).join("")}</div></div><div class="acts"><button class="btn gold" data-a="close">${t("ab_cancel")}</button></div>`);
}

let RAID = null, RAID_ERR = false, raidLoading = false;
async function loadRaid(){
  try{ const r=await fetch("content/raid-bosses.json"); if(!r.ok) throw new Error("http"); const j=await r.json(); j.byId=Object.fromEntries(j.bosses.map(b=>[b.id,b])); RAID=j; }catch(e){ RAID_ERR=true; }
  raidLoading=false; if(ui.tab==="adv") render();
}
const RAID_RULES = { ROUNDS:30, DAILY:3, TRY_GOLD:2, HP_PER_EXTRA:0.55, HP:1.2 };
/* a boss is an average hero of its level (equal XP in every area) with its own scale; its health grows with the party size */
function bossStats(b,n){
  const xp=(()=>{ let lv=1,need=100,x=0; while(lv<b.lv){ x+=need; lv++; need=100+(lv-1)*30; } return x; })();
  const ax={}; ATTRS.forEach(a=>ax[a.id]=Math.round(xp/ATTRS.length));
  const st=withCard({v:1,xp,ax,char:{gender:"m"},eq:{},ab:{}},()=>heroStats());
  const k={hp:RAID_RULES.HP*(b.scale.hp||1)*(1+RAID_RULES.HP_PER_EXTRA*(n-1)),atk:b.scale.atk||1,def:b.scale.def||1}, out={};
  Object.keys(st).forEach(x=>{ out[x]=Object.assign({},st[x],{total:Math.max(1,Math.round(st[x].total*(k[x]||1)))}); });
  return out;
}
/* party: me (real state) + 1–3 friend cards. */
function raidInit(bossId,friends){
  const b=RAID.byId[bossId]; ui.raidN=(ui.raidN||0)+1;
  const party=[Object.assign(duelFighter(state.char.name,heroStats(),state.abilities,levelInfo(xpTotal()).lvl),{me:true})].concat(friends.slice(0,3).map(f=>Object.assign(withCard(f.card,()=>duelFighter(f.name||"",heroStats(),f.card.ab,levelInfo(+f.card.xp||0).lvl)),{me:false,card:f.card})));
  const st=bossStats(b,party.length);
  const boss={name:advTxt(b.name),lvl:b.lv,st,hp:st.hp.total,max:st.hp.total,shield:0,dodge:0,cd:{},sta:99,maxSta:99,boss:b.id};
  return {boss:b.id,seed:(state.charId||"c")+":raid:"+bossId+":"+ui.raidN,round:1,idx:0,party,foe:boss,log:[],done:null,max:RAID_RULES.ROUNDS,saved:false};
}
const raidBossActs = b => [{id:"strike",kind:"damage",stat:"atk",mult:1,cd:0,targets:1}].concat(b.abilities.map(x=>Object.assign({id:x.id},x.fx)),[Object.assign({id:b.ultimate.id,ult:true},b.ultimate.fx)]);
const raidActs = (r,A) => A===r.foe?raidBossActs(RAID.byId[r.boss]):duelActs(A.abil);
const raidAlive = r => r.party.filter(x=>x.hp>0);
const raidTurn = r => r.idx<r.party.length?r.party[r.idx]:r.foe;
function raidAct(r,id){   // the actor is whoever's turn it is
  if(r.done) return false;
  const A=raidTurn(r), isBoss=A===r.foe, a=raidActs(r,A).find(x=>x.id===id); if(!a) return false;
  if(isBoss?(A.cd[a.id]>0):!duelCan(A,a)) return false;
  const rng=seedRng(r.seed+":"+r.round+":"+r.idx+":"+id), L=e=>r.log.push(Object.assign({r:r.round,w:r.idx,a:id},e)), crit=Math.min(DUEL.CRIT_CAP,A.st.crit.total/2)/100;
  const v=Math.max(1,Math.round(A.st[a.stat].total*a.mult)), foes=isBoss?raidAlive(r):[r.foe], allies=isBoss?[A]:raidAlive(r);
  if(!isBoss) A.sta-=a.cost||0;
  const hurt=(B,bi)=>{ let n=Math.max(1,Math.round(v*10/(10+B.st.def.total))); const c=!isBoss&&rng()<crit; if(c) n=Math.round(n*1.5);
    const ab=Math.min(B.shield,n); if(ab){ B.shield-=ab; n-=ab; L({k:"absorb",n:ab,t:bi}); } if(B.dodge>0) n=Math.ceil(n/2);
    if(n>0||!ab){ B.hp=Math.max(0,B.hp-n); L({k:c?"crit":"hit",n,t:bi}); } };
  if(a.kind==="damage"){
    const tg=a.targets==="all"?foes:[foes[Math.floor(rng()*foes.length)]];
    tg.forEach(B=>hurt(B,B===r.foe?-1:r.party.indexOf(B)));
  } else if(a.kind==="heal"){
    const tg=a.targets==="all"?allies:[allies.slice().sort((x,y)=>x.hp/x.max-y.hp/y.max)[0]];
    tg.forEach(B=>{ const n=Math.min(v,B.max-B.hp); B.hp+=n; L({k:"heal",n,t:B===r.foe?-1:r.party.indexOf(B)}); });
  } else if(a.kind==="shield"){
    (a.targets==="all"?allies:[A]).forEach(B=>{ B.shield+=v; L({k:"shield",n:v,t:B===r.foe?-1:r.party.indexOf(B)}); });
  } else if(a.kind==="restore"){ const n=Math.min(v,A.maxSta-A.sta); A.sta+=n; L({k:"sta",n}); }
  else if(a.kind==="haste"){ A.dodge=2; L({k:"haste"}); }
  else if(a.kind==="rest"){ const n=Math.min(Math.ceil(A.maxSta*a.mult),A.maxSta-A.sta); A.sta+=n; L({k:"rest",n}); }
  if(A.dodge>0&&a.kind!=="haste") A.dodge--;
  Object.keys(A.cd).forEach(k=>{ if(A.cd[k]>0) A.cd[k]--; });
  if(a.cd>0) A.cd[a.id]=a.cd;
  if(r.foe.hp<=0){ r.done="win"; return true; }
  if(!raidAlive(r).length){ r.done="lose"; return true; }
  raidNext(r); return true;
}
function raidNext(r){   // next living party member, then the boss, then a new round
  do{ r.idx++; if(r.idx>r.party.length){ r.idx=0; r.round++; if(r.round>r.max){ r.done="time"; return; } } }while(r.idx<r.party.length&&r.party[r.idx].hp<=0);
}
function raidBossPick(r){
  const B=r.foe, acts=raidBossActs(RAID.byId[r.boss]).filter(a=>!(B.cd[a.id]>0)), ult=acts.find(a=>a.ult); if(ult) return ult.id;
  const rng=seedRng(r.seed+":bp:"+r.round), pool=acts.filter(a=>a.id!=="strike"&&!(a.kind==="shield"&&B.shield>0)); if(pool.length&&rng()<0.8) return pool[Math.floor(rng()*pool.length)].id;
  return "strike";
}
/* plays every turn that is not yours (friends' bots, then the boss) until it is your turn again or the match ends */
function raidAuto(r){
  let guard=0;
  while(!r.done&&(raidTurn(r)!==r.party[0]||r.party[0].hp<=0)&&guard++<300){
    const A=raidTurn(r); if(A===r.foe) raidAct(r,raidBossPick(r)); else raidAct(r,botPick(A,r.round));
  }
}

/* ---------- Raid: screens, daily limit and rewards ---------- */
const BOSS_ART = {
  lantern:()=>`<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M60 8v14M44 24h32l6 14H38zM38 38h44l-4 52H42z" fill="#1d1a14" stroke="#6d6552" stroke-width="2.500"/><path d="M48 44h24l-3 40H51z" fill="#2b261c"/><circle cx="60" cy="64" r="6" fill="#5a4a22"/><path d="M42 90h36l6 14H36z" fill="#1d1a14" stroke="#6d6552" stroke-width="2.500"/><path d="M30 60q-14 4-18 18M90 60q14 4 18 18" stroke="#6d6552" stroke-width="3" fill="none" stroke-linecap="round"/></svg>`,
  cinder:()=>`<svg viewBox="0 0 120 120" aria-hidden="true"><path d="M30 104l-6-34 18-24 14-14 14 6 16 16 10 30-4 20z" fill="#2a1c17" stroke="#7a3c2c" stroke-width="2.500"/><path d="M48 52l10 14-8 18M72 56l-6 16 12 14" stroke="#e0763c" stroke-width="3" fill="none" stroke-linecap="round"/><path d="M24 70l-12 16M96 74l12 14" stroke="#7a3c2c" stroke-width="7" stroke-linecap="round"/></svg>`
};
const raidToday = () => { const r=state.raid; return r.day===today()?r.n:0; };
const raidLeft = () => Math.max(0,RAID_RULES.DAILY-raidToday());
function raidFinish(r){
  if(r.saved) return; r.saved=true; const b=RAID.byId[r.boss], R=state.raid;
  if(R.day!==today()){ R.day=today(); R.n=0; } R.n++; track("raid_done",{res:r.done,b:b.id});
  r.reward=null;
  if(r.done==="win"){
    const first=!(R.wins[b.id]>0); R.wins[b.id]=(R.wins[b.id]||0)+1;
    if(first){ advCollect({type:"gear",id:"raid:"+b.id,tier:b.tier}); r.reward={first:true,tier:b.tier}; }
    else { R.g=(R.g||0)+b.gold; r.reward={gold:b.gold}; }
  } else { R.g=(R.g||0)+RAID_RULES.TRY_GOLD; r.reward={gold:RAID_RULES.TRY_GOLD,tried:true}; }
  save();
}
function raidFx(r){
  const L=r.log; if(!L.length) return null; const last=L[L.length-1], es=L.filter(e=>e.r===last.r&&e.w===last.w&&e.a===last.a);
  return {w:last.w,a:last.a,es,n:L.length};
}
function raidName(r,i){ return i<0||i>=r.party.length?r.foe.name:r.party[i].name; }
function raidActName(r,id){ const b=RAID.byId[r.boss]; if(id===b.ultimate.id) return advTxt(b.ultimate.name); const x=b.abilities.find(q=>q.id===id); return x?advTxt(x.name):duelActName(id); }
function raidLine(r,e){
  const who=raidName(r,e.w), eff={hit:t("du_k_hit",{n:e.n}),crit:t("du_k_crit",{n:e.n}),heal:t("du_k_heal",{n:e.n}),shield:t("du_k_shield",{n:e.n}),absorb:t("du_k_absorb",{n:e.n}),sta:t("du_k_sta",{n:e.n}),haste:t("du_k_haste"),rest:t("du_k_rest",{n:e.n})}[e.k]||"";
  return `<b>${esc(who)}</b> · ${esc(raidActName(r,e.a))}: ${eff}${e.t!==undefined?" "+t("rd_on",{n:esc(raidName(r,e.t))}):""}`;
}
function raidStep(r){
  const go=()=>{ if(ui.raid!==r||r.done) { if(r.done) raidFinish(r); return; }
    const A=raidTurn(r); if(A===r.party[0]&&A.hp>0){ if(ui.tab==="adv") render(); return; }
    raidAct(r,A===r.foe?raidBossPick(r):botPick(A,r.round)); ui.raidFx=raidFx(r); if(r.done) raidFinish(r); if(ui.tab==="adv"&&ui.advView==="raidfight") render(); if(!r.done) setTimeout(go,ui.duelDelay==null?650:ui.duelDelay); };
  setTimeout(go,ui.duelDelay==null?650:ui.duelDelay);
}
function raidSide(r,i,fx){
  const f=i<0?r.foe:r.party[i], cls=["fgt",i<0?"fboss":"fpm"]; if(f.hp<=0) cls.push("down");
  if(fx){
    const my=i<0?r.party.length:i;
    if(fx.w===my&&fx.es.some(e=>e.k==="hit"||e.k==="crit"||e.k==="absorb")) cls.push("lunge");
    fx.es.forEach(e=>{ if(e.t===i||(e.t===undefined&&fx.w===my)){ if(e.k==="hit"||e.k==="crit"||e.k==="absorb") cls.push("fx-hit"+(e.k==="crit"?" crit":"")); if(e.k==="heal") cls.push("fx-heal"); if(e.k==="shield") cls.push("fx-shield"); if(e.k==="haste") cls.push("fx-haste"); if(e.k==="sta"||e.k==="rest") cls.push("fx-sta"); } });
  }
  const av=i<0?BOSS_ART[RAID.byId[r.boss].art]():(f.me?avatarSVG("hero"):friendAvatar(f.card));
  const bar=(v,m,c="")=>`<div class="pb ${c}"><i style="width:${Math.round(Math.max(0,v)/Math.max(1,m)*100)}%"></i></div>`;
  return `<div class="${cls.join(" ")}"><div class="fav2">${av}<i class="spark"></i></div><b>${esc(f.name)}</b>${bar(f.hp,f.max,"hp")}<small>${f.hp}/${f.max}${f.shield?` · ${t("tr_shield",{n:f.shield})}`:""}</small>${i>=0?bar(f.sta,f.maxSta,"sta"):""}</div>`;
}
function vRaid(view){
  if(!ABIL&&!ABIL_ERR&&!abLoading){ abLoading=true; loadAbil(); }
  if(!GEAR&&!GEAR_ERR&&!grLoading){ grLoading=true; loadGear(); }
  if(!RAID&&!RAID_ERR&&!raidLoading){ raidLoading=true; loadRaid(); }
  if(RAID_ERR) return `<div class="card"><p class="muted">${t("adv_loadErr")}</p></div>`;
  if(!ABIL||!GEAR||!RAID) return `<div class="card"><p class="muted">${t("adv_loading")}</p></div>`;
  if(view==="raidfight"&&ui.raid){
    const r=ui.raid, mine=!r.done&&raidTurn(r)===r.party[0]&&r.party[0].hp>0, me=r.party[0], fx=ui.raidFx||null;
    const acts=duelActs(me.abil), effLabel=a=>a.kind==="rest"?t("fx_restore",{n:Math.ceil(me.maxSta*a.mult)}):a.kind==="haste"?t("fx_haste",{n:Math.round(a.mult*100)}):t("fx_"+a.kind,{n:Math.max(1,Math.round(me.st[a.stat].total*a.mult))})+(a.targets==="all"?" · "+t("fx_all"):"");
    let h=`<div class="card duel raid">${bhead("advHome",t("adv_toHome"),esc(r.foe.name),`<span class="chip">${t("du_round",{n:Math.min(r.round,r.max),m:r.max})}</span>`)}
      <div class="rstage">${raidSide(r,-1,fx)}<div class="rparty">${r.party.map((_,i)=>raidSide(r,i,fx)).join("")}</div></div>`;
    if(r.done){
      const rw=r.reward, msg=r.done==="win"?t("rd_winMsg"):r.done==="lose"?t("rd_loseMsg"):t("rd_timeMsg");
      h+=`<div class="dres ${r.done}"><b>${msg}</b>${rw?`<p>${rw.first?t("rd_rwFirst",{x:t("gr_t_"+rw.tier)}):rw.tried?t("rd_rwTry",{n:rw.gold}):t("rd_rwGold",{n:rw.gold})}</p>`:""}<p class="muted">${t("rd_noLevel")}</p><div class="acts"><button class="btn gold" data-a="raidOpen">${t("rd_again")}</button></div></div>`;
    } else {
      h+=`<p class="muted" role="status">${mine?t("du_yourTurn"):t("du_botTurn",{n:esc(raidName(r,r.idx>=r.party.length?-1:r.idx))})}</p><div class="facts">`+acts.map(a=>{ const ok=mine&&duelCan(me,a), cd=me.cd[a.id]||0;
        return actCard("raidAct",a.id,duelActName(a.id),a,ok,effLabel(a),a.cost?t("tr_cost",{n:a.cost}):"",cd>0?t("fx_cd",{n:cd}):""); }).join("")+`</div>`;
    }
    h+=`<div class="dlog">${r.log.slice(-8).reverse().map(e=>`<div>${raidLine(r,e)}</div>`).join("")}</div></div>`;
    return h;
  }
  // boss list + party
  if(!soc.loaded){ socLoad(); return `<div class="card">${bhead("advHome",t("adv_toHome"),t("adv_tRaid"))}<p class="muted">${soc.err?t("soc_err"):t("au_loading")}</p></div>`; }
  const R=state.raid, left=raidLeft(), pick=ui.raidPick||[], bid=ui.raidBoss, fl=soc.friends.filter(f=>f.card);
  let h=`<div class="card">${bhead("advHome",t("adv_toHome"),t("adv_tRaid"),`<span class="chip">${t("rd_today",{n:raidToday(),m:RAID_RULES.DAILY})}</span>`)}<p class="muted">${t("rd_note")}</p></div>`;
  h+=RAID.bosses.map(b=>{ const open=advRegionOpen(b.region), sel=bid===b.id, w=R.wins[b.id]||0;
    return `<div class="card boss ${open?"":"locked"} ${sel?"sel":""}"><div class="bart">${BOSS_ART[b.art]()}</div><div class="binfo"><h3>${esc(advTxt(b.name))} <small class="muted">${t("rd_lv",{n:b.lv})}</small></h3><p class="muted">${esc(advTxt(b.desc))}</p>
      <div class="rw">${b.abilities.concat([b.ultimate]).map(x=>`<span class="chip">${esc(advTxt(x.name))}</span>`).join("")}</div>
      ${open?`<p class="muted">${w?t("rd_wins",{n:w}):t("rd_noWins")}</p><div class="acts"><button class="btn ${sel?"":"gold"}" data-a="raidBoss" data-id="${b.id}">${sel?t("rd_chosen"):t("rd_choose")}</button></div>`:`<p class="muted">${ico("lock")} ${t("rd_locked",{n:ADV_REGIONS[b.region].lv[0]})}</p>`}</div></div>`; }).join("");
  h+=`<p class="muted" style="text-align:center">${t("rd_more")}</p>`;
  if(bid){
    h+=`<div class="card"><h3>${ico("users")} ${t("rd_party")}</h3><p class="muted" style="margin-top:0">${t("rd_partyNote")}</p>${fl.length?`<div class="frlist">${fl.map(f=>{ const on=pick.includes(f.friend_id); return `<button class="frrow ${on?"on":""}" data-a="raidPick" data-id="${esc(f.friend_id)}" aria-pressed="${on}"><span class="fn">${esc(f.name||"—")}<small class="muted"> · ${t("fr_lvl",{n:levelInfo(+f.card.xp||0).lvl})}</small></span><span class="chip ${on?"qdone":""}">${on?t("rd_in"):t("rd_out")}</span></button>`; }).join("")}</div>`:`<p class="muted">${t("du_noFriends")}</p><div class="acts"><button class="btn gold" data-a="tab" data-v="friends">${t("tab_friends")}</button></div>`}
      ${left<=0?`<p class="muted">${t("rd_noLeft")}</p>`:""}<div class="acts"><button class="btn gold" ${pick.length>=1&&left>0?"":"disabled"} data-a="raidStart">${t("rd_start",{n:pick.length+1})}</button></div></div>`;
  }
  return h;
}
const fightLine = e => t("tr_log_"+e.k,{n:e.n,foe:esc(e.foe||"")});
function fightEffectLabel(f,a){
  if(a.kind==="haste") return t("fx_haste",{n:Math.round(a.mult*100)});
  if(a.kind==="rest") return t("fx_restore",{n:Math.ceil(f.hero.maxSta*a.mult)});
  return t("fx_"+a.kind,{n:fightValue(f,a)})+(a.targets==="all"?" · "+t("fx_all"):"");
}
function vFight(f){
  const h=f.hero, bar=(v,m,cls="")=>`<div class="pb ${cls}"><i style="width:${Math.round(Math.max(0,v)/Math.max(1,m)*100)}%"></i></div>`;
  let s=`<div class="card fight"><h3>${f.kind==="contest"?t("tr_contest"):t("tr_title")}${f.waves.length>1?` <small class="muted">${t("tr_wave",{n:f.wave+1,m:f.waves.length})}</small>`:""}</h3>
    <div class="fhero"><div class="row"><b class="grow">${esc(state.char.name)}</b><span class="muted">${t("hs_hp")} ${h.hp}/${h.max}${h.shield?` · ${t("tr_shield",{n:h.shield})}`:""}</span></div>${bar(h.hp,h.max)}
      <div class="row"><span class="grow muted">${t("hs_sta")} ${h.sta}/${h.maxSta}</span></div>${bar(h.sta,h.maxSta,"sta")}</div>
    <div class="ffoes">${f.foes.map(x=>`<div class="ffoe ${x.hp<=0?"calm":""}"><div class="row"><b class="grow">${esc(fightFoeName(x))}</b><span class="muted">${x.ward>0?t("tr_ward",{n:x.ward})+" · ":""}${x.hp}/${x.max}</span></div>${bar(x.hp,x.max,"foe")}</div>`).join("")}</div>`;
  if(f.done==="win") s+=`<p class="plus">${f.kind==="contest"?t("tr_winC"):t("tr_win")}</p><div class="acts"><button class="btn gold" data-a="trialEnd">${t("tr_continue")}</button></div>`;
  else if(f.done==="lose") s+=`<p>${f.kind==="contest"?t("tr_loseC"):t("tr_lose")}</p><div class="acts"><button class="btn gold" data-a="trialStart" data-id="${f.node}">${t("tr_again")}</button><button class="btn" data-a="trialLeave">${t("tr_retreat")}</button></div>`;
  else s+=`<div class="facts">${fightActions(f).map(a=>{ const ok=fightCan(f,a), why=f.cd[a.id]>0?t("tr_cd",{n:f.cd[a.id]}):(h.sta<a.cost?t("tr_noSta"):"");
      return actCard("fightAct",a.id,a.name,a,ok,fightEffectLabel(f,a),a.cost?t("tr_cost",{n:a.cost}):"",why); }).join("")}</div>
    <div class="acts"><button class="btn sm" data-a="trialLeave">${t("tr_retreat")}</button></div>`;
  s+=`<div class="flog">${f.log.slice(-4).reverse().map(e=>`<div>${fightLine(e)}</div>`).join("")}</div></div>`;
  return s;
}
const viewTabs=(a,cur,items)=>`<div class="seg tabseg" role="tablist">${items.map(([k,l])=>`<button data-a="${a}" data-v="${k}" class="${cur===k?"on":""}" role="tab" aria-selected="${cur===k}">${l}</button>`).join("")}</div>`;
function vChar(){
  const view=ui.charView==="hero"?"hero":ui.charView==="me"?"me":null;
  if(!view) return vCharHub();
  return hubHead("charBack",t("tab_char"),view==="hero"?t("ch_hero"):t("ch_me"))+(view==="hero"?vHero():vMe());
}
function vHero(){ return `<div class="cardline"><button class="btn sm gold" data-a="card" data-id="hero">${ico("report")} ${t("cd_heroT")}</button></div>`+vLoadout()+vHeroStats()+vAbilities()+vShadows(); }
const lgArt = l => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">`+({
  3:'<rect x="3" y="9" width="18" height="6" rx="2"/><rect x="10" y="8" width="4" height="8" rx="1"/>',
  5:'<path d="M6 9h12l1.5 11h-15z"/><path d="M9 9V7a3 3 0 0 1 6 0v2"/>',
  10:'<path d="M8 4h8l4 16H4z"/><path d="M12 4v16"/>',
  20:'<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.5 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'}[l])+`</svg>`;
function vMe(){
  const c=state.char, xp=xpTotal(), li=levelInfo(xp), pct=Math.round(li.rem/li.need*100);
  const goods=state.habits.filter(h=>h.type==="good"&&!h.archived), best=Math.max(0,...goods.map(h=>streakOf(h)));
  const days=new Set(state.log.filter(e=>e.type==="done"||e.type==="resist").map(e=>e.date)).size;
  const mt=c.title&&state.titles.some(y=>y.id===c.title)?c.title:"";
  let h=`<div class="card stage"><button class="cardbtn" data-a="card" data-id="life" aria-label="${t("cd_lifeT")}" title="${t("cd_lifeT")}">${ico("report")}<span>${t("cd_lifeT")}</span></button><div class="av big">${avatarSVG()}</div><h2 class="hname">${esc(c.name)}</h2>
    <div class="hmeta"><span class="rank r${rankTier(li.lvl)}">${lifeTitle(li.lvl)}</span><span class="lvbadge">${t("c_level",{n:li.lvl})}</span></div>${mt?`<div class="mytitle">${ico("star")}<span>${t("ti_"+mt)}</span></div>`:""}
    <div class="xpbar"><div class="pb"><i style="width:${pct}%"></i></div><small class="muted">${li.rem}/${li.need} ${t("xp")}</small></div>
    <div class="hchips"><span class="chip ac">${ico("flame")}<span>${t("c_best",{n:best})}</span></span><span class="chip ac a-learning">${ico("calendar")}<span>${t("c_days",{n:days})}</span></span></div>
    ${c.quest?`<p class="hquest">${ico("work")} <b>${t("c_goal")}</b> ${esc(c.quest)}</p>`:""}
    <details class="custom"${ui.custOpen?" open":""}><summary>${t("c_custom")}</summary>
    <label>${t("c_gender")}</label>${seg("gender",c.gender==="f"?"f":"m",[["m",t("c_m")],["f",t("c_f")]])}
    <label>${t("c_skin")}</label><div>${SKIN.map((s,i)=>`<button class="sw ${(c.skin??0)===i?"on":""}" style="background:${s}" data-a="setc" data-k="skin" data-v="${i}" aria-label="${t("c_skin")} ${i+1}"></button>`).join("")}</div>
    <label>${t("c_robe")}</label><div>${ROBE.map((s,i)=>`<button class="sw ${(c.robe??0)===i?"on":""}" style="background:${s}" data-a="setc" data-k="robe" data-v="${i}" aria-label="${t("c_robe")} ${i+1}"></button>`).join("")}</div>
    <div class="acts"><button class="btn sm" data-a="profileForm">${t("c_editProfile")}</button></div><p class="muted" style="margin-top:6px">${t("c_note")}</p></details></div>`;
  h+=vWardrobe();
  h+=`<div class="card"><h3>${ico("chart")} ${t("c_attrs")}</h3><div class="atiles">`+ATTRS.map(a=>{ const v=attrXp(a.id), lv=1+Math.floor(v/100), r=v%100;
    return `<div class="atile a-${a.id}"><div class="ring" style="--p:${r}%"><span>${a.icon}</span></div><b>${attrName(a.id)}</b><small>${t("c_attrLv",{n:lv,x:v})}</small></div>`; }).join("")+`</div></div>`;
  const tOpen=ui.meSec==="titles", earned=state.titles.length;
  const tHead=`<button class="secbtn ${tOpen?"open":""}" data-a="meSec" data-id="titles" aria-expanded="${tOpen}"><span class="sbi">${ico("star")}</span><span class="sbt"><b>${t("c_titles")}</b><small>${t("me_titlesN",{n:earned,m:TITLES.length})}</small></span><span class="sbw">${mt?`<span class="chip on">${t("ti_"+mt)}</span>`:""}</span><span class="sbc" aria-hidden="true"></span></button>`;
  h+=`<div class="card secc">${tHead}${tOpen?`<div class="secbody"><p class="muted" style="margin-top:0">${t("me_titlesNote")}</p><div class="medals">`+TITLES.map(x=>{const e=state.titles.find(y=>y.id===x.id);
     return `<button class="medal ${e?"on":"locked"} ${mt===x.id?"worn":""}" data-a="titleOpen" data-id="${x.id}">${e?ico(x.ic):ico("lock")}<span>${t("ti_"+x.id)}</span></button>`}).join("")+`</div></div>`:""}</div>`;
  return h;
}
function vLog(){
  if(!state.log.length) return `<div class="card"><p class="muted">${t("lo_empty")}</p></div>`;
  const by={}; state.log.slice().reverse().forEach(e=>(by[e.date]=by[e.date]||[]).push(e));
  let h="";
  Object.keys(by).sort().reverse().slice(0,30).forEach(d=>{
    h+=`<div class="logd">${nice(d)}</div>`;
    by[d].forEach(e=>{
      h+=`<div class="ent"><span class="grow">${esc(entLabel(e))}</span>${e.xp?`<span class="plus">+${t("xpShort",{xp:e.xp})}</span>`:""}${e.coins?`<span class="${e.coins>0?"plus":"minus"}">${e.coins>0?"+":""}${e.coins} ${ico("coin")}</span>`:""}
        ${(e.date===today()||e.late)&&["done","resist","slip","goal","khair"].includes(e.type)?`<button class="btn sm" data-a="undo" data-id="${e.id}">${t("lo_undo")}</button>`:""}</div>`; });
  });
  return h;
}
function vSettings(){
  return `<div class="card"><h3>${ico("globe")} ${t("st_lang")}</h3>${seg("lang",lang,[["ar","العربية"],["en","English"]]).replace(/data-a="setc"/g,'data-a="setLang"')}</div>
  <div class="card"><h3>${ico("person")} ${t("st_account")}</h3><p class="muted">${t("st_signedAs",{e:`<b dir="ltr">${esc(user.email||"")}</b>`})}</p>
    <p class="muted">${t("st_dataTxt")}</p><div class="acts"><button class="btn" data-a="signout">${t("st_signout")}</button></div></div>
  <div class="card"><h3>${ico("bell")} ${t("tab_notifs")}</h3><p class="muted" style="margin-top:0">${t("nt_setNote")}</p><label class="swt"><input type="checkbox" data-a="notifOn" ${state.notif.on?"checked":""}><span>${t("nt_setSw")}</span></label></div>
  <div class="card"><h3>${ico("log")} ${t("au_legal")}</h3><div class="legalrow">${(()=>{const L=legalLinks();return L.terms+L.privacy;})()}</div></div>
  <div class="card"><h3>${ico("lock")} ${t("st_danger")}</h3><p class="muted">${t("st_dangerTxt")}</p>
    <div class="acts"><button class="btn soft" data-a="reset">${t("st_reset")}</button></div>
    <p class="muted" style="margin-top:14px">${t("st_delAccTxt")}</p>
    <div class="acts"><button class="btn soft" data-a="delAcc">${t("st_delAcc")}</button></div></div>`;
}
