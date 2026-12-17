"use strict";
/* "Your world": a small top-down garden (8x8 cells) around your house. Pure decoration: it never gives XP, level or progress.
   Items unlock with the level of the life area they belong to, so the garden mirrors real life. Plants grow with the days you were
   active in their area and never wither. state.world.cells["x,y"] = {k:itemId|"" , ts}; "" is a removed cell (so merges can delete). */
const WORLD_N = 8, WORLD_HOUSE = [[3,3],[4,3],[3,4],[4,4]], WORLD_AVATAR = "4,5", WORLD_CELL = 48;
const WORLD_HOUSE_AT = [[1,"tent"],[5,"hut"],[12,"house"]]; // [player level, stage]
const WORLD_GROW = [0,3,10]; // active days in the area (since planting) for stage 0/1/2
const WORLD_ITEMS = [
  {id:"flower",area:null,need:1,plant:true},{id:"bush",area:null,need:1,plant:true},{id:"path",area:null,need:1},
  {id:"fruit",area:"health",need:2,plant:true},{id:"orchard",area:"health",need:4,plant:true},
  {id:"readbench",area:"learning",need:2},{id:"stand",area:"learning",need:4},
  {id:"bench",area:"relationships",need:2},{id:"table",area:"relationships",need:4},
  {id:"lantern",area:"spirit",need:2},{id:"starlamp",area:"spirit",need:4},
  {id:"workbench",area:"work",need:2},{id:"shed",area:"work",need:4},
  {id:"well",area:"service",need:2},{id:"fountain",area:"service",need:4},
  /* shop items: bought once (with normal coins or with seeds), then placeable without limit */
  {id:"tulip",plant:true,cur:"coins",price:15},{id:"hedge",plant:true,cur:"coins",price:20},{id:"fence",cur:"coins",price:15},{id:"rocks",cur:"coins",price:10},
  /* inside the house (in:"home"): same rules, placed in rooms */
  {id:"rug",in:"home",area:null,need:1},{id:"plantpot",in:"home",area:null,need:1},
  {id:"bed",in:"home",area:"health",need:2},{id:"bookshelf",in:"home",area:"learning",need:2},{id:"sofa",in:"home",area:"relationships",need:2},
  {id:"desk",in:"home",area:"work",need:2},{id:"lamp",in:"home",area:"spirit",need:2},{id:"counter",in:"home",area:"service",need:2},
  {id:"dining",in:"home",area:"relationships",need:4},{id:"painting",in:"home",area:"learning",need:4},{id:"fireplace",in:"home",area:"spirit",need:4},
  {id:"curtains",in:"home",cur:"coins",price:20},{id:"cushion",in:"home",cur:"coins",price:10},
  {id:"clock",in:"home",cur:"seeds",price:250},{id:"aquarium",in:"home",cur:"seeds",price:300},{id:"piano",in:"home",cur:"seeds",price:500},
  {id:"pond",cur:"seeds",price:150},{id:"oak",plant:true,cur:"seeds",price:200},{id:"cherry",plant:true,cur:"seeds",price:250},
  {id:"pavilion",cur:"seeds",price:375},{id:"windmill",cur:"seeds",price:550}
];
/* Seeds: the garden currency. Earned from 100% real-life actions only (never from Journey, Arena or Raid): 1 seed per coin earned by
   habits, resisting, goal check-ins, goal finishes and good deeds. Derived from the log, so old history counts too. */
const SEED_TYPES=["done","resist","goal","gfin","khair"];
/* Parity (owner, 2026-12-18): every coin earned by a good habit, a goal, a good deed or resisting a bad habit adds one point to EACH balance:
   treat coins, adventure gold, threads and seeds. Slips (negative coins) are not counted here. */
