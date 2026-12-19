"use strict";
/* Gear and boxes (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== العتاد والصناديق ======================
   Gear is adventure-only (hard rule 1): nothing here touches XP, coins, level or attributes.
   Adventure gold = positive coin entries earned in the log minus box prices (tracked separately from treat coins).
   A box = one guaranteed item of its tier. A "gift" can be claimed afterwards (seeded by the purchase id,
   so refreshing or switching device never rerolls). The gift odds live in content/gear.json and are
   intentionally not shown in the UI. */
let GEAR = null, GEAR_ERR = false, grLoading = false;
async function loadGear(){
  try{ const r=await fetch("content/gear.json"); if(!r.ok) throw new Error("http"); const d=await r.json(); d.byId=Object.fromEntries(d.items.map(i=>[i.id,i])); d.tierIdx=Object.fromEntries(d.tiers.map((x,i)=>[x.id,i])); GEAR=d; }catch(e){ GEAR_ERR=true; }
  grLoading=false; if(["char","shop","adv"].includes(ui.tab)) render();
}
const advGoldBonus = () => state.adventure.items.filter(x=>x.type==="gold").reduce((a,x)=>a+(x.amt||0),0);
const gold = () => Math.max(0, state.log.reduce((a,e)=>a+((e.coins||0)>0?e.coins:0),0) + advGoldBonus() + ((state.raid&&state.raid.g)||0) - state.gear.buys.reduce((a,b)=>a+b.price,0));
const grName = it => lang==="ar"?it.ar:it.en;
const grOwnedIds = () => new Set(state.gear.owned.map(o=>o.item));
function grPick(tier,rng){
  const all=GEAR.items.filter(i=>i.tier===tier), have=grOwnedIds(), fresh=all.filter(i=>!have.has(i.id)), pool=fresh.length?fresh:all;
  return pool[Math.floor(rng()*pool.length)];
}
function grPity(){
  const gifts=state.gear.buys.filter(b=>b.gift).sort((a,b)=>(a.ts||0)-(b.ts||0)); let n=0;
  for(let i=gifts.length-1;i>=0;i--){ const o=state.gear.owned.find(x=>x.uid===gifts[i].id+":g"); if(!o||GEAR.tierIdx[GEAR.byId[o.item].tier]>=2) break; n++; }
  return n;
}
function grBuy(boxId){
  if(!GEAR) return; const box=GEAR.boxes.find(b=>b.id===boxId); if(!box||gold()<box.price) return;
  const b={id:uid(),box:boxId,price:box.price,ts:Date.now(),gift:false}, lvl=levelInfo(xpTotal()).lvl;
  const it=grPick(box.tier,seedRng((state.charId||"c")+":box:"+b.id));
  state.gear.buys.push(b); state.gear.owned.push({uid:b.id+":b",item:it.id,lvl,ts:b.ts});
  ui.grReveal=[b.id+":b"]; save(); render();
}
function grGift(buyId){
  const b=state.gear.buys.find(x=>x.id===buyId); if(!GEAR||!b||b.gift) return;
  const rng=seedRng((state.charId||"c")+":gift:"+b.id), r=rng()*100, odds=GEAR.gift.odds; let acc=0, ti=0;
  for(let i=0;i<odds.length;i++){ acc+=odds[i]; if(r<acc){ ti=i; break; } ti=i; }
  if(grPity()>=GEAR.gift.pityAfter) ti=Math.max(ti,2);
  const it=grPick(GEAR.tiers[ti].id,rng); b.gift=true;
  state.gear.owned.push({uid:b.id+":g",item:it.id,lvl:levelInfo(xpTotal()).lvl,ts:Date.now()});
  ui.grReveal=[b.id+":g"]; save(); render();
}
function grEquip(uidv){
  const o=state.gear.owned.find(x=>x.uid===uidv); if(!o||!GEAR) return; const it=GEAR.byId[o.item], sl=GEAR.slots.find(x=>x.id===it.slot);
  const list=(state.gear.equipped[it.slot]||[]).slice(), i=list.indexOf(uidv);
  if(i>=0) list.splice(i,1); else { if(list.length>=sl.count) list.shift(); list.push(uidv); }
  state.gear.equipped[it.slot]=list; save(); render();
}
/* Milestone gear (mythic / unique): earned by long-term real-life milestones, never rolled or bought.
   Ids are deterministic, so the same milestone gives the same piece on every device and only once. */
