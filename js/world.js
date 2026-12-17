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
  {id:"well",area:"service",need:2},{id:"fountain",area:"service",need:4}
];
const worldItem = k => WORLD_ITEMS.find(i=>i.id===k);
const worldCells = () => (state.world&&state.world.cells)||{};
const worldKey = (x,y) => x+","+y;
const worldBlocked = (x,y) => WORLD_HOUSE.some(h=>h[0]===x&&h[1]===y) || worldKey(x,y)===WORLD_AVATAR;
function worldAreaLvl(area){
  if(!area) return 1;
  let xp=0; state.log.forEach(e=>{ if(e.attr===area) xp+=(e.xp||0); });
  return levelInfo(xp).lvl;
}
const worldUnlocked = it => worldAreaLvl(it.area)>=it.need;
function worldHouseStage(){ const l=levelInfo(xpTotal()).lvl; let s="tent"; WORLD_HOUSE_AT.forEach(([n,k])=>{ if(l>=n) s=k; }); return s; }
/* growth: distinct days with a logged action in the item's area (any area for generic plants) since it was planted */
function worldStage(cell,it){
  if(!it.plant) return 2;
  const since=new Date(cell.ts||0), d0=(new Date(since.getTime()-since.getTimezoneOffset()*60000)).toISOString().slice(0,10);
  const days=new Set(state.log.filter(e=>e.date>=d0&&e.xp>0&&(!it.area||e.attr===it.area)&&e.type!=="khair").map(e=>e.date)).size;
  let s=0; WORLD_GROW.forEach((n,i)=>{ if(days>=n) s=i; }); return s;
}
function worldPlace(x,y,k){
  if(worldBlocked(x,y)) return;
  if(!state.world) state.world={cells:{}};
  const it=k?worldItem(k):null; if(k&&(!it||!worldUnlocked(it))) return;
  const key=worldKey(x,y), cur=worldCells()[key];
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
  fountain:()=>`<ellipse cx="24" cy="36" rx="19" ry="8" fill="#8a8576"/><ellipse cx="24" cy="34" rx="15" ry="6" fill="#4a8fb3"/><rect x="22" y="16" width="4" height="18" fill="#9a9586"/><path d="M24 16c-8-2-10 6-10 10M24 16c8-2 10 6 10 10" stroke="#9ccbe3" stroke-width="2" fill="none"/>`
};
const W_HOUSE = {
  tent:()=>`<path d="M16 84 48 22l32 62Z" fill="#b99a5a" stroke="#e8b04a" stroke-width="2"/><path d="M48 22v62M32 84l16-30 16 30" stroke="#6b4a2a" stroke-width="2" fill="none"/><path d="M40 84l8-20 8 20Z" fill="#3a2a16"/>`,
  hut:()=>`<rect x="18" y="46" width="60" height="38" fill="#8a5a2b"/><path d="M10 48 48 16l38 32Z" fill="#6b4a2a" stroke="#e8b04a" stroke-width="2"/><rect x="40" y="58" width="16" height="26" rx="2" fill="#3a2a16"/><rect x="24" y="56" width="10" height="10" fill="#f6d38a"/><rect x="62" y="56" width="10" height="10" fill="#f6d38a"/>`,
  house:()=>`<rect x="10" y="40" width="76" height="46" fill="#cdb98d"/><path d="M4 42 48 8l44 34Z" fill="#8a4a2a" stroke="#e8b04a" stroke-width="2"/><rect x="40" y="56" width="16" height="30" rx="2" fill="#5a3a1c"/><circle cx="52" cy="72" r="1.6" fill="#e8b04a"/><rect x="16" y="52" width="16" height="14" fill="#f6d38a" stroke="#6b4a2a" stroke-width="2"/><rect x="64" y="52" width="16" height="14" fill="#f6d38a" stroke="#6b4a2a" stroke-width="2"/><rect x="66" y="10" width="8" height="16" fill="#6b4a2a"/>`
};
/* draws a garden from a plain list [[x,y,itemId,stage],...] + house stage; used for your own garden and for a friend's card */
function worldBox(list,hs,avatarHTML,interactive){
  const N=WORLD_N, C=WORLD_CELL, S=N*C;
  let g=`<svg class="wgrid" viewBox="0 0 ${S} ${S}" role="img" aria-label="${t("wd_aria")}"><rect width="${S}" height="${S}" rx="14" fill="#1b2a16"/>`;
  for(let y=0;y<N;y++) for(let x=0;x<N;x++) g+=`<rect x="${x*C+1}" y="${y*C+1}" width="${C-2}" height="${C-2}" rx="6" fill="${(x+y)%2?"#223520":"#1f301b"}"/>`;
  list.forEach(([x,y,k,st])=>{ if(!(x>=0&&x<N&&y>=0&&y<N&&W_ART[k])||worldBlocked(x,y)) return; g+=`<g transform="translate(${x*C} ${y*C})">${W_ART[k](Math.max(0,Math.min(2,st|0)))}</g>`; });
  g+=`<g transform="translate(${3*C} ${3*C})">${(W_HOUSE[hs]||W_HOUSE.tent)()}</g>`;
  if(interactive) for(let y=0;y<N;y++) for(let x=0;x<N;x++) if(!worldBlocked(x,y)) g+=`<rect class="wc" data-a="wcell" data-x="${x}" data-y="${y}" x="${x*C}" y="${y*C}" width="${C}" height="${C}" fill="transparent"/>`;
  return `<div class="wbox">${g}</svg><div class="wavatar" aria-hidden="true">${avatarHTML}</div></div>`;
}
/* what a friend may see: ids, squares and growth stage only */
function worldForCard(){
  const out=[]; Object.keys(worldCells()).forEach(k=>{ const c=worldCells()[k], it=c.k&&worldItem(c.k); if(it){ const [x,y]=k.split(",").map(Number); out.push([x,y,it.id,worldStage(c,it)]); } });
  return out;
}
function vWorld(){
  if(!ui.world) ui.world={sel:null};
  const sel=ui.world.sel;
  const g=worldBox(worldForCard(),worldHouseStage(),avatarSVG("me"),true);
  const pal=WORLD_ITEMS.map(it=>{ const ok=worldUnlocked(it), on=sel===it.id;
    return `<button class="witem ${on?"on":""}" data-a="wpick" data-k="${it.id}" ${ok?"":"disabled"} aria-pressed="${on}"><svg viewBox="0 0 48 48" aria-hidden="true">${W_ART[it.id](2)}</svg><span>${t("wi_"+it.id)}</span>${ok?"":`<small>${t("wd_locked",{a:attrName(it.area),n:it.need})}</small>`}</button>`; }).join("");
  return `<div class="row" style="margin-bottom:10px"><button class="btn sm" data-a="advHome">${t("adv_toHome")}</button></div>
  <div class="card"><h3>${t("wd_title")}</h3><p class="muted">${t("wd_intro")}</p>
    ${g}
    <div class="acts" style="margin-top:10px"><button class="btn sm ${sel==="erase"?"gold":""}" data-a="wpick" data-k="erase" aria-pressed="${sel==="erase"}">${t("wd_erase")}</button><span class="muted">${sel?(sel==="erase"?t("wd_eraseHint"):t("wd_placeHint")):t("wd_pickHint")}</span></div></div>
  <div class="card"><h3>${t("wd_items")}</h3><div class="witems">${pal}</div><p class="muted">${t("wd_note")}</p></div>`;
}