const realCoinsEarned = () => state.log.reduce((a,e)=>a+(SEED_TYPES.includes(e.type)&&(e.coins||0)>0?e.coins:0),0);
const worldBought = () => (state.world&&state.world.bought)||[];
const seedsEarned = () => realCoinsEarned();
const seeds = () => Math.max(0, seedsEarned()-worldBought().filter(b=>b.cur==="seeds").reduce((a,b)=>a+(b.price||0),0));
function worldBuy(id){
  const it=worldItem(id); if(!it||!it.price||worldBought().some(b=>b.id===id)) return;
  if(it.cur==="seeds"?seeds()<it.price:coins()<it.price){ if(it.cur==="seeds") toast(t("wd_noSeeds")); else toast(t("tt_notEnough")); return; }
  if(it.cur==="coins") addEntry({type:"wbuy",item:id,label:id,xp:0,coins:-it.price});
  state.world.bought=worldBought().concat([{id,cur:it.cur,price:it.price,ts:Date.now()}]);
  toast(t("wd_bought",{n:t("wi_"+id)})); afterChange();
}
const worldItem = k => WORLD_ITEMS.find(i=>i.id===k);
const worldCells = () => (state.world&&state.world.cells)||{};
const ROOM_N = 6, ROOM_AVATAR = "2,4", GARDEN_KEY = /^\d+,\d+$/;
/* rooms by house stage: [rx,ry] (x to the right, y upward = the floor above) */
const ROOMS_BY_STAGE = {tent:[[0,0]],hut:[[0,0],[1,0]],house:[[0,0],[1,0],[0,1],[1,1]]};
const ROOM_NAME = {"0_0":"living","1_0":"kitchen","0_1":"bedroom","1_1":"study"};
const worldRooms = () => ROOMS_BY_STAGE[worldHouseStage()];
const worldKey = (x,y) => x+","+y;
const worldBlocked = (x,y,room) => room ? worldKey(x,y)===ROOM_AVATAR : WORLD_HOUSE.some(h=>h[0]===x&&h[1]===y) || worldKey(x,y)===WORLD_AVATAR;
function worldAreaLvl(area){
  if(!area) return 1;
  let xp=0; state.log.forEach(e=>{ if(e.attr===area) xp+=(e.xp||0); });
  return levelInfo(xp).lvl;
}
const worldUnlocked = it => it.price?worldBought().some(b=>b.id===it.id):worldAreaLvl(it.area)>=it.need;
function worldHouseStage(){ const l=levelInfo(xpTotal()).lvl; let s="tent"; WORLD_HOUSE_AT.forEach(([n,k])=>{ if(l>=n) s=k; }); return s; }
/* growth: distinct days with a logged action in the item's area (any area for generic plants) since it was planted */
function worldStage(cell,it){
  if(!it.plant) return 2;
  const since=new Date(cell.ts||0), d0=(new Date(since.getTime()-since.getTimezoneOffset()*60000)).toISOString().slice(0,10);
  const days=new Set(state.log.filter(e=>e.date>=d0&&e.xp>0&&(!it.area||e.attr===it.area)&&e.type!=="khair").map(e=>e.date)).size;
  let s=0; WORLD_GROW.forEach((n,i)=>{ if(days>=n) s=i; }); return s;
}
function worldPlace(x,y,k,room){
  if(worldBlocked(x,y,room)) return;
  if(room&&!worldRooms().some(r=>r.join("_")===room)) return;
  if(k&&worldItem(k)&&(worldItem(k).in==="home")!==!!room) return;
  if(!state.world) state.world={cells:{}};
  const it=k?worldItem(k):null; if(k&&(!it||!worldUnlocked(it))) return;
  const key=room?"R"+room+":"+worldKey(x,y):worldKey(x,y), cur=worldCells()[key];
  if(!k&&!(cur&&cur.k)) return;
  if(k&&cur&&cur.k===k) return;
  state.world.cells[key]={k:k||"",ts:Date.now()};
  save(); render();
}
/* ---- art (48x48 per cell, simple flat shapes) ---- */
const W_ART = {
  flower:s=>`<g stroke="#4f8a3f" stroke-width="2">${[[14,38],[24,34],[34,38]].slice(0,s+1).map(p=>`<path d="M${p[0]} 44V${p[1]}"/>`).join("")}</g>${[[14,38,"#e8b04a"],[24,34,"#d9729b"],[34,38,"#f2efe6"]].slice(0,s+1).map(p=>`<circle cx="${p[0]}" cy="${p[1]}" r="${3+s}" fill="${p[2]}"/>`).join("")}`,
  bush:s=>`<ellipse cx="24" cy="34" rx="${10+s*4}" ry="${7+s*3}" fill="#3f7a3a"/><ellipse cx="${20-s}" cy="${31-s}" rx="${6+s*2}" ry="${4+s*2}" fill="#52964a"/>`,
  path:()=>`<g fill="#8a8576"><rect x="6" y="8" width="16" height="12" rx="4"/><rect x="26" y="16" width="16" height="12" rx="4"/><rect x="8" y="30" width="16" height="12" rx="4"/></g>`,
  fruit:s=>`<rect x="22" y="28" width="4" height="16" fill="#6b4a2a"/><circle cx="24" cy="${26-s}" r="${[9,13,16][s]}" fill="#3f7a3a"/>${s>1?`<g fill="#c24a3a"><circle cx="17" cy="22" r="2.6"/><circle cx="30" cy="19" r="2.6"/><circle cx="26" cy="30" r="2.6"/><circle cx="14" cy="30" r="2.6"/></g>`:""}`,
  orchard:s=>`<rect x="22" y="28" width="4" height="16" fill="#6b4a2a"/><circle cx="24" cy="${26-s}" r="${[9,13,17][s]}" fill="#4f9a45"/>${s>1?`<g fill="#e8923a"><circle cx="16" cy="20" r="3"/><circle cx="31" cy="18" r="3"/><circle cx="25" cy="30" r="3"/><circle cx="35" cy="28" r="3"/><circle cx="13" cy="30" r="3"/></g>`:""}`,
  readbench:()=>`<rect x="6" y="26" width="36" height="6" rx="2" fill="#8a5a2b"/><rect x="9" y="32" width="4" height="10" fill="#6b4a2a"/><rect x="35" y="32" width="4" height="10" fill="#6b4a2a"/><rect x="16" y="19" width="14" height="8" rx="1" fill="#f2efe6"/><path d="M23 19v8" stroke="#8a5a2b"/>`,
  stand:()=>`<path d="M24 14v28M16 42h16" stroke="#6b4a2a" stroke-width="3"/><path d="M10 14h28l-4 12H14Z" fill="#f2efe6" stroke="#8a5a2b" stroke-width="2"/><path d="M16 19h16M17 23h14" stroke="#8a8576"/>`,
  bench:()=>`<rect x="6" y="24" width="36" height="6" rx="2" fill="#8a5a2b"/><rect x="6" y="14" width="36" height="5" rx="2" fill="#a06a35"/><rect x="9" y="30" width="4" height="12" fill="#6b4a2a"/><rect x="35" y="30" width="4" height="12" fill="#6b4a2a"/>`,
  table:()=>`<ellipse cx="24" cy="26" rx="19" ry="8" fill="#a06a35"/><rect x="21" y="28" width="6" height="14" fill="#6b4a2a"/><circle cx="24" cy="24" r="3.5" fill="#e8b04a"/>`,
  lantern:()=>`<path d="M24 12v32M18 44h12" stroke="#6b4a2a" stroke-width="3"/><circle cx="24" cy="14" r="12" fill="#e8b04a" opacity=".25"/><rect x="19" y="8" width="10" height="12" rx="3" fill="#f6d38a" stroke="#e8b04a" stroke-width="2"/>`,
  starlamp:()=>`<path d="M24 22v22M18 44h12" stroke="#6b4a2a" stroke-width="3"/><circle cx="24" cy="14" r="13" fill="#e8b04a" opacity=".22"/><path d="M24 4l3.4 7 7.6 1-5.5 5.3 1.4 7.6L24 21.2 17.1 25l1.4-7.6L13 12l7.6-1Z" fill="#f6d38a" stroke="#e8b04a"/>`,
  workbench:()=>`<rect x="5" y="22" width="38" height="7" rx="2" fill="#a06a35"/><rect x="8" y="29" width="4" height="13" fill="#6b4a2a"/><rect x="36" y="29" width="4" height="13" fill="#6b4a2a"/><path d="M14 22l5-9 5 9" fill="none" stroke="#8a8576" stroke-width="3"/><rect x="28" y="16" width="10" height="6" fill="#8a8576"/>`,
  shed:()=>`<rect x="8" y="22" width="32" height="20" fill="#8a5a2b"/><path d="M5 24 24 8l19 16Z" fill="#6b4a2a"/><rect x="19" y="28" width="10" height="14" fill="#3a2a16"/><rect x="31" y="27" width="6" height="6" fill="#e8b04a" opacity=".7"/>`,
  well:()=>`<ellipse cx="24" cy="36" rx="14" ry="6" fill="#8a8576"/><rect x="10" y="26" width="28" height="10" fill="#9a9586"/><ellipse cx="24" cy="26" rx="14" ry="5" fill="#4a8fb3"/><path d="M12 26V12M36 26V12M10 12h28" stroke="#6b4a2a" stroke-width="3" fill="none"/>`,
  tulip:s=>`<g stroke="#4f8a3f" stroke-width="2">${[[12,36],[24,32],[36,36]].slice(0,s+1).map(p=>`<path d="M${p[0]} 44V${p[1]}"/>`).join("")}</g>${[[12,36],[24,32],[36,36]].slice(0,s+1).map(p=>`<path d="M${p[0]-4} ${p[1]-1}q4 8 8 0l-2-7-2 3-2-3Z" fill="#c24a5a"/>`).join("")}`,
  hedge:s=>`<rect x="4" y="${30-s*4}" width="40" height="${14+s*4}" rx="7" fill="#2f6a34"/><rect x="8" y="${32-s*4}" width="32" height="6" rx="3" fill="#3f8a45"/>`,
  fence:()=>`<g fill="#a06a35"><rect x="6" y="16" width="5" height="26"/><rect x="21" y="16" width="5" height="26"/><rect x="36" y="16" width="5" height="26"/><rect x="4" y="22" width="40" height="4"/><rect x="4" y="32" width="40" height="4"/></g>`,
  rocks:()=>`<ellipse cx="18" cy="34" rx="11" ry="8" fill="#8a8576"/><ellipse cx="33" cy="36" rx="8" ry="6" fill="#9a9586"/><ellipse cx="16" cy="31" rx="5" ry="3" fill="#a9a595"/>`,
  pond:()=>`<ellipse cx="24" cy="30" rx="21" ry="13" fill="#6b5a3a"/><ellipse cx="24" cy="30" rx="18" ry="10" fill="#3f86ab"/><ellipse cx="18" cy="28" rx="6" ry="2.5" fill="#9ccbe3" opacity=".6"/><ellipse cx="33" cy="33" rx="4" ry="2" fill="#52964a"/>`,
  oak:s=>`<rect x="21" y="26" width="6" height="18" fill="#5a3a1c"/><circle cx="24" cy="${22-s}" r="${[10,15,19][s]}" fill="#2f6a34"/><circle cx="${18-s}" cy="${18-s}" r="${[5,8,10][s]}" fill="#3f8a45"/>`,
  cherry:s=>`<rect x="22" y="28" width="4" height="16" fill="#6b4a2a"/><circle cx="24" cy="${24-s}" r="${[9,14,18][s]}" fill="#e8a0b8"/>${s>0?`<circle cx="${17}" cy="20" r="${3+s}" fill="#f4c5d3"/><circle cx="31" cy="18" r="${3+s}" fill="#f4c5d3"/>`:""}`,
  pavilion:()=>`<path d="M6 20 24 6l18 14Z" fill="#8a4a2a" stroke="#e8b04a" stroke-width="2"/><g fill="#d8c79a"><rect x="9" y="20" width="4" height="22"/><rect x="35" y="20" width="4" height="22"/></g><rect x="6" y="40" width="36" height="4" fill="#8a8576"/>`,
  windmill:()=>`<path d="M16 44 20 20h8l4 24Z" fill="#cdb98d"/><path d="M18 20 24 14l6 6Z" fill="#8a4a2a"/><g stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"><path d="M24 20 8 6M24 20 40 6M24 20 8 34M24 20 40 34"/></g><circle cx="24" cy="20" r="3" fill="#e8b04a"/>`,
  fountain:()=>`<ellipse cx="24" cy="36" rx="19" ry="8" fill="#8a8576"/><ellipse cx="24" cy="34" rx="15" ry="6" fill="#4a8fb3"/><rect x="22" y="16" width="4" height="18" fill="#9a9586"/><path d="M24 16c-8-2-10 6-10 10M24 16c8-2 10 6 10 10" stroke="#9ccbe3" stroke-width="2" fill="none"/>`
};
Object.assign(W_ART,{
  rug:()=>`<rect x="5" y="12" width="38" height="26" rx="6" fill="#8a3a4a"/><rect x="9" y="16" width="30" height="18" rx="4" fill="none" stroke="#e8b04a" stroke-width="2"/><circle cx="24" cy="25" r="4" fill="#e8b04a"/>`,
  plantpot:()=>`<path d="M16 30h16l-3 14H19Z" fill="#a0603a"/><path d="M24 30c-10-2-12-12-6-18 2 6 6 8 6 18Zm0 0c10-2 12-12 6-18-2 6-6 8-6 18Z" fill="#3f8a45"/>`,
  bed:()=>`<rect x="5" y="20" width="38" height="20" rx="4" fill="#6b4a2a"/><rect x="8" y="22" width="32" height="14" rx="3" fill="#cdd6e8"/><rect x="9" y="23" width="12" height="8" rx="3" fill="#f2efe6"/><rect x="5" y="14" width="5" height="26" fill="#5a3a1c"/>`,
  bookshelf:()=>`<rect x="8" y="6" width="32" height="38" rx="2" fill="#6b4a2a"/><g><rect x="11" y="9" width="5" height="12" fill="#c24a3a"/><rect x="17" y="11" width="5" height="10" fill="#3f86ab"/><rect x="23" y="9" width="5" height="12" fill="#e8b04a"/><rect x="30" y="12" width="6" height="9" fill="#52964a"/><rect x="11" y="26" width="6" height="14" fill="#8a6ab0"/><rect x="18" y="28" width="5" height="12" fill="#c24a3a"/><rect x="25" y="26" width="10" height="14" fill="#f2efe6"/></g><path d="M8 23h32" stroke="#3a2a16" stroke-width="2"/>`,
  sofa:()=>`<rect x="5" y="16" width="38" height="14" rx="6" fill="#4a6a8a"/><rect x="2" y="22" width="9" height="18" rx="4" fill="#3a5a7a"/><rect x="37" y="22" width="9" height="18" rx="4" fill="#3a5a7a"/><rect x="9" y="28" width="30" height="12" rx="4" fill="#5a7a9a"/>`,
  desk:()=>`<rect x="4" y="20" width="40" height="6" rx="2" fill="#a06a35"/><rect x="7" y="26" width="4" height="16" fill="#6b4a2a"/><rect x="37" y="26" width="4" height="16" fill="#6b4a2a"/><rect x="14" y="8" width="20" height="12" rx="2" fill="#1b2230" stroke="#8a8576" stroke-width="2"/><rect x="18" y="12" width="12" height="4" fill="#3f86ab"/>`,
  lamp:()=>`<path d="M24 20v22M16 44h16" stroke="#6b4a2a" stroke-width="3"/><circle cx="24" cy="16" r="14" fill="#e8b04a" opacity=".22"/><path d="M14 22 18 8h12l4 14Z" fill="#f6d38a" stroke="#e8b04a" stroke-width="2"/>`,
  counter:()=>`<rect x="4" y="18" width="40" height="22" rx="3" fill="#8a7a62"/><rect x="4" y="14" width="40" height="6" rx="2" fill="#cdb98d"/><circle cx="14" cy="10" r="4" fill="#8a8576"/><path d="M12 30h10M28 30h10" stroke="#5a4a32" stroke-width="2"/>`,
  dining:()=>`<ellipse cx="24" cy="26" rx="20" ry="9" fill="#a06a35"/><rect x="21" y="28" width="6" height="14" fill="#6b4a2a"/><circle cx="14" cy="25" r="3" fill="#f2efe6"/><circle cx="34" cy="25" r="3" fill="#f2efe6"/><circle cx="24" cy="24" r="3" fill="#e8b04a"/>`,
  painting:()=>`<rect x="6" y="8" width="36" height="28" rx="2" fill="#8a5a2b"/><rect x="10" y="12" width="28" height="20" fill="#2f4a6a"/><circle cx="31" cy="19" r="4" fill="#f6d38a"/><path d="M10 32 20 22l8 7 4-4 6 7Z" fill="#3f7a3a"/>`,
  fireplace:()=>`<rect x="6" y="10" width="36" height="32" rx="3" fill="#6a5a4a"/><rect x="12" y="20" width="24" height="22" rx="8" fill="#1a1410"/><path d="M24 40c-8-2-8-10-2-14 0 4 4 4 4 8 2-2 4-4 2-8 6 4 6 12-4 14Z" fill="#e8923a"/><rect x="4" y="8" width="40" height="5" rx="2" fill="#8a7a62"/>`,
  curtains:()=>`<rect x="4" y="6" width="40" height="4" fill="#8a5a2b"/><path d="M6 10h14l-2 30H8Z" fill="#8a4a6a"/><path d="M28 10h14l-2 30H30Z" fill="#8a4a6a"/><rect x="20" y="12" width="8" height="22" fill="#9ccbe3" opacity=".5"/>`,
  cushion:()=>`<rect x="10" y="16" width="28" height="22" rx="8" fill="#c24a5a"/><circle cx="24" cy="27" r="3" fill="#e8b04a"/>`,
  clock:()=>`<rect x="14" y="4" width="20" height="40" rx="4" fill="#6b4a2a"/><circle cx="24" cy="15" r="7" fill="#f2efe6"/><path d="M24 15V10M24 15l4 2" stroke="#2b2b2b" stroke-width="1.6"/><rect x="18" y="26" width="12" height="14" rx="2" fill="#3a2a16"/><circle cx="24" cy="33" r="3" fill="#e8b04a"/>`,
  aquarium:()=>`<rect x="5" y="12" width="38" height="26" rx="3" fill="#2f6a8a" stroke="#9ccbe3" stroke-width="2"/><path d="M12 24c4-4 8-4 10 0-2 4-6 4-10 0Z" fill="#e8923a"/><path d="M28 30c3-3 6-3 8 0-2 3-5 3-8 0Z" fill="#e8b04a"/><path d="M10 38c0-6 2-8 2-12M38 38c0-6-2-8-2-10" stroke="#52964a" stroke-width="2" fill="none"/><rect x="4" y="38" width="40" height="5" rx="2" fill="#5a3a1c"/>`,
  piano:()=>`<rect x="4" y="16" width="40" height="24" rx="3" fill="#1b1b22"/><rect x="7" y="26" width="34" height="11" fill="#f2efe6"/><path d="M13 26v7M19 26v7M25 26v7M31 26v7M37 26v7" stroke="#1b1b22" stroke-width="2"/><rect x="8" y="10" width="32" height="6" rx="2" fill="#2a2a34"/>`
});
const W_HOUSE = {
  tent:()=>`<path d="M16 84 48 22l32 62Z" fill="#b99a5a" stroke="#e8b04a" stroke-width="2"/><path d="M48 22v62M32 84l16-30 16 30" stroke="#6b4a2a" stroke-width="2" fill="none"/><path d="M40 84l8-20 8 20Z" fill="#3a2a16"/>`,
  hut:()=>`<rect x="18" y="46" width="60" height="38" fill="#8a5a2b"/><path d="M10 48 48 16l38 32Z" fill="#6b4a2a" stroke="#e8b04a" stroke-width="2"/><rect x="40" y="58" width="16" height="26" rx="2" fill="#3a2a16"/><rect x="24" y="56" width="10" height="10" fill="#f6d38a"/><rect x="62" y="56" width="10" height="10" fill="#f6d38a"/>`,
  house:()=>`<rect x="10" y="40" width="76" height="46" fill="#cdb98d"/><path d="M4 42 48 8l44 34Z" fill="#8a4a2a" stroke="#e8b04a" stroke-width="2"/><rect x="40" y="56" width="16" height="30" rx="2" fill="#5a3a1c"/><circle cx="52" cy="72" r="1.6" fill="#e8b04a"/><rect x="16" y="52" width="16" height="14" fill="#f6d38a" stroke="#6b4a2a" stroke-width="2"/><rect x="64" y="52" width="16" height="14" fill="#f6d38a" stroke="#6b4a2a" stroke-width="2"/><rect x="66" y="10" width="8" height="16" fill="#6b4a2a"/>`
};
/* draws a garden from a plain list [[x,y,itemId,stage],...] + house stage; used for your own garden and for a friend's card */
function worldBox(list,hs,avatarHTML,interactive,enterAct){
  const N=WORLD_N, C=WORLD_CELL, S=N*C;
  let g=`<svg class="wgrid" viewBox="0 0 ${S} ${S}" role="img" aria-label="${t("wd_aria")}"><rect width="${S}" height="${S}" rx="14" fill="#1b2a16"/>`;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) g+=`<rect x="${x*C+1}" y="${y*C+1}" width="${C-2}" height="${C-2}" rx="6" fill="${(x+y)%2?"#223520":"#1f301b"}"/>`;
  list.forEach(([x,y,k,st])=>{ if(!(x>=0&&x<N&&y>=0&&y<N&&W_ART[k])||worldBlocked(x,y)) return; g+=`<g transform="translate(${x*C} ${y*C})">${W_ART[k](Math.max(0,Math.min(2,st|0)))}</g>`; });
  g+=`<g transform="translate(${3*C} ${3*C})">${(W_HOUSE[hs]||W_HOUSE.tent)()}</g>`;
  if(interactive||enterAct) g+=`<rect class="whouse" data-a="${enterAct||"houseOpen"}" x="${3*C}" y="${3*C}" width="${2*C}" height="${2*C}" fill="transparent" role="button" aria-label="${t("wd_enter")}"/>`;
  if(interactive) for(let y=0;y<N;y++) for(let x=0;x<N;x++) if(!worldBlocked(x,y)) g+=`<rect class="wc" data-a="wcell" data-x="${x}" data-y="${y}" x="${x*C}" y="${y*C}" width="${C}" height="${C}" fill="transparent"/>`;
  return `<div class="wbox">${g}</svg><div class="wavatar" aria-hidden="true">${avatarHTML}</div></div>`;
}
/* what a friend may see: ids, squares and growth stage only */
function worldForCard(){
  const out=[]; Object.keys(worldCells()).filter(k=>GARDEN_KEY.test(k)).forEach(k=>{ const c=worldCells()[k], it=c.k&&worldItem(c.k); if(it){ const [x,y]=k.split(",").map(Number); out.push([x,y,it.id,worldStage(c,it)]); } });
  return out;
}
function worldPalette(home,sel){
  return WORLD_ITEMS.filter(i=>(i.in==="home")===home).map(it=>{ const ok=worldUnlocked(it), on=sel===it.id;
    return `<button class="witem ${on?"on":""}" data-a="wpick" data-k="${it.id}" ${ok?"":"disabled"} aria-pressed="${on}"><svg viewBox="0 0 48 48" aria-hidden="true">${W_ART[it.id](2)}</svg><span>${t("wi_"+it.id)}</span>${ok?"":`<small>${it.price?t("wd_inShop"):t("wd_locked",{a:attrName(it.area),n:it.need})}</small>`}</button>`; }).join("");
}
function worldTools(sel){
  return `<div class="acts" style="margin-top:10px"><button class="btn sm ${sel==="erase"?"gold":""}" data-a="wpick" data-k="erase" aria-pressed="${sel==="erase"}">${t("wd_erase")}</button><span class="muted">${sel?(sel==="erase"?t("wd_eraseHint"):t("wd_placeHint")):t("wd_pickHint")}</span></div>`;
}
/* one room: a 6x6 floor. list = [[x,y,itemId]...]; arrows go to rooms that exist; the exit arrow (other colour) is in the entrance room */
const ROOM_KEYS = ["0_0","1_0","0_1","1_1"];
function roomList(room){
  const out=[], cells=worldCells(); Object.keys(cells).forEach(k=>{ const m=k.match(/^R([0-9]+_[0-9]+):(\d+),(\d+)$/); if(!m||m[1]!==room) return; const c=cells[k], it=c.k&&worldItem(c.k); if(it&&it.in==="home") out.push([+m[2],+m[3],it.id]); });
  return out;
}
/* what a friend may see of the inside: [roomIndex,x,y,itemId] */
function worldRoomsForCard(){
  const out=[]; worldRooms().forEach(r=>{ const key=r.join("_"); roomList(key).forEach(([x,y,k])=>out.push([ROOM_KEYS.indexOf(key),x,y,k])); });
  return out;
}
function roomBox(room,interactive,list,avatarHTML){
  const N=ROOM_N, C=WORLD_CELL, S=N*C;
  let g=`<svg class="wgrid wroom" viewBox="0 0 ${S} ${S}" role="img" aria-label="${t("wd_room_"+ROOM_NAME[room])}"><rect width="${S}" height="${S}" rx="10" fill="#2a1f14" stroke="#e8b04a" stroke-opacity=".5" stroke-width="3"/>`;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) g+=`<rect x="${x*C+1}" y="${y*C+1}" width="${C-2}" height="${C-2}" rx="4" fill="${(x+y)%2?"#3a2a18":"#35271a"}"/>`;
  list.forEach(([x,y,k])=>{ const it=worldItem(k); if(!(x>=0&&x<N&&y>=0&&y<N)||!it||it.in!=="home"||!W_ART[k]||worldBlocked(x,y,room)) return; g+=`<g transform="translate(${x*C} ${y*C})">${W_ART[k](2)}</g>`; });
  if(interactive) for(let y=0;y<N;y++) for(let x=0;x<N;x++) if(!worldBlocked(x,y,room)) g+=`<rect class="wc" data-a="wcell" data-x="${x}" data-y="${y}" x="${x*C}" y="${y*C}" width="${C}" height="${C}" fill="transparent"/>`;
  g+=`</svg>`;
  return `<div class="wbox wroombox">${g}<div class="wavatar wroomav" aria-hidden="true">${avatarHTML}</div></div>`;
}
/* room + arrows; goAct / exitAct = event names (mine: roomGo/houseExit, visiting: frRoomGo/frRoomExit) */
function roomNav(room,rooms,list,avatarHTML,interactive,goAct,exitAct){
  const [rx,ry]=room.split("_").map(Number);
  const has=(a,b)=>rooms.some(r=>r[0]===a&&r[1]===b);
  const arrow=(dir,a,b,label)=>has(a,b)?`<button class="warrow warrow-${dir}" data-a="${goAct}" data-r="${a}_${b}" aria-label="${label}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${{up:"M12 5 4 15h16Z",down:"M12 19 4 9h16Z",left:"M5 12 15 4v16Z",right:"M19 12 9 4v16Z"}[dir]}" fill="currentColor"/></svg></button>`:"";
  const exit=room==="0_0"?`<button class="warrow warrow-exit" data-a="${exitAct}" aria-label="${t("wd_exit")}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 20V4h8v3H8v10h5v3Zm9-4 4-4-4-4v3H9v2h5Z" fill="currentColor"/></svg><span>${t("wd_exit")}</span></button>`:"";
  return `<div class="wnav"><div class="wnav-up">${arrow("up",rx,ry+1,t("wd_up"))}</div>
      <div class="wnav-mid"><div class="wnav-l">${arrow("left",rx-1,ry,t("wd_left"))}</div>${roomBox(room,interactive,list,avatarHTML)}<div class="wnav-r">${arrow("right",rx+1,ry,t("wd_right"))}</div></div>
      <div class="wnav-down">${arrow("down",rx,ry-1,t("wd_down"))}${exit}</div></div>`;
}
function vRoom(){
  const sel=ui.world.sel, room=ui.world.room;
  return `<div class="card"><div class="row"><h3 class="grow">${t("wd_room_"+ROOM_NAME[room])}</h3><span class="muted">${t("wd_seedsHave",{n:seeds()})}</span></div>
    ${roomNav(room,worldRooms(),roomList(room),avatarSVG("me"),true,"roomGo","houseExit")}
    ${worldTools(sel)}</div>
  <div class="card"><h3>${t("wd_furniture")}</h3><div class="witems">${worldPalette(true,sel)}</div><p class="muted">${t("wd_note")}</p></div>`;
}
function vWorld(){
  if(!ui.world) ui.world={sel:null,room:null};
  if(ui.world.room) return `<div class="row" style="margin-bottom:10px"><button class="btn sm" data-a="advHome">${t("adv_toHome")}</button></div>`+vRoom();
  const sel=ui.world.sel;
  const g=worldBox(worldForCard(),worldHouseStage(),avatarSVG("me"),true);
  return `<div class="row" style="margin-bottom:10px"><button class="btn sm" data-a="advHome">${t("adv_toHome")}</button></div>
  <div class="card"><h3>${t("wd_title")}</h3><p class="muted">${t("wd_intro")}</p><p class="muted">${t("wd_seedsHave",{n:seeds()})}</p>
    ${g}${worldTools(sel)}</div>
  <div class="card"><h3>${t("wd_items")}</h3><div class="witems">${worldPalette(false,sel)}</div><p class="muted">${t("wd_note")}</p></div>`;
}
function vWorldShop(){
  const items=WORLD_ITEMS.filter(i=>i.price), own=new Set(worldBought().map(b=>b.id));
  const cell=it=>{ const has=own.has(it.id), ok=it.cur==="seeds"?seeds()>=it.price:coins()>=it.price;
    return `<div class="item"><div class="row"><svg viewBox="0 0 48 48" style="width:48px;height:48px" aria-hidden="true">${W_ART[it.id](2)}</svg><b class="grow">${t("wi_"+it.id)}</b></div>
      <div class="row"><span class="muted grow">${has?t("wd_owned"):`${it.price} ${it.cur==="seeds"?t("wd_seedWord"):t("coinWord")}`}</span>${has?"":`<button class="btn gold sm" data-a="wbuy" data-id="${it.id}" ${ok?"":"disabled"}>${t("sh_buy")}</button>`}</div></div>`; };
  return `<div class="card"><div class="row"><h3 class="grow">${t("wd_shopT")}</h3><span class="coins" aria-label="${t("wd_seedWord")}">${ico("service")} <b>${seeds()}</b></span><span class="coins" aria-label="${t("coinWord")}">${ico("coin")} <b>${coins()}</b></span></div>
    <p class="muted">${t("wd_shopNote")}</p>
    ${[["garden",t("wd_forGarden")],["home",t("wd_forHome")]].map(([w,l])=>`<h4 style="margin-top:14px">${l}</h4><div class="grid">${items.filter(i=>(i.in==="home")===(w==="home")).map(cell).join("")}</div>`).join("")}</div>`;
}
