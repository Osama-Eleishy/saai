"use strict";
/* Avatar (always a blank face) (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== الأفاتار (وجه فاضي دائمًا) ====================== */
function eqPiece(sl,i){
  if(!GEAR||!state.gear) return null;
  const o=((state.gear.equipped||{})[sl]||[]).map(u=>state.gear.owned.find(x=>x.uid===u)).filter(Boolean)[i||0]; if(!o) return null;
  const it=GEAR.byId[o.item]; if(!it) return null;
  return {it,col:TIER_COL[it.tier]||"#b3a88f",hi:GEAR.tierIdx[it.tier]>=2,v:[...it.id].reduce((a,c)=>a+c.charCodeAt(0),0)%2};
}
/* adventure gear drawn on the hero: loose pieces only, the face is never touched */
const GEAR_SHAPE = { main_common_1:"staff", main_common_2:"dagger", main_uncommon_1:"staff", main_uncommon_2:"sword", main_rare_1:"spear", main_rare_2:"sickle", main_epic_1:"hammer", main_epic_2:"bow", main_legendary_1:"scepter", main_legendary_2:"sword", main_mythic_1:"sword", main_unique_1:"spear",
  off_common_1:"shield", off_common_2:"book", off_uncommon_1:"shield", off_uncommon_2:"lantern", off_rare_1:"shield", off_rare_2:"mirror", off_epic_1:"book", off_epic_2:"shield", off_legendary_1:"bell", off_legendary_2:"lantern", off_mythic_1:"book", off_unique_1:"lantern" };
