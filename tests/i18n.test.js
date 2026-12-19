/* Translation completeness: same keys in ar/en, same placeholders, every used key exists, no Arabic leaking into English. */
const fs = require('fs'), path = require('path');
const AR = /[؀-ۿ]/;
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'i18n@b.co', { name: 'Sam', good: ['Walk 20 minutes', 'Read two pages'], bad: ['Sugar'] });
  const p = app.page;
  const d = await p.evaluate(() => ({
    ar: I18N.ar, en: I18N.en, attrs: ATTRS.map(a => a.id), diff: Object.keys(DIFF), titles: TITLES.map(x => x.id),
    shop: DEFAULT_SHOP.map(s => s[0]), tabs: TAB_KEYS
  }));
  const ak = Object.keys(d.ar), ek = Object.keys(d.en);
  t.check(ak.filter(k => !(k in d.en)).length === 0, 'every Arabic key exists in English' + (ak.filter(k => !(k in d.en)).length ? ': ' + ak.filter(k => !(k in d.en)).join(',') : ''));
  t.check(ek.filter(k => !(k in d.ar)).length === 0, 'every English key exists in Arabic' + (ek.filter(k => !(k in d.ar)).length ? ': ' + ek.filter(k => !(k in d.ar)).join(',') : ''));
  const ph = s => (s.match(/\{[a-zA-Z]+\}/g) || []).sort().join(',');
  const badPh = ak.filter(k => d.en[k] !== undefined && ph(d.ar[k]) !== ph(d.en[k]));
  t.check(badPh.length === 0, 'placeholders match between languages' + (badPh.length ? ': ' + badPh.join(',') : ''));
  t.check(!ek.some(k => AR.test(d.en[k])), 'English dictionary has no Arabic characters' + (ek.filter(k => AR.test(d.en[k])).length ? ': ' + ek.filter(k => AR.test(d.en[k])).join(',') : ''));

  const readApp = () => { const root = path.resolve(__dirname, '..'); return [fs.readFileSync(path.join(root, 'index.html'), 'utf8')].concat(fs.readdirSync(path.join(root, 'js')).sort().map(f => fs.readFileSync(path.join(root, 'js', f), 'utf8'))).join('\n'); };
  const src = readApp();
  const used = new Set(); for(const m of src.matchAll(/\bt\(\s*["']([A-Za-z0-9_]+)["']\s*[,)]/g)) used.add(m[1]);
  const missing = [...used].filter(k => !(k in d.ar));
  t.check(missing.length === 0, `all ${used.size} statically used keys exist` + (missing.length ? ': ' + missing.join(',') : ''));
  const unused = ak.filter(k => !used.has(k) && !/^(lk_|fa_(islam|christian|jewish|other)$|wi_|wd_room_|kh_s_|a_|tip_|d_|lt_|ti_|td_|g_|s_|tab_|rs_|nt_(welcome|nudge|steps|gift|goal)$|gr_(s|t)_|tr_log_|fx_(damage|heal|shield|restore|haste|all|one)$|ab_(passive|active|ultimate)$|hs_(hp|def|atk|crit|spd|sta)$|shd_(strong|fading|weak)$)/.test(k));
  t.check(unused.length === 0, 'no dead translation keys' + (unused.length ? ': ' + unused.join(',') : ''));

  // a key defined twice in the same language silently overrides the first one — catch it
  const srcAll = src;
  for(const lg of ['ar', 'en']){
    const i = srcAll.indexOf('\n' + lg + ':{'), j = lg === 'ar' ? srcAll.indexOf('\nen:{') : srcAll.indexOf('\n}};', i), body = srcAll.slice(i, j);
    t.check(i > 0 && j > i && body.length > 5000, `found the ${lg} dictionary source to scan`);
    const keys = [...body.matchAll(/(?:^|[,{\s])([A-Za-z][A-Za-z0-9_]*):\s*["'`]/g)].map(m => m[1]), seen = new Set(), dup = [];
    keys.forEach(k => { if(seen.has(k)) dup.push(k); seen.add(k); });
    t.check(dup.length === 0, `no duplicate keys in the ${lg} dictionary` + (dup.length ? ': ' + dup.join(',') : ''));
  }
  const fam = (prefix, ids) => ids.filter(i => !((prefix + i) in d.ar && (prefix + i) in d.en));
  const gaps = [['a_', d.attrs], ['tip_', d.attrs], ['d_', d.diff], ['ti_', d.titles], ['td_', d.titles], ['s_', d.shop], ['tab_', d.tabs], ['ab_', ['passive', 'active', 'ultimate']], ['lt_', [1, 3, 5, 10, 20, 30, 40, 50, 60, 70, 80, 90, 100]], ['g_', [3, 5, 10, 20]]]
    .flatMap(([pre, ids]) => fam(pre, ids).map(i => pre + i));
  t.check(gaps.length === 0, 'dynamic key families are complete' + (gaps.length ? ': ' + gaps.join(',') : ''));

  // Walk every tab in English: no Arabic may be visible (except the language toggle label and user text).
  await p.evaluate(() => { for(let i = 0; i < 6; i++) state.log.push({ id: 'x' + i, ts: 1, date: addDays(today(), -i - 1), type: 'done', habitId: state.habits[0].id, attr: ATTRS[i % 6].id, label: 'Walk 20 minutes', xp: 40, coins: 20 }); state.log.push({ id: 'rc', ts: 1, date: today(), type: 'recovery', label: '', xp: 15, coins: 8 }); checkTitles(); render(); });
  await p.locator('.round').nth(0).click().catch(() => {});
  for(const tab of ['home', 'adv', 'report', 'shop', 'char', 'log', 'settings', 'more']){
    await t.goTab(p, tab);
    let txt = await p.innerText('#app'); txt = txt.replace('العربية', '');
    t.check(!AR.test(txt), `English '${tab}' tab shows no Arabic`);
  }
  for(const tab of ['hero', 'boxes']){
    await t.goTab(p, tab); await p.waitForFunction(() => typeof GEAR !== 'undefined' && GEAR && ABIL).catch(() => {}); await t.settle(150);
    let txt = await p.innerText('#app'); txt = txt.replace('العربية', '');
    t.check(!AR.test(txt), `English '${tab}' view shows no Arabic`);
  }
  t.noErrors(app); await app.ctx.close();
};
