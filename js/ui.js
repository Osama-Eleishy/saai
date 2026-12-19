"use strict";
/* Modals, account, language (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== النوافذ ====================== */
function openModal(html){ $("modalRoot").innerHTML=`<div class="overlay"><div class="modal">${html}</div></div>`; }
function closeModal(){ $("modalRoot").innerHTML=""; }
function confirmBox(msg,onYes){
  openModal(`<h2>${t("m_confirm")}</h2><p>${esc(msg)}</p><div class="acts"><button class="btn gold" id="cy">${t("m_yes")}</button><button class="btn" data-a="close">${t("m_cancel")}</button></div>`);
  $("cy").onclick=()=>{ closeModal(); onYes(); };
}
function guessAttr(s){ for(const [a,re] of KEYWORDS) if(re.test(s)) return a; return "work"; }
/* three short intro screens, shown once after the first sign-up (skippable); then the character form */
const INTRO_ART = [
  ()=>`<svg viewBox="0 0 240 140" aria-hidden="true"><path d="M20 126h50v-22h46v-24h46v-24h46v-24h-6v20h-46v24h-46v24H80v22H20z" fill="#2a2010" stroke="#6d5a2e" stroke-width="2"/><circle cx="196" cy="22" r="11" fill="#e8b04a" opacity=".85"/><circle cx="196" cy="22" r="20" fill="#e8b04a" opacity=".14"/><g fill="#e8b04a"><circle cx="45" cy="112" r="3.500" opacity=".5"/><circle cx="93" cy="90" r="3.500" opacity=".6"/><circle cx="139" cy="66" r="3.500" opacity=".75"/><circle cx="185" cy="42" r="3.500" opacity=".9"/></g></svg>`,
  ()=>`<svg viewBox="0 0 240 140" aria-hidden="true"><circle cx="120" cy="70" r="56" fill="#e8b04a" opacity=".10"/><rect x="78" y="62" width="84" height="58" rx="6" fill="#2a2010" stroke="#8a7440" stroke-width="2.500"/><rect x="70" y="46" width="100" height="22" rx="5" fill="#1d1a14" stroke="#8a7440" stroke-width="2.500"/><path d="M120 46v74" stroke="#e8b04a" stroke-width="7"/><path d="M120 46c-22-26-44-6-24 0zM120 46c22-26 44-6 24 0z" fill="none" stroke="#e8b04a" stroke-width="3"/><circle cx="46" cy="106" r="12" fill="none" stroke="#e8b04a" stroke-width="3"/><circle cx="46" cy="106" r="6" fill="none" stroke="#e8b04a" stroke-width="2.500"/><circle cx="194" cy="106" r="12" fill="none" stroke="#e8b04a" stroke-width="3"/><circle cx="194" cy="106" r="6" fill="none" stroke="#e8b04a" stroke-width="2.500"/></svg>`,
  ()=>`<svg viewBox="0 0 240 140" aria-hidden="true"><g fill="#2a2010" stroke="#6d5a2e" stroke-width="2"><path d="M18 40l34-10 30 8-4 34-36 8z"/><path d="M92 36l40-8 26 16-8 32-44 4z"/><path d="M164 50l38-14 20 24-16 30-44-6z"/></g><path d="M50 62Q90 100 126 66T196 72" fill="none" stroke="#e8b04a" stroke-width="3" stroke-dasharray="3 7" stroke-linecap="round"/><g><circle cx="50" cy="96" r="7" fill="#d9b48a"/><path d="M42 124l3-20h10l3 20z" fill="#456b8c"/><circle cx="120" cy="104" r="7" fill="#d9b48a"/><path d="M112 132l3-20h10l3 20z" fill="#8a5a6b"/><circle cx="190" cy="98" r="7" fill="#d9b48a"/><path d="M182 126l3-20h10l3 20z" fill="#5c7a56"/></g></svg>`
];
function openIntro(i){
  const n=INTRO_ART.length, last=i>=n-1, T=[[t("in_t1"),t("in_b1")],[t("in_t2"),t("in_b2")],[t("in_t3"),t("in_b3")]][i];
  openModal(`<div class="intro"><div class="iart">${INTRO_ART[i]()}</div><h2>${T[0]}</h2><p class="muted">${T[1]}</p>
    <div class="idots" role="img" aria-label="${t("in_dot",{n:i+1,m:n})}">${INTRO_ART.map((_,k)=>`<i class="${k===i?"on":""}"></i>`).join("")}</div>
    <div class="acts">${last?"":`<button class="btn" data-a="introSkip">${t("in_skip")}</button>`}<button class="btn gold" data-a="${last?"introSkip":"introNext"}" data-n="${i+1}">${last?t("in_go"):t("in_next")}</button></div></div>`);
}
function introDone(seen){ state.intro=true; save(); track(seen?"intro_done":"intro_skip"); closeModal(); openOnboarding(); }
function openOnboarding(){
  if(!state.intro){ openIntro(0); return; }
  openModal(`${heroScene()}<h2>${t("ob_title")}</h2><p class="muted">${t("ob_sub")}</p>
  <form id="obf">
    <label>${t("ob_name")}</label><input name="name" required maxlength="30">
    <label>${t("ob_quest")}</label><input name="quest" maxlength="120">
    <label>${t("ob_good")}</label><textarea name="good" placeholder="${t("ob_goodPh")}"></textarea>
    <label>${t("ob_bad")}</label><textarea name="bad"></textarea>
    <label>${t("ob_age")}</label><input name="age" type="number" min="5" max="120">
    <label>${t("ob_gender")}</label><select name="gender"><option value="m">${t("c_m")}</option><option value="f">${t("c_f")}</option></select>
    <div class="acts"><button class="btn gold" type="submit">${t("ob_start")}</button></div>
  </form>`);
  $("obf").onsubmit=ev=>{
    ev.preventDefault(); const f=new FormData(ev.target);
    state.char={name:String(f.get("name")).trim(),quest:String(f.get("quest")).trim(),age:String(f.get("age")||""),gender:f.get("gender"),skin:0,robe:0,cover:false};
    const split=s=>String(s).split(/[\n,،]+/).map(x=>x.trim()).filter(Boolean).slice(0,12);
    split(f.get("good")).forEach(n=>state.habits.push({id:uid(),name:n,type:"good",attr:guessAttr(n),diff:"routine",target:1}));
    split(f.get("bad")).forEach(n=>state.habits.push({id:uid(),name:n,type:"bad",attr:guessAttr(n),diff:"routine",target:1}));
    if(state.char.quest) state.goals.push({id:uid(),title:state.char.quest,attr:guessAttr(state.char.quest),due:"",milestones:[],habitIds:[],done:null,ts:Date.now()});
    closeModal(); save(); render(); track("char_created");
  };
}
function optRadio(name,val,checked,inner,cls){ return `<label class="opt ${cls||""}"><input type="radio" name="${name}" value="${val}" ${checked?"checked":""}><span class="o">${inner}</span></label>`; }
function habitForm(id,type){
  const h=state.habits.find(x=>x.id===id)||{type:type==="bad"?"bad":"good",attr:"work",diff:"routine",target:1,name:""};
  const locked=!!id||!!type, bad0=h.type==="bad";
  openModal(`<h2>${id?t("hf_edit"):locked?(bad0?t("hf_newBad"):t("hf_newGood")):t("hf_new")}</h2><form id="hf">
    <label for="hf_name">${t("hf_name")}</label><input id="hf_name" name="name" required maxlength="60" value="${esc(h.name)}" placeholder="${t("hf_namePh")}" autocomplete="off">
    <div class="fsec">${locked?`<input type="hidden" name="type" value="${bad0?"bad":"good"}">`:`<span class="fl">${t("hf_type")}</span><div class="seg" role="radiogroup">${optRadio("type","good",h.type!=="bad",t("hf_typeGood"))}${optRadio("type","bad",h.type==="bad",t("hf_typeBad"))}</div>`}
      <p class="fhint" id="hf_tip">${(h.type==="bad"?t("hf_tipBad"):t("hf_tipGood"))}</p></div>
    <div class="fsec"><span class="fl">${t("hf_attr")}</span><div class="achips" role="radiogroup">${ATTRS.map(a=>optRadio("attr",a.id,h.attr===a.id,`${a.icon}<span>${attrName(a.id)}</span>`,"cc a-"+a.id)).join("")}</div></div>
    <div class="fsec"><span class="fl">${t("hf_diff")}</span><div class="dcards" role="radiogroup">${Object.entries(DIFF).map(([k,d])=>optRadio("diff",k,h.diff===k,`${diffBars(k)}<b>${t("d_"+k)}</b><small>${d.xp} ${t("xp")} · ${d.coins} ${t("coinWord")}</small>`,"cc d-"+k)).join("")}</div></div>
    <div class="fsec ctr" id="hf_times" ${h.type==="bad"?"hidden":""}><label for="hf_target" style="margin-top:0">${t("hf_times")}</label>
      <div class="stepper"><button type="button" data-step="-1" aria-label="−">−</button><input id="hf_target" name="target" type="number" min="1" max="10" inputmode="numeric" value="${h.target||1}"><button type="button" data-step="1" aria-label="+">+</button></div></div>
    <div class="factions"><button class="btn gold" type="submit">${t("hf_save")}</button><button class="btn" type="button" data-a="close">${t("m_cancel")}</button>
    ${id?`<button class="btn soft sm fdel" type="button" data-a="archiveHabit" data-id="${id}">${t("hf_hide")}</button>`:""}</div></form>`);
  const F=$("hf");
  F.querySelectorAll("[data-step]").forEach(b=>b.onclick=()=>{ const i=$("hf_target"); i.value=Math.min(10,Math.max(1,(+i.value||1)+(+b.dataset.step))); });
  F.querySelectorAll("input[type=radio][name=type]").forEach(r=>r.onchange=()=>{ const bad=F.elements.type.value==="bad"; $("hf_times").hidden=bad; $("hf_tip").textContent=(bad?t("hf_tipBad"):t("hf_tipGood")); });
  if(!id) $("hf_name").focus();
  $("hf").onsubmit=ev=>{
    ev.preventDefault(); const f=new FormData(ev.target);
    const o={name:String(f.get("name")).trim(),type:f.get("type"),attr:f.get("attr"),diff:f.get("diff"),target:Math.max(1,Math.min(10,+f.get("target")||1))};
    if(id) Object.assign(state.habits.find(x=>x.id===id),o); else { state.habits.push(Object.assign({id:uid()},o)); track("habit_added"); }
    closeModal(); save(); render();
  };
}
function shopForm(id){
  const it=state.shop.find(x=>x.id===id)||{name:"",price:50,icon:"🎁"};
  const EM=["🎁","☕","🍰","🍿","🎮","📚","🎬","🛍️","🍔","🧘","🎧","✈️","🍕","🍦","🍫","🥤","🍜","🍣","🎂","🥗","🍩","🥐","🍉","🧁","👕","👟","⌚","📱","💻","🎸","🎨","🎲","♟️","⚽","🏊","🚴","🏖️","🏕️","🎡","🎟️","🎤","💆","✂️","🛁","😴","🌹","🧸","🚗","🏨","🛋️","🪴","🖼️"];
  openModal(`<h2>${id?t("sf_edit"):t("sf_new")}</h2><form id="sf">
    <label for="sf_name">${t("hf_name")}</label><input id="sf_name" name="name" required maxlength="60" value="${esc(id?shopName(it):"")}" placeholder="${t("sf_namePh")}" autocomplete="off">
    <div class="fsec"><label for="sf_price" style="margin-top:0">${t("sf_price")}</label>
      <div class="stepper"><button type="button" data-p="-10" aria-label="−10">−</button><input id="sf_price" name="price" type="number" min="1" max="100000" inputmode="numeric" value="${it.price}"><button type="button" data-p="10" aria-label="+10">+</button></div>
      <p class="fhint">${t("sf_priceTip")}</p></div>
    <div class="fsec"><label for="sf_icon" style="margin-top:0">${t("sf_icon")}</label><input id="sf_icon" name="icon" maxlength="4" value="${esc(it.icon)}" style="width:90px;text-align:center;font-size:1.3rem">
      <div class="emojis">${EM.map(e=>`<button type="button" data-e="${e}" aria-label="${e}">${e}</button>`).join("")}</div></div>
    <div class="factions"><button class="btn gold" type="submit">${t("hf_save")}</button><button class="btn" type="button" data-a="close">${t("m_cancel")}</button>
    ${id?`<button class="btn soft sm fdel" type="button" data-a="delShop" data-id="${id}">${t("sf_del")}</button>`:""}</div></form>`);
  const F=$("sf"), prev=()=>{};
  F.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{ const i=$("sf_price"); i.value=Math.min(100000,Math.max(1,(+i.value||0)+(+b.dataset.p))); prev(); });
  F.querySelectorAll("[data-e]").forEach(b=>b.onclick=()=>{ F.elements.icon.value=b.dataset.e; prev(); });
  F.addEventListener("input",prev);
  if(!id) $("sf_name").focus();
  $("sf").onsubmit=ev=>{
    ev.preventDefault(); const f=new FormData(ev.target);
    const name=String(f.get("name")).trim();
    const o={price:Math.max(1,+f.get("price")||1),icon:String(f.get("icon")||"🎁")};
    if(id){
      const cur=state.shop.find(x=>x.id===id);
      if(!cur.k || name!==shopName(cur)){ delete cur.k; cur.name=name; }
      Object.assign(cur,o);
    } else state.shop.push(Object.assign({id:uid(),name},o));
    closeModal(); save(); render();
  };
}
const FAITHS=["islam","other"];   // Muslim / non-Muslim only (owner decision 2026-12-19)
function setFaith(v){
  const before=advTrackId(); state.char.faith=FAITHS.includes(v)?v:"other";
  if(advTrackId()!==before){ advReset(); }
}
/* asked once, the first time the world map opens; Islam is the default, and it can be changed any time in the profile */
function faithModal(){
  const cur=ui.faithPick||"islam"; ui.faithPick=cur;
  openModal(`<h2>${t("fa_title")}</h2><p class="muted">${t("fa_body")}</p>
    <div class="faith">${FAITHS.map(f=>`<button class="btn ${f===cur?"gold":""}" data-a="faithPick" data-v="${f}" aria-pressed="${f===cur}">${t("fa_"+f)}</button>`).join("")}</div>
    <p class="muted">${cur==="islam"?t("fa_noteIslam"):t("fa_noteOther")}</p>
    <div class="acts"><button class="btn gold" data-a="faithGo">${t("fa_go")}</button></div>`);
}
function profileForm(){
  const c=state.char;
  openModal(`<h2>${t("pf_title")}</h2><form id="pf"><label for="pf_name">${t("hf_name")}</label><input id="pf_name" name="name" required maxlength="30" value="${esc(c.name)}" autocomplete="off">
    <label>${t("ob_age")}</label><input name="age" type="number" value="${esc(c.age)}">
    <label for="pf_faith">${t("fa_label")}</label><select id="pf_faith" name="faith">${FAITHS.map(f=>`<option value="${f}" ${(c.faith||"islam")===f?"selected":""}>${t("fa_"+f)}</option>`).join("")}</select><small class="muted">${t("fa_priv")}</small>
    <div class="acts"><button class="btn gold" type="submit">${t("hf_save")}</button><button class="btn" type="button" data-a="close">${t("m_cancel")}</button></div></form>`);
  $("pf").onsubmit=ev=>{ ev.preventDefault(); const f=new FormData(ev.target);
    Object.assign(state.char,{name:String(f.get("name")).trim(),age:String(f.get("age")||"")}); if(state.char.faith||f.get("faith")!=="islam") setFaith(String(f.get("faith"))); closeModal(); save(); render(); };
}

