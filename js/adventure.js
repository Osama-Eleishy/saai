"use strict";
/* Journey: world map, regions, quests, scene art (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== العرض ====================== */
const $ = id => document.getElementById(id);
/* ====================== المغامرة ======================
   المحتوى مكتوب مسبقًا (content/*.json). الخطوات بتتحسب من السجل (مش مخزّنة): أول 5 إنجازات حقيقية في اليوم، كل واحد بسمته.
   المكافآت: صفحات يوميات وفوانيس بس — مش XP ولا عملات ولا مستوى. الزلّة ما بتكلّف خطوات. */
const ADV_MAX_PER_DAY = 5;
/* two stories with the same engine: the Islam track (content/path-m*.json) and the general track (valley + hills). Chosen by state.char.faith. */
const ADV_TRACKS = {
  islam:{files:["content/path-m1.json","content/path-m2.json"], regions:[{id:"valley",hub:"m1_02",start:"m1_01",lv:[1,5]},{id:"ember",hub:"m2_02",start:"m2_01",lv:[6,10]}]},
  other:{files:["content/lantern-valley.json","content/ember-hills.json"], regions:[{id:"valley",hub:"n02",start:"n01",lv:[1,5]},{id:"ember",hub:"r2_02",start:"r2_01",lv:[6,10]}]}
};
const advTrackId = () => (state.char&&state.char.faith==="islam")?"islam":"other";
let ADV_REGIONS = ADV_TRACKS.other.regions;
let ADV = null, ADV_ERR = false, advLoading = false;
function advReset(){ ADV=null; ADV_ERR=false; advLoading=false; ui.dlg=null; ui.advView="home"; ui.mapRegion=null; }
async function loadAdv(){
  if(!ABIL&&!ABIL_ERR&&!abLoading){ abLoading=true; await loadAbil(); }   // trials and gates use ability effects
  if(!GEAR&&!GEAR_ERR&&!grLoading){ grLoading=true; await loadGear(); }   // trials may check gear power
  try{
    const tk=ADV_TRACKS[advTrackId()];
    const r=await fetch(tk.files[0]); if(!r.ok) throw new Error("http"); const d=await r.json();
    d.refs=d.refs||{}; d.guides={valley:d.companion}; d.titles={valley:d.title};
    for(const f of tk.files.slice(1)){   // further regions are optional: a missing file never breaks the first region
      try{ const rr=await fetch(f); if(!rr.ok) continue; const m=await rr.json();
        d.nodes.push(...m.nodes); Object.assign(d.lore,m.lore); Object.assign(d.refs,m.refs||{});
        const rg=(m.nodes.find(n=>n.region)||{}).region||"ember"; d.guides[rg]=m.companion||d.companion; d.titles[rg]=m.title;
        const from=m.entry&&d.nodes.find(n=>n.id===m.entry.from); if(from){ from.choices.push(m.entry.choice); from.endRegion=true; }
      }catch(e){}
    }
    d.byId=Object.fromEntries(d.nodes.map(n=>[n.id,n])); ADV_REGIONS=tk.regions;
    if(state.adventure.pos&&!d.byId[state.adventure.pos]) state.adventure.pos=null;   // progress made in the other story starts this one from its beginning
    ADV=d; ui.playNode=state.adventure.pos||d.start; advMark(state.adventure.pos||d.start);
  }
  catch(e){ ADV_ERR=true; }
  advLoading=false; if(ui.tab==="adv") render();
}
const advTxt = o => o ? (o[lang]||o.ar||"") : "";
function advEarned(){
  const per={}, by={}; ATTRS.forEach(a=>by[a.id]=0);
  state.log.slice().sort((a,b)=>(a.ts||0)-(b.ts||0)).forEach(e=>{
    if(!(e.type==="done"||e.type==="resist")||!(e.attr in by)) return;
    per[e.date]=(per[e.date]||0)+1; if(per[e.date]<=ADV_MAX_PER_DAY) by[e.attr]++;
  });
  return {by, today:Math.min(per[today()]||0,ADV_MAX_PER_DAY)};
}
function advAvail(){
  const e=advEarned().by, o={}; ATTRS.forEach(a=>o[a.id]=e[a.id]-state.adventure.spent.filter(s=>s.attr===a.id).length);
  ATTRS.forEach(a=>{ if(o[a.id]<0) o[a.id]=0; }); return o;
}
const advTotal = av => ATTRS.reduce((s,a)=>s+av[a.id],0);
const advHas = (type,id) => state.adventure.items.some(x=>x.type===type&&x.id===id);
/* lanterns/embers count only for the story that is loaded, so switching story never carries lights from the other one */
const advOwn = type => { const ids=ADV?new Set(ADV.nodes.filter(n=>n.reward&&n.reward.type===type).map(n=>n.reward.id)):null; return state.adventure.items.filter(x=>x.type===type&&(!ids||ids.has(x.id))).length; };
const advEmbers = () => advOwn("ember");
const advLanterns = () => advOwn("lantern");
/* Optional trials may ask for a hero stat or gear power. The main path never does. */
function advHint(c){
  const um=advUnmet(c), cost=c.cost;
  if(c.requires&&c.requires.seen&&!advSeen(c.requires.seen)) return t("adv_gateSeen");
  if(c.requires&&c.requires.level&&levelInfo(xpTotal()).lvl<c.requires.level) return t("adv_gateLevel",{n:c.requires.level});
  if(c.requires&&c.requires.lanterns&&advLanterns()<c.requires.lanterns) return t("adv_gate",{n:c.requires.lanterns});
  if(c.requires&&c.requires.embers&&advEmbers()<c.requires.embers) return t("adv_gateEmber",{n:c.requires.embers});
  if(um.length) return um.map(u=>t("adv_stat",{s:t("hs_"+u.stat),n:u.need,h:u.have,a:t("a_"+advAttrOfStat(u.stat))})).join(" ");
  return cost&&cost.attr?t("adv_need",{a:attrName(cost.attr)}):t("adv_needAny");
}
function advUnmet(c){
  const r=c.requires||{}, out=[];
  if(r.stat){ const hs=heroStats(); Object.entries(r.stat).forEach(([k,v])=>{ if((hs[k]||{total:0}).total<v) out.push({stat:k,need:v,have:(hs[k]||{total:0}).total}); }); }
  return out;
}
const advSeen = id => (state.adventure.visited||[]).includes(id);
const advMark = id => { if(id && !advSeen(id)) state.adventure.visited.push(id); };
const advFree = c => !!c.next && advSeen(c.next);   // a place you already paid to enter can be re-entered for free
const advHubOf = node => ADV.nodes.find(n=>n.hub && (n.region||"valley")===(node.region||"valley"));
const advCan = c => {
  const av=advAvail(), cost=c.cost;
  if(c.requires&&c.requires.seen&&!advSeen(c.requires.seen)) return false;
  if(c.requires&&c.requires.level&&levelInfo(xpTotal()).lvl<c.requires.level) return false;
  if(c.requires&&c.requires.lanterns&&advLanterns()<c.requires.lanterns) return false;
  if(c.requires&&c.requires.embers&&advEmbers()<c.requires.embers) return false;
  if(advUnmet(c).length) return false;
  if(!cost||advFree(c)) return true;
  return cost.attr ? av[cost.attr]>=cost.steps : advTotal(av)>=cost.steps;
};
/* Campaign rewards only: gold, gear, ability offers, journal pages. Never XP, coins or level (hard rule 1). */
function advCollect(r){
  if(Array.isArray(r)){ r.forEach(advCollect); return; }
  if(!r||advHas(r.type,r.id)) return;
  if(r.type==="gear"){
    if(!GEAR) return;
    const u="quest:"+r.id;
    if(!state.gear.owned.some(o=>o.uid===u)){
      const it=grPick(r.tier,seedRng((state.charId||"c")+":quest:"+r.id));
      state.gear.owned.push({uid:u,item:it.id,lvl:levelInfo(xpTotal()).lvl,ts:Date.now(),src:"quest"}); toast(t("adv_gearGot",{x:grName(it)}));
    }
    state.adventure.items.push({type:"gear",id:r.id,ts:Date.now()}); return;
  }
  if(r.type==="ability"){ state.adventure.items.push({type:"ability",id:r.id,kind:r.kind,ts:Date.now()}); toast(t("adv_abGot")); return; }
  state.adventure.items.push(r.type==="gold"?{type:r.type,id:r.id,amt:Math.max(0,Math.min(+r.amt||0,100)),ts:Date.now()}:{type:r.type,id:r.id,ts:Date.now()});
  if(r.type==="lore") toast(t("adv_got",{x:advTxt(ADV.lore[r.id]&&ADV.lore[r.id].title)}));
  else if(r.type==="lantern"||r.type==="ember") toast(t("adv_lit"));
  else if(r.type==="gold") toast(t("adv_gold",{n:Math.min(+r.amt||0,100)}));
}
function advStep(c){
  if(c.cost && !advFree(c)){
    let n=c.cost.steps; const av=advAvail();
    while(n-->0){
      const attr=c.cost.attr||ATTRS.slice().sort((a,b)=>av[b.id]-av[a.id])[0].id;
      state.adventure.spent.push({id:uid(),attr,ts:Date.now()}); av[attr]--;
    }
  }
  advCollect(c.reward); advCollect(c.rewards);
  const nx=ADV.byId[c.next]||{};
  state.adventure.pos=c.next; ui.playNode=c.next; advMark(c.next); advCollect(nx.reward); advCollect(nx.bonus);
  if(nx.hub){ ui.advView="map"; ui.mapRegion=advRegionIdxOfNode(nx); }   // arriving at a crossroads shows its map
  save(); render(); window.scrollTo(0,0);
}
function advGo(nodeId,choiceId){
  if(!ADV) return;
  const pos=state.adventure.pos||ADV.start, node=ADV.byId[pos]; if(!node||pos!==nodeId) return;
  const c=node.choices.find(x=>x.id===choiceId); if(!c||!advCan(c)) return;
  advStep(c);
}
function advHub(){
  const n=ADV&&ADV.byId[state.adventure.pos||ADV.start], hb=n&&advHubOf(n); if(!hb) return;
  ui.fight=null; ui.advView="map"; ui.mapRegion=advRegionIdxOfNode(hb);
  if(n.side&&advHas("trial",n.id)){ const b=n.choices.find(x=>x.next===hb.id); if(b){ advStep(b); return; } }   // a won quest pays out on the way back
  state.adventure.pos=hb.id; advMark(hb.id); save(); render(); window.scrollTo(0,0);
}
function advQuestStart(id){
  const q=ADV.nodes.find(n=>n.id===id); if(!q) return;
  const hub=ADV.nodes.find(n=>n.hub&&advSeen(n.id)&&n.choices.some(c=>c.next===id)), c=hub&&hub.choices.find(x=>x.next===id);
  if(!c||!advCan(c)) return;
  ui.fight=null; ui.advView="story"; advStep(c);
}
/* ====================== رسومات المغامرة (SVG خفيفة، حروف سودا وذهب) ======================
   قواعد: مفيش ملامح وش أبدًا (سِراج وشه فاضي)، ملابس واسعة، الذهب مصدر الضوء الوحيد. رسم أصلي بالكامل. */
