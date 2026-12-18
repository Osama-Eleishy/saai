"use strict";
/* Downloadable cards (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== بطاقات قابلة للتنزيل (PNG) ======================
   Two cards drawn on a canvas: "life" (real-life side) and "hero" (adventure side: gear, stats, abilities, buffs, shadows).
   Privacy: no habit names, goal titles, reflections or spiritual practices ever appear on a card. The avatar face stays blank. */
const CARD_W = 1080, CARD_C = { ink:"#0c0a08", soot:"#15120e", ember:"#1f1a13", bronze:"#3a3024", gold:"#dba84a", glow:"#f6d38a", parch:"#f2ead9", ash:"#a89f8c", sage:"#86b79a" };
const TIER_COL = { common:"#8a7f6a", uncommon:"#86b79a", rare:"#6f8fb0", epic:"#a07fc0", legendary:"#dba84a", mythic:"#f6d38a", unique:"#fff1c9" };
const svgImg = (svg) => new Promise((res,rej)=>{ const im=new Image(); im.onload=()=>res(im); im.onerror=rej; im.src="data:image/svg+xml;charset=utf-8,"+encodeURIComponent(svg); });
function cardCtx(h){
  const cv=document.createElement("canvas"); cv.width=CARD_W; cv.height=h; const c=cv.getContext("2d");
  const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,"#1b150c"); g.addColorStop(.4,CARD_C.soot); g.addColorStop(1,CARD_C.ink); c.fillStyle=g; c.fillRect(0,0,CARD_W,h);
  const r=c.createRadialGradient(CARD_W/2,0,10,CARD_W/2,0,760); r.addColorStop(0,"rgba(219,168,74,.22)"); r.addColorStop(1,"rgba(219,168,74,0)"); c.fillStyle=r; c.fillRect(0,0,CARD_W,h);
  c.strokeStyle=CARD_C.gold; c.lineWidth=3; rr(c,24,24,CARD_W-48,h-48,34); c.stroke(); c.strokeStyle=CARD_C.bronze; c.lineWidth=1.5; rr(c,40,40,CARD_W-80,h-80,26); c.stroke();
  c.direction=lang==="ar"?"rtl":"ltr"; return {cv,c,h};
}
function rr(c,x,y,w,h,r){ c.beginPath(); c.moveTo(x+r,y); c.arcTo(x+w,y,x+w,y+h,r); c.arcTo(x+w,y+h,x,y+h,r); c.arcTo(x,y+h,x,y,r); c.arcTo(x,y,x+w,y,r); c.closePath(); }
const F_D = '"Amiri","Noto Naskh Arabic","Times New Roman",serif', F_U = '"IBM Plex Sans Arabic","Segoe UI",Tahoma,"Noto Sans Arabic",system-ui,sans-serif';
function fitText(c,txt,maxW){ txt=String(txt); if(c.measureText(txt).width<=maxW) return txt; while(txt.length>1&&c.measureText(txt+"…").width>maxW) txt=txt.slice(0,-1); return txt+"…"; }
function put(c,txt,x,y,{font=`500 30px ${F_U}`,color=CARD_C.parch,align="center",max=CARD_W-160}={}){ c.font=font; c.fillStyle=color; c.textAlign=align; c.textBaseline="alphabetic"; c.fillText(fitText(c,txt,max),x,y); }
function bar(c,x,y,w,pct,h=14){ c.fillStyle=CARD_C.bronze; rr(c,x,y,w,h,h/2); c.fill(); if(pct>0){ c.fillStyle=CARD_C.gold; rr(c,lang==="ar"?x+w-Math.max(h,w*pct/100):x,y,Math.max(h,w*pct/100),h,h/2); c.fill(); } }
const rowX = () => lang==="ar" ? {start:CARD_W-90,align:"right",end:90} : {start:90,align:"left",end:CARD_W-90};
async function cardFonts(){ try{ await Promise.all(["700 40px Amiri","400 40px Amiri","500 30px 'IBM Plex Sans Arabic'","600 30px 'IBM Plex Sans Arabic'"].map(f=>document.fonts.load(f))); }catch(e){} }
const iconImg = (name,color) => svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="96" height="96" fill="none" stroke="${color}" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${ICON_PATHS[name]||""}</svg>`);
function cardHead(c,title,sub){
  put(c,t("appTitle")==="Saai"?"Saai":"سعي",CARD_W/2,112,{font:`700 40px ${F_D}`,color:CARD_C.gold});
  put(c,title,CARD_W/2,200,{font:`700 66px ${F_D}`,color:CARD_C.glow});
  put(c,sub,CARD_W/2,254,{font:`500 30px ${F_U}`,color:CARD_C.ash});
}
async function drawLifeCard(){
  await cardFonts(); const {cv,c}=cardCtx(1500), ch=state.char, li=levelInfo(xpTotal()), X=rowX();
  cardHead(c,ch.name,`${t("c_level",{n:li.lvl})} · ${lifeTitle(li.lvl)}`);
  bar(c,140,290,CARD_W-280,Math.round(li.rem/li.need*100),18); put(c,`${li.rem}/${li.need} ${t("xp")}`,CARD_W/2,350,{font:`500 26px ${F_U}`,color:CARD_C.ash});
  let y=440; put(c,t("c_attrs"),X.start,y,{font:`700 44px ${F_D}`,color:CARD_C.gold,align:X.align}); y+=40;
  for(const a of ATTRS){
    const v=attrXp(a.id), lv=1+Math.floor(v/100), r=v%100, im=await iconImg(a.id,CARD_C.gold);
    c.drawImage(im,lang==="ar"?X.start-56:X.start,y+22,56,56);
    const tx=lang==="ar"?X.start-76:X.start+76;
    put(c,attrName(a.id),tx,y+54,{font:`600 34px ${F_U}`,align:X.align,max:380});
    put(c,t("c_attrLv",{n:lv,x:v}),lang==="ar"?X.end:X.end,y+54,{font:`500 26px ${F_U}`,color:CARD_C.ash,align:lang==="ar"?"left":"right",max:400});
    bar(c,140,y+78,CARD_W-280,r,12); y+=116;
  }
  const days=new Set(state.log.filter(e=>(e.xp||0)>0).map(e=>e.date)).size, best=Math.max(0,...state.habits.map(h=>streakOf(h)));
  const stats=[[t("cd_days"),days],[t("cd_streak"),best],[t("cd_goals"),state.goals.filter(g=>g.done).length],[t("cd_titles"),state.titles.length]];
  y+=30; stats.forEach((s,i)=>{ const x=170+i*247; c.fillStyle=CARD_C.ember; rr(c,x-105,y,210,150,22); c.fill(); c.strokeStyle=CARD_C.bronze; c.lineWidth=2; rr(c,x-105,y,210,150,22); c.stroke();
    put(c,String(s[1]),x,y+78,{font:`700 56px ${F_D}`,color:CARD_C.glow,max:190}); put(c,s[0],x,y+122,{font:`500 21px ${F_U}`,color:CARD_C.ash,max:190}); });
  put(c,new Date().toLocaleDateString(locale(),{day:"numeric",month:"long",year:"numeric"}),CARD_W/2,1440,{font:`500 24px ${F_U}`,color:CARD_C.ash});
  return cv;
}
function heroEntries(){
  const out=[]; if(!ABIL) return out;
  [["passive","ab_passive"],["active","ab_active"],["ultimate","ab_ultimate"]].forEach(([k,lk])=>state.abilities[k].forEach(id=>{ const x=abItem(k,id); if(x) out.push({label:t(lk),name:advTxt(x.name),fx:fxText(x),col:k==="ultimate"?CARD_C.glow:null}); }));
  abBuffs().forEach(b=>out.push({label:t("cd_buff"),name:advTxt(b.name),fx:fxText(b),col:CARD_C.sage}));
  return out;
}
async function drawHeroCard(){
  if(!GEAR&&!GEAR_ERR) await loadGear(); if(!ABIL&&!ABIL_ERR) await loadAbil();
  await cardFonts(); const ENT=heroEntries(), H=1130+60+300+90+ENT.reduce((a,e)=>a+62+(e.fx?36:0),0)+Math.max(1,state.shadows.length)*74+210, {cv,c}=cardCtx(H), ch=state.char, li=levelInfo(xpTotal()), X=rowX(), st=heroStats();
  cardHead(c,ch.name,`${t("c_level",{n:li.lvl})} · ${t("cd_heroT")}`);
  // avatar (blank face, level-based look) in a glow
  const cx=CARD_W/2, cy=640, gl=c.createRadialGradient(cx,cy,10,cx,cy,300); gl.addColorStop(0,"rgba(246,211,138,.35)"); gl.addColorStop(1,"rgba(246,211,138,0)"); c.fillStyle=gl; c.fillRect(cx-320,cy-320,640,640);
  try{ const av=await svgImg(avatarSVG().replace("<svg ",'<svg width="400" height="600" ')); c.drawImage(av,cx-185,cy-290,370,555); }catch(e){}
  // gear around the hero: 4 on each side
  const L=["head","body","main","off"], R=["legs","ring","ring","bracelet"], eq=state.gear.equipped||{}, used={};
  const cell=async(slot,x,y)=>{
    const idx=used[slot]=(used[slot]||0), list=(eq[slot]||[]).map(u=>state.gear.owned.find(o=>o.uid===u)).filter(Boolean), o=list[idx]; used[slot]++;
    c.fillStyle=CARD_C.ember; rr(c,x-82,y-82,164,164,24); c.fill();
    const it=o&&GEAR&&GEAR.byId[o.item];
    c.strokeStyle=it?TIER_COL[it.tier]:CARD_C.bronze; c.lineWidth=it?3:2; if(!it) c.setLineDash([8,8]); rr(c,x-82,y-82,164,164,24); c.stroke(); c.setLineDash([]);
    if(it){ const im=await svgImg(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48" width="96" height="96" fill="none" stroke="${TIER_COL[it.tier]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round">${GEAR_ART[slot]}</svg>`); c.drawImage(im,x-48,y-60,96,96);
      put(c,grName(it),x,y+66,{font:`500 17px ${F_U}`,color:CARD_C.parch,max:152}); }
    else put(c,t("gr_s_"+slot),x,y+8,{font:`500 22px ${F_U}`,color:CARD_C.ash,max:150});
  };
  for(let i=0;i<4;i++){ await cell(L[i],150,380+i*170); await cell(R[i],CARD_W-150,380+i*170); }
  let y=1130; put(c,t("cd_stats"),X.start,y,{font:`700 44px ${F_D}`,color:CARD_C.gold,align:X.align});
  y+=30; Object.entries(st).forEach(([k,v],i)=>{ const col=i%3, row=Math.floor(i/3), x=200+col*340, yy=y+row*130;
    c.fillStyle=CARD_C.ember; rr(c,x-140,yy,280,110,20); c.fill(); c.strokeStyle=CARD_C.bronze; c.lineWidth=2; rr(c,x-140,yy,280,110,20); c.stroke();
    put(c,String(v.total),x,yy+62,{font:`700 52px ${F_D}`,color:CARD_C.glow,max:260}); put(c,t("hs_"+k)+((v.gear+v.abil)?`  +${v.gear+v.abil}`:""),x,yy+94,{font:`500 22px ${F_U}`,color:CARD_C.ash,max:280}); });
  y+=330; put(c,t("ab_title"),X.start,y,{font:`700 44px ${F_D}`,color:CARD_C.gold,align:X.align}); y+=22;
  ENT.forEach(e=>{ y+=62; put(c,`${e.label}: ${e.name}`,X.start,y,{font:`600 29px ${F_U}`,color:e.col||CARD_C.parch,align:X.align}); if(e.fx){ y+=36; put(c,e.fx,X.start,y,{font:`500 23px ${F_U}`,color:CARD_C.ash,align:X.align}); } });
  y+=80; put(c,t("shd_title"),X.start,y+20,{font:`700 44px ${F_D}`,color:CARD_C.gold,align:X.align}); y+=20;
  const sh=shActiveHabits(); if(!sh.length){ y+=56; put(c,"—",X.start,y,{font:`500 26px ${F_U}`,color:CARD_C.ash,align:X.align}); }
  sh.forEach(h=>{ const i=shInfo(h); y+=62; put(c,t("cd_shadowRow",{a:attrName(h.attr),n:i.strength})+(i.ally?" · "+t("cd_ally"):""),X.start,y,{font:`600 27px ${F_U}`,color:i.ally?CARD_C.sage:CARD_C.parch,align:X.align}); bar(c,140,y+14,CARD_W-280,i.strength,10); y+=12; });
  put(c,t("cd_advOnly"),CARD_W/2,H-80,{font:`500 22px ${F_U}`,color:CARD_C.ash,max:CARD_W-200});
  return cv;
}
async function showCard(kind){
  openModal(`<h2>${t(kind==="life"?"cd_lifeT":"cd_heroT")}</h2><p class="muted">${t("cd_wait")}</p>`);
  try{
    const cv=await (kind==="life"?drawLifeCard():drawHeroCard()), blob=await new Promise(r=>cv.toBlob(r,"image/png")), url=URL.createObjectURL(blob);
    openModal(`<h2>${t(kind==="life"?"cd_lifeT":"cd_heroT")}</h2><img class="cardprev" src="${url}" alt="${t(kind==="life"?"cd_lifeT":"cd_heroT")}"><p class="muted">${t("cd_privacy")}</p>
      <div class="acts"><a class="btn gold" download="saai-${kind}-card.png" href="${url}">${t("cd_download")}</a><button class="btn" data-a="close">${t("m_cancel")}</button></div>`);
    ui.cardLast={kind,w:cv.width,h:cv.height};
  }catch(e){ openModal(`<h2>${t("cd_err")}</h2><div class="acts"><button class="btn" data-a="close">${t("m_cancel")}</button></div>`); }
}
const vCards = () => `<div class="card"><h3>${ico("report")} ${t("cd_title")}</h3><p class="muted">${t("cd_note")}</p><div class="acts"><button class="btn gold" data-a="card" data-id="life">${t("cd_lifeT")}</button><button class="btn gold" data-a="card" data-id="hero">${t("cd_heroT")}</button></div></div>`;