/* ====================== الحساب ====================== */
let authMode = "signin";
const CONSENT_V="2026-12-16";
const LOGO_SVG=`<svg viewBox="0 0 64 80" fill="none" aria-hidden="true"><defs><linearGradient id="lg1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6d38a"/><stop offset="1" stop-color="#dba84a"/></linearGradient><radialGradient id="lg2" cx=".5" cy=".6" r=".6"><stop offset="0" stop-color="#fff1c9"/><stop offset="1" stop-color="#f6d38a"/></radialGradient></defs><g stroke="url(#lg1)" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><circle cx="32" cy="9" r="4.5"/><path d="M22 18H42L48 28H16Z" fill="#dba84a" fill-opacity=".18"/><rect x="16" y="28" width="32" height="34" rx="9"/><path d="M25 29V61M39 29V61" stroke-width="1.5" opacity=".35"/><rect x="20" y="62" width="24" height="6" rx="3" fill="#dba84a" fill-opacity=".25"/></g><path d="M32 36C27.5 42 26.5 47.5 32 54C37.5 47.5 36.5 42 32 36Z" fill="url(#lg2)"/></svg>`;
function legalLinks(){ const q="?lang="+lang; return {terms:`<a href="terms.html${q}" target="_blank" rel="noopener">${t("au_terms")}</a>`, privacy:`<a href="privacy.html${q}" target="_blank" rel="noopener">${t("au_privacy")}</a>`}; }
function langSwitchHTML(){ return `<div class="acts" style="justify-content:center"><button class="btn sm" data-a="setLang" data-v="${lang==="ar"?"en":"ar"}">${lang==="ar"?"English":"العربية"}</button></div>`; }
function showAuth(msg,isErr){
  document.documentElement.dir = lang==="ar"?"rtl":"ltr"; $("app").innerHTML="";
  const up = authMode==="signup", fg = authMode==="forgot";
  openModal(`<div class="authlogo">${LOGO_SVG}${lang==="ar"?`<b>سعي</b>`:`<b class="en">Saa<i>ı</i></b>`}</div><p class="muted" style="text-align:center;margin-top:${lang==="ar"?"14px":"0"}">${t("au_tag")}</p>
    ${fg?`<h3 style="text-align:center;margin:10px 0 0">${ico("key")} ${t("au_forgot")}</h3>`:`<div class="seg" style="margin:12px 0 4px"><button data-a="authTab" data-v="signin" class="${up?"":"on"}">${t("au_signin")}</button><button data-a="authTab" data-v="signup" class="${up?"on":""}">${t("au_signup")}</button></div>`}
    <form id="authf" novalidate>
      <label>${t("au_email")}</label><input name="email" type="email" autocomplete="email" dir="ltr" required>
      ${fg?"":`<label>${t("au_pass")}${up?` <span class="muted">· ${t("au_passHint")}</span>`:""}</label><input name="password" type="password" autocomplete="${up?"new-password":"current-password"}" dir="ltr" required minlength="6">`}
      ${up?`<label class="agree"><input type="checkbox" name="agree" id="agree"><span>${t("au_agree",legalLinks())}</span></label>`:""}
      <p id="authmsg" class="${isErr?"minus":"muted"}" style="margin-top:10px;min-height:1.4em">${msg?esc(msg):""}</p>
      <div class="acts"><button class="btn gold" type="submit" style="flex:1">${fg?t("au_sendLink"):up?t("au_signup"):t("au_signin")}</button></div>
    </form>
    ${fg?`<div class="acts" style="margin-top:8px"><button class="btn" type="button" data-a="authTab" data-v="signin" style="flex:1">${t("au_back")}</button></div>`
      :`${authMode==="signin"?`<p style="text-align:center;margin:10px 0 0"><a href="#" data-a="forgot" class="muted">${t("au_forgot")}</a></p>`:""}
    <p class="muted" style="text-align:center;margin:10px 0 6px">${t("au_or")}</p>
    <div class="acts"><button class="btn" type="button" data-a="google" style="flex:1">G&nbsp; ${t("au_google")}</button></div>`}
    <div style="margin-top:12px">${langSwitchHTML()}</div>`);
  $("authf").onsubmit=submitAuth;
}
function showNewPass(msg,isErr){
  document.documentElement.dir = lang==="ar"?"rtl":"ltr"; $("app").innerHTML="";
  openModal(`<h2 style="text-align:center">${ico("lantern")} ${t("au_newPass")}</h2>
    <form id="newpf" novalidate><label>${t("au_pass")} <span class="muted">· ${t("au_passHint")}</span></label>
      <input name="password" type="password" autocomplete="new-password" dir="ltr" required minlength="6">
      <p id="authmsg" class="${isErr?"minus":"muted"}" style="margin-top:10px;min-height:1.4em">${msg?esc(msg):""}</p>
      <div class="acts"><button class="btn gold" type="submit" style="flex:1">${t("au_newPassSave")}</button></div></form>`);
  $("newpf").onsubmit=async ev=>{
    ev.preventDefault(); const pw=String(new FormData(ev.target).get("password")), m=$("authmsg"), btn=ev.target.querySelector("button[type=submit]");
    if(pw.length<6){ m.className="minus"; m.textContent=t("au_err_weak"); return; }
    btn.disabled=true;
    try{
      const {error}=await sb.auth.updateUser({password:pw}); if(error) throw error;
      recovering=false; clearReset(); const {data}=await sb.auth.getSession(); closeModal();
      if(data&&data.session){ await enterApp(data.session); setTimeout(()=>toast(t("au_passChanged")),400); } else showAuth();
    }catch(e){ btn.disabled=false; m.className="minus"; m.textContent=authError(e); }
  };
}
function authError(e){
  const c=(e&&(e.code||"")).toString(), m=((e&&e.message)||"").toLowerCase();
  if(c==="invalid_credentials"||m.includes("invalid login")) return t("au_err_invalid");
  if(c==="user_already_exists"||m.includes("already registered")) return t("au_err_exists");
  if(c==="weak_password"||m.includes("password should be")) return t("au_err_weak");
  if(c==="email_address_invalid"||c==="validation_failed"||m.includes("valid email")||m.includes("invalid email")) return t("au_err_email");
  if(m.includes("fetch")||m.includes("network")||(e&&e.name==="AuthRetryableFetchError")) return t("au_err_net");
  return t("au_err_generic");
}
async function submitAuth(ev){
  ev.preventDefault();
  const f=new FormData(ev.target), email=String(f.get("email")).trim(), password=String(f.get("password")||"");
  const msg=$("authmsg"), btn=ev.target.querySelector("button[type=submit]");
  if(!/^\S+@\S+\.\S+$/.test(email)){ msg.className="minus"; msg.textContent=t("au_err_email"); return; }
  if(authMode==="forgot"){
    btn.disabled=true; msg.className="muted"; msg.textContent=t("au_loading");
    try{ try{ localStorage.setItem(RESET_KEY,String(Date.now())); }catch(e){}
      const {error}=await sb.auth.resetPasswordForEmail(email,{redirectTo:location.origin+location.pathname+(ENV==="dev"?"?env=dev":"")});
      if(error && !/not found/i.test(error.message||"")) throw error;
      btn.disabled=false; msg.className="muted"; msg.textContent=t("au_resetSent"); }
    catch(e){ btn.disabled=false; msg.className="minus"; msg.textContent=authError(e); }
    return;
  }
  if(password.length<6){ msg.className="minus"; msg.textContent=t("au_err_weak"); return; }
  if(authMode==="signup" && !($("agree")&&$("agree").checked)){ msg.className="minus"; msg.textContent=t("au_agreeNeed"); return; }
  btn.disabled=true; msg.className="muted"; msg.textContent=t("au_loading");
  try{
    let res;
    if(authMode==="signup"){
      res=await sb.auth.signUp({email,password,options:{data:{consent_v:CONSENT_V,consent_at:new Date().toISOString()}}});
      if(!res.error && res.data && res.data.user && res.data.user.identities && res.data.user.identities.length===0) res={error:{code:"user_already_exists"}};
      if(!res.error && !(res.data&&res.data.session)){ btn.disabled=false; showAuth(t("au_confirm"),false); return; }
    } else res=await sb.auth.signInWithPassword({email,password});
    if(res.error){ btn.disabled=false; msg.className="minus"; msg.textContent=authError(res.error); return; }
    clearReset(); closeModal(); await enterApp(res.data.session);
  }catch(e){ btn.disabled=false; msg.className="minus"; msg.textContent=authError(e); }
}
async function enterApp(session){
  user=session.user; persistOK=true;
  $("app").innerHTML=`<p class="muted" style="text-align:center;margin-top:30vh">${t("au_loading")}</p>`;
  let remote=null, offline=false;
  try{ const r=await repo.load(); remoteRev=r?r.rev:null; remote=r?r.data:null; }
  catch(e){ offline=true; remote=repo.cacheGet(); remoteRev=null; }
  let migrated=false;
  if(remote){ state=normalize(remote); }
  else if(!offline){
    let legacy=null; try{ const r=localStorage.getItem(KEY); legacy=r?JSON.parse(r):null; }catch(e){}
    if(legacy && legacy.char){
      state=normalize(legacy); migrated=true;
      try{ await repo.save(state); localStorage.setItem(KEY+"_migrated",localStorage.getItem(KEY)); localStorage.removeItem(KEY); }catch(e){ persistOK=false; }
    } else state=freshState();
  } else state=freshState();
  repo.cachePut(state);
  ui.tab="home"; checkTitles(); render();
  if(migrated) setTimeout(()=>toast(t("au_migrated")),400);
  if(offline){ persistOK=false; render(); setTimeout(()=>toast(t("au_offline")),400); }
}
async function signOut(){
  try{ await flush(); await sb.auth.signOut(); }catch(e){}
  user=null; state=freshState(); soc={code:null,share:true,count:0,invitedBy:null,claimed:false,friends:[],loaded:false,loading:false,err:false}; lastCardJson=null; authMode="signin"; showAuth();
}
async function start(){
  if(!sb){
    document.documentElement.dir=lang==="ar"?"rtl":"ltr";
    openModal(`<h2>${ico("lantern")}</h2><p>${t("au_noLib")}</p><div class="acts"><button class="btn gold" data-a="reload">${t("au_retry")}</button></div>`); return;
  }
  try{
    const {data}=await sb.auth.getSession();
    if(data&&data.session){ if(recovering){ showNewPass(); return; } await enterApp(data.session); return; }
  }catch(e){}
  showAuth();
}
if(sb) sb.auth.onAuthStateChange(ev=>{ if(ev==="PASSWORD_RECOVERY"||(ev==="SIGNED_IN"&&recovering&&!user)){ recovering=true; if(started) showNewPass(); } if(ev==="SIGNED_OUT" && user){ user=null; state=freshState(); showAuth(); } });

/* ====================== اللغة ====================== */
let started=false;
function setLang(l){
  lang = (l==="en")?"en":"ar";
  repo.setLang(lang);
  document.documentElement.lang = lang;
  document.documentElement.dir = lang==="ar" ? "rtl" : "ltr";
  document.title = t("appTitle");
  closeModal();
  if(!started){ started=true; start(); }
  else if(!user) showAuth();
  else render();
}
