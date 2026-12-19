"use strict";
/* Constants, icons (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== ثوابت ====================== */
const KEY = "saai_v1", LANG_KEY = "saai_lang";
/* بيئتين: الإنتاج (افتراضي) والتجريب. افتح الموقع بـ ?env=dev للتجريب على مشروع saai-dev، و ?env=prod للرجوع. المفاتيح عامة بالتصميم؛ الأمان من RLS. */
const ENVS = {
  prod:{url:"https://xxxxuxjvnfrqhlhpojaa.supabase.co", key:"sb_publishable_qFtRZi59W5-Bm6C_kI7_Sw_-ofOH_Lf"},
  dev:{url:"https://qkfxbgyjujpzadohljhq.supabase.co", key:"sb_publishable_ZVPOVioTgTGxpqBVJfd-aA_lVktFmKa"}
};
const ENV = (()=>{ try{ const q=new URLSearchParams(location.search).get("env"); if(q==="dev"||q==="prod") sessionStorage.setItem("saai_env",q); return sessionStorage.getItem("saai_env")==="dev"?"dev":"prod"; }catch(e){ return "prod"; } })();
const SUPA_URL = ENVS[ENV].url, SUPA_KEY = ENVS[ENV].key;
if(ENV==="dev") document.addEventListener("DOMContentLoaded",()=>{ document.title="[DEV] "+document.title; const d=document.createElement("div"); d.textContent="DEV"; d.style.cssText="position:fixed;bottom:6px;left:6px;z-index:99;background:#b45309;color:#fff;font:700 11px sans-serif;padding:2px 7px;border-radius:8px;opacity:.85;pointer-events:none"; document.body.appendChild(d); });
/* ====================== أيقونات (SVG مضمّنة، نفس الخط والسُمك) ====================== */
const ICON_PATHS = {
  chart:'<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  key:'<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M16 7l3 3"/>',
  globe:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',
  home:'<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
  tree:'<path d="M12 21v-7"/><circle cx="12" cy="9" r="6"/>',
  shield:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.500-1-8-4-8-9V6z"/>',
  bolt:'<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  rest:'<path d="M20 14.500A8 8 0 1 1 9.500 4 6.500 6.500 0 0 0 20 14.500z"/>',
  star:'<path d="M12 3l2.600 5.600 6.100.7-4.500 4.200 1.200 6L12 16.600 6.600 19.500l1.200-6L3.300 9.300l6.100-.7z"/>',
  exit:'<path d="M9 21H5V3h4"/><path d="M16 17l5-5-5-5"/><path d="M21 12H9"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 3v2M12 19v2M3 12h2M19 12h2M5.6 5.6 7 7M17 17l1.4 1.4M18.4 5.6 17 7M7 17l-1.4 1.4"/>',
  compass:'<circle cx="12" cy="12" r="9"/><path d="m15.5 8.5-2 5-5 2 2-5z"/>',
  bell:'<path d="M6 17h12l-1.600-2.400V10a4.400 4.400 0 0 0-8.800 0v4.600zM10 20a2 2 0 0 0 4 0"/>',
  gift:'<rect x="4" y="10" width="16" height="10" rx="1.5"/><path d="M3 7h18v3H3zM12 7v13M12 7C9 2.5 5.5 4.5 8 7M12 7c3-4.500 6.500-2.500 4 0"/>',
  users:'<circle cx="9" cy="8" r="3"/><path d="M3 19c0-3.500 2.700-5 6-5s6 1.500 6 5"/><circle cx="17" cy="9" r="2.400"/><path d="M16 14c3.200-.3 5 1.200 5 4"/>',
  person:'<circle cx="12" cy="8" r="3.5"/><path d="M5 20c0-4 3.2-6 7-6s7 2 7 6"/>',
  bag:'<path d="M5 8h14l-1 12H6z"/><path d="M9 8V6a3 3 0 0 1 6 0v2"/>',
  dots:'<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>',
  vdots:'<circle cx="12" cy="5" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="19" r="1.4" fill="currentColor"/>',
  report:'<path d="M5 20V10M12 20V4M19 20v-7"/>',
  log:'<path d="M6 4h12v16H6z"/><path d="M9 9h6M9 13h6M9 17h4"/>',
  download:'<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  palette:'<path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 1.4-2-.6-1 0-2.2 1.3-2.2H17a4 4 0 0 0 4-4C21 6.5 17 3 12 3z"/><circle cx="8" cy="11" r="1"/><circle cx="12" cy="7.5" r="1"/><circle cx="16" cy="11" r="1"/>',
  filter:'<path d="M4 5h16l-6 8v6l-4-2v-4z"/>',
  settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
  health:'<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.5A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>',
  learning:'<path d="M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4z"/><path d="M20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z"/>',
  relationships:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
  spirit:'<path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z"/>',
  work:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>',
  service:'<path d="M5 19c0-8 5-13 14-14 0 9-5 14-13 14"/><path d="M5 19 13 11"/>',
  coin:'<circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/>',
  swords:'<path d="M5 19 19 5M14 4h6v6"/><path d="M4 4l16 16M4 10V4h6"/>',
  gold:'<path d="M8.5 8h7L20 17H4z"/><path d="M10.5 8l1-3h1l1 3"/><path d="M8 12.5h8"/>',
  check:'<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  undo:'<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>',
  spark:'<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/>',
  calendar:'<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M8 3v4M16 3v4M4 10h16"/>',
  plus:'<path d="M12 5v14M5 12h14"/>',
  flame:'<path d="M12 3c1 4 5 5 5 10a5 5 0 0 1-10 0c0-2 1-3 2-4 0 2 1 3 2 3 0-3-1-6 1-9z"/>',
  shadow:'<circle cx="12" cy="12" r="8"/><path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor"/>',
  lock:'<rect x="6" y="11" width="12" height="9" rx="2"/><path d="M9 11V8a3 3 0 0 1 6 0v3"/>',
  lantern:'<path d="M9.5 4h5M10.5 4v2M13.5 4v2"/><rect x="7" y="6" width="10" height="12" rx="3.5"/><path d="M12 9v6M9.5 20.5h5"/>',
  book:'<path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h10"/>',
  chat:'<path d="M5 5h14v10h-8l-4 4v-4H5z"/>'
};
const ico = (n,cls="") => `<svg class="ic ${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${ICON_PATHS[n]||""}</svg>`;
const ATTRS = ["health","learning","relationships","spirit","work","service"].map(id=>({id,icon:ico(id)}));
const DIFF = {
  routine:{xp:10, coins:5}, moderate:{xp:20, coins:10},
  challenging:{xp:35, coins:18}, exceptional:{xp:60, coins:30}
};
const KEYWORDS = [
  ["health", /رياض|مشي|نوم|ماء|مياه|جيم|تمرين|أكل|اكل|صحي|سكر|تدخين|سهر|walk|run|gym|sport|exercise|sleep|water|diet|sugar|smok|late night|workout/i],
  ["learning", /قراءة|اقرأ|قرا|تعلم|تعلّم|دراس|كورس|لغة|كتاب|read|learn|study|course|language|book/i],
  ["spirit", /صلا|قرآن|قران|ذكر|تأمل|دعاء|اذكار|أذكار|ورد|pray|quran|meditat|dhikr|reflect|gratitude/i],
  ["relationships", /أهل|اهل|صديق|اتصال|زيارة|والد|ولاد|زوج|family|friend|call|visit|parent|spouse|kids/i],
  ["service", /صدقة|مساعد|تطوع|معروف|خدمة|charity|help|volunteer|kind|donat/i]
];
/* a darker shade of a #rrggbb colour (the trousers follow the outfit colour) */
const shadeHex = (h,f) => "#"+[1,3,5].map(i=>Math.round(parseInt(h.slice(i,i+2),16)*f).toString(16).padStart(2,"0")).join("");
const SKIN = ["#f1c9a0","#d9a577","#b07a52","#7d5238"];
const ROBE = ["#3f6f8f","#5a7d4e","#8a4f6a","#6b5b95","#9a6b3a","#2f4858","#7a8794"];
const DEFAULT_SHOP = [["coffee",25,"☕"],["game",40,"🎮"],["meal",80,"🍔"],["outing",150,"🌳"],["gift",500,"🎁"]];
const LEGACY_SHOP = {"فنجان قهوة بره":"coffee","ساعة ألعاب أو مسلسل":"game","وجبتك المفضلة":"meal","خروجة / فسحة":"outing","هدية كبيرة (أداة تحبها)":"gift"};
