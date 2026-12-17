"use strict";
/* Clothes for the "Me" character (owner naming: "ملابس"). Cosmetic only: never XP, level or progress. The face stays blank: the only
   face item is a glasses FRAME with no eyes behind it. Each item is for boys ("m"), girls ("f") or both ("u"); you can only see,
   buy and wear items for your current gender, but what you own stays saved, so switching back brings it back.
   Items open by level (free) or are bought with threads, a currency earned from 100% real actions (1 thread per 5 XP of the same
   action types that give garden seeds; it is its own wallet). state.looks = {owned:[{id,ts}], worn:{slot:{id,ts}}} ("" = taken off). */
const LOOK_SLOTS = ["head","face","neck","outfit","back","hand","feet"];
const THREAD_PER_XP = 5;
const LOOKS = [
  {id:"cap",slot:"head",g:"u",lvl:4},{id:"beanie",slot:"head",g:"u",price:40},{id:"straw",slot:"head",g:"u",price:50},
  {id:"curly",slot:"head",g:"m",price:60},{id:"flowerpin",slot:"head",g:"f",price:40},{id:"ribbon",slot:"head",g:"f",price:50},{id:"tiara",slot:"head",g:"f",price:120},
  {id:"glassesRound",slot:"face",g:"u",price:50},{id:"glassesSquare",slot:"face",g:"u",lvl:12},
  {id:"scarf",slot:"neck",g:"u",lvl:8},
  {id:"vest",slot:"outfit",g:"m",price:80},{id:"dress",slot:"outfit",g:"f",price:120},
  {id:"bag",slot:"back",g:"u",price:60},{id:"wingsLight",slot:"back",g:"u",lvl:25},{id:"wingsDark",slot:"back",g:"u",price:300},
  {id:"umbrella",slot:"hand",g:"u",price:70},
  {id:"sneakers",slot:"feet",g:"u",lvl:3},{id:"boots",slot:"feet",g:"u",price:60}
];
const lookById = id => LOOKS.find(x=>x.id===id);
const looksOwned = () => (state.looks&&state.looks.owned)||[];
const lookGenderOK = (it,g) => it.g==="u"||it.g===(g==="f"?"f":"m");
const threadsEarned = () => Math.floor(state.log.reduce((a,e)=>a+(SEED_TYPES.includes(e.type)?(e.xp||0):0),0)/THREAD_PER_XP);
const threads = () => Math.max(0, threadsEarned()-looksOwned().reduce((a,b)=>a+(b.price||0),0));
function lookHave(it){ return it.lvl?levelInfo(xpTotal()).lvl>=it.lvl:looksOwned().some(b=>b.id===it.id); }
const lookWorn = slot => { const w=state.looks&&state.looks.worn&&state.looks.worn[slot]; const it=w&&w.id&&lookById(w.id); return it&&it.slot===slot&&lookGenderOK(it,(state.char||{}).gender)?it:null; };
function lookBuy(id){
  const it=lookById(id); if(!it||!it.price||looksOwned().some(b=>b.id===id)||!lookGenderOK(it,state.char.gender)) return;
  if(threads()<it.price){ toast(t("lk_noThreads")); return; }
  state.looks.owned=looksOwned().concat([{id,price:it.price,ts:Date.now()}]);
  toast(t("lk_bought",{n:t("lk_"+id)})); afterChange();
}
function lookWear(id){
  const it=lookById(id); if(!it||!lookHave(it)||!lookGenderOK(it,state.char.gender)) return;
  const cur=lookWorn(it.slot);
  state.looks.worn[it.slot]={id:cur&&cur.id===id?"":id,ts:Date.now()}; save(); render();
}
/* ---- art on the 200x300 avatar; f = female (covered head, long robe) ---- */
const LK_ART = {
  cap:f=>{ const y=f?-3:0; return `<path d="M73 ${50+y} C72 ${24+y} 128 ${24+y} 127 ${50+y} C112 ${44+y} 88 ${44+y} 73 ${50+y}Z" fill="#2b5fa8" stroke="#1d3f73" stroke-width="2"/><path d="M118 ${46+y} Q142 ${46+y} 146 ${52+y} Q130 ${52+y} 118 ${50+y}Z" fill="#1d3f73"/>`; },
  beanie:f=>{ const y=f?-3:0; return `<path d="M72 ${50+y} C70 ${20+y} 130 ${20+y} 128 ${50+y}Z" fill="#c24a3a"/><rect x="71" y="${44+y}" width="58" height="9" rx="4" fill="#e8b04a"/><circle cx="100" cy="${19+y}" r="5" fill="#e8b04a"/>`; },
  straw:f=>{ const y=f?-3:0; return `<ellipse cx="100" cy="${47+y}" rx="46" ry="9" fill="#d8b86a" stroke="#b08a3a" stroke-width="2"/><path d="M74 ${46+y} C74 ${20+y} 126 ${20+y} 126 ${46+y}Z" fill="#e6c987"/><rect x="74" y="${38+y}" width="52" height="6" fill="#8a4a2a"/>`; },
  curly:()=>`<g fill="#2d2420">${[[76,44,9],[86,36,10],[100,32,11],[114,36,10],[124,44,9],[72,56,7],[128,56,7]].map(a=>`<circle cx="${a[0]}" cy="${a[1]}" r="${a[2]}"/>`).join("")}</g>`,
  flowerpin:()=>`<g><circle cx="80" cy="46" r="6" fill="#d9729b"/><circle cx="74" cy="42" r="4" fill="#e8a0b8"/><circle cx="86" cy="41" r="4" fill="#e8a0b8"/><circle cx="80" cy="46" r="2.5" fill="#e8b04a"/></g>`,
  ribbon:()=>`<g fill="#c24a5a"><path d="M100 36 L82 28 L82 44Z"/><path d="M100 36 L118 28 L118 44Z"/><circle cx="100" cy="36" r="4.5" fill="#e8b04a"/></g>`,
  tiara:()=>`<path d="M78 46 L84 32 L92 42 L100 28 L108 42 L116 32 L122 46Z" fill="#e8b04a" stroke="#b8862a" stroke-width="1.5"/>`,
  glassesRound:()=>`<g fill="none" stroke="#2b2b2b" stroke-width="2.4"><circle cx="89" cy="64" r="9"/><circle cx="111" cy="64" r="9"/><path d="M98 63h4M80 62 74 60M120 62 126 60"/></g>`,
  glassesSquare:()=>`<g fill="none" stroke="#8a5a2b" stroke-width="2.6"><rect x="79" y="57" width="19" height="14" rx="3"/><rect x="102" y="57" width="19" height="14" rx="3"/><path d="M98 62h4M79 60 73 58M121 60 127 58"/></g>`,
  scarf:()=>`<path d="M80 96 Q100 108 120 96 L122 106 Q100 118 78 106Z" fill="#c24a3a"/><path d="M112 106 L120 136 L108 134 L104 110Z" fill="#a83a2c"/>`,
  vest:()=>`<path d="M72 100 L128 100 L134 186 L66 186Z" fill="#3a3f4a"/><path d="M100 100V186" stroke="#e8b04a" stroke-width="2"/><circle cx="106" cy="130" r="2" fill="#e8b04a"/><circle cx="106" cy="150" r="2" fill="#e8b04a"/>`,
  dress:()=>`<path d="M66 130 L134 130 L154 276 Q100 288 46 276Z" fill="#8a4a6a"/><path d="M46 262 Q100 274 154 262 L154 276 Q100 288 46 276Z" fill="#e8b04a" opacity=".85"/><path d="M100 130V270" stroke="#00000030" stroke-width="2"/>`,
  bag:f=>`<path d="M76 100 L132 188" stroke="#6b4a2a" stroke-width="5"/><rect x="${f?128:122}" y="176" width="28" height="34" rx="7" fill="#8a5d32" stroke="#5a3a1c" stroke-width="2"/><path d="M${f?132:126} 186h20" stroke="#e8b04a" stroke-width="2"/>`,
  wingsLight:()=>`<path d="M72 108 C18 70 6 150 44 196 C52 168 64 150 76 140Z" fill="#f2efe6" stroke="#e8b04a" stroke-width="2"/><path d="M128 108 C182 70 194 150 156 196 C148 168 136 150 124 140Z" fill="#f2efe6" stroke="#e8b04a" stroke-width="2"/><path d="M30 120 C36 150 44 170 50 184M170 120 C164 150 156 170 150 184" stroke="#e8b04a" stroke-width="1.5" fill="none"/>`,
  wingsDark:()=>`<path d="M72 108 C10 60 -2 150 40 204 C50 172 62 152 76 140Z" fill="#3a2a4a" stroke="#6a4a8a" stroke-width="2"/><path d="M128 108 C190 60 202 150 160 204 C150 172 138 152 124 140Z" fill="#3a2a4a" stroke="#6a4a8a" stroke-width="2"/>`,
  umbrella:()=>`<path d="M148 120 V232" stroke="#6b4a2a" stroke-width="4"/><path d="M112 120 Q148 74 184 120Z" fill="#c24a5a" stroke="#8a2a3a" stroke-width="2"/><path d="M130 120 Q148 100 166 120" fill="none" stroke="#8a2a3a"/>`,
  sneakers:f=>f?`<ellipse cx="86" cy="288" rx="13" ry="6" fill="#f2efe6" stroke="#8a8576" stroke-width="1.5"/><ellipse cx="114" cy="288" rx="13" ry="6" fill="#f2efe6" stroke="#8a8576" stroke-width="1.5"/>`:`<rect x="70" y="264" width="30" height="14" rx="6" fill="#f2efe6" stroke="#8a8576" stroke-width="1.5"/><rect x="100" y="264" width="30" height="14" rx="6" fill="#f2efe6" stroke="#8a8576" stroke-width="1.5"/>`,
  boots:f=>f?`<ellipse cx="86" cy="288" rx="13" ry="6" fill="#6b4a2a"/><ellipse cx="114" cy="288" rx="13" ry="6" fill="#6b4a2a"/>`:`<rect x="72" y="254" width="26" height="24" rx="6" fill="#6b4a2a"/><rect x="102" y="254" width="26" height="24" rx="6" fill="#6b4a2a"/>`
};
/* 'back' goes behind the body; 'front' is drawn after the body and head */
function lookLayers(part,f){
  const order=part==="back"?["back"]:["outfit","neck","feet","head","face","hand"];
  return order.map(sl=>{ const it=lookWorn(sl); return it&&LK_ART[it.id]?`<g class="lk lk-${it.id}">${LK_ART[it.id](f)}</g>`:""; }).join("");
}
function vLooksShop(){
  const g=state.char.gender, mine=LOOKS.filter(i=>lookGenderOK(i,g)), own=new Set(looksOwned().map(b=>b.id));
  const cell=it=>{ const has=lookHave(it), ok=threads()>=(it.price||0);
    return `<div class="item"><div class="row"><b class="grow">${t("lk_"+it.id)}</b><span class="chip">${t("lk_slot_"+it.slot)}</span></div>
      <div class="row"><span class="muted grow">${has?(it.lvl?t("lk_byLevel"):t("wd_owned")):it.lvl?t("lk_needLvl",{n:it.lvl}):`${it.price} ${t("lk_threadWord")}`}</span>${has||it.lvl?"":`<button class="btn gold sm" data-a="lkBuy" data-id="${it.id}" ${ok?"":"disabled"}>${t("sh_buy")}</button>`}</div></div>`; };
  return `<div class="card"><div class="row"><h3 class="grow">${t("lk_shopT")}</h3><span class="coins" aria-label="${t("lk_threadWord")}">${ico("spark")} <b>${threads()}</b></span></div>
    <p class="muted">${t("lk_shopNote")}</p><div class="grid">${mine.map(cell).join("")}</div></div>`;
}
function vWardrobe(){
  const g=state.char.gender;
  const rows=LOOK_SLOTS.map(sl=>{ const list=LOOKS.filter(i=>i.slot===sl&&lookGenderOK(i,g)&&lookHave(i)); if(!list.length) return "";
    const cur=lookWorn(sl);
    return `<div class="lkrow"><b>${t("lk_slot_"+sl)}</b><div class="rw">${list.map(i=>`<button class="chip ${cur&&cur.id===i.id?"on":""}" data-a="lkWear" data-id="${i.id}" aria-pressed="${!!(cur&&cur.id===i.id)}">${t("lk_"+i.id)}</button>`).join("")}</div></div>`; }).join("");
  return `<div class="card"><div class="row"><h3 class="grow">${t("lk_mine")}</h3><button class="btn sm" data-a="lkShop">${t("lk_toShop")}</button></div>${rows||`<p class="muted">${t("lk_none")}</p>`}<p class="muted">${t("lk_note")}</p></div>`;
}
