"use strict";
/* Abilities and shadows (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== القدرات ======================
   مجموعة قدرات مكتوبة مسبقًا (content/abilities.json). مفيش كلاسات: بتتعرض عليك 3 اختيارات حسب السمات اللي اشتغلت عليها فعلًا.
   العرض بيتحسب من المستوى + عدد العروض اللي اتعاملت معاها، والاختيارات ثابتة (seeded) فمتتغيّرش بين الأجهزة. القدرات هوية للمغامرة مش بتزوّد XP أو عملات. */
let ABIL = null, ABIL_ERR = false, abLoading = false;
async function loadAbil(){
  try{ const r=await fetch("content/abilities.json"); if(!r.ok) throw new Error("http"); ABIL=await r.json(); }catch(e){ ABIL_ERR=true; }
  abLoading=false; if(ui.tab==="char") render();
}
const AB_KINDS = ["passive","active","ultimate"], AB_MAX = {passive:3,active:3,ultimate:1};
const AB_BASE = {passive:[1,2,4],active:[1,3,5],ultimate:[5]}, AB_START = {passive:7,active:9,ultimate:10}, AB_STEP = {passive:3,active:4,ultimate:5};
function abOfferCount(k,L){ let n=AB_BASE[k].filter(x=>x<=L).length+state.adventure.items.filter(x=>x.type==="ability"&&x.kind===k).length; if(L>=AB_START[k]) n+=Math.floor((L-AB_START[k])/AB_STEP[k])+1; return n; }
function abSlots(k,L){ return Math.min(AB_MAX[k],abOfferCount(k,L)); }
function seedRng(str){ let h=1779033703^str.length; for(let i=0;i<str.length;i++){ h=Math.imul(h^str.charCodeAt(i),3432918353); h=h<<13|h>>>19; } return ()=>{ h=Math.imul(h^h>>>16,2246822507); h=Math.imul(h^h>>>13,3266489909); h^=h>>>16; return (h>>>0)/4294967296; }; }
function attrXpSince(days){
  const since=addDays(today(),-days), o={}; ATTRS.forEach(a=>o[a.id]=0);
  state.log.forEach(e=>{ if(e.attr in o && e.date>=since) o[e.attr]+=(e.xp||0); }); return o;
}
function abOffer(k){
  if(!ABIL) return null;
  const ab=state.abilities, L=levelInfo(xpTotal()).lvl, idx=ab.handled[k];
  if(abOfferCount(k,L)<=idx) return null;
  const pool=ABIL[k].filter(x=>!ab[k].includes(x.id)); if(!pool.length) return null;
  const xp=attrXpSince(30), rng=seedRng((state.charId||"c")+":"+k+":"+idx), picks=[], left=pool.slice();
  while(picks.length<3&&left.length){
    const w=left.map(x=>1+(xp[x.attr]||0)/10), tot=w.reduce((a,b)=>a+b,0); let r=rng()*tot, i=0;
    while(i<left.length-1&&r>=w[i]){ r-=w[i]; i++; }
    picks.push(left.splice(i,1)[0]);
  }
  return picks;
}
/* the first 3 passives, 3 actives and the first ultimate are placed on the hero automatically; later offers are choose-and-replace.
   The first 3 habits you are quitting become shadows automatically (each habit is considered once, so a shadow you remove stays removed). */
function autoAssign(){
  let ch=false;
  if(ABIL&&state.abilities){ const ab=state.abilities;
    AB_KINDS.forEach(k=>{ let g=0; while(g++<10&&ab[k].length<AB_MAX[k]){ const o=abOffer(k); if(!o) break; ab[k].push(o[0].id); ab.handled[k]++; ch=true; } }); }
  state.habits.filter(h=>h.type==="bad"&&!h.archived&&!h.shAuto).forEach(h=>{ h.shAuto=true; if(state.shadows.length<SH_MAX) state.shadows.push(h.id); ch=true; });
  return ch;
}
function abPick(k,id,replaceId){
  const ab=state.abilities, L=levelInfo(xpTotal()).lvl, offer=abOffer(k); if(!offer||!offer.some(x=>x.id===id)) return;
  if(ab[k].length<abSlots(k,L)&&ab[k].length<AB_MAX[k]) ab[k].push(id);
  else { const i=ab[k].indexOf(replaceId); if(i<0) return; ab[k][i]=id; }
  ab.handled[k]++; ui.abSel=null; save(); render();
}
function abSkip(k){ if(abOffer(k)){ state.abilities.handled[k]++; ui.abSel=null; save(); render(); } }
function abBuffs(){
  const xp=attrXpSince(7); return ATTRS.filter(a=>xp[a.id]>0).sort((a,b)=>xp[b.id]-xp[a.id]).slice(0,3).map(a=>ABIL.buffs.find(b=>b.attr===a.id)).filter(Boolean);
}
const abItem = (k,id) => (ABIL[k]||[]).find(x=>x.id===id);
const abCard = (k,x,offer) => { const fx=x.fx?fxText(x):"";
  return `<button class="acard a-${x.attr}${k==="ultimate"?" ult":""}" data-a="abOpen" data-k="${k}" data-id="${x.id}"${offer?' data-offer="1"':""}>${k==="ultimate"?`<span class="atag">${t("ab_ultimate")}</span>`:""}<span class="ai">${attrIcon(x.attr)}</span><b>${esc(advTxt(x.name))}</b><span class="ad">${esc(advTxt(x.desc||{}))}</span>${fx?`<small class="afx">${esc(fx)}</small>`:""}</button>`; };