const RELIC = { goalMinDays:14, goalMinSteps:3, uniqueStreak:60, slotByAttr:{health:"body",spirit:"head",work:"main",learning:"off",relationships:"ring",service:"bracelet"} }, RELIC_SLOTS=["head","body","main","off","legs","ring","bracelet"];
function grAward(uidv,itemId){
  if(state.gear.owned.some(o=>o.uid===uidv)) return false;
  state.gear.owned.push({uid:uidv,item:itemId,lvl:levelInfo(xpTotal()).lvl,ts:Date.now(),src:"milestone"}); return true;
}
function relicForGoal(g){
  const steps=(g.milestones||[]).filter(m=>m.done).length, age=g.ts?daysBetween(new Date(g.ts).toISOString().slice(0,10),today()):0;
  if(steps<RELIC.goalMinSteps||age<RELIC.goalMinDays) return false;
  const got=grAward("goal:"+g.id,(RELIC.slotByAttr[g.attr]||"body")+"_mythic_1"); if(got) toast(t("gr_relicGoal")); return got;
}
function checkRelics(){
  state.habits.filter(h=>!h.archived).forEach(h=>{
    if(streakOf(h)<RELIC.uniqueStreak||state.gear.owned.some(o=>o.uid==="streak:"+h.id)) return;
    const have=new Set(state.gear.owned.map(o=>o.item)), free=RELIC_SLOTS.filter(s=>!have.has(s+"_unique_1")); if(!free.length) return;
    const pick=free[Math.floor(seedRng((state.charId||"c")+":unique:"+h.id)()*free.length)];
    if(grAward("streak:"+h.id,pick+"_unique_1")) toast(t("gr_relicStreak",{n:RELIC.uniqueStreak}));
  });
}
/* every piece has one primary stat (fixed by its slot; rings vary) plus as many different extra stats as its tier index
   (common 0 ... unique 6). Which extras it gets is seeded by the item id, so it is the same on every device. */