/* what the hero holds, drawn as what it is (x,y = the hand) */
function heldArt(shape,x,y,c,dk,hi){
  const g=hi?`<circle cx="${x}" cy="${y-110}" r="3" fill="#fff9"/>`:"", pole=(top,w)=>`<rect x="${x-w/2}" y="${y-top}" width="${w}" height="${top+30}" rx="${w/2}" fill="#8a5d32"/>`;
  const guard=(gy)=>`<rect x="${x-12}" y="${gy}" width="24" height="5" rx="2" fill="#8a5d32"/><rect x="${x-2.5}" y="${gy+4}" width="5" height="18" rx="2" fill="#6b4a2a"/>`;
  return ({
    sword:`<path d="M${x-3.5} ${y-8} V${y-92} L${x} ${y-106} L${x+3.5} ${y-92} V${y-8}Z" fill="${c}" stroke="${dk}"/>${guard(y-8)}${g}`,
    dagger:`<path d="M${x-3} ${y-8} V${y-52} L${x} ${y-64} L${x+3} ${y-52} V${y-8}Z" fill="${c}" stroke="${dk}"/>${guard(y-8)}`,
    staff:`${pole(100,6)}<circle cx="${x}" cy="${y-106}" r="9" fill="${c}" stroke="${dk}"/>`,
    scepter:`${pole(84,6)}<path d="M${x-9} ${y-84} L${x} ${y-104} L${x+9} ${y-84}Z" fill="${c}" stroke="${dk}"/><circle cx="${x}" cy="${y-90}" r="4" fill="#fff9"/>`,
    spear:`${pole(112,5)}<path d="M${x-7} ${y-100} L${x} ${y-128} L${x+7} ${y-100}Z" fill="${c}" stroke="${dk}"/>`,
    hammer:`${pole(92,6)}<rect x="${x-15}" y="${y-106}" width="30" height="20" rx="3" fill="${c}" stroke="${dk}"/>`,
    sickle:`${pole(84,5)}<path d="M${x} ${y-86} Q${x+26} ${y-96} ${x+24} ${y-62} Q${x+14} ${y-80} ${x} ${y-76}Z" fill="${c}" stroke="${dk}"/>`,
    bow:`<path d="M${x} ${y-96} Q${x+30} ${y} ${x} ${y+40}" fill="none" stroke="${c}" stroke-width="5" stroke-linecap="round"/><path d="M${x} ${y-96} L${x} ${y+40}" stroke="#fff6" stroke-width="1.2"/>`,
    shield:`<path d="M${x-4} ${y-28} h32 v22 q0 18 -16 27 q-16 -9 -16 -27z" fill="${c}" stroke="${dk}" stroke-width="1.5"/><circle cx="${x+12}" cy="${y-9}" r="4.5" fill="#fff8"/>`,
    book:`<rect x="${x-4}" y="${y-30}" width="30" height="38" rx="3" fill="${c}" stroke="${dk}" stroke-width="1.5"/><path d="M${x+2} ${y-30} V${y+8}" stroke="${dk}"/><path d="M${x+8} ${y-18} h12 M${x+8} ${y-10} h12" stroke="#fff8" stroke-width="2"/>`,
    lantern:`<path d="M${x+2} ${y-28} q10 -10 20 0" fill="none" stroke="${dk}" stroke-width="2.5"/><rect x="${x+1}" y="${y-28}" width="22" height="30" rx="5" fill="${c}" stroke="${dk}" stroke-width="1.5"/><rect x="${x+6}" y="${y-22}" width="12" height="18" rx="4" fill="#ffe9a8"/>`,
    mirror:`<circle cx="${x+10}" cy="${y-20}" r="15" fill="#cfe6f2" stroke="${c}" stroke-width="4"/><rect x="${x+8}" y="${y-5}" width="4" height="14" rx="2" fill="${c}"/>`,
    bell:`<path d="M${x+10} ${y-30} C${x-6} ${y-30} ${x-4} ${y-6} ${x-8} ${y+2} H${x+28} C${x+24} ${y-6} ${x+26} ${y-30} ${x+10} ${y-30}Z" fill="${c}" stroke="${dk}" stroke-width="1.5"/><circle cx="${x+10}" cy="${y+5}" r="3.5" fill="${c}" stroke="${dk}"/>`
  })[shape]||"";
}
function gearLayer(f,skin){
  const hx1=f?53:57, hy=f?205:196, hx2=f?147:143, dk="#00000070";
  let s="", p=eqPiece("legs");
  if(p) s+=f?`<path d="M47 258 Q100 272 153 258 L156 276 Q100 288 44 276Z" fill="${p.col}" stroke="${dk}" stroke-width="1.5"/>`
    :`<rect x="76" y="226" width="21" height="42" rx="6" fill="${p.col}"/><rect x="103" y="226" width="21" height="42" rx="6" fill="${p.col}"/><rect x="72" y="264" width="28" height="14" rx="5" fill="${p.col}" stroke="${dk}"/><rect x="100" y="264" width="28" height="14" rx="5" fill="${p.col}" stroke="${dk}"/>`;
  p=eqPiece("body");
  if(p){
    s+=f?`<path d="M67 104 Q100 94 133 104 L149 250 Q100 260 51 250Z" fill="${p.col}"/><path d="M100 98 V256" stroke="${dk}" stroke-width="2"/>`
      :`<path d="M70 98 Q100 90 130 98 L136 188 Q100 196 64 188Z" fill="${p.col}"/><path d="M100 94 V194" stroke="${dk}" stroke-width="2"/>`;
    if(p.hi) s+=`<circle cx="100" cy="${f?132:122}" r="5" fill="#fff9"/>`;
  }
  p=eqPiece("head");
  if(p){ const y=f?40:38;
    s+=`<path d="M76 ${y+12} C78 ${y-8} 122 ${y-8} 124 ${y+12} L124 ${y+17} C112 ${y+9} 88 ${y+9} 76 ${y+17}Z" fill="${p.col}" stroke="${dk}" stroke-width="1.5"/>`;
    if(p.hi) s+=`<circle cx="100" cy="${y+3}" r="3.6" fill="#fff"/>`;
  }
  p=eqPiece("main");
  if(p){ s+=heldArt(GEAR_SHAPE[p.it.id]||"sword",hx1,hy,p.col,dk,p.hi)+`<circle cx="${hx1}" cy="${hy}" r="8" fill="${skin}"/>`; }
  p=eqPiece("off");
  if(p) s+=heldArt(GEAR_SHAPE[p.it.id]||"shield",hx2,hy,p.col,dk,p.hi);
  p=eqPiece("bracelet");
  if(p) s+=`<rect x="${hx1-11}" y="${hy-15}" width="22" height="6" rx="3" fill="${p.col}" stroke="${dk}"/>`;
  [0,1].forEach(i=>{ p=eqPiece("ring",i); if(p) s+=`<circle cx="${(i?hx2:hx1)+(i?-1:1)*3}" cy="${hy+7}" r="3.4" fill="none" stroke="${p.col}" stroke-width="2.6"/>`; });
  return s;
}
function avatarSVG(mode){
  const hero=mode==="hero";
  const c=state.char||{}, lvl=levelInfo(xpTotal()).lvl;
  const skin=SKIN[c.skin??0]||SKIN[0], robe=ROBE[c.robe??0]||ROBE[0], pants=shadeHex(robe,.62);
  const dark = "#00000030", gold="#e8b04a", hair="#2d2420";
  const f = c.gender==="f";
  let s = `<svg viewBox="0 0 200 300" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${t('c_aria')}"><defs><linearGradient id="avsh" x1="0" x2="1"><stop offset="0" stop-color="#fff" stop-opacity=".10"/><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".18"/></linearGradient></defs>`;
  if(!hero&&lvl>=20) s+=`<circle cx="100" cy="150" r="118" fill="#e8b04a" opacity=".07"/>`;
  if(!hero&&lvl>=10) s+=`<path d="M62 92 Q100 82 138 92 L150 262 Q100 276 50 262 Z" fill="${robe}" opacity=".55"/><path d="M62 92 Q100 82 138 92 L150 262 Q100 276 50 262 Z" fill="${dark}"/>`;
  if(!hero) s+=lookLayers("back",f);
  s+=`<ellipse cx="100" cy="284" rx="52" ry="8" fill="#0006"/>`;
  if(f){
    /* loose, full-length, opaque robe with long sleeves; the head covering is always on (owner decision) */
    s+=`<path d="M64 96 Q100 84 136 96 L156 276 Q100 288 44 276 Z" fill="${robe}"/><path d="M64 96 Q100 84 136 96 L156 276 Q100 288 44 276 Z" fill="url(#avsh)"/>`;
    s+=`<path d="M64 96 L44 200 L62 206 L74 130 Z" fill="${robe}"/><path d="M136 96 L156 200 L138 206 L126 130 Z" fill="${robe}"/>`;
    s+=`<path d="M64 96 L44 200 L62 206 L74 130 Z" fill="${dark}"/><path d="M136 96 L156 200 L138 206 L126 130 Z" fill="${dark}"/>`;
    s+=`<circle cx="53" cy="205" r="8" fill="${skin}"/><circle cx="147" cy="205" r="8" fill="${skin}"/>`;
    s+=`<rect x="90" y="76" width="20" height="22" rx="8" fill="${skin}"/>`;
    s+=`<path d="M100 28 C66 28 62 66 66 98 C80 110 120 110 134 98 C138 66 134 28 100 28Z" fill="${robe}"/><path d="M100 28 C66 28 62 66 66 98 C80 110 120 110 134 98 C138 66 134 28 100 28Z" fill="url(#avsh)"/>`;
    s+=`<ellipse cx="100" cy="62" rx="21" ry="25" fill="${skin}"/>`;
  } else {
    s+=`<path d="M68 96 Q100 86 132 96 L142 190 Q100 200 58 190 Z" fill="${robe}"/><path d="M68 96 Q100 86 132 96 L142 190 Q100 200 58 190 Z" fill="url(#avsh)"/>`;
    s+=`<path d="M68 96 L50 190 L66 196 L78 128 Z" fill="${robe}"/><path d="M132 96 L150 190 L134 196 L122 128 Z" fill="${robe}"/>`;
    s+=`<path d="M68 96 L50 190 L66 196 L78 128 Z" fill="${dark}"/><path d="M132 96 L150 190 L134 196 L122 128 Z" fill="${dark}"/>`;
    s+=`<circle cx="57" cy="196" r="8" fill="${skin}"/><circle cx="143" cy="196" r="8" fill="${skin}"/>`;
    s+=`<rect x="76" y="188" width="21" height="82" rx="6" fill="${pants}"/><rect x="103" y="188" width="21" height="82" rx="6" fill="${pants}"/>`;
    s+=`<rect x="72" y="266" width="28" height="12" rx="5" fill="#2b2b2b"/><rect x="100" y="266" width="28" height="12" rx="5" fill="#2b2b2b"/>`;
    s+=`<rect x="90" y="78" width="20" height="22" rx="8" fill="${skin}"/>`;
    /* hair is part of the head shape: a full cap behind and above the head, never a band across the face */
    s+=`<path d="M73 66 C68 24 132 24 127 66 C127 52 120 44 100 42 C80 44 73 52 73 66Z" fill="${hair}"/>`;
    s+=`<ellipse cx="100" cy="66" rx="23" ry="25" fill="${skin}"/>`;
    s+=`<path d="M75 62 C74 34 126 34 125 62 C121 50 112 44 100 43 C88 44 79 50 75 62Z" fill="${hair}"/>`;
  }
  s+=`<ellipse cx="100" cy="98" rx="13" ry="4" fill="#0003"/>`;
  if(!hero) s+=lookLayers("front",f);
  if(hero) return s+gearLayer(f,skin)+`</svg>`;
  if(lvl>=3) s+=`<rect x="${f?62:66}" y="152" width="${f?76:68}" height="9" rx="4" fill="${gold}"/>`;
  if(lvl>=5) s+=`<path d="M70 104 L128 170" stroke="#6b4a2a" stroke-width="4"/><rect x="${f?114:112}" y="162" width="26" height="30" rx="6" fill="#8a5d32"/>`;
  if(lvl>=20) s+=`<path d="M100 112 l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1z" fill="${gold}"/>`;
  return s+`</svg>`;
}
