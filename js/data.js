"use strict";
/* Helpers, data layer (repo), state, derived values (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== أدوات ====================== */
const uid = () => Math.random().toString(36).slice(2,9)+Date.now().toString(36).slice(-4);
const esc = s => String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pad = n => String(n).padStart(2,"0");
const dstr = d => `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;
const today = () => dstr(new Date());
const addDays = (s,n) => { const [y,m,d]=s.split("-").map(Number); const x=new Date(y,m-1,d+n); return dstr(x); };
const daysBetween = (a,b) => { const p=s=>{const [y,m,d]=s.split("-").map(Number);return Date.UTC(y,m-1,d)}; return Math.round((p(b)-p(a))/864e5); };
const dateOf = s => { const [y,m,d]=s.split("-").map(Number); return new Date(y,m-1,d); };
const nice = s => dateOf(s).toLocaleDateString(locale(),{weekday:"long",day:"numeric",month:"long"});

/* ====================== طبقة البيانات ======================
   كل قراءة/كتابة للبيانات بتعدّي من هنا فقط. الحالة كلها صف JSON واحد لكل لاعب
   في جدول player_state، وقواعد RLS بتضمن إن اللاعب يوصل لصفّه هو بس. */
let sb = null, user = null;
/* جاي من لينك إعادة تعيين الباسورد؟ بنعرف من type=recovery، أو من علامة اتحطت لما طلب اللينك (احتياط لو الرابط رجع بصيغة تانية). */
const RESET_KEY="saai_reset_pending";
const resetPending=()=>{ try{ return Date.now()-Number(localStorage.getItem(RESET_KEY)||0)<36e5; }catch(e){ return false; } };
const clearReset=()=>{ try{ localStorage.removeItem(RESET_KEY); }catch(e){} };
const landedWithAuth=/access_token=|[?&]code=/.test(location.search+location.hash);
let recovering = /type=recovery/.test(location.hash) || (landedWithAuth && resetPending());
try{ if(typeof supabase!=="undefined") sb = supabase.createClient(SUPA_URL, SUPA_KEY); }catch(e){ sb=null; }
const cacheKey = () => "saai_cache_"+(ENV==="dev"?"dev_":"")+(user?user.id:"anon");
let remoteRev = null; // revision of the cloud row we last saw (null = no row yet)
const repo = {
  async load(){
    const {data,error} = await sb.from("player_state").select("data,rev").eq("user_id",user.id).maybeSingle();
    if(error) throw error;
    return data ? {data:data.data, rev:data.rev||0} : null;
  },
  /* حفظ شرطي: بيكتب بس لو النسخة اللي على السحابة هي اللي شفناها. غير كده بيرجّع conflict. */
  async save(s){
    const now=new Date().toISOString();
    if(remoteRev===null){
      const {error} = await sb.from("player_state").insert({user_id:user.id,data:s,rev:1,updated_at:now});
      if(error){ if(error.code==="23505") return {conflict:true}; throw error; }
      remoteRev=1; return {ok:true};
    }
    const {data,error} = await sb.from("player_state").update({data:s,rev:remoteRev+1,updated_at:now}).eq("user_id",user.id).eq("rev",remoteRev).select("rev");
    if(error) throw error;
    if(!data||!data.length) return {conflict:true};
    remoteRev=remoteRev+1; return {ok:true};
  },
  async clear(){
    const {error} = await sb.from("player_state").delete().eq("user_id",user.id);
    if(error) throw error;
    remoteRev=null;
    try{ localStorage.removeItem(cacheKey()); }catch(e){}
  },
  cacheGet(){ try{ const r=localStorage.getItem(cacheKey()); return r?JSON.parse(r):null; }catch(e){ return null; } },
  cachePut(s){ try{ localStorage.setItem(cacheKey(), JSON.stringify(s)); }catch(e){} },
  getLang(){ try{ return localStorage.getItem(LANG_KEY); }catch(e){ return null; } },
  setLang(l){ try{ localStorage.setItem(LANG_KEY,l); }catch(e){} }
};

/* ====================== الحالة ====================== */
function freshState(){
  return {
    format:"saai-save", version:2, charId:uid(),
    char:null, habits:[], log:[], shop:defaultShop(), inventory:[], titles:[], reflections:{}, tomb:[], adventure:{pos:null,items:[],spent:[],visited:[]}, gear:{owned:[],equipped:{},buys:[]}, goals:[], duels:[], world:{cells:{},bought:[]}, looks:{owned:[],worn:{}}, notif:{on:true,read:{}}, intro:false, raid:{day:"",n:0,wins:{},g:0}, abilities:{passive:[],active:[],ultimate:[],handled:{passive:0,active:0,ultimate:0}}, shadows:[]
  };
}
function defaultShop(){ return DEFAULT_SHOP.map(([k,price,icon])=>({id:uid(),k,price,icon})); }
const shopName = it => it.k ? t("s_"+it.k) : it.name;
let state = freshState();
let ui = {tab:"home"};
let persistOK = true;

let saveTimer=null;
function save(){
  if(!user) return;
  repo.cachePut(state);
  clearTimeout(saveTimer); saveTimer=setTimeout(flush,500);
  clearTimeout(cardTimer); cardTimer=setTimeout(profilePush,5000);
}
/* دمج حالتين للاعب نفسه (جهازين). مفيش حاجة بتتمسح من غير ما تتسجّل في tomb. */
function mergeStates(L,R){
  R=normalize(R); const out=Object.assign({},R,L);
  const tomb=[...new Set([...(L.tomb||[]),...(R.tomb||[])])], dead=new Set(tomb);
  const uni=(a,b,fn)=>{ const m=new Map(); [...b,...a].forEach(x=>{ const p=m.get(x.id); m.set(x.id,p&&fn?fn(p,x):x); }); return [...m.values()].filter(x=>!dead.has(x.id)); };
  out.tomb=tomb;
  out.goals=uni(normalize(L).goals,R.goals,(p,x)=>{ const dm=new Set([...(p.milestones||[]),...(x.milestones||[])].filter(m=>m.done).map(m=>m.id));
    return Object.assign({},x,{done:p.done||x.done||null,milestones:[...new Map([...(p.milestones||[]),...(x.milestones||[])].map(m=>[m.id,Object.assign({},m,{done:dm.has(m.id)})])).values()]}); });
  out.log=uni(L.log||[],R.log||[]).sort((x,y)=>(x.ts||0)-(y.ts||0));
  { const a=normalize(L).raid, b=normalize(R).raid, nl=a.day>=b.day?a:b, wins={}; [...Object.keys(a.wins),...Object.keys(b.wins)].forEach(k=>wins[k]=Math.max(a.wins[k]||0,b.wins[k]||0));
    out.raid={day:nl.day,n:a.day===b.day?Math.max(a.n,b.n):nl.n,wins,g:Math.max(a.g||0,b.g||0)}; }
  out.notif={on:(normalize(L).notif.on),read:Object.assign({},normalize(R).notif.read,normalize(L).notif.read)};
  out.intro=!!(L.intro||R.intro);
  { const a=normalize(L).looks, b=normalize(R).looks, worn={}; [...Object.keys(a.worn),...Object.keys(b.worn)].forEach(k=>{ const x=a.worn[k], y=b.worn[k]; worn[k]=!x?y:!y?x:((x.ts||0)>=(y.ts||0)?x:y); });
    out.looks={owned:[...new Map([...b.owned,...a.owned].map(o=>[o.id,o])).values()],worn}; }
  { const a=normalize(L).world.cells, b=normalize(R).world.cells, cells={}; [...Object.keys(a),...Object.keys(b)].forEach(k=>{ const x=a[k], y=b[k]; cells[k]=!x?y:!y?x:((x.ts||0)>=(y.ts||0)?x:y); }); out.world={cells,bought:[...new Map([...normalize(R).world.bought,...normalize(L).world.bought].map(b=>[b.id,b])).values()]}; }
  out.duels=uni(L.duels||[],R.duels||[]).sort((x,y)=>(y.ts||0)-(x.ts||0)).slice(0,DUEL_KEEP);
  out.habits=uni(L.habits||[],R.habits||[],(p,x)=>Object.assign({},x,{archived:!!(p.archived||x.archived)||undefined}));
  out.shop=uni(L.shop||[],R.shop||[]);
  out.inventory=uni(L.inventory||[],R.inventory||[],(p,x)=>Object.assign({},x,{used:p.used||x.used||null}));
  out.titles=[...new Map([...(R.titles||[]),...(L.titles||[])].map(x=>[x.id,x])).values()];
  out.reflections=Object.assign({},R.reflections||{},L.reflections||{});
  out.char=L.char||R.char;
  const la=normalize(L).adventure, ra=R.adventure, prog=a=>a.items.length*1000+a.spent.length;
  const sp=new Map([...ra.spent,...la.spent].map(x=>[x.id,x])), it=new Map([...ra.items,...la.items].map(x=>[x.type+":"+x.id,x]));
  out.adventure={pos:(prog(la)>=prog(ra)?la.pos:ra.pos)||la.pos||ra.pos,items:[...it.values()],spent:[...sp.values()],visited:[...new Set([...(ra.visited||[]),...la.visited])]};
  const lg=normalize(L).gear, rg=R.gear, bm=new Map();
  [...rg.buys,...lg.buys].forEach(b=>{ const q=bm.get(b.id); bm.set(b.id,q?Object.assign({},b,{gift:!!(q.gift||b.gift)}):b); });
  const om=new Map([...rg.owned,...lg.owned].map(x=>[x.uid,x]));
  out.gear={buys:[...bm.values()],owned:[...om.values()],equipped:Object.fromEntries(Object.entries(lg.equipped).map(([k,v])=>[k,v.filter(u=>om.has(u))]))};
  out.shadows=[...new Set([...(L.shadows||[]),...(normalize(R).shadows||[])])].slice(0,3);
  const lb=normalize(L).abilities, rb=normalize(R).abilities; out.abilities={passive:[],active:[],ultimate:[],handled:{}};
  ["passive","active","ultimate"].forEach(k=>{ const w=(rb.handled[k]>lb.handled[k])?rb:lb; out.abilities[k]=w[k].slice(); out.abilities.handled[k]=Math.max(lb.handled[k],rb.handled[k]); });
  return out;
}
let flushing=null, flushAgain=false;
async function flush(){
  clearTimeout(saveTimer); saveTimer=null;
  if(!user) return;
  if(flushing){ flushAgain=true; return flushing; }
  flushing=(async()=>{
    try{
      for(let i=0;i<4;i++){
        const r=await repo.save(state);
        if(r.ok) break;
        const remote=await repo.load();           // conflict: another device saved first
        if(!remote){ remoteRev=null; continue; }
        remoteRev=remote.rev; state=mergeStates(state,remote.data); checkTitles(); repo.cachePut(state); render();
        if(i===3) throw new Error("conflict");
      }
      if(!persistOK){ persistOK=true; render(); }
    }catch(e){ if(persistOK){ persistOK=false; render(); } }
    finally{ flushing=null; if(flushAgain){ flushAgain=false; flush(); } }
  })();
  return flushing;
}
/* لما التاب يرجع يظهر: هات آخر نسخة من السحابة وادمجها (لو مفيش حفظ معلّق). */
async function refreshRemote(){
  if(!user||!state.char||saveTimer||flushing) return;
  try{ const remote=await repo.load(); if(!remote||remote.rev===remoteRev) return;
    remoteRev=remote.rev; state=mergeStates(state,remote.data); checkTitles(); repo.cachePut(state); render(); flush(); }catch(e){}
}
document.addEventListener("visibilitychange",()=>{ if(document.visibilityState==="hidden") flush(); else refreshRemote(); });
window.addEventListener("pagehide",()=>{ flush(); });
function normalize(s){
  const f = freshState();
  const o = Object.assign(f, s||{});
  ["habits","log","shop","inventory","titles","tomb"].forEach(k=>{ if(!Array.isArray(o[k])) o[k]=f[k]; });
  if(typeof o.reflections!=="object"||!o.reflections) o.reflections={};
  if(!o.adventure||typeof o.adventure!=="object") o.adventure={pos:null,items:[],spent:[],visited:[]};
  ["items","spent","visited"].forEach(k=>{ if(!Array.isArray(o.adventure[k])) o.adventure[k]=[]; });
  if(!Array.isArray(o.goals)) o.goals=[];
  if(!Array.isArray(o.duels)) o.duels=[];
  if(!o.looks||typeof o.looks!=="object") o.looks={}; if(!Array.isArray(o.looks.owned)) o.looks.owned=[]; if(!o.looks.worn||typeof o.looks.worn!=="object") o.looks.worn={};
  if(!o.world||typeof o.world!=="object") o.world={}; if(!o.world.cells||typeof o.world.cells!=="object") o.world.cells={}; if(!Array.isArray(o.world.bought)) o.world.bought=[];
  o.intro=!!o.intro;
  if(!o.notif||typeof o.notif!=="object") o.notif={}; o.notif=Object.assign({on:true,read:{}},o.notif); if(!o.notif.read||typeof o.notif.read!=="object") o.notif.read={};
  if(!o.raid||typeof o.raid!=="object") o.raid={}; o.raid=Object.assign({day:"",n:0,wins:{},g:0},o.raid); if(!o.raid.wins||typeof o.raid.wins!=="object") o.raid.wins={};
  if(!o.gear||typeof o.gear!=="object") o.gear={};
  if(!Array.isArray(o.gear.owned)) o.gear.owned=[]; if(!Array.isArray(o.gear.buys)) o.gear.buys=[];
  if(!o.gear.equipped||typeof o.gear.equipped!=="object") o.gear.equipped={};
  if(!Array.isArray(o.shadows)) o.shadows=[];
  if(!o.abilities||typeof o.abilities!=="object") o.abilities={};
  ["passive","active","ultimate"].forEach(k=>{ if(!Array.isArray(o.abilities[k])) o.abilities[k]=[]; });
  if(!o.abilities.handled||typeof o.abilities.handled!=="object") o.abilities.handled={};
  ["passive","active","ultimate"].forEach(k=>{ if(!(o.abilities.handled[k]>=0)) o.abilities.handled[k]=0; });
  /* ترحيل البيانات القديمة: تسميات السجل كانت نصوصًا عربية جاهزة */
  o.log.forEach(e=>{
    if(typeof e.label!=="string") return;
    if(e.type==="buy") e.label=e.label.replace(/^اشتريت: /,"");
    else if(e.type==="use") e.label=e.label.replace(/^استمتعت بـ: /,"");
    else if(e.type==="slip") e.label=e.label.replace(/ \(زلّة\)$/,"");
    else if(e.type==="resist" && / — تعافٍ ✨$/.test(e.label)){ e.label=e.label.replace(/ — تعافٍ ✨$/,""); e.rec=true; }
  });
  o.shop.forEach(it=>{ if(!it.k && LEGACY_SHOP[it.name]){ it.k=LEGACY_SHOP[it.name]; delete it.name; } });
  o.version=2; delete o.saveId; delete o.priorSaveId; delete o.checkpoint; delete o.lastExport;
  return o;
}
const entLabel = e => ({
  recovery: ()=>t("lg_return"),
  khair: ()=>t("lg_khair"),
  wbuy: ()=>t("lg_wbuy")+t("wi_"+e.item),
  title: ()=>t("lg_title")+t("ti_"+e.titleId),
  buy: ()=>t("lg_bought")+e.label,
  use: ()=>t("lg_used")+e.label,
  slip: ()=>e.label+t("lg_slipSfx"),
  resist: ()=>e.label+(e.rec?t("lg_recSfx"):"")
}[e.type]||(()=>e.label))();

/* ====================== المشتقات ====================== */
const xpTotal = () => state.log.reduce((a,e)=>a+(e.xp||0),0);
const coins = () => state.log.reduce((a,e)=>a+(e.coins||0),0);
const attrXp = id => state.log.filter(e=>e.attr===id).reduce((a,e)=>a+(e.xp||0),0);
function levelInfo(xp){
  let lvl=1, need=100, rem=xp;
  while(rem>=need){ rem-=need; lvl++; need=100+(lvl-1)*30; }
  return {lvl, rem, need};
}
const RANK_AT=[1,3,5,10,20,30,40,50,60,70,80,90,100];
const rankTier = l => RANK_AT.filter(x=>l>=x).length||1;
function lifeTitle(l){ return t("lt_"+RANK_AT[rankTier(l)-1]); }
/* The day being logged: today by default, or an earlier day the player picked (late entries). */
const MAX_BACK = 30;   // you can log at most a month back
const minDay = () => addDays(today(), -MAX_BACK);
const viewDay = () => (ui.day && ui.day<today()) ? (ui.day<minDay()?minDay():ui.day) : today();
const todayEntries = (hid,type) => state.log.filter(e=>e.date===viewDay()&&e.habitId===hid&&(!type||e.type===type));
function streakOf(h,asOf){
  const types = h.type==="good"?"done":"resist";
  const set = new Set(state.log.filter(e=>e.habitId===h.id&&e.type===types).map(e=>e.date));
  let d = asOf||today(); if(!set.has(d)) d = addDays(d,-1);
  let n=0, gap=0;
  for(let i=0;i<400;i++){
    if(set.has(d)){ n++; gap=0; } else { gap++; if(gap>=2) break; }
    d = addDays(d,-1);
  }
  return n;
}
function lastEarnDate(){
  let m=null; state.log.forEach(e=>{ if((e.xp||0)>0 && e.type!=="recovery" && (!m||e.date>m)) m=e.date; });
  return m;
}
