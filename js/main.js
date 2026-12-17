"use strict";
/* Start (part of Saai; loaded in order by index.html, shared globals, no build step) */
/* ====================== التشغيل ====================== */
function boot(){
  const l=repo.getLang() || (/^ar/i.test(navigator.language||"")?"ar":"en");
  lang = l==="en"?"en":"ar";
  document.documentElement.lang=lang; document.documentElement.dir=lang==="ar"?"rtl":"ltr"; document.title=t("appTitle");
  started=true; start();
}
boot();