const ART_BG = '<defs><radialGradient id="gl"><stop offset="0" stop-color="#f6d38a" stop-opacity=".55"/><stop offset="1" stop-color="#dba84a" stop-opacity="0"/></radialGradient><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#241b0e"/><stop offset="1" stop-color="#0c0a08"/></linearGradient></defs><rect width="320" height="140" fill="url(#sk)"/>';
const artDunes = '<path d="M0 96 Q60 78 120 94 T240 90 T320 96 V140H0z" fill="#15120e"/><path d="M0 118 Q80 102 160 116 T320 112 V140H0z" fill="#1f1a13"/>';
const artLan = (x,y,lit,k=1) => `<g transform="translate(${x} ${y}) scale(${k})">${lit?'<circle class="gl" r="26" cy="-4" fill="url(#gl)"/>':''}<path d="M-3-12h6M-1.5-12v-3.5M1.5-12v-3.5" stroke="${lit?"#dba84a":"#5b4a30"}" fill="none" stroke-width="1.3" stroke-linecap="round"/><rect x="-5.5" y="-12" width="11" height="15" rx="4" fill="${lit?"#f6d38a":"#15120e"}" stroke="${lit?"#dba84a":"#5b4a30"}" stroke-width="1.5"/></g>`;
const artSiraj = (x,y,k=1) => `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-26C-9-26-12-14-12-4L-15 22H15L12-4C12-14 9-26 0-26z" fill="#2a2013" stroke="#5b4a30" stroke-width="1.2"/><ellipse cx="0" cy="-12" rx="5.5" ry="7.5" fill="#0c0a08"/><g class="sway">${artLan(17,4,true,.9)}</g></g>`;
/* each map has its own guide: faceless like everyone, a different outfit and what he carries */
const artGuide = (look,x,y,k=1) => look==="staff"
  ? `<g transform="translate(${x} ${y}) scale(${k})"><path d="M0-26C-9-26-12-14-12-4L-15 22H15L12-4C12-14 9-26 0-26z" fill="#27301f" stroke="#5f6b3c" stroke-width="1.2"/><path d="M-8-17Q0-30 8-17Q0-12-8-17z" fill="#3b4226" stroke="#5f6b3c"/><ellipse cx="0" cy="-12" rx="5" ry="6.5" fill="#0c0a08"/><g class="sway"><path d="M18-30V24" stroke="#8a6a3a" stroke-width="2.4" stroke-linecap="round"/><circle cx="18" cy="-31" r="2.4" fill="#dba84a"/></g></g>`
  : artSiraj(x,y,k);
