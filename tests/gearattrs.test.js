/* Gear attributes: one primary stat plus as many different extra stats as the tier index; shadows give a related small debuff; held items look like what they are. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'ga@b.co', { name: 'Ga', good: ['Walk'], bad: ['Sugar', 'Late'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'hero'); await p.waitForFunction(() => typeof GEAR !== 'undefined' && GEAR && typeof ABIL !== 'undefined' && ABIL);
  const r = await ev(() => {
    const out = { counts: true, distinct: true, primary: true, stable: true, ring: new Set() };
    const slotPrim = { main: 'atk', off: 'def', body: 'hp', legs: 'spd', bracelet: 'sta', head: 'def' };
    GEAR.items.forEach(it => {
      const o = { uid: 'x', item: it.id, lvl: 1 }, a = grAttrs(o), b = grAttrs(o), n = GEAR.tierIdx[it.tier];
      if(a.length !== n + 1) out.counts = false;
      if(!a[0].primary || a.slice(1).some(x => x.primary)) out.primary = false;
      if(it.slot !== 'ring' && a[0].stat !== slotPrim[it.slot]) out.primary = false;
      if(it.slot === 'ring') out.ring.add(a[0].stat);
      if(new Set(a.slice(1).map(x => x.stat)).size !== n) out.distinct = false;
      if(JSON.stringify(a) !== JSON.stringify(b)) out.stable = false;
    });
    out.uniqueAll = new Set(grAttrs({ uid: 'x', item: GEAR.items.find(i => i.tier === 'unique').id, lvl: 1 }).slice(1).map(x => x.stat)).size === 6;
    out.ring = out.ring.size;
    return out;
  });
  t.check(r.counts, 'each piece has 1 primary + (tier index) extra stats: common 1 ... unique 7 in all');
  t.check(r.distinct && r.uniqueAll, 'the extra stats of a piece are all different (a unique piece has all six)');
  t.check(r.primary, 'the primary stat is fixed by the slot (weapon = attack, shield = defense, ...)');
  t.check(r.stable, 'a piece always has the same stats on every device (seeded by its id)');
  t.check(r.ring >= 2, 'rings differ in their primary stat');
  // gear still obeys the 25% cap and shows its stats on the card
  await ev(() => { const it = GEAR.items.find(x => x.slot === 'main' && x.tier === 'rare'); state.gear.owned.push({ uid: 'm1', item: it.id, lvl: 1 }); render(); });
  t.check(await ev(() => /\+\d+/.test(grCard(state.gear.owned.find(o => o.uid === 'm1'))) && grCard(state.gear.owned.find(o => o.uid === 'm1')).includes('gattrs')), 'a gear card lists its stats');
  // shadows: a strong shadow lowers the stat of its habit's area by 10%, fading 5%, weak becomes an ally; never touches XP
  const d = await ev(() => {
    const h = state.habits.find(x => x.type === 'bad'); h.attr = 'health'; state.shadows = [h.id]; state.log = state.log.filter(e => e.type !== 'resist');
    const xp0 = xpTotal(), s = heroStats(), strong = shDeb(h);
    for(let i = 0; i < 6; i++) state.log.push({ id: 'r' + i, ts: i, date: addDays(today(), -i), type: 'resist', habitId: h.id, attr: 'health', label: 'x', xp: 0, coins: 0 });
    const fading = shDeb(h); for(let i = 6; i < 14; i++) state.log.push({ id: 'r' + i, ts: i, date: addDays(today(), -i), type: 'resist', habitId: h.id, attr: 'health', label: 'x', xp: 0, coins: 0 });
    return { strong, fading, weak: shDeb(h), debuffed: s.hp.deb < 0 && s.hp.total === s.hp.life + s.hp.gear + s.hp.abil + s.hp.deb, xpSame: xp0 === xpTotal() };
  });
  t.check(d.strong && d.strong.stat === 'hp' && d.strong.pct === 10 && d.debuffed, 'a strong shadow gives -10% to the stat of its habit area');
  t.check(d.fading && d.fading.pct === 5 && d.weak === null, 'a fading shadow gives -5%, a weak one gives none (it becomes an ally)');
  t.check(d.xpSame, 'shadow debuffs never change XP');
  await ev(() => { const h = state.habits.find(x => x.type === 'bad'); state.log = state.log.filter(e => e.type !== 'resist'); state.shadows = [h.id]; render(); });
  t.check(/10/.test(await p.locator('.acard.shd .afx').first().innerText()), 'the shadow card shows its debuff');
  // held items: a sword is drawn as a sword, a shield as a shield (not always a staff)
  const art = await ev(() => ['sword', 'staff', 'dagger', 'bow', 'shield', 'book', 'lantern'].map(sh => heldArt(sh, 57, 196, '#fff', '#000', false)));
  t.check(new Set(art).size === art.length && art.every(x => x.length > 40), 'every kind of held item has its own drawing');
  t.check(await ev(() => GEAR.items.filter(i => i.slot === 'main' || i.slot === 'off').every(i => GEAR_SHAPE[i.id])), 'every weapon and off-hand piece has a shape');
  // coins are hidden on the Character page
  t.check(await p.locator('header.top .coins').count() === 0, 'coins are not shown on the Character page');
  t.noErrors(app); await app.ctx.close();
};