function abDetail(k,id,offer){
  const x=k==="buff"?ABIL.buffs.find(b=>b.id===id):abItem(k,id); if(!x) return;
  const fx=x.fx?fxText(x):"", ab=state.abilities, L=levelInfo(xpTotal()).lvl;
  let h=`<div class="tm"><div class="big a-${x.attr}" style="color:var(--ac)">${attrIcon(x.attr)}</div><h2>${esc(advTxt(x.name))}</h2>
    <div class="rw"><span class="chip">${k==="buff"?t("ab_buff"):t("ab_"+k)}</span><span class="chip ac a-${x.attr}">${attrIcon(x.attr)}<span>${attrName(x.attr)}</span></span></div>
    ${x.desc?`<p>${esc(advTxt(x.desc))}</p>`:""}${fx?`<h3>${ico("bolt")} ${t("ab_effect")}</h3><p class="afx">${esc(fx)}</p>`:""}</div>`;
  if(offer){
    if(ab[k].length<Math.min(AB_MAX[k],abSlots(k,L))) h+=`<div class="acts"><button class="btn gold" data-a="abPick" data-k="${k}" data-id="${id}">${t("ab_choose")}</button></div>`;
    else h+=`<p>${t("ab_replaceQ")}</p><div class="adv-choices">`+ab[k].map(cur=>{ const y=abItem(k,cur); return y?`<button class="btn" data-a="abReplace" data-k="${k}" data-id="${id}" data-r="${cur}" style="text-align:start">${attrIcon(y.attr)} <b>${esc(advTxt(y.name))}</b></button>`:""; }).join("")+`</div>`;
  }
  openModal(h+`<div class="acts"><button class="btn" data-a="close">${t("ab_cancel")}</button></div>`);
}
function vAbilities(){
  if(ABIL_ERR) return "";
  if(!ABIL){ if(!abLoading){ abLoading=true; loadAbil(); } return ""; }
  const ab=state.abilities, L=levelInfo(xpTotal()).lvl;
  let h=`<div class="card"><h3>${ico("bolt")} ${t("ab_title")}</h3><p class="muted">${t("ab_note")}</p>`;
  AB_KINDS.forEach(k=>{
    const empty=Math.max(0,AB_MAX[k]-ab[k].length);
    h+=`<h4 style="margin:14px 0 4px">${t("ab_"+k)} <small class="muted">${t("ab_slots",{n:ab[k].length,m:AB_MAX[k]})}</small></h4><div class="acards">`
      +ab[k].map(id=>{ const x=abItem(k,id); return x?abCard(k,x):""; }).join("")
      +Array.from({length:empty},()=>`<div class="acard empty">${ico("lock")}<small>${t("ab_slotEmpty")}</small></div>`).join("")+`</div>`;
  });
  const bf=abBuffs(), allies=shActiveHabits().filter(x=>shInfo(x).ally);
  h+=`<h4 style="margin:14px 0 4px">${t("ab_buffs")}</h4>`+(bf.length||allies.length?`<div class="acards">`+bf.map(b=>`<button class="acard a-${b.attr}" data-a="abOpen" data-k="buff" data-id="${b.id}"><span class="ai">${attrIcon(b.attr)}</span><b>${esc(advTxt(b.name))}</b>${b.fx?`<small class="afx">${esc(fxText(b))}</small>`:""}</button>`).join("")
    +allies.map(x=>`<div class="acard"><span class="ai">${ico("shadow")}</span><b>${t("shd_ally",{n:esc(x.name)})}</b></div>`).join("")+`</div>`:`<p class="muted">${t("ab_buffsNone")}</p>`);
  h+=`</div>`;
  AB_KINDS.forEach(k=>{
    const offer=abOffer(k); if(!offer) return;
    h+=`<div class="card"><h3>${ico("bolt")} ${t("ab_offer",{k:t("ab_"+k)})}</h3><p class="muted">${t("ab_offerHint")}</p><div class="acards">${offer.map(x=>abCard(k,x,true)).join("")}</div>
      <div class="acts"><button class="btn sm" data-a="abSkip" data-k="${k}">${t("ab_skip")}</button></div></div>`;
  });
  return h;
}