const advGuide = node => (ADV&&ADV.guides&&(ADV.guides[node.region||"valley"]||ADV.guides.valley))||(ADV&&ADV.companion)||{id:"",look:"lantern"};
const ART = {
  valley:(c)=>`${artDunes}<path d="M-10 132 Q110 112 170 104 T330 96" stroke="#3a3024" stroke-width="10" fill="none" stroke-linecap="round"/>`+[0,1,2,3,4,5].map(i=>artLan(40+i*44,92-(i%2)*6+(i>2?-4:0),c.lanterns>i)).join(""),
  spring:(c)=>`${artDunes}<ellipse cx="160" cy="108" rx="${c.lit?78:46}" ry="${c.lit?13:8}" fill="#1a2823"/>${c.lit?'<ellipse class="rip" cx="160" cy="108" rx="40" ry="5" fill="none" stroke="#dba84a" stroke-opacity=".5"/><ellipse class="rip" cx="160" cy="108" rx="62" ry="9" fill="none" stroke="#dba84a" stroke-opacity=".25"/>':'<ellipse cx="128" cy="103" rx="7" ry="4" fill="#3a3024"/><ellipse cx="190" cy="106" rx="9" ry="4" fill="#3a3024"/><ellipse cx="170" cy="101" rx="5" ry="3" fill="#3a3024"/>'}<path d="M226 104v-26M232 106v-20M220 106v-16" stroke="#2f4a3c" stroke-width="2" stroke-linecap="round"/>${artLan(256,84,c.lit)}`,
  library:(c)=>`${artDunes}<path d="M110 118V72a50 50 0 0 1 100 0v46z" fill="#0f0d0a" stroke="#5b4a30" stroke-width="1.5"/><path d="M122 118V74a38 38 0 0 1 76 0v44z" fill="#1a150e"/><g stroke="#3a3024" stroke-width="1.5"><path d="M128 92h64M128 106h64"/></g><g fill="#5b4a30">${[0,1,2,3,4].map(i=>`<rect x="${132+i*11}" y="82" width="6" height="10" rx="1"/>`).join("")}${[0,1,2,3].map(i=>`<rect x="${136+i*12}" y="96" width="7" height="10" rx="1"/>`).join("")}</g>${c.lit?'':'<path d="M96 120 Q160 96 224 120z" fill="#241d12"/>'}${artLan(160,60,c.lit,1.1)}`,
  market:(c)=>`${artDunes}${[78,160,242].map((x,i)=>`<path d="M${x-34} 112 L${x} 76 L${x+34} 112z" fill="${i===1?"#241d12":"#1c170f"}" stroke="#5b4a30" stroke-width="1.4"/><path d="M${x-34} 112h68" stroke="#3a3024" stroke-width="3"/>`).join("")}<path d="M60 70 Q160 56 260 70" stroke="#5b4a30" fill="none" stroke-width="1.2"/>${artLan(110,68,c.lit)}${artLan(210,68,c.lit)}${artLan(160,62,c.lit,1.15)}`,
  hill:(c)=>`<path d="M0 118 Q90 40 190 70 T320 100 V140H0z" fill="#15120e"/><path d="M0 126 Q120 96 320 122 V140H0z" fill="#1f1a13"/><ellipse cx="146" cy="68" rx="26" ry="6" fill="#2a2013" stroke="#5b4a30"/><path d="${c.lit?"M268 36a16 16 0 1 1-12 27 13 13 0 1 0 12-27z":"M268 36a16 16 0 1 1-12 27 13 13 0 1 0 12-27z"}" fill="${c.lit?"#f6d38a":"#3a3024"}"/>${c.lit?'<circle class="gl" cx="266" cy="52" r="34" fill="url(#gl)"/>':''}`,
  workshop:(c)=>`${artDunes}<path d="M80 118V84L130 62l50 22v34z" fill="#1c170f" stroke="#5b4a30" stroke-width="1.4"/><rect x="118" y="92" width="24" height="26" fill="#0f0d0a"/>${c.lit?'<circle class="gl" cx="130" cy="104" r="30" fill="url(#gl)"/><path class="flame" d="M122 114c0-7 4-8 4-14 4 3 8 7 8 14z" fill="#f6d38a"/>':''}<path d="M214 116h46l-6-10h-34zM226 106v-8h22v8" fill="#2a2013" stroke="#5b4a30" stroke-width="1.4"/>${artLan(240,84,c.lit)}`,
  orchard:(c)=>`${artDunes}${[84,160,236].map((x,i)=>`<rect x="${x-3}" y="88" width="6" height="26" fill="#2a2013"/><circle cx="${x}" cy="80" r="${c.lit?24:20}" fill="${c.lit?"#233226":"#1d2218"}" stroke="#3a3024"/>${c.lit?`<circle cx="${x-8}" cy="76" r="3" fill="#f6d38a"/><circle cx="${x+9}" cy="84" r="3" fill="#dba84a"/>`:''}`).join("")}${artLan(46,98,c.lit)}`,
  great:(c)=>`${artDunes}<circle class="gl" cx="160" cy="70" r="70" fill="url(#gl)"/><path d="M147 38h26M152 38v-10M168 38v-10" stroke="#dba84a" stroke-width="2.4" fill="none" stroke-linecap="round"/><rect x="140" y="38" width="40" height="56" rx="14" fill="#f6d38a" stroke="#dba84a" stroke-width="2.4"/><path d="M160 50v32" stroke="#dba84a" stroke-width="2"/><path d="M146 104h28" stroke="#dba84a" stroke-width="2.4" stroke-linecap="round"/>`+[0,1,2,3,4,5].map(i=>artLan(36+i*50,108,true,.7)).join("")
};
function heroScene(){
  return `<div class="scene hero" aria-hidden="true"><svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">${ART_BG}${ART.valley({lit:false,lanterns:2})}${artSiraj(lang==="ar"?268:52,106,.95)}</svg></div>`;
}
/* a short animation of its own for each kind of place (drawn over the picture; CSS only) */
const ART_FX = {
  valley:c=>[0,1,2,3,4,5].map(i=>c.lanterns>i?`<circle class="af lanwave" cx="${40+i*44}" cy="${92-(i%2)*6+(i>2?-4:0)-14}" r="20" fill="url(#gl)" style="--d:${(1.8+i*.35).toFixed(2)}s"/>`:"").join(""),
  spring:c=>`<g class="af">${[0,1,2].map(i=>`<ellipse class="ripl" cx="160" cy="108" rx="30" ry="4" fill="none" stroke="#9fd0c4" stroke-opacity=".55" style="--d:${i*1.2}s"/>`).join("")}<g class="reed"><path d="M226 104v-26M232 106v-20M220 106v-16" stroke="#3f6a54" stroke-width="2" stroke-linecap="round"/></g></g>`,
  library:c=>`<g class="af">${[0,1,2,3].map(i=>`<rect class="page" x="${130+i*16}" y="96" width="6" height="8" rx="1" fill="#e9dcb8" style="--d:${i*.9}s;--x:${(i%2?1:-1)*(8+i*3)}px"/>`).join("")}<circle class="gl" cx="160" cy="92" r="36" fill="url(#gl)" opacity=".35"/></g>`,
  market:c=>`<g class="af">${[[110,68],[210,68],[160,62]].map(([x,y],i)=>`<g class="swing" style="transform-origin:${x}px ${y-12}px;--d:${i*.4}s"><circle cx="${x}" cy="${y}" r="3" fill="#f6d38a" opacity=".5"/></g>`).join("")}${[78,160,242].map((x,i)=>`<path class="awn" d="M${x-34} 112 L${x} 76 L${x+34} 112z" fill="none" stroke="#dba84a" stroke-opacity=".35" style="--d:${i*.5}s"/>`).join("")}</g>`,
  hill:c=>`<g class="af"><g class="cloud"><ellipse cx="60" cy="30" rx="26" ry="6" fill="#4a3f2c" opacity=".55"/><ellipse cx="82" cy="26" rx="16" ry="5" fill="#4a3f2c" opacity=".55"/></g>${[[30,14],[110,20],[210,12],[300,24],[190,34]].map(([x,y],i)=>`<circle class="star" cx="${x}" cy="${y}" r="1.2" fill="#f6e7b8" style="--d:${i*.7}s"/>`).join("")}</g>`,
  workshop:c=>`<g class="af">${[0,1,2].map(i=>`<circle class="smoke" cx="150" cy="62" r="4" fill="#6a6256" style="--d:${i*1.3}s"/>`).join("")}${[0,1,2,3].map(i=>`<circle class="spark" cx="${236+i*5}" cy="100" r="1.4" fill="#f6b25a" style="--d:${i*.5}s;--x:${(i%2?1:-1)*(8+i*4)}px"/>`).join("")}</g>`,
  orchard:c=>`<g class="af">${[84,160,236].map((x,i)=>`<circle class="crown" cx="${x}" cy="80" r="${c.lit?24:20}" fill="none" style="--d:${i*.6}s"/><circle class="fruit" cx="${x+4}" cy="${86}" r="2.6" fill="#e8923a" style="--d:${i*1.7+3.4}s"/>`).join("")}</g>`,
  great:c=>`<g class="af"><g class="rays">${[0,1,2,3,4,5,6,7].map(i=>`<path d="M160 70L${160+Math.cos(i*Math.PI/4)*96} ${70+Math.sin(i*Math.PI/4)*96}" stroke="#f6d38a" stroke-opacity=".12" stroke-width="7"/>`).join("")}</g></g>`
};
/* little moving details per kind of place (drawn over the picture, looping softly; off with reduced motion) */
const SCENE_FX = {valley:"fly",spring:"fly",orchard:"leaf",library:"dust",market:"dust",hill:"ember",workshop:"ember",great:"fly"};
function sceneFx(art){
  const k=SCENE_FX[art]||"fly", cols={fly:"#f6d38a",leaf:"#9ab35a",dust:"#d9c9a0",ember:"#e8923a"};
  return `<g class="fx fx-${k}" aria-hidden="true">${[0,1,2,3,4,5,6,7].map(n=>`<circle class="pa" r="${k==="leaf"?2.2:1.5}" cx="${30+n*37%260}" cy="${k==="ember"?120:k==="leaf"?10:40+n*9%70}" fill="${cols[k]}" style="--d:${(n*0.7).toFixed(1)}s;--x:${(n%2?1:-1)*(6+n*2)}px"/>`).join("")}</g>`;
}
/* withHero: the story view shows YOUR hero (blank face, your own clothes) walking into the scene when you arrive, with a replay button */
function advScene(node,withHero){
  const fn=ART[node.art]; if(!fn) return "";
  const lit=!!(node.reward&&(node.reward.type==="lantern"||node.reward.type==="ember"));
  const body=fn({lit,lanterns:node.region==="ember"?advEmbers():advLanterns()});
  const gd=advGuide(node);
  const sir=(node.art==="valley"||node.art==="great")?"":(gd.id&&advHas("companion",gd.id)?`<g class="siraj-in">${artGuide(gd.look,lang==="ar"?36:284,100,.9)}</g>`:"");
  /* a foe waits in the dark on the far side when the place has a trial: a faceless mist that fades in after the hero arrives */
  const foe=node.trial?`<g class="foe-in"><ellipse cx="${lang==="ar"?52:268}" cy="112" rx="30" ry="9" fill="#000" opacity=".35"/><path d="M${lang==="ar"?36:252} 112c-4-26 6-44 16-44s20 18 16 44z" fill="#2a1612" stroke="#c2432f" stroke-width="1.6" stroke-opacity=".7"/></g>`:"";
  const first=node.art==="valley"&&node.id===ADV.start?`<g class="siraj-in">${artGuide(gd.look,lang==="ar"?52:268,100,.9)}</g>`:"";
  const sec=node.art==="valley"&&node.hub?artGuide(gd.look,lang==="ar"?40:280,106,.9):"";
  return `<div class="scene ${ui.playNode===node.id?"play":""}" aria-hidden="${withHero?"false":"true"}"><svg viewBox="0 0 320 140" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice">${ART_BG}${body}${first}${sec}${sir}${foe}${(ART_FX[node.art]||(()=>""))({lit,lanterns:node.region==="ember"?advEmbers():advLanterns()})}${sceneFx(node.art)}</svg>${withHero?`<div class="actor" aria-hidden="true"><div class="step">${avatarSVG("me")}</div></div><div class="cap" aria-hidden="true">${esc(advFirst(node.text))}</div><button class="replay" data-a="scenePlay" aria-label="${t("adv_replay")}">${ico("undo")}</button>`:""}</div>`;
}
const advAttrOfStat = st => Object.keys(STAT_OF_ATTR).find(k=>STAT_OF_ATTR[k]===st);
const advFirst = o => { const x=advTxt(o); const m=x.split(/(?<=[.!؟?])\s/)[0]; return m||x; };
const advTitle = c => advTxt(c.label).replace(/^[^:]+:\s*/,"");
/* Every hub choice is a quest: the six places are the main quests, "side" nodes are side quests, the Great one closes a region. */
/* the world: 20 regions of 5 levels each; only some have a story yet */
const MAP_GEOM = {"world":[{"d":"M280.6 14.5Q282.0 7.8 289.2 6.7Q296.4 5.6 303.6 6.6Q310.8 7.6 318.0 8.6Q325.1 9.6 332.3 9.4Q339.5 9.2 346.7 8.5Q353.9 7.8 353.1 14.4Q352.4 20.9 353.4 27.4Q354.3 34.0 353.1 40.5Q352.0 47.0 352.8 53.5Q353.7 60.1 355.1 66.6Q356.6 73.1 355.4 79.7Q354.2 86.2 355.5 92.7Q356.8 99.2 354.0 105.8Q351.1 112.3 351.1 118.8Q351.0 125.4 352.5 131.9Q353.9 138.4 347.2 138.3Q340.5 138.2 333.8 137.7Q327.2 137.2 320.6 135.1Q314.1 133.0 307.3 134.2Q300.5 135.4 293.8 134.9Q287.2 134.3 280.5 133.7Q273.9 133.1 267.3 131.5Q260.7 129.9 256.1 124.7Q251.6 119.6 247.7 113.9Q243.9 108.2 246.7 102.1Q249.5 96.0 252.8 90.1Q256.2 84.2 256.4 77.1Q256.5 69.9 261.1 64.5Q265.7 59.1 266.9 52.3Q268.1 45.6 271.5 39.7Q274.9 33.8 277.0 27.5Q279.2 21.1 280.6 14.5Z","x":298.9,"y":78.4},{"d":"M131.0 12.8Q131.2 6.1 138.1 6.3Q145.1 6.6 152.1 5.3Q159.1 4.1 166.1 6.6Q173.1 9.0 180.1 8.9Q187.1 8.8 194.0 7.3Q201.0 5.8 208.0 6.5Q215.0 7.1 222.0 5.7Q229.0 4.2 236.0 4.2Q243.0 4.3 249.9 4.5Q256.9 4.7 263.9 5.4Q270.9 6.1 268.0 12.1Q265.0 18.2 264.1 25.0Q263.1 31.8 258.5 37.2Q253.8 42.6 254.1 49.9Q254.4 57.2 251.7 63.3Q248.9 69.5 246.9 75.9Q244.8 82.3 240.4 87.8Q236.0 93.3 234.4 99.8Q232.8 106.4 225.4 106.2Q218.0 106.0 210.7 105.0Q203.4 104.0 196.0 103.8Q188.6 103.6 181.4 102.0Q174.1 100.3 166.7 100.1Q159.3 99.9 152.0 92.0Q144.6 84.1 143.2 77.6Q141.8 71.2 140.0 64.8Q138.3 58.4 137.9 51.8Q137.4 45.1 135.9 38.7Q134.4 32.3 132.7 25.9Q130.9 19.5 131.0 12.8Z","x":187.8,"y":60.5},{"d":"M7.2 12.6Q6.6 5.4 13.6 4.3Q20.7 3.1 27.7 4.6Q34.7 6.1 41.7 4.7Q48.8 3.3 55.8 5.0Q62.8 6.7 69.8 6.4Q76.9 6.1 83.9 5.4Q90.9 4.6 97.9 5.4Q105.0 6.1 112.0 5.8Q119.0 5.4 119.9 11.9Q120.8 18.5 123.6 24.7Q126.4 30.9 125.9 37.7Q125.5 44.4 126.4 51.0Q127.2 57.5 128.6 64.0Q130.1 70.4 131.3 76.9Q132.4 83.4 125.8 84.1Q119.2 84.8 113.0 87.2Q106.8 89.5 100.9 92.4Q94.9 95.4 88.8 97.8Q82.6 100.1 76.4 102.3Q70.2 104.5 63.3 104.3Q56.4 104.0 50.2 106.3Q44.0 108.5 37.8 110.7Q31.6 112.8 25.4 115.2Q19.3 117.6 13.0 119.3Q6.6 121.0 6.6 113.7Q6.6 106.5 5.7 99.3Q4.8 92.1 5.8 84.8Q6.8 77.6 5.6 70.4Q4.3 63.2 5.9 55.9Q7.4 48.7 7.4 41.5Q7.4 34.3 7.6 27.1Q7.7 19.8 7.2 12.6Z","x":66.2,"y":53.8},{"d":"M347.6 149.4Q354.4 149.3 352.8 155.8Q351.3 162.3 353.0 168.8Q354.7 175.3 353.8 181.9Q353.0 188.4 352.9 194.9Q352.9 201.4 354.5 207.9Q356.2 214.5 356.6 221.0Q357.1 227.5 355.7 234.0Q354.4 240.5 347.6 238.8Q340.8 237.0 333.7 237.0Q326.5 237.0 319.8 234.7Q313.2 232.4 306.7 229.4Q300.2 226.3 293.3 224.9Q286.5 223.5 279.1 224.4Q271.8 225.2 264.9 223.9Q258.0 222.5 251.5 219.7Q244.9 217.0 245.7 209.1Q246.4 201.3 250.0 194.1Q253.5 186.9 252.6 178.7Q251.7 170.6 254.0 163.1Q256.2 155.6 258.7 148.1Q261.2 140.7 268.0 140.1Q274.7 139.4 281.4 140.1Q288.0 140.8 294.6 142.6Q301.1 144.5 307.9 144.0Q314.6 143.6 321.2 144.9Q327.8 146.2 334.4 147.9Q340.9 149.5 347.6 149.4Z","x":303.7,"y":186.9},{"d":"M138.3 226.5Q130.6 216.6 133.9 210.4Q137.2 204.3 138.8 197.7Q140.3 191.0 141.8 184.4Q143.2 177.7 143.5 170.7Q143.8 163.7 146.0 157.3Q148.1 150.8 151.2 144.6Q154.2 138.4 156.4 132.0Q158.5 125.5 159.4 118.7Q160.3 111.9 167.8 111.0Q175.3 110.1 182.6 111.2Q189.9 112.3 197.1 115.3Q204.2 118.3 211.8 116.5Q219.4 114.6 226.6 116.5Q233.8 118.4 237.7 124.1Q241.5 129.8 246.0 134.9Q250.6 140.0 249.5 147.8Q248.4 155.5 245.8 162.9Q243.2 170.3 240.9 177.8Q238.6 185.3 237.9 193.1Q237.1 200.9 235.7 208.6Q234.4 216.3 232.2 218.5Q230.0 220.8 223.1 222.4Q216.2 224.1 209.2 225.6Q202.2 227.1 195.1 227.5Q187.9 227.8 180.9 229.1Q173.9 230.4 167.0 232.4Q160.1 234.4 153.1 235.4Q146.0 236.4 138.3 226.5Z","x":198.0,"y":180.0},{"d":"M15.1 191.9Q8.4 189.7 9.6 182.2Q10.8 174.8 9.1 167.4Q7.4 160.0 8.8 152.6Q10.2 145.1 9.3 137.7Q8.4 130.3 15.1 129.8Q21.8 129.3 27.5 125.5Q33.2 121.6 39.9 121.1Q46.6 120.7 52.5 117.4Q58.4 114.2 64.5 111.8Q70.7 109.4 77.1 108.1Q83.6 106.8 90.3 106.2Q96.9 105.5 102.7 101.8Q108.4 98.1 115.2 97.8Q121.9 97.4 128.1 95.1Q134.2 92.7 141.6 100.6Q148.9 108.5 147.5 115.2Q146.1 121.9 144.8 128.6Q143.5 135.3 140.9 141.6Q138.2 147.9 136.5 154.5Q134.8 161.1 132.7 167.6Q130.6 174.1 127.4 180.2Q124.3 186.4 122.3 192.9Q120.3 199.4 119.8 206.4Q119.2 213.3 112.1 212.6Q105.0 212.0 98.6 208.2Q92.2 204.3 85.0 204.0Q77.8 203.7 71.1 201.2Q64.4 198.6 57.4 197.6Q50.4 196.5 43.2 196.0Q36.1 195.4 29.0 194.8Q21.9 194.2 15.1 191.9Z","x":83.8,"y":146.9},{"d":"M346.6 246.7Q353.2 249.2 352.5 255.9Q351.8 262.5 351.2 269.2Q350.6 275.8 353.5 282.5Q356.3 289.2 353.3 295.8Q350.4 302.5 350.8 309.1Q351.1 315.8 352.2 322.4Q353.2 329.1 346.4 330.9Q339.5 332.8 332.5 330.8Q325.4 328.8 318.5 329.2Q311.6 329.7 304.8 332.1Q298.0 334.4 290.9 332.4Q283.9 330.3 277.0 332.2Q270.2 334.1 267.9 327.8Q265.5 321.4 263.9 314.8Q262.2 308.2 260.9 301.5Q259.6 294.9 257.8 288.3Q256.0 281.8 254.2 275.2Q252.5 268.7 249.1 262.6Q245.8 256.5 244.5 249.9Q243.2 243.2 241.3 236.7Q239.4 230.1 241.6 227.9Q243.8 225.6 250.8 226.0Q257.9 226.3 264.7 228.2Q271.4 230.1 278.1 232.3Q284.8 234.4 291.9 234.6Q299.0 234.8 305.7 237.1Q312.4 239.4 318.9 242.4Q325.4 245.3 332.7 244.8Q339.9 244.3 346.6 246.7Z","x":292.0,"y":273.6},{"d":"M152.6 334.2Q146.2 331.5 143.0 324.7Q139.7 317.8 139.5 310.9Q139.3 303.9 140.9 297.1Q142.6 290.3 144.4 283.5Q146.3 276.7 145.8 269.7Q145.4 262.7 145.5 255.7Q145.6 248.8 152.6 247.4Q159.6 246.0 166.5 244.2Q173.4 242.3 180.3 240.5Q187.2 238.6 194.7 240.0Q202.2 241.5 209.0 239.4Q215.9 237.3 222.7 235.2Q229.6 233.1 232.3 239.4Q235.0 245.6 235.8 252.4Q236.7 259.3 238.3 265.9Q239.9 272.5 241.2 279.1Q242.5 285.8 246.3 291.8Q250.2 297.7 252.0 304.2Q253.8 310.8 256.1 317.1Q258.4 323.5 259.4 330.3Q260.4 337.1 250.1 343.9Q239.8 350.7 233.2 349.0Q226.5 347.4 220.1 344.9Q213.6 342.5 206.8 341.8Q200.0 341.0 192.9 341.5Q185.9 342.0 179.3 339.9Q172.8 337.8 165.9 337.3Q159.0 336.9 152.6 334.2Z","x":193.5,"y":303.2},{"d":"M14.6 310.8Q7.9 310.1 6.8 303.3Q5.6 296.5 7.8 289.6Q10.0 282.8 10.2 276.0Q10.4 269.1 8.8 262.3Q7.2 255.5 6.9 248.7Q6.5 241.8 6.3 235.0Q6.0 228.2 5.6 221.3Q5.3 214.5 6.6 207.7Q7.9 200.8 15.1 201.4Q22.2 202.0 29.1 203.4Q36.0 204.9 42.5 208.4Q49.0 211.9 56.4 211.3Q63.8 210.7 70.7 212.2Q77.6 213.7 84.1 217.4Q90.5 221.2 97.4 222.7Q104.4 224.1 111.6 224.3Q118.8 224.4 126.5 234.4Q134.2 244.3 134.9 251.3Q135.5 258.3 134.3 265.2Q133.0 272.0 130.3 278.8Q127.5 285.5 128.9 292.6Q130.2 299.6 129.2 306.5Q128.3 313.4 121.6 312.8Q115.0 312.2 108.3 311.8Q101.6 311.4 94.9 311.4Q88.2 311.4 81.5 313.1Q74.7 314.8 68.1 312.5Q61.5 310.2 54.8 309.7Q48.1 309.2 41.4 310.2Q34.7 311.2 28.0 311.3Q21.3 311.5 14.6 310.8Z","x":79.4,"y":258.6},{"d":"M346.0 344.2Q352.8 342.2 353.5 349.2Q354.3 356.2 353.7 363.2Q353.1 370.2 352.8 377.2Q352.5 384.2 354.0 391.2Q355.4 398.2 354.1 405.2Q352.8 412.2 351.4 419.2Q349.9 426.2 351.2 433.2Q352.4 440.2 352.6 447.2Q352.7 454.2 351.9 461.2Q351.0 468.2 351.9 475.2Q352.8 482.2 346.3 480.9Q339.7 479.6 333.1 478.7Q326.4 477.8 320.3 474.6Q314.2 471.4 307.2 472.0Q300.2 472.7 294.2 469.0Q288.2 465.3 281.6 463.9Q275.1 462.4 268.3 462.2Q261.5 461.9 257.3 454.8Q253.1 447.7 248.7 440.8Q244.2 433.9 244.8 426.6Q245.3 419.3 244.4 411.9Q243.5 404.4 244.3 397.2Q245.2 389.9 247.6 382.7Q250.0 375.5 249.6 368.2Q249.3 360.8 259.6 354.0Q269.9 347.2 276.8 347.6Q283.8 347.9 290.7 347.1Q297.6 346.3 304.4 344.4Q311.2 342.4 318.2 343.8Q325.3 345.3 332.2 345.7Q339.2 346.2 346.0 344.2Z","x":288.4,"y":404.7},{"d":"M124.2 431.9Q114.9 422.9 118.7 416.6Q122.4 410.2 123.2 402.8Q124.0 395.4 127.7 389.1Q131.5 382.7 132.2 375.3Q132.9 367.9 136.0 361.3Q139.1 354.7 141.6 347.9Q144.1 341.2 150.9 341.8Q157.8 342.5 164.3 344.7Q170.8 346.9 177.8 346.8Q184.8 346.7 191.2 349.1Q197.7 351.6 204.4 352.6Q211.2 353.7 218.0 354.2Q224.9 354.7 231.3 357.5Q237.7 360.3 236.2 367.5Q234.7 374.8 233.8 382.1Q233.0 389.3 235.0 396.8Q236.9 404.3 234.8 411.5Q232.8 418.7 232.7 426.0Q232.6 433.4 225.5 433.8Q218.4 434.3 211.4 435.1Q204.3 436.0 197.2 436.0Q190.0 436.0 182.9 436.3Q175.8 436.6 168.8 438.4Q161.8 440.2 154.7 440.4Q147.6 440.7 140.5 440.8Q133.4 440.9 124.2 431.9Z","x":172.6,"y":399.7},{"d":"M14.9 440.5Q7.7 440.8 8.7 434.1Q9.8 427.5 7.8 420.8Q5.8 414.2 8.2 407.5Q10.5 400.9 9.1 394.2Q7.6 387.6 7.3 381.0Q7.0 374.3 7.7 367.7Q8.4 361.0 7.0 354.4Q5.6 347.7 5.6 341.1Q5.7 334.4 6.7 327.8Q7.7 321.1 14.4 321.1Q21.1 321.0 27.8 320.6Q34.5 320.1 41.1 321.7Q47.8 323.3 54.5 322.7Q61.2 322.1 67.9 322.1Q74.6 322.2 81.3 322.1Q87.9 321.9 94.6 321.9Q101.3 321.9 108.0 323.7Q114.6 325.4 121.3 324.9Q128.0 324.4 131.3 331.2Q134.5 338.1 130.9 344.4Q127.2 350.8 126.5 358.2Q125.7 365.6 121.9 372.0Q118.1 378.3 117.2 385.6Q116.2 393.0 112.4 399.3Q108.7 405.6 107.0 412.7Q105.4 419.8 98.6 422.1Q91.8 424.4 84.6 424.9Q77.4 425.4 70.5 427.4Q63.6 429.4 56.3 429.4Q49.0 429.5 42.1 431.3Q35.2 433.1 28.7 436.7Q22.1 440.2 14.9 440.5Z","x":76.7,"y":368.8},{"d":"M345.2 493.7Q351.8 494.6 351.9 502.4Q352.0 510.3 351.4 518.2Q350.8 526.1 350.9 534.0Q351.1 541.8 351.5 549.7Q351.8 557.6 344.8 557.5Q337.9 557.3 330.8 557.2Q323.8 557.0 316.9 558.0Q310.0 559.0 303.2 561.4Q296.4 563.8 289.4 564.1Q282.4 564.4 275.4 564.1Q268.4 563.9 261.5 564.6Q254.5 565.3 247.5 564.0Q240.4 562.6 233.5 564.6Q226.7 566.6 220.8 562.1Q214.9 557.6 208.2 554.3Q201.5 551.0 205.7 545.5Q209.8 539.9 213.7 534.2Q217.6 528.5 221.5 522.8Q225.4 517.1 230.6 512.4Q235.8 507.6 240.8 502.8Q245.8 497.9 248.1 491.0Q250.4 484.0 255.5 479.2Q260.5 474.3 267.1 475.6Q273.6 476.9 280.2 478.0Q286.8 479.2 293.2 481.4Q299.5 483.7 306.3 484.0Q313.1 484.4 319.7 485.2Q326.4 486.1 332.5 489.4Q338.6 492.8 345.2 493.7Z","x":278.5,"y":528.8},{"d":"M171.6 548.7Q164.4 550.3 161.2 544.4Q158.0 538.6 158.7 531.6Q159.5 524.6 157.3 518.5Q155.0 512.3 151.1 506.7Q147.1 501.1 147.0 494.3Q146.8 487.6 144.1 481.6Q141.3 475.6 141.5 468.8Q141.7 462.0 138.7 456.1Q135.7 450.1 142.9 450.7Q150.1 451.3 157.0 449.0Q164.0 446.7 171.2 447.1Q178.3 447.5 185.4 446.7Q192.4 445.8 199.5 444.6Q206.5 443.4 213.7 443.3Q220.8 443.3 227.9 442.9Q235.0 442.6 239.6 449.5Q244.2 456.3 248.3 463.5Q252.3 470.7 248.2 476.2Q244.0 481.8 238.6 486.3Q233.2 490.8 229.5 496.7Q225.8 502.6 223.4 509.5Q220.9 516.3 215.9 521.2Q210.9 526.0 205.1 530.3Q199.4 534.6 196.3 541.0Q193.3 547.4 186.0 547.3Q178.7 547.2 171.6 548.7Z","x":196.2,"y":492.2},{"d":"M15.0 515.0Q8.9 512.2 8.0 504.8Q7.2 497.5 6.7 490.2Q6.3 482.8 8.1 475.5Q9.9 468.1 9.4 460.8Q8.9 453.4 15.7 451.1Q22.5 448.8 29.7 448.5Q36.9 448.2 43.6 445.3Q50.3 442.3 57.8 443.4Q65.3 444.5 72.1 442.0Q78.9 439.6 85.6 436.9Q92.3 434.2 99.4 433.4Q106.5 432.5 115.8 441.5Q125.0 450.5 128.1 456.3Q131.2 462.2 130.7 469.2Q130.1 476.1 131.7 482.4Q133.3 488.7 136.8 494.5Q140.3 500.3 142.8 506.3Q145.3 512.4 144.5 519.4Q143.6 526.4 145.6 532.6Q147.7 538.8 150.7 544.7Q153.7 550.6 147.4 556.7Q141.1 562.8 134.7 568.7Q128.3 574.7 121.7 572.6Q115.2 570.6 110.1 565.7Q105.1 560.7 99.5 557.0Q93.8 553.3 86.9 552.0Q79.9 550.8 74.0 547.5Q68.2 544.2 62.9 539.6Q57.7 535.1 51.6 532.3Q45.4 529.5 39.7 525.9Q34.0 522.3 27.6 520.0Q21.2 517.7 15.0 515.0Z","x":88.5,"y":495.6},{"d":"M347.2 567.5Q354.1 565.8 352.8 572.5Q351.5 579.2 353.8 585.9Q356.0 592.6 356.3 599.3Q356.5 605.9 356.5 612.6Q356.5 619.3 354.5 626.0Q352.4 632.7 353.2 639.4Q354.1 646.1 346.5 645.8Q339.0 645.5 331.5 645.9Q324.0 646.3 316.7 648.1Q309.4 650.0 302.0 650.9Q294.6 651.9 287.2 652.5Q279.8 653.2 272.4 654.7Q265.1 656.1 262.0 649.3Q258.9 642.6 256.1 635.7Q253.3 628.9 249.1 622.6Q244.9 616.4 241.6 609.7Q238.3 603.1 237.7 595.2Q237.1 587.4 233.0 581.1Q228.9 574.8 235.9 575.2Q242.9 575.7 249.9 575.7Q256.9 575.7 263.8 574.5Q270.7 573.3 277.6 572.3Q284.6 571.3 291.4 569.5Q298.3 567.6 305.4 569.4Q312.5 571.1 319.4 569.6Q326.2 568.0 333.3 568.6Q340.3 569.1 347.2 567.5Z","x":300.5,"y":610.7},{"d":"M132.9 641.2Q126.8 637.3 129.2 631.1Q131.6 624.9 132.3 618.4Q133.1 611.8 134.8 605.5Q136.6 599.2 137.3 592.6Q138.0 586.1 143.3 578.9Q148.6 571.8 156.0 566.9Q163.4 562.0 170.7 561.8Q178.0 561.5 185.1 560.3Q192.3 559.1 198.2 563.7Q204.1 568.2 210.8 571.4Q217.4 574.7 220.5 581.4Q223.6 588.2 226.6 595.0Q229.6 601.7 233.3 608.2Q237.0 614.7 239.6 621.7Q242.1 628.6 244.6 635.7Q247.1 642.7 250.4 649.3Q253.6 656.0 247.6 659.8Q241.5 663.6 236.8 669.0Q232.1 674.3 227.1 679.3Q222.0 684.3 216.6 688.8Q211.2 693.4 204.9 689.9Q198.5 686.4 193.3 681.2Q188.0 676.0 181.2 673.1Q174.4 670.3 167.9 667.0Q161.4 663.7 156.3 658.4Q151.1 653.0 145.0 649.1Q139.0 645.2 132.9 641.2Z","x":186.1,"y":609.8},{"d":"M13.8 645.0Q7.1 646.1 6.3 639.3Q5.5 632.4 5.2 625.6Q5.0 618.8 5.7 612.0Q6.5 605.2 5.7 598.4Q4.9 591.6 5.7 584.8Q6.5 577.9 5.6 571.1Q4.7 564.3 6.0 557.5Q7.3 550.7 7.4 543.9Q7.6 537.1 7.3 530.3Q7.1 523.4 13.3 526.1Q19.5 528.8 24.8 533.3Q30.1 537.7 37.2 538.6Q44.3 539.5 48.9 545.3Q53.5 551.1 60.3 552.7Q67.0 554.3 73.4 556.7Q79.8 559.0 85.4 562.8Q91.1 566.5 97.0 569.8Q102.9 573.0 109.5 574.9Q116.1 576.9 121.3 581.4Q126.5 585.9 124.5 592.2Q122.5 598.4 121.3 604.9Q120.1 611.3 118.8 617.8Q117.6 624.2 116.5 630.7Q115.4 637.1 107.8 642.8Q100.3 648.5 93.7 647.9Q87.0 647.3 80.4 646.2Q73.7 645.2 67.1 646.4Q60.4 647.6 53.7 647.2Q47.1 646.8 40.4 645.4Q33.8 643.9 27.2 643.9Q20.5 643.9 13.8 645.0Z","x":71.3,"y":608.2},{"d":"M344.9 657.8Q352.3 656.5 351.6 663.8Q350.9 671.1 352.6 678.4Q354.3 685.7 354.6 693.1Q354.8 700.4 354.0 707.7Q353.2 715.0 351.9 722.3Q350.6 729.6 352.0 736.9Q353.5 744.2 351.7 751.5Q349.8 758.9 351.0 766.2Q352.3 773.5 345.2 773.1Q338.2 772.8 331.1 773.1Q324.0 773.4 317.0 773.1Q309.9 772.8 302.9 772.9Q295.8 773.0 288.7 773.2Q281.7 773.4 274.6 772.4Q267.6 771.5 260.5 771.9Q253.4 772.3 246.4 772.8Q239.3 773.4 232.2 773.4Q225.2 773.5 223.2 766.6Q221.2 759.8 221.4 752.8Q221.6 745.8 220.9 738.8Q220.3 731.9 222.2 724.8Q224.2 717.7 222.5 710.8Q220.9 703.9 227.2 700.3Q233.4 696.8 237.5 690.7Q241.6 684.6 247.7 680.8Q253.8 677.1 258.5 671.8Q263.3 666.5 270.6 664.3Q277.8 662.1 285.5 663.7Q293.2 665.4 300.3 662.0Q307.5 658.7 315.2 660.3Q322.8 661.9 330.2 660.5Q337.6 659.1 344.9 657.8Z","x":282.8,"y":714.8},{"d":"M211.2 766.2Q211.7 773.1 204.9 771.8Q198.1 770.4 191.3 772.8Q184.5 775.2 177.7 773.2Q170.9 771.3 164.1 772.1Q157.3 772.9 150.5 771.5Q143.7 770.1 136.9 771.4Q130.1 772.8 123.3 773.2Q116.5 773.6 109.7 774.7Q102.9 775.8 96.1 774.5Q89.3 773.1 90.2 765.9Q91.1 758.8 94.0 751.9Q96.9 745.0 98.1 737.9Q99.4 730.8 98.2 723.2Q97.0 715.7 100.0 708.8Q102.9 702.0 102.2 694.5Q101.5 687.1 103.8 680.1Q106.1 673.2 107.1 666.0Q108.0 658.8 115.5 653.1Q123.0 647.4 129.2 651.2Q135.4 654.9 141.7 658.5Q148.0 662.2 153.7 666.6Q159.4 671.1 164.9 675.9Q170.4 680.7 176.5 684.6Q182.7 688.5 189.3 691.6Q195.9 694.7 201.7 699.1Q207.4 703.5 209.0 710.4Q210.6 717.3 211.4 724.3Q212.2 731.2 209.8 738.3Q207.3 745.5 209.0 752.3Q210.7 759.2 211.2 766.2Z","x":147.9,"y":711.2},{"d":"M79.7 766.3Q79.1 773.6 71.7 773.5Q64.2 773.5 56.8 774.5Q49.3 775.6 41.9 773.1Q34.4 770.7 27.0 771.7Q19.6 772.7 12.1 773.1Q4.7 773.6 4.9 766.3Q5.2 759.0 6.4 751.7Q7.5 744.4 4.8 737.1Q2.0 729.8 4.3 722.5Q6.5 715.2 4.7 707.9Q2.9 700.6 3.0 693.3Q3.1 686.0 3.3 678.7Q3.5 671.4 4.1 664.1Q4.7 656.8 11.3 657.8Q17.9 658.7 24.6 659.5Q31.2 660.3 37.9 659.8Q44.6 659.2 51.2 658.1Q57.9 657.0 64.6 656.6Q71.3 656.2 77.9 656.9Q84.6 657.5 91.2 658.4Q97.8 659.3 97.6 666.5Q97.3 673.8 95.2 680.8Q93.1 687.8 91.9 695.0Q90.8 702.1 90.8 709.5Q90.9 716.8 89.4 723.9Q88.0 731.0 84.7 737.8Q81.4 744.6 80.8 751.8Q80.2 759.1 79.7 766.3Z","x":46.6,"y":715.8}],"shapes":["M33.9 18.1Q35.1 12.7 40.9 11.8Q46.8 10.9 52.6 11.7Q58.5 12.5 64.3 13.3Q70.2 14.1 76.1 13.9Q81.9 13.8 87.8 13.2Q93.6 12.7 93.0 18.0Q92.4 23.3 93.2 28.7Q94.0 34.0 93.0 39.3Q92.1 44.6 92.8 50.0Q93.5 55.3 94.7 60.6Q95.8 65.9 94.9 71.2Q93.9 76.6 94.9 81.9Q96.0 87.2 93.7 92.5Q91.4 97.9 91.3 103.2Q91.3 108.5 92.5 113.8Q93.6 119.1 88.2 119.1Q82.7 119.0 77.3 118.6Q71.8 118.1 66.5 116.5Q61.2 114.8 55.7 115.7Q50.1 116.7 44.7 116.3Q39.2 115.8 33.8 115.3Q28.4 114.8 23.0 113.5Q17.7 112.2 14.0 108.0Q10.2 103.8 7.1 99.2Q4.0 94.5 6.2 89.5Q8.5 84.5 11.3 79.7Q14.0 74.9 14.1 69.1Q14.2 63.3 18.0 58.9Q21.8 54.5 22.7 49.0Q23.7 43.5 26.5 38.7Q29.2 33.9 31.0 28.7Q32.7 23.5 33.9 18.1Z","M4.1 37.1Q4.1 32.7 8.7 32.8Q13.3 33.0 17.9 32.2Q22.5 31.4 27.1 33.0Q31.7 34.6 36.3 34.5Q40.9 34.4 45.5 33.5Q50.1 32.5 54.7 32.9Q59.3 33.3 63.8 32.4Q68.4 31.5 73.0 31.5Q77.6 31.5 82.2 31.6Q86.8 31.8 91.4 32.2Q96.0 32.7 94.1 36.6Q92.1 40.6 91.5 45.1Q90.9 49.6 87.8 53.1Q84.8 56.7 85.0 61.5Q85.2 66.3 83.4 70.3Q81.6 74.3 80.2 78.5Q78.8 82.8 75.9 86.4Q73.0 90.0 72.0 94.3Q71.0 98.6 66.1 98.5Q61.3 98.3 56.4 97.7Q51.6 97.0 46.8 96.9Q41.9 96.8 37.1 95.7Q32.4 94.6 27.5 94.5Q22.6 94.3 17.8 89.1Q13.0 83.9 12.0 79.7Q11.1 75.5 10.0 71.3Q8.8 67.1 8.5 62.7Q8.3 58.3 7.3 54.1Q6.3 49.9 5.1 45.7Q4.0 41.5 4.1 37.1Z"],"layout":[{"main":[[75.8,29.7],[43.8,41.5],[73.3,53.2],[37.0,65.0],[71.2,76.8],[31.6,88.5],[68.0,100.3]],"side":[[56.9,67.5],[41.6,104.4],[60.1,32.1],[46.8,83.8],[84.2,86.4],[83.6,68.2],[19.5,100.4],[23.2,73.9]]},{"main":[[67.2,47.3],[29.7,53.2],[63.4,59.1],[30.1,65.0],[62.6,70.9],[30.8,76.8],[60.3,82.7]],"side":[[47.3,66.7],[18.4,41.9],[82.1,43.2],[47.7,50.2],[45.4,86.0],[18.0,60.5],[75.9,61.7]]}]};
const rgTitle = i => { const r=ADV_REGIONS[i], tt=ADV&&ADV.titles&&ADV.titles[r.id]; return tt?esc(advTxt(tt)):(r.id==="ember"?t("adv_rg_ember"):t("adv_rg_valley")); };
const advRegionIdxOfNode = n => Math.max(0,ADV_REGIONS.findIndex(r=>r.id===(n.region||"valley")));
const advRegionHas = i => !!(ADV_REGIONS[i]&&ADV&&ADV.byId[ADV_REGIONS[i].hub]);
const advRegionOpen = i => advRegionHas(i)&&(levelInfo(xpTotal()).lvl>=ADV_REGIONS[i].lv[0]||advSeen(ADV_REGIONS[i].hub));
function advChoiceDone(hub,c){
  const q=ADV.byId[c.next]; if(!q) return false;
  if(q.side){ const back=q.choices.find(x=>x.next===hub.id)||{}, claim=[].concat(back.rewards||back.reward||[]).find(r=>r.type==="gold"); return !!(claim&&advHas("gold",claim.id)); }
  if(c.final) return !!(q.reward&&advHas(q.reward.type,q.reward.id));
  const fin=ADV.byId[(q.choices[0]||{}).next]||{}; return !!(fin.reward&&advHas(fin.reward.type,fin.reward.id));
}
function advQuestList(){
  const out=[];
  ADV.nodes.filter(n=>n.hub&&advSeen(n.id)).forEach(hub=>hub.choices.forEach(c=>{ const q=ADV.byId[c.next]; if(q) out.push({hub,c,q,side:!!q.side}); }));
  return out;
}
function rewardChips(list){
  return list.map(r=>{
    if(r.type==="gold") return `<span class="chip ac rw-gold">${ico("gold")}<span>${t("adv_rwGold",{n:r.amt})}</span></span>`;
    if(r.type==="gear") return `<span class="chip ac rw-gear">${ico("bag")}<span>${t("adv_rwGear",{r:t("gr_t_"+r.tier)})}</span></span>`;
    if(r.type==="ability") return `<span class="chip ac rw-ab">${ico("spark")}<span>${r.kind==="active"?t("adv_rwAbA"):t("adv_rwAbP")}</span></span>`;
    if(r.type==="lantern") return `<span class="chip ac rw-lamp">${ico("lantern")}<span>${t("adv_rwLantern")}</span></span>`;
    if(r.type==="ember") return `<span class="chip ac rw-lamp">${ico("flame")}<span>${t("adv_rwEmber")}</span></span>`;
    return "";
  }).join("");
}
/* ---- conversation frames (a short illustrated chat with the guide) and the reference card ---- */
const SURAH_EN={2:"Al-Baqarah",3:"Aal Imran",4:"An-Nisa",5:"Al-Ma'idah",9:"At-Tawbah",14:"Ibrahim",16:"An-Nahl",17:"Al-Isra",21:"Al-Anbiya",47:"Muhammad",54:"Al-Qamar",112:"Al-Ikhlas"};
const COLL_EN={"صحيح البخاري":"Sahih al-Bukhari","صحيح مسلم":"Sahih Muslim"}, GRADE_EN={"صحيح":"Sahih","حسن":"Hasan","صحيح لغيره":"Sahih li-ghayrihi","حسن لغيره":"Hasan li-ghayrihi"};
function advDlg(node){
  if(!node.dialog||!node.dialog.length) return {html:"",open:false};
  const seen=advHas("dlg",node.id), d=ui.dlg&&ui.dlg.id===node.id?ui.dlg:(seen?null:(ui.dlg={id:node.id,i:0}));
  if(!d) return {html:`<div class="acts" style="margin:0 0 10px"><button class="btn sm" data-a="dlgPlay" data-id="${node.id}">${ico("chat")} ${t("dlg_replay")}</button></div>`,open:false};
  const gd=advGuide(node), last=node.dialog.length-1, i=Math.min(d.i,last);
  const bub=node.dialog.slice(0,i+1).map((f,k)=>`<div class="dlg-b ${f.w==="g"?"g":"h"} ${k===i?"new":""}"><b>${f.w==="g"?esc(advTxt(gd.name)):esc(state.char.name||"")}</b><p>${esc(advTxt(f.t))}</p></div>`).join("");
  return {open:true,html:`<div class="dlg" role="log">${bub}<div class="acts">${i<last?`<button class="btn gold" data-a="dlgNext">${t("dlg_next")}</button><button class="btn sm" data-a="dlgDone" data-id="${node.id}">${t("dlg_skip")}</button>`:`<button class="btn gold" data-a="dlgDone" data-id="${node.id}">${t("dlg_done")}</button>`}</div><small class="muted">${i+1}/${last+1}</small></div>`};
}
function refLabel(r){
  if(r.kind==="quran") return lang==="ar"?`${t("ref_surah",{s:r.surahName,n:r.ayah})}`:`Quran ${r.surah}:${r.ayah} (${SURAH_EN[r.surah]||""})`;
  const g=lang==="ar"?r.grade:(GRADE_EN[r.grade]||r.grade), nar=r.narrator?` · ${t("ref_by",{n:r.narrator[lang]||r.narrator.ar})}`:"";
  return lang==="ar"?`${r.collection} (${r.number}) · ${g}${nar}`:`${COLL_EN[r.collection]||r.collection} ${r.number} · ${g}${nar}`;
}
function advRefs(node){
  const ks=(node.ref||[]).filter(k=>ADV.refs&&ADV.refs[k]); if(!ks.length) return "";
  return ks.map(k=>{ const rf=ADV.refs[k];
    return `<div class="card refc"><h3>${ico("book")} ${t("ref_title")}</h3>${rf.items.map(r=>`<blockquote lang="ar" dir="rtl">${r.kind==="quran"?"«"+esc(r.text)+"»":esc(r.text)}<cite dir="${lang==="ar"?"rtl":"ltr"}">${esc(refLabel(r))}</cite></blockquote>`).join("")}
      <p><b>${t("ref_meaning")}:</b> ${esc(advTxt(rf.meaning))}</p><small class="muted">${t("ref_note")}</small></div>`; }).join("");
}
function questInfo(hub,c,q,side){
  const av=advAvail();
  let rw=[], doneItem=null, lorePages=[], req="", entryCost=0;
  if(side){
    const back=q.choices.find(x=>x.next===hub.id)||{}; rw=[].concat(back.rewards||back.reward||[]);
    const claim=rw.find(r=>r.type==="gold"); doneItem=claim&&advHas("gold",claim.id);
    if(q.reward) lorePages=[q.reward.id];
  } else if(q.end||c.final||c.requires&&(c.requires.lanterns||c.requires.embers)){          // closes the region
    rw=[...[].concat(q.bonus||[])]; doneItem=q.reward&&advHas(q.reward.type,q.reward.id);
    if(q.reward) lorePages=[q.reward.id];
  } else {                                                                        // a place: enter, then finish it
    const fin=ADV.byId[(q.choices[0]||{}).next]||{}, steps=[c,q.choices[0]].filter(x=>x&&x.cost&&!advFree(x)).reduce((a,x)=>a+x.cost.steps,0), attr=(c.cost&&c.cost.attr)||q.attr;
    rw=[...[].concat(fin.reward||[]),...[].concat(fin.bonus||[])]; doneItem=fin.reward&&advHas(fin.reward.type,fin.reward.id);
    lorePages=q.choices.map(x=>x.reward&&x.reward.id).filter(Boolean).filter(id=>advHas("lore",id)).slice(0,1);
    if(!doneItem&&steps>0&&state.adventure.pos!==q.id) req+=`<span class="chip ac a-${attr} ${av[attr]>=steps?"":"unmet"}">${attrIcon(attr)}<span>${t("adv_qSteps")} ${av[attr]}/${steps}</span></span>`;
  }
  const r=c.requires||{};
  if(r.level) req+=`<span class="chip ac rw-lamp ${levelInfo(xpTotal()).lvl>=r.level?"":"unmet"}">${ico("compass")}<span>${t("adv_gateLevel",{n:r.level})}</span></span>`;
  if(r.seen) req+=`<span class="chip ac rw-lamp ${advSeen(r.seen)?"":"unmet"}">${ico("compass")}<span>${t("adv_gateSeen")}</span></span>`;
  if(r.lanterns) req+=`<span class="chip ac rw-lamp ${advLanterns()>=r.lanterns?"":"unmet"}">${ico("lantern")}<span>${t("adv_qLamps",{n:advLanterns(),total:r.lanterns})}</span></span>`;
  if(r.embers) req+=`<span class="chip ac rw-lamp ${advEmbers()>=r.embers?"":"unmet"}">${ico("flame")}<span>${t("adv_qEmbers",{n:advEmbers(),total:r.embers})}</span></span>`;
  req+=Object.entries(r.stat||{}).map(([st,need])=>{
    const have=(heroStats()[st]||{total:0}).total, a=advAttrOfStat(st), met=have>=need;
    return `<span class="chip ac a-${a} ${met?"":"unmet"}">${ico(a)}<span>${t("hs_"+st)} ${have}/${need}</span></span>`;
  }).join("");
  return {rw,req,doneItem,lorePages};
}
function questRow({hub,c,q,side}){
  const {rw,req,doneItem,lorePages}=questInfo(hub,c,q,side);
  const done=!!doneItem, here=state.adventure.pos===q.id&&!done, ok=advCan(c);
  const act=done?`<span class="chip qdone">${ico("check")}<span>${t("adv_qDone")}</span></span>`
    :here?`<button class="btn gold sm" data-a="advView" data-v="story">${t("adv_qContinue")}</button>`
    :`<button class="btn ${ok?"gold":""} sm" data-a="advQuest" data-id="${q.id}" ${ok?"":"disabled"}>${t("adv_qStart")}</button>`;
  const lore=lorePages.map(id=>ADV.lore[id]).filter(Boolean)[0];
  return `<div class="qrow ${done?"qd":""}"><div class="qmain"><b>${esc(advTitle(c))}</b><div class="qact">${act}</div></div>
    <p class="qdesc">${esc(advFirst(q.text))}</p>
    <div class="qside">${req?`<div class="qline"><span class="qcap">${t("adv_qNeed")}</span><div class="qchips">${req}</div></div>`:""}
      <div class="qline"><span class="qcap">${t("adv_qGet")}</span><div class="qchips">${rewardChips(rw)}</div></div></div>
    ${done&&lore?`<details class="qlore"><summary>${t("adv_qRead")}</summary><p><b>${esc(advTxt(lore.title))}</b><br>${esc(advTxt(lore.text))}</p></details>`:""}</div>`;
}
/* header of every Journey sub-page: title (and chip) at the start, a clearly clickable back button at the far end */
const bhead = (act,label,title,chip="") => `<div class="bhead"><h3>${title}</h3>${chip}<span class="grow"></span><button class="btn sm backbtn" data-a="${act}">${ico("exit")}<span>${label}</span></button></div>`;
function advStepsCard(){
  const av=advAvail(), ea=advEarned();
  return `<div class="card"><h3>${ico("spark")} ${t("adv_stepsT")}</h3>
    <div class="achips2">${ATTRS.map(a=>`<span class="chip ac a-${a.id}">${a.icon}<span>${t("a_"+a.id)}: <b>${av[a.id]}</b></span></span>`).join("")}</div>
    <p class="muted" style="margin-top:8px">${t("adv_todayN",{n:ea.today,max:ADV_MAX_PER_DAY})}</p></div>`;
}
/* deterministic scatter of the quests inside a region's shape (no order, no route) */
function rgRand(seed){ let x=(seed*2654435761)>>>0||1; return ()=>{ x^=x<<13; x>>>=0; x^=x>>>17; x^=x<<5; x>>>=0; return x/4294967296; }; }
function shapePoly(d){   // samples the M/Q path into a polygon so the inside test follows the real outline
  const tok=(d.match(/[MQLZ]|-?\d+\.?\d*/g)||[]), P=[]; let k=0, cur=null;
  while(k<tok.length){ const c=tok[k++];
    if(c==="M"||c==="L"){ cur=[+tok[k++],+tok[k++]]; P.push(cur); }
    else if(c==="Q"){ const cx=+tok[k++], cy=+tok[k++], x=+tok[k++], y=+tok[k++]; if(cur) [.25,.5,.75,1].forEach(t=>{ const u=1-t; P.push([u*u*cur[0]+2*u*t*cx+t*t*x, u*u*cur[1]+2*u*t*cy+t*t*y]); }); cur=[x,y]; } }
  return P;
}
function inPoly(x,y,P){ let c=false; for(let i=0,j=P.length-1;i<P.length;j=i++){ const [xi,yi]=P[i],[xj,yj]=P[j]; if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi)) c=!c; } return c; }
const rgCache = {};
function rgLayout(i,nMain,nSide){
  const key=i+"_"+nMain+"_"+nSide; if(rgCache[key]) return rgCache[key];
  const P=shapePoly(MAP_GEOM.shapes[i]||""), rnd=rgRand(97+i*31), out={main:[],side:[],deco:[]}, all=[];
  const xs=P.map(p=>p[0]), ys=P.map(p=>p[1]), x0=Math.min(...xs), x1=Math.max(...xs), y0=Math.min(...ys), y1=Math.max(...ys);
  const cx=(x0+x1)/2, cy=(y0+y1)/2, ok=(x,y,k)=>inPoly(cx+(x-cx)/0.86,cy+(y-cy)/0.86,P)&&all.every(q=>Math.hypot(q[0]-x,(q[1]-y)*0.8)>k);
  const place=(n,list,gap)=>{ for(let a=0;a<n;a++){ let g=gap,pt=null; for(let tries=0;tries<400&&!pt;tries++){ const x=x0+rnd()*(x1-x0), y=y0+rnd()*(y1-y0); if(ok(x,y,g)) pt=[+x.toFixed(1),+y.toFixed(1)]; if(tries%100===99) g*=.85; } pt=pt||[cx,cy+a*6]; list.push(pt); all.push(pt); } };
  const sc=Math.max(.62,Math.min(1,Math.sqrt((x1-x0)*(y1-y0)/8400))); place(nMain,out.main,19*sc); place(nSide,out.side,15*sc);
  const decoKinds=["tree","rock","ruin","hill"]; let tries=0;
  while(out.deco.length<9&&tries++<300){ const x=x0+rnd()*(x1-x0), y=y0+rnd()*(y1-y0); if(inPoly(cx+(x-cx)/0.78,cy+(y-cy)/0.78,P)&&all.every(q=>Math.hypot(q[0]-x,(q[1]-y)*.8)>11)){ const pt=[+x.toFixed(1),+y.toFixed(1),decoKinds[out.deco.length%4]]; out.deco.push(pt); all.push(pt); } }
  return rgCache[key]=out;
}
const DECO_ART = {
  tree:(x,y)=>`<g transform="translate(${x} ${y})"><circle r="3.2" cy="-2" fill="#3b4a2a"/><rect x="-.5" y="0" width="1" height="3" fill="#5a4a2a"/></g>`,
  rock:(x,y)=>`<path transform="translate(${x} ${y})" d="M-3 2l1.5-3.5h3L3 2z" fill="#4a4030"/>`,
  ruin:(x,y)=>`<g transform="translate(${x} ${y})" fill="#51452c"><rect x="-3" y="-3" width="1.6" height="5"/><rect x="1.4" y="-1.5" width="1.6" height="3.5"/><rect x="-3" y="2" width="6" height=".9"/></g>`,
  hill:(x,y)=>`<path transform="translate(${x} ${y})" d="M-5 2Q0-5 5 2z" fill="#3a3322"/>`
};
function sideDiff(n){ const f=(n.trial&&n.trial.foes)||[]; const pw=f.reduce((a,x)=>a+(x.hp||0)+5*(x.atk||0)+3*(x.def||0),0); return pw<90?1:pw<180?2:3; }
const bandTxt = i => `\u2066${i*5+1}–${i*5+5}\u2069`;   // digits keep their order inside Arabic text
/* pictures for the Journey home tiles: plain shapes, no faces */
const TILE_ART = {
  world:()=>`<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="90" fill="#15110a"/><g stroke="#e8b04a" stroke-opacity=".45" stroke-width="1.2" fill="#241c0e"><path d="M8 10 36 6 44 30 20 40 6 28Z"/><path d="M40 6 78 10 74 34 48 32Z"/><path d="M82 10 118 6 124 32 80 38Z" fill="#3a2d10" stroke-opacity=".9"/><path d="M122 8 152 12 150 40 128 34Z"/><path d="M8 44 44 40 50 66 14 72Z"/><path d="M50 38 90 42 84 70 54 64Z"/><path d="M96 42 126 38 140 66 94 74Z"/><path d="M130 44 152 46 148 78 142 70Z"/></g><path class="dr" d="M22 58 58 52 100 22 118 20" fill="none" stroke="#e8b04a" stroke-width="1.6" stroke-dasharray="3 3"/><circle cx="22" cy="58" r="3" fill="#e8b04a"/><circle cx="118" cy="20" r="4.5" fill="#f6d38a"/><circle class="pu" cx="118" cy="20" r="11" fill="#e8b04a" opacity=".18"/><g transform="translate(138 74)" stroke="#e8b04a" fill="none" stroke-width="1.2"><circle r="9"/><path d="M0-12V12M-12 0H12" stroke-opacity=".6"/><path class="needle" d="M0-8 3 0 0 8-3 0Z" fill="#e8b04a" stroke="none"/></g></svg>`,
  arena:()=>`<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="90" fill="#15110a"/><ellipse cx="80" cy="62" rx="70" ry="22" fill="#2a2010" stroke="#e8b04a" stroke-opacity=".6" stroke-width="1.4"/><ellipse cx="80" cy="62" rx="52" ry="14" fill="#3a2d10"/><g fill="#241c0e" stroke="#e8b04a" stroke-opacity=".5"><path d="M12 62V34q8-10 16 0v30Z"/><path d="M40 70V30q8-10 16 0v42Z"/><path d="M104 70V30q8-10 16 0v42Z"/><path d="M132 62V34q8-10 16 0v30Z"/></g><g stroke="#f6d38a" stroke-width="2.4" stroke-linecap="round" fill="none"><path class="cl1" d="M62 28 98 66"/><path class="cl2" d="M98 28 62 66"/></g><g stroke="#e8b04a" stroke-width="3.2" stroke-linecap="round"><path d="M58 70 66 62"/><path d="M102 70 94 62"/></g><circle class="pu" cx="80" cy="47" r="22" fill="#e8b04a" opacity=".12"/><path d="M80 6v14" stroke="#e8b04a" stroke-width="1.2"/><path class="wv" d="M80 6h16l-4 5 4 5H80Z" fill="#8a2b22" stroke="#e8b04a" stroke-width=".8"/></svg>`,
  garden:()=>`<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="90" fill="#16200f"/><g fill="#223520"><rect x="8" y="8" width="30" height="24" rx="5"/><rect x="42" y="8" width="30" height="24" rx="5"/><rect x="88" y="8" width="30" height="24" rx="5"/><rect x="122" y="8" width="30" height="24" rx="5"/><rect x="8" y="58" width="30" height="24" rx="5"/><rect x="122" y="58" width="30" height="24" rx="5"/></g><path d="M62 70V38l18-22 18 22v32Z" fill="#8a5a2b" stroke="#e8b04a" stroke-width="2"/><rect x="74" y="48" width="12" height="22" fill="#3a2a16"/><g class="sw"><circle cx="26" cy="40" r="13" fill="#3f7a3a"/><rect x="24" y="48" width="4" height="14" fill="#6b4a2a"/></g><g class="sw d2"><circle cx="134" cy="44" r="11" fill="#4f9a45"/><rect x="132" y="50" width="4" height="12" fill="#6b4a2a"/></g><circle class="tw" cx="126" cy="70" r="3" fill="#e8b04a"/><circle class="tw d2" cx="36" cy="72" r="3" fill="#d9729b"/><circle class="ri" cx="92" cy="20" r="3" fill="#cfd8c4" opacity=".5"/><circle class="ri d2" cx="96" cy="24" r="2.5" fill="#cfd8c4" opacity=".4"/></svg>`,
  raid:()=>`<svg viewBox="0 0 160 90" xmlns="http://www.w3.org/2000/svg" aria-hidden="true"><rect width="160" height="90" fill="#140c0a"/><circle class="pu" cx="80" cy="46" r="40" fill="#c2432f" opacity=".14"/><path d="M34 90 40 52 50 30 44 6 58 22 66 12 80 22 94 12 102 22 116 6 110 30 120 52 126 90Z" fill="#241410" stroke="#c2432f" stroke-opacity=".7" stroke-width="1.4"/><path d="M80 40 74 56 82 64 78 82" fill="none" stroke="#f6d38a" stroke-width="2" stroke-linecap="round"/><path d="M80 40 88 54 84 68" fill="none" stroke="#e8b04a" stroke-width="1.4" stroke-linecap="round" opacity=".8"/><circle class="pu d2" cx="80" cy="50" r="12" fill="#e8b04a" opacity=".16"/><g fill="#e8b04a"><circle class="ri" cx="30" cy="70" r="1.8"/><circle class="ri d2" cx="132" cy="62" r="2"/><circle class="ri d3" cx="22" cy="40" r="1.6"/><circle class="ri" cx="142" cy="30" r="1.8"/><circle class="ri d2" cx="148" cy="78" r="1.6"/></g></svg>`
};
function vWorldMap(){
  const lvl=levelInfo(xpTotal()).lvl, cur=Math.min(19,Math.floor((lvl-1)/5));
  const st=i=>i===20?"myst":advRegionOpen(i)?"open":advRegionHas(i)?"locked":"soon";
  const paths=MAP_GEOM.world.map((c,i)=>`<path class="wr ${st(i)} ${i===cur?"cur":""}" d="${c.d}" data-a="mapRegion" data-id="${i}"/>`).join("");
  const labels=MAP_GEOM.world.map((c,i)=>{ const s=st(i), pos=`left:${(c.x/3.6).toFixed(1)}%;top:${(c.y/7.8).toFixed(1)}%`;
    if(i===20) return `<div class="wl myst" style="${pos}">${ico("spark")}<b>${t("adv_mystery")}</b></div>`;
    return `<div class="wl ${s} ${i===cur?"cur":""}" style="${pos}">${s==="open"?ico("compass"):ico("lock")}<b>${bandTxt(i)}</b>${advRegionHas(i)?`<small>${rgTitle(i)}</small>`:""}</div>`; }).join("");
  return advStepsCard()+`<div class="card">${bhead("advHome",t("adv_toHome"),t("adv_worldT"))}<p class="muted">${t("adv_worldNote")}</p><div class="wmap"><svg viewBox="0 0 360 780" xmlns="http://www.w3.org/2000/svg">${paths}</svg>${labels}</div></div>`;
}
function vRegionMap(i){
  const r=ADV_REGIONS[i], hub=ADV.byId[r.hub];
  const cs=hub.choices.filter(c=>ADV.byId[c.next]), isSide=c=>!!ADV.byId[c.next].side;
  const mains=cs.filter(c=>!isSide(c)&&!c.final).concat(cs.filter(c=>c.final)), sides=cs.filter(isSide);
  const lay=rgLayout(i,mains.length,sides.length);
  const pts=mains.map((c,k)=>({c,kind:c.final?"final":"main",p:lay.main[k]})).concat(sides.map((c,k)=>({c,kind:"side",p:lay.side[k]})));
  const btns=pts.map(({c,kind,p})=>{ const q=ADV.byId[c.next], done=advChoiceDone(hub,c), ok=advCan(c), a=q.attr||"", stt=done?"done":ok?"open":"locked", dz=kind==="side"?"dz"+sideDiff(q):"";
    const ic=done?ico("check"):!ok?ico("lock"):kind==="side"?ico("swords"):kind==="final"?ico("lantern"):attrIcon(a);
    return `<button class="pt ${kind} ${dz} ${stt} ${a?"a-"+a:""}" style="left:${p[0]}%;top:${(p[1]/1.3).toFixed(1)}%" data-a="ptOpen" data-n="${hub.id}" data-c="${c.id}" aria-label="${esc(advTitle(c))}"><span class="pi">${ic}</span></button>`; }).join("");
  const deco=lay.deco.map(([x,y,k])=>DECO_ART[k](x,y)).join("");
  let body;
  if(ui.rgList){   // test-only hook: the list is no longer offered to players
    const rows=advQuestList().filter(x=>x.hub.id===hub.id), main=rows.filter(x=>!x.side), side=rows.filter(x=>x.side);
    body=`<p class="muted" style="margin-top:0">${t("adv_qNote")}</p><div class="qgrp">${t("adv_qMain")}</div>`+main.map(questRow).join("")+(side.length?`<div class="qgrp">${t("adv_qSide")}</div>`+side.map(questRow).join(""):"");
  } else body=`<p class="muted maphint">${t("adv_mapNote")}</p><div class="rmap"><svg viewBox="0 0 100 130" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="none"><path class="rshape" d="${MAP_GEOM.shapes[i]}"/>${deco}</svg>${btns}</div>`;
  return `<div class="card">${bhead("mapBack",t("adv_toWorld"),rgTitle(i),`<span class="chip">${t("adv_lvRange",{r:bandTxt(i)})}</span>`)}
    ${body}</div>`;
}
function ptModal(hubId,cid){
  const hub=ADV.byId[hubId], c=hub&&hub.choices.find(x=>x.id===cid), q=c&&ADV.byId[c.next]; if(!q) return;
  const side=!!q.side, {rw,req,doneItem}=questInfo(hub,c,q,side), done=advChoiceDone(hub,c), ok=advCan(c), here=state.adventure.pos===q.id&&!done, a=q.attr||"";
  const act=!ok?`<p class="muted">${advHint(c)}</p>`:here?`<button class="btn gold" data-a="ptGo" data-v="story">${t("adv_qContinue")}</button>`:`<button class="btn gold" data-a="advQuest" data-id="${q.id}">${done?t("adv_ptAgain"):t("adv_qStart")}</button>`;
  openModal(`<div class="tm ptm"><div class="pscene">${advScene(q)}</div><h2>${esc(advTitle(c))}</h2>
    <div class="rw"><span class="chip">${side?t("adv_qSide"):t("adv_qMain")}</span>${a?`<span class="chip ac a-${a}">${attrIcon(a)}<span>${attrName(a)}</span></span>`:""}${done?`<span class="chip qdone">${ico("check")}<span>${t("adv_qDone")}</span></span>`:""}</div>
    <p>${esc(advFirst(q.text))}</p>
    ${req?`<h3>${ico("lock")} ${t("adv_qNeed")}</h3><div class="rw">${req}</div>`:""}<h3>${ico("gift")} ${t("adv_qGet")}</h3><div class="rw">${rewardChips(rw)}</div>
    <div class="acts">${act}<button class="btn" data-a="close">${t("ab_cancel")}</button></div></div>`);
}
function vAdventure(){
  if(ADV_ERR) return `<div class="card"><p class="muted">${t("adv_loadErr")}</p></div>`;
  if(!ADV){ if(!advLoading){ advLoading=true; loadAdv(); } return `<div class="card"><p class="muted">${t("adv_loading")}</p></div>`; }
  const view=ui.advView||"home";
  if(view==="arena"||view==="duel"||view==="duels") return vArena(view);
  if(view==="raid"||view==="raidfight") return vRaid(view);
  if(view==="world") return vWorld();
  const lanternTotal=new Set(ADV.nodes.filter(n=>n.reward&&n.reward.type==="lantern").map(n=>n.reward.id)).size;
  let h="";
  if(view==="home") return h+`<div class="jhome">
    <button class="jt" data-a="advWorld"><span class="jart">${TILE_ART.world()}</span><b>${t("adv_worldT")}</b><small>${t("adv_tWorldD")}</small></button>
    <button class="jt" data-a="arenaOpen"><span class="jart">${TILE_ART.arena()}</span><b>${t("adv_tArena")}</b><small>${t("du_tileD")}</small></button>
    <button class="jt" data-a="worldOpen"><span class="jart">${TILE_ART.garden()}</span><b>${t("wd_tile")}</b><small>${t("wd_tileD")}</small></button>
    <button class="jt" data-a="raidOpen"><span class="jart">${TILE_ART.raid()}</span><b>${t("adv_tRaid")}</b><small>${t("rd_tileD")}</small></button></div>`;
  if(view==="map") return (ui.mapRegion!=null&&advRegionOpen(ui.mapRegion)?vRegionMap(ui.mapRegion):vWorldMap());
  const pos=state.adventure.pos||ADV.start, node=ADV.byId[pos]||ADV.byId[ADV.start];
  if(!state.adventure.pos){ state.adventure.pos=ADV.start; }
  const dl=advDlg(node);
  h+=`<div class="card adv-story">${advScene(node,true)}${dl.open?dl.html:`${dl.html}<p style="font-size:1.05em;line-height:1.9">${esc(advTxt(node.text))}</p>`}`;
  if(node.end||node.endRegion) h+=`<p class="plus" style="margin-top:10px">${node.region==="ember"?t("adv_end2"):t("adv_end")}</p>`;
  const trialPending=node.trial&&!advHas("trial",node.id);
  if(dl.open){ h+=`</div>`; return h; }
  h+=`<div class="adv-choices">`+(trialPending?(ui.fight&&ui.fight.node===node.id?"":`<button class="btn gold" data-a="trialStart" data-id="${node.id}" style="width:100%">${node.trial.kind==="contest"?t("tr_faceC"):t("tr_face")}</button>`):node.hub?`<button class="btn gold" data-a="advView" data-v="map" style="width:100%">${t("adv_openMap")}</button>`:node.choices.map(c=>{
    const ok=advCan(c), cost=c.cost;
    const badge=cost&&!advFree(c)?` <small class="muted">· ${cost.attr?t("adv_cost",{a:attrName(cost.attr)}):t("adv_costAny")}</small>`:"";
    const hint=ok?"":advHint(c);
    return `<div class="adv-choice"><button class="btn ${ok?"gold":""}" ${ok?"":"disabled"} data-a="advGo" data-n="${node.id}" data-c="${c.id}" style="width:100%;text-align:start">${esc(advTxt(c.label))}${badge}</button>${hint?`<small class="muted">${hint}</small>`:""}</div>`;
  }).join(""))+`</div>`;
  const hb=advHubOf(node);
  if(hb&&hb.id!==node.id&&advSeen(hb.id)) h+=`<div class="acts" style="margin-top:14px"><button class="btn" data-a="advHub">${t("adv_hub")}</button></div>`;
  h+=`</div>`;
  if(ui.fight&&ui.fight.node===node.id) h+=vFight(ui.fight);
  h+=advRefs(node);
  ui.playNode=null;
  h+=`<div class="card"><div class="row"><span class="grow">${ico("lantern")} ${node.region==="ember"?t("adv_embers",{n:advEmbers(),total:6}):t("adv_lanterns",{n:advLanterns(),total:lanternTotal})}${ADV.companion&&advHas("companion",ADV.companion.id)?` · ${t("adv_walkWith",{n:advTxt(ADV.companion.name)})}`:""}</span></div></div>`;
  return h;
}
