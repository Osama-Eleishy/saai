/* Abilities: content integrity, deterministic weighted offers, slot rules, replace-or-ignore, campaign-only. */
const fs = require('fs'), path = require('path');
module.exports = async (t) => {
  const d = JSON.parse(fs.readFileSync(path.resolve(__dirname, '..', 'content', 'abilities.json'), 'utf8'));
  const ATTRS = ['health', 'learning', 'relationships', 'spirit', 'work', 'service'];
  const tr = o => o && o.ar && o.ar.trim() && o.en && o.en.trim();
  const all = [...d.passive, ...d.active, ...d.ultimate];
  t.check(new Set(all.map(x => x.id)).size === all.length, 'ability ids are unique');
  t.check(all.every(x => ATTRS.includes(x.attr) && tr(x.name) && tr(x.desc)), 'every ability has an attribute, and Arabic + English name and description');
  t.check(d.passive.length >= 12 && d.active.length >= 14 && d.ultimate.length >= 6, 'pool is big enough without AI (12 passives, 14 actives, 6 ultimates)');
  t.check(ATTRS.every(a => d.passive.some(x => x.attr === a) && d.active.some(x => x.attr === a) && d.ultimate.some(x => x.attr === a)), 'every attribute has passives, actives and an ultimate');
  t.check(ATTRS.every(a => d.buffs.some(b => b.attr === a && tr(b.name))), 'every attribute has a buff');
  t.check(!/فشل|عقاب|failure|punish|shame/i.test(JSON.stringify(d)), 'no shaming wording');

  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'ab@b.co', { name: 'Ab', good: ['Walk'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  const setXp = xp => ev(x => { state.log = [{ id: 'x', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: x, coins: 0 }]; state.abilities = { passive: [], active: [], ultimate: [], handled: { passive: 0, active: 0, ultimate: 0 } }; }, xp);
  await t.goTab(p, 'hero'); await p.waitForFunction(() => typeof ABIL !== 'undefined' && ABIL);
  // slots by level
  const slots = await ev(() => [1, 2, 3, 4, 5, 10].map(L => ['passive', 'active', 'ultimate'].map(k => abSlots(k, L)).join('')));
  t.check(JSON.stringify(slots) === JSON.stringify(['110', '210', '220', '320', '331', '331']), 'slots by level: P1/A1 at L1, P2 L2, A2 L3, P3 L4, A3 + ultimate L5 (got ' + slots + ')');
  // offers: deterministic, 3 distinct, from the right pool
  await setXp(0);
  const o1 = await ev(() => abOffer('passive').map(x => x.id)), o2 = await ev(() => abOffer('passive').map(x => x.id));
  t.check(o1.length === 3 && new Set(o1).size === 3 && JSON.stringify(o1) === JSON.stringify(o2), 'offer = 3 distinct options and is stable between renders/devices');
  t.check(await ev(() => abOffer('ultimate')) === null, 'no ultimate offer before level 5');
  // personality: heavy Work XP makes Work abilities far more likely
  const share = await ev(() => { let w = 0, n = 0; for(let i = 0; i < 200; i++){ state.charId = 'c' + i; state.log = [{ id: 'x', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 300, coins: 0 }]; const o = abOffer('active'); if(!o) continue; n += o.length; w += o.filter(x => x.attr === 'work').length; } return w / n; });
  t.check(share > 0.4, 'offers lean toward the attribute you worked on (work share ' + share.toFixed(2) + ' vs 0.14 baseline)');
  // auto-assign: the first passive/active are placed on the hero without a choice; nothing is left to pick at level 1
  await ev(() => { state.charId = 'fixed'; state.log = []; state.abilities = { passive: [], active: [], ultimate: [], handled: { passive: 0, active: 0, ultimate: 0 } }; render(); });
  await t.goTab(p, 'home'); await t.goTab(p, 'hero');
  t.check(await ev(() => state.abilities.passive.length === 1 && state.abilities.active.length === 1 && state.abilities.handled.passive === 1), 'the first passive and active are assigned automatically');
  t.check(await p.locator('[data-a=abOpen][data-offer]').count() === 0 && await p.locator('.acard:not(.empty)').count() >= 2, 'abilities show as cards and no choice is asked while slots are open');
  t.check(await p.locator('.acard.empty').count() >= 4, 'slots not unlocked yet show as locked cards');
  // a card opens its full details
  await p.locator('[data-a=abOpen][data-k=passive]').first().click();
  t.check(await p.locator('.modal .tm h2').count() === 1 && await p.locator('.modal .tm .afx').count() === 1, 'tapping a card shows the full details and effect');
  await p.click('.modal [data-a=close]');
  // level 2 -> second passive auto, not offered
  await ev(() => { state.log = [{ id: 'x', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 130, coins: 0 }]; render(); });
  await t.goTab(p, 'home'); await t.goTab(p, 'hero');
  t.check(await ev(() => state.abilities.passive.length === 2 && state.abilities.handled.passive === 2), 'the second passive arrives automatically at level 2');
  // slots full -> a 3-choice offer, open a card, choose which one to replace
  await ev(() => { state.log = [{ id: 'x', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 100000, coins: 0 }]; state.abilities.passive = ['p_steady', 'p_calm', 'p_kind']; state.abilities.handled.passive = 3; render(); });
  await t.goTab(p, 'home'); await t.goTab(p, 'hero');
  t.check(await p.locator('[data-a=abOpen][data-offer][data-k=passive]').count() === 3, 'once the 3 slots are full you are offered 3 choices');
  await p.locator('[data-a=abSkip][data-k=passive]').click();
  t.check(await ev(() => state.abilities.passive.join() === 'p_steady,p_calm,p_kind' && state.abilities.handled.passive === 4), 'ignoring an offer keeps the loadout and uses up the offer');
  await ev(() => { state.abilities.handled.passive = 3; render(); });
  await t.goTab(p, 'home'); await t.goTab(p, 'hero');
  const offerId = await p.locator('[data-a=abOpen][data-offer][data-k=passive]').first().getAttribute('data-id');
  await p.locator('[data-a=abOpen][data-offer][data-k=passive]').first().click();
  t.check(await p.locator('.modal [data-a=abReplace]').count() === 3, 'with full slots, choosing asks which one to replace');
  await p.locator('.modal [data-a=abReplace]').nth(1).click();
  t.check(await ev(id => state.abilities.passive.length === 3 && state.abilities.passive[1] === id, offerId), 'replacing swaps exactly the chosen slot');
  // campaign-only: abilities never change XP/coins
  t.check(await ev(() => { const a = xpTotal(), c = coins(); abSkip('passive'); return a === xpTotal() && c === coins(); }), 'abilities never change XP or coins');
  // merge picks the side that progressed further
  t.check(await ev(() => { const a = normalize({ abilities: { passive: ['p_calm'], handled: { passive: 1 } } }), b = normalize({ abilities: { passive: ['p_calm', 'p_kind'], handled: { passive: 2 } } }); const r = mergeStates(a, b).abilities; return r.passive.length === 2 && r.handled.passive === 2; }), 'two devices: the more progressed loadout wins, never exceeding slots');
  t.noErrors(app); await app.ctx.close();
};