const GEAR_STATS = ["hp","def","atk","crit","spd","sta"];
function grAttrs(o){
  const it=GEAR.byId[o.item], n=GEAR.tierIdx[it.tier], rng=seedRng("gear:"+it.id), pw=grPower(o);
  const val=(st,k)=>Math.max(1,Math.round(pw*GEAR_MULT[st]*k));
  const prim=it.slot==="ring"?GEAR_STATS[Math.floor(rng()*GEAR_STATS.length)]:SLOT_STAT[it.slot];
  const pool=GEAR_STATS.slice(), subs=[];
  while(subs.length<n&&pool.length) subs.push(pool.splice(Math.floor(rng()*pool.length),1)[0]);
  return [{stat:prim,val:val(prim,1),primary:true}].concat(subs.map(st=>({stat:st,val:val(st,0.4)})));
}
const grPower = o => { const it=GEAR.byId[o.item]; return GEAR.tiers[GEAR.tierIdx[it.tier]].power+Math.floor((o.lvl||1)/3); };
/* Original object silhouettes (never worn on the avatar, no faces). Colour and glow come from the tier. */
const GEAR_ART = {
  head:'<path d="M9 33Q9 13 24 11Q39 13 39 33Z"/><path d="M9 33H39M24 11V6"/>',
  body:'<path d="M17 9L9 20L13 40H35L39 20L31 9Q24 14 17 9Z"/><path d="M24 14V40"/>',
  main:'<path d="M12 36L34 10L38 14L16 40Z"/><path d="M9 39L15 33M30 8L40 18"/>',
  off:'<path d="M24 7L38 11V25Q38 37 24 42Q10 37 10 25V11Z"/><path d="M24 14V34M16 22H32"/>',
  legs:'<path d="M17 7V29L9 35V40H30V34H25V7Z"/><path d="M9 40H30"/>',
  ring:'<circle cx="24" cy="28" r="11"/><path d="M24 17L20 11H28Z"/>',
  bracelet:'<ellipse cx="24" cy="26" rx="14" ry="9"/><ellipse cx="24" cy="26" rx="14" ry="9" transform="translate(0 6)" opacity=".5"/><circle cx="24" cy="17" r="3"/>'
};
const gearArt = (slot) => `<svg class="gart" viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${GEAR_ART[slot]||""}</svg>`;
const grCard = (o,extra="") => { const it=GEAR.byId[o.item]; return `<div class="gcard t-${it.tier}"><div class="grow2">${gearArt(it.slot)}<div><div class="gsl">${t("gr_s_"+it.slot)}</div><b>${esc(grName(it))}</b></div></div><small>${t("gr_t_"+it.tier)} · ${t("gr_power",{n:grPower(o)})}</small><div class="gattrs">${grAttrs(o).map(a=>`<span class="${a.primary?"pr":""}">+${a.val} ${t("hs_"+a.stat)}</span>`).join("")}</div>${extra}</div>`; };
const chestArt = c => `<svg viewBox="0 0 48 48" width="36" height="36"><rect x="6" y="21" width="36" height="19" rx="3" fill="${c}" opacity=".85"/><path d="M6 23 C6 10 42 10 42 23Z" fill="${c}"/><path d="M6 23h36" stroke="#0007" stroke-width="2"/><rect x="21" y="23" width="6" height="9" rx="1.5" fill="#1a1409"/></svg>`;
function vBoxes(){
  if(GEAR_ERR) return `<div class="card"><p class="muted">${t("adv_loadErr")}</p></div>`;
  if(!GEAR){ if(!grLoading){ grLoading=true; loadGear(); } return `<div class="card"><p class="muted">${t("adv_loading")}</p></div>`; }
  const g=gold(); let h="";
  const rev=(ui.grReveal||[]).map(u=>state.gear.owned.find(o=>o.uid===u)).filter(Boolean);
  if(rev.length) h+=`<div class="card greveal"><h3>${ico("gift")} ${t("gr_got")}</h3>${rev.map(o=>grCard(o)).join("")}</div>`;
  const pend=state.gear.buys.filter(b=>!b.gift);
  if(pend.length) h+=`<div class="card gift"><h3>${ico("gift")} ${t("gr_giftT")}</h3><p class="muted">${t("gr_giftNote")}</p><div class="acts"><button class="btn gold" data-a="grGift" data-id="${pend[0].id}">${t("gr_giftBtn")}</button></div></div>`;
  h+=`<div class="card"><div class="row"><h3 class="grow">${ico("gift")} ${t("gr_boxes")}</h3><span class="coins adv" aria-label="${t("gr_gold")}">${ico("gold")} <b>${g}</b></span></div><p class="muted">${t("gr_goldNote")}</p><div class="grid" style="margin-top:10px">`
    +GEAR.boxes.map(b=>{ const col=TIER_COL[b.tier]||"#b3a88f", idx=GEAR.tierIdx[b.tier], pc=Math.min(100,Math.round(g/b.price*100)), ok=g>=b.price;
      return `<div class="item bx" style="--tc:${col};--gl:${4+idx*5}px"><div class="row"><span class="ic">${chestArt(col)}</span><div class="grow"><b>${t("gr_box",{tier:t("gr_t_"+b.tier)})}</b><div class="muted">${t("gr_guar",{tier:t("gr_t_"+b.tier)})}</div></div></div>
        <div class="pb"><i style="width:${pc}%"></i></div><div class="row"><span class="muted grow">${g}/${b.price} ${ico("gold")}</span><button class="btn ${ok?"gold":""} sm" data-a="grBuy" data-id="${b.id}" ${ok?"":"disabled"}>${t("gr_open")}</button></div>${ok?"":`<div class="muted">${t("gr_need",{n:b.price-g})}</div>`}</div>`; }).join("")
    +`</div><p class="muted" style="margin-top:10px">${t("gr_milestoneNote")}</p><p class="muted">${t("gr_advOnly")}</p></div>`;
  return h;
}