/* ====================== الظلال ======================
   بدل الـ debuffs: كل عادة بتحاول تبطلها (لحد 3، باختيارك) بتبقى "ظل". قوته بتتحسب من أيام المقاومة المسجّلة في آخر 14 يوم بس
   (مش من الصمت)، والزلّة ما بتزوّدش قوته ولا بتخسّرك حاجة. لما يضعف بيظهر كسند. مفيش أي أثر على XP أو عملات. */
const SH_MAX = 3;
function shActiveHabits(){ return state.shadows.map(id=>state.habits.find(h=>h.id===id&&h.type==="bad"&&!h.archived)).filter(Boolean); }
/* a shadow slightly lowers the hero stat of its habit's area while it is strong (-10%) or fading (-5%); a weak shadow becomes an ally instead.
   Adventure only: never XP, coins or level. */
const SH_DEB = {shd_strong:10,shd_fading:5};
function shDeb(h){ const st=STAT_OF_ATTR[h.attr], i=shInfo(h); return st&&!i.ally?{stat:st,pct:SH_DEB[i.label]||0}:null; }
function shLine(h){ const d=shDeb(h); if(d) return t("shd_deb",{n:d.pct,s:t("hs_"+d.stat)}); const st=STAT_OF_ATTR[h.attr]; return st?t("fx_pct",{n:ALLY_PCT,s:t("hs_"+st)}):""; }
function shInfo(h){
  const since=addDays(today(),-13), days=new Set(state.log.filter(e=>e.habitId===h.id&&e.type==="resist"&&e.date>=since).map(e=>e.date)).size;
  const strength=Math.max(10,100-Math.round(days/14*90));
  return {days,strength,label:strength>66?"shd_strong":strength>33?"shd_fading":"shd_weak",ally:strength<=33};
}
function shDetail(id){
  const x=state.habits.find(h=>h.id===id); if(!x) return; const i=shInfo(x), free=state.habits.filter(h=>h.type==="bad"&&!h.archived&&!state.shadows.includes(h.id));
  openModal(`<div class="tm"><div class="big a-spirit">${ico("shadow")}</div><h2>${esc(x.name)}</h2><div class="rw"><span class="chip">${t(i.label)}</span>${shLine(x)?`<span class="chip ac a-${x.attr}">${attrIcon(x.attr)}<span>${shLine(x)}</span></span>`:""}</div>
    <div class="pb"><i style="width:${i.strength}%"></i></div><p class="muted">${t("shd_str",{n:i.strength,d:i.days})}</p><p class="muted">${t("shd_debNote")}</p></div>
    ${free.length?`<h3>${ico("undo")} ${t("shd_swapT")}</h3><div class="adv-choices">${free.map(f=>`<button class="btn" data-a="shSwap" data-id="${id}" data-r="${f.id}" style="text-align:start">${ico("shadow")} ${esc(f.name)}</button>`).join("")}</div>`:""}
    <div class="acts"><button class="btn" data-a="shDrop" data-id="${id}">${t("shd_drop")}</button><button class="btn" data-a="close">${t("ab_cancel")}</button></div>`);
}
function vShadows(){
  const bad=state.habits.filter(h=>h.type==="bad"&&!h.archived), mine=shActiveHabits();
  let h=`<div class="card"><h3>${ico("shadow")} ${t("shd_title")}</h3><p class="muted">${t("shd_note")}</p>`;
  if(!bad.length) return h+`<p class="muted">${t("shd_noBad")}</p></div>`;
  if(!mine.length) h+=`<p class="muted">${t("shd_none")}</p>`;
  const free=bad.filter(x=>!state.shadows.includes(x.id));
  h+=`<div class="acards">`+mine.map(x=>{ const i=shInfo(x); return `<button class="acard shd a-spirit" data-a="shOpen" data-id="${x.id}"><span class="ai">${ico("shadow")}</span><b>${esc(x.name)}</b><span class="pb" style="width:100%"><i style="width:${i.strength}%"></i></span><small class="afx">${shLine(x)}</small></button>`; }).join("")
    +(mine.length<SH_MAX?free.map(x=>`<button class="acard empty pickc" data-a="shPick" data-id="${x.id}"><b>${esc(x.name)}</b><small>${t("shd_pick")}</small></button>`).join(""):"")+`</div>`;
  return h+`</div>`;
}
