"use strict";
/* Saai owner dashboard. Separate page, never linked from the app. All data comes from admin_* functions in Supabase that check
   on the server that the signed-in account is in public.admins; hiding this page is NOT the security. Aggregates + masked emails only. */
const ENVS = {
  prod:{url:"https://xxxxuxjvnfrqhlhpojaa.supabase.co", key:"sb_publishable_qFtRZi59W5-Bm6C_kI7_Sw_-ofOH_Lf"},
  dev:{url:"https://qkfxbgyjujpzadohljhq.supabase.co", key:"sb_publishable_ZVPOVioTgTGxpqBVJfd-aA_lVktFmKa"}
};
const ENV = (()=>{ try{ const q=new URLSearchParams(location.search).get("env"); if(q==="dev"||q==="prod") sessionStorage.setItem("saai_env",q); return sessionStorage.getItem("saai_env")==="dev"?"dev":"prod"; }catch(e){ return "prod"; } })();
const $ = id => document.getElementById(id), app = $("app");
const esc = s => String(s==null?"":s).replace(/[&<>"']/g, c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const pct = (a,b) => b>0 ? Math.round(100*a/b) : null;
const fmtPct = v => v===null ? "—" : v+"%";
let sb = null, tab = "stats", data = null, users = null, days = 14;
try{ sb = supabase.createClient(ENVS[ENV].url, ENVS[ENV].key); }catch(e){}

/* provisional pilot targets (owner can change after the pilot): [label, value %, target %, sample size] */
const NOTE_SMALL = 20;

function loginView(msg){
  app.innerHTML = `<div class="login card"><h1>لوحة سعي</h1><p class="muted">دخول المالك فقط.</p>
    <form id="lf"><input name="email" type="email" autocomplete="username" placeholder="الإيميل" required>
    <input name="password" type="password" autocomplete="current-password" placeholder="كلمة السر" required>
    <button class="btn gold" type="submit">دخول</button><button class="btn" type="button" id="gg">دخول بحساب Google</button></form>
    <p class="msg" id="lm" role="alert">${esc(msg||"")}</p></div>`;
  $("lf").onsubmit = async e => { e.preventDefault(); const f = new FormData(e.target); $("lm").textContent="";
    const {error} = await sb.auth.signInWithPassword({email:String(f.get("email")).trim(), password:String(f.get("password"))});
    if(error) $("lm").textContent="الإيميل أو كلمة السر غير صحيحة."; else boot(); };
  $("gg").onclick = async () => { const {error} = await sb.auth.signInWithOAuth({provider:"google",options:{redirectTo:location.origin+location.pathname+(ENV==="dev"?"?env=dev":"")}}); if(error) $("lm").textContent="تعذّر الدخول بـ Google."; };
}

async function load(){
  const [o,u] = await Promise.all([sb.rpc("admin_overview",{p_days:days}), sb.rpc("admin_users")]);
  if(o.error||u.error) throw new Error((o.error||u.error).message);
  data = o.data; users = u.data || [];
}

function light(label, val, target, n, hint){
  const cls = val===null ? "" : val>=target ? "g" : val>=target*0.6 ? "y" : "r";
  return `<div class="light"><i class="dot ${cls}"></i><div>${esc(label)}<div class="note">${esc(hint)}</div></div><b class="num">${fmtPct(val)} <small>/ ${target}%</small></b></div>`;
}
function chart(daily){
  const m = Math.max(1, ...daily.map(d=>Math.max(d.new,d.acted,d.opened)));
  const h = v => Math.max(v?3:0, Math.round(100*v/m));
  return `<div class="chart" role="img" aria-label="رسم يومي">${daily.map(d=>`<div class="col" title="${esc(d.day)}: جدد ${d.new}، فعّلوا ${d.acted}، فتحوا ${d.opened}"><i class="n" style="height:${h(d.new)}%"></i><i class="a" style="height:${h(d.acted)}%"></i><i class="o" style="height:${h(d.opened)}%"></i></div>`).join("")}</div>
    <div class="xl"><span>${esc(daily[0].day)}</span><span>${esc(daily[daily.length-1].day)}</span></div>
    <div class="legend"><span><i style="background:#7f94b8"></i>جدد</span><span><i style="background:var(--gold)"></i>سجّلوا فعل</span><span><i style="background:var(--sage)"></i>فتحوا التطبيق</span></div>`;
}
function statsView(){
  const T = data.totals, F = data.features, R = Object.fromEntries(data.retention.map(r=>[r.n,r]));
  const fun = [["سجّلوا حساب",T.users],["عملوا شخصية",T.with_char],["سجّلوا أول فعل",T.acted_ever],["رجعوا وسجّلوا يوم تاني",T.returned],["عندهم صديق",F.with_friend]];
  const base = Math.max(1,T.users);
  const small = T.users < NOTE_SMALL;
  const r1 = R[1], r7 = R[7];
  return `<div class="kpis">
    <div class="kpi"><b>${T.users}</b><span>لاعبين</span></div>
    <div class="kpi"><b>${T.acted_today}</b><span>سجّلوا فعل النهارده</span></div>
    <div class="kpi"><b>${T.acted_7d}</b><span>نشطين آخر 7 أيام</span></div>
    <div class="kpi"><b>${T.opened_7d}</b><span>فتحوا التطبيق آخر 7 أيام</span></div></div>
  <div class="card"><h3>صحة التجربة</h3>
    ${light("بدأوا فعلاً (سجّلوا أول فعل)", pct(T.acted_ever,T.users), 70, T.users, "من كل اللي سجّلوا حساب")}
    ${light("رجعوا تاني يوم", r1?pct(r1.kept,r1.eligible):null, 40, r1?r1.eligible:0, `${r1?r1.kept:0} من ${r1?r1.eligible:0}`)}
    ${light("رجعوا بعد 7 أيام", r7?pct(r7.kept,r7.eligible):null, 20, r7?r7.eligible:0, `${r7?r7.kept:0} من ${r7?r7.eligible:0}`)}
    ${light("عندهم صديق", pct(F.with_friend,T.users), 30, T.users, "الدايرة المقفولة بتشتغل؟")}
    <p class="note">${small?"العدد أقل من "+NOTE_SMALL+" لاعب: الأرقام دي حكايات مش إحصاء. ":""}الأهداف مبدئية ونعدّلها بعد التجربة مع أول 5.</p></div>
  <div class="card funnel"><h3>من التسجيل للصديق</h3>${fun.map(([l,v])=>`<div class="fr"><span>${esc(l)}</span><div class="bar"><i style="width:${Math.round(100*v/base)}%"></i></div><span class="num">${v} · ${fmtPct(pct(v,T.users))}</span></div>`).join("")}</div>
  <div class="card"><div class="row"><h3>آخر ${days} يوم</h3><span><button class="btn ${days===14?"gold":""}" data-d="14">14</button> <button class="btn ${days===30?"gold":""}" data-d="30">30</button></span></div>${chart(data.daily)}</div>
  <div class="card"><h3>الميزات</h3><div class="kpis">
    <div class="kpi"><b>${F.duels}</b><span>مباريات الحلبة</span></div>
    <div class="kpi"><b>${F.referrals}</b><span>دعوات اتقبلت</span></div>
    <div class="kpi"><b>${F.notif_off}</b><span>قفلوا التنبيهات</span></div></div>
    <div class="tw"><table><tr><th>حدث (آخر ${days} يوم)</th><th>العدد</th></tr>${Object.keys(data.events).sort().map(k=>`<tr><td>${esc(k)}</td><td class="n">${esc(data.events[k])}</td></tr>`).join("")||`<tr><td colspan="2" class="muted">لسه مفيش أحداث.</td></tr>`}</table></div></div>`;
}
function usersView(){
  return `<div class="card"><h3>اللاعبين (${users.length})</h3><div class="tw"><table>
    <tr><th>الاسم</th><th>الإيميل</th><th>المستوى</th><th>أفعال</th><th>أيام نشاط</th><th>آخر فعل</th><th>انضم</th><th>أصدقاء</th><th>تنبيهات</th></tr>
    ${users.map(u=>`<tr><td>${esc(u.name||"—")}</td><td>${esc(u.email_masked)}</td><td class="n">${esc(u.lvl)}</td><td class="n">${esc(u.actions)}</td><td class="n">${esc(u.acted_days)}</td><td>${esc(u.last_acted||"—")}</td><td>${esc(u.created)}</td><td class="n">${esc(u.friends)}</td><td>${u.notif_on?"شغّالة":"مقفولة"}</td></tr>`).join("")}</table></div>
    <p class="note">مفيش أسماء عادات ولا أهداف ولا نصوص. الإيميل مخفي جزئياً.</p></div>`;
}
function view(){
  app.innerHTML = `<div class="row"><h1>لوحة سعي${ENV==="dev"?" (تجريبي)":""}</h1><button class="btn" id="out">خروج</button></div>
    <div class="tabs" role="tablist"><button class="btn ${tab==="stats"?"on":""}" data-t="stats" role="tab">الأرقام</button><button class="btn ${tab==="users"?"on":""}" data-t="users" role="tab">اللاعبين</button><button class="btn" id="rf">تحديث</button></div>
    ${tab==="stats"?statsView():usersView()}`;
  app.querySelectorAll("[data-t]").forEach(b=>b.onclick=()=>{ tab=b.dataset.t; view(); });
  app.querySelectorAll("[data-d]").forEach(b=>b.onclick=async()=>{ days=+b.dataset.d; await load(); view(); });
  $("rf").onclick = async()=>{ await load(); view(); };
  $("out").onclick = async()=>{ await sb.auth.signOut(); boot(); };
}
async function boot(){
  if(!sb){ app.innerHTML = `<p class="muted">تعذّر تحميل مكتبة الاتصال.</p>`; return; }
  const {data:s} = await sb.auth.getSession();
  if(!s||!s.session) return loginView();
  const a = await sb.rpc("is_admin");
  if(a.error||a.data!==true){ app.innerHTML = `<div class="login card"><h1>لوحة سعي</h1><p class="msg" role="alert">الحساب ده مش مسموح له بلوحة المتابعة.</p><button class="btn" id="sw">دخول بحساب تاني</button></div>`; $("sw").onclick=async()=>{ await sb.auth.signOut(); boot(); }; return; }
  try{ await load(); view(); }catch(e){ app.innerHTML = `<div class="card"><p class="msg">تعذّر تحميل الأرقام.</p><button class="btn" id="rt">حاول تاني</button></div>`; $("rt").onclick=boot; }
}
boot();