const DOLL_L=[["head",0],["body",0],["legs",0],["bracelet",0]], DOLL_R=[["main",0],["off",0],["ring",0],["ring",1]];
function dollSlot([sl,idx]){
  const eq=state.gear.equipped, o=(eq[sl]||[]).map(u=>state.gear.owned.find(x=>x.uid===u)).filter(Boolean)[idx];
  if(o){ const it=GEAR.byId[o.item]; return `<button class="dslot t-${it.tier}" data-a="slotOpen" data-v="${sl}" data-i="${idx}" aria-label="${esc(grName(it))}"><span class="dart">${gearArt(sl)}</span><span class="dtx"><b>${esc(grName(it))}</b><span class="dst">${grAttrs(o).map(a=>`+${a.val} ${t("hs_"+a.stat)}`).join(" · ")}</span></span></button>`; }
  return `<button class="dslot empty" data-a="slotOpen" data-v="${sl}" data-i="${idx}" aria-label="${t("gr_s_"+sl)}"><span class="dart">${gearArt(sl)}</span><span class="dtx"><b>${t("gr_s_"+sl)}</b></span></button>`;
}
function slotPicker(sl,idx){
  const eq=state.gear.equipped, cur=(eq[sl]||[]).map(u=>state.gear.owned.find(x=>x.uid===u)).filter(Boolean)[idx];
  const eqSet=new Set(Object.values(eq).flat());
  const bag=state.gear.owned.filter(o=>GEAR.byId[o.item].slot===sl&&!eqSet.has(o.uid)).sort((a,b)=>GEAR.tierIdx[GEAR.byId[b.item].tier]-GEAR.tierIdx[GEAR.byId[a.item].tier]);
  openModal(`<h2>${t("gr_s_"+sl)}</h2>${cur?`<h3>${ico("shield")} ${t("gr_equipped")}</h3><div class="gslots">${grCard(cur,`<button class="btn sm soft" data-a="grEquip" data-id="${cur.uid}">${t("gr_unequip")}</button>`)}</div>`:""}
    ${bag.length?`<h3 style="margin-top:12px">${ico("bag")} ${t("gr_bag")}</h3><div class="gslots">${bag.map(o=>grCard(o,`<button class="btn sm gold" data-a="grEquip" data-id="${o.uid}">${t("gr_equip")}</button>`)).join("")}</div>`:`<p class="muted">${t("ch_slotNone")}</p>`}
    <div class="acts"><button class="btn" data-a="close">${t("m_cancel")}</button></div>`);
}
function vLoadout(){
  if(GEAR_ERR) return `<div class="card"><p class="muted">${t("adv_loadErr")}</p></div>`;
  if(!GEAR){ if(!grLoading){ grLoading=true; loadGear(); } return `<div class="card"><p class="muted">${t("adv_loading")}</p></div>`; }
  const eq=state.gear.equipped, eqSet=new Set(Object.values(eq).flat());
  let h=`<div class="card stage"><div class="row heroh"><h3 class="grow">${ico("shield")} ${t("gr_equipped")}</h3><button class="cardbtn inl" data-a="card" data-id="hero">${ico("download")}<span>${t("cd_heroT")}</span></button></div><div class="av big">${avatarSVG("hero")}</div><div class="dgrid">${[...DOLL_L,...DOLL_R].map(dollSlot).join("")}</div>
    <p class="muted" style="text-align:center;margin:8px 0 0">${t("ch_dollHint")}</p></div>`;
  const flt=fltOf("bag"), all=state.gear.owned.filter(o=>!eqSet.has(o.uid)), slotsIn=[...new Set(all.map(o=>GEAR.byId[o.item].slot))];
  const bag=all.filter(o=>flt==="all"||GEAR.byId[o.item].slot===flt).sort((a,b)=>GEAR.tierIdx[GEAR.byId[b.item].tier]-GEAR.tierIdx[GEAR.byId[a.item].tier]), pg=pageList("bag",bag);
  return h+`<div class="card"><h3>${ico("bag")} ${t("gr_bag")}</h3>${all.length>3?fltBar("bag",slotsIn.map(sl=>[sl,t("gr_s_"+sl)])):""}${bag.length?`<div class="gslots">${pg.items.map(o=>grCard(o,`<button class="btn sm" data-a="grEquip" data-id="${o.uid}">${t("gr_equip")}</button>`)).join("")}</div>${pg.btn}`:`<p class="muted">${t("gr_bagEmpty")}</p>`}</div>`;
}
