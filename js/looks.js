"use strict";
/* Clothes for the "Me" character (owner naming: "ملابس"). Cosmetic only: never XP, level or progress. The face stays blank: the only
   face item is a glasses FRAME with no eyes behind it. Each item is for boys ("m"), girls ("f") or both ("u"); you can only see,
   buy and wear items for your current gender, but what you own stays saved, so switching back brings it back.
   Items open by level (free) or are bought with threads, a currency earned from 100% real actions (1 thread per coin earned by
   the same action types that give garden seeds; it is its own wallet). state.looks = {owned:[{id,ts}], worn:{slot:{id,ts}}} ("" = taken off). */
const LOOK_SLOTS = ["head","face","neck","outfit","back","hand","feet"];
const LOOKS = [
  {id:"cap",slot:"head",g:"u",lvl:4},{id:"beanie",slot:"head",g:"u",price:100},{id:"straw",slot:"head",g:"u",price:125},
  {id:"curly",slot:"head",g:"m",price:150},{id:"flowerpin",slot:"head",g:"f",price:100},{id:"ribbon",slot:"head",g:"f",price:125},{id:"tiara",slot:"head",g:"f",price:300},
  {id:"glassesRound",slot:"face",g:"u",price:125},{id:"glassesSquare",slot:"face",g:"u",lvl:12},
  {id:"scarf",slot:"neck",g:"u",lvl:8},
  {id:"vest",slot:"outfit",g:"m",price:200},{id:"dress",slot:"outfit",g:"f",price:300},
  {id:"bag",slot:"back",g:"u",price:150},{id:"wingsLight",slot:"back",g:"u",lvl:25},{id:"wingsDark",slot:"back",g:"u",price:750},
  {id:"umbrella",slot:"hand",g:"u",price:175},
  {id:"sneakers",slot:"feet",g:"u",lvl:3},{id:"boots",slot:"feet",g:"u",price:150}
];
const lookById = id => LOOKS.find(x=>x.id===id);
const looksOwned = () => (state.looks&&state.looks.owned)||[];
const lookGenderOK = (it,g) => it.g==="u"||it.g===(g==="f"?"f":"m");
const threadsEarned = () => realCoinsEarned();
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
  const g=state.char.gender, flt=fltOf("ls"), allm=LOOKS.filter(i=>lookGenderOK(i,g)), slots=LOOK_SLOTS.filter(sl=>allm.some(i=>i.slot===sl));
  const mine=allm.filter(i=>flt==="all"||i.slot===flt).sort((a,b)=>(b.price||b.lvl*60||0)-(a.price||a.lvl*60||0)), pg=pageList("ls",mine);
  const cell=it=>{ const has=lookHave(it), ok=threads()>=(it.price||0);
    return `<div class="item"><div class="row">${lookThumb(it)}<b class="grow">${t("lk_"+it.id)}</b><span class="chip">${t("lk_slot_"+it.slot)}</span></div>
      <div class="row"><span class="muted grow">${has?(it.lvl?t("lk_byLevel"):t("wd_owned")):it.lvl?t("lk_needLvl",{n:it.lvl}):`${it.price} ${t("lk_threadWord")}`}</span>${has||it.lvl?"":`<button class="btn gold sm" data-a="lkBuy" data-id="${it.id}" ${ok?"":"disabled"}>${t("sh_buy")}</button>`}</div></div>`; };
  return `<div class="card"><div class="row"><h3 class="grow">${ico("bag")} ${t("lk_shopT")}</h3><span class="coins" aria-label="${t("lk_threadWord")}">${ico("spark")} <b>${threads()}</b></span></div>
    <p class="muted shopnote">${t("lk_shopNote")}</p>${fltBar("ls",slots.map(sl=>[sl,t("lk_slot_"+sl)]))}<div class="grid">${pg.items.map(cell).join("")}</div>${pg.btn}</div>`;
}
const LK_VB = {head:"46 8 108 60",face:"62 48 76 34",neck:"64 88 72 56",outfit:"36 94 128 196",back:"0 56 200 164",hand:"104 66 96 176",feet:"56 242 88 52"};
/* a small picture of the piece, drawn from the same art that goes on the avatar (so you see it before you wear it) */
function lookThumb(it){
  const f=(state.char||{}).gender==="f", art=LK_ART[it.id]; if(!art) return "";
  return `<svg class="lkth" viewBox="${LK_VB[it.slot]}" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">${art(f)}</svg>`;
}
/* "My clothes": a tile that opens the wardrobe. Level gear (sash, satchel, cloak, star) lives here too. */
function vWardrobe(){
  const g=state.char.gender, open=ui.meSec==="clothes", lvl=levelInfo(xpTotal()).lvl;
  const owned=LOOKS.filter(i=>lookGenderOK(i,g)&&lookHave(i)), worn=LOOK_SLOTS.map(sl=>lookWorn(sl)).filter(Boolean);
  const head=`<button class="secbtn ${open?"open":""}" data-a="meSec" data-id="clothes" aria-expanded="${open}"><span class="sbi">${ico("person")}</span><span class="sbt"><b>${t("lk_mine")}</b><small>${t("me_clothesN",{n:owned.length+[3,5,10,20].filter(l=>lvl>=l).length})}</small></span><span class="sbw">${worn.slice(0,3).map(lookThumb).join("")}</span><span class="sbc" aria-hidden="true"></span></button>`;
  if(!open) return `<div class="card secc">${head}</div>`;
  const flt=fltOf("wd"), gearList=[3,5,10,20].filter(l=>lvl>=l);
  const slots=LOOK_SLOTS.filter(sl=>owned.some(i=>i.slot===sl));
  let list=owned.filter(i=>flt==="all"||i.slot===flt).sort((a,b)=>(b.price||b.lvl*60||0)-(a.price||a.lvl*60||0));
  const pg=pageList("wd",list), gears=(flt==="all"||flt==="gear")?gearList:[];
  const cell=i=>{ const cur=lookWorn(i.slot); return `<button class="lkitem ${cur&&cur.id===i.id?"on":""}" data-a="lkWear" data-id="${i.id}" aria-pressed="${!!(cur&&cur.id===i.id)}">${lookThumb(i)}<span>${t("lk_"+i.id)}</span></button>`; };
  const gcell=l=>`<div class="lkitem gear on">${lgArt(l)}<span>${t("g_"+l)}</span><small>${t("c_level",{n:l})}</small></div>`;
  const opts=slots.map(sl=>[sl,t("lk_slot_"+sl)]).concat(gearList.length?[["gear",t("lk_gearChip")]]:[]);
  const body=(flt==="gear"?"":pg.items.map(cell).join(""))+gears.map(gcell).join("");
  return `<div class="card secc">${head}<div class="secbody">${fltBar("wd",opts)}${body?`<div class="lkgrid">${body}</div>`:`<p class="muted">${t("lk_none")}</p>`}${flt==="gear"?"":pg.btn}</div></div>`;
}
