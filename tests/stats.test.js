/* Hero stats: one-way from real life, gear capped so life >= 80%, never feeds back. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'st@b.co', { name: 'St', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'char'); await p.waitForSelector('.hstats');
  t.check(await p.locator('.hs').count() === 6, 'six stats are shown, one per area');
  const r = await ev(async () => {
    if(!GEAR){ await loadGear(); }
    const base = heroStats();
    state.log.push({ id: 'a', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 100, coins: 10 });
    const more = heroStats();
    // equip everything legendary: gear must be capped to 25% of the life part
    state.gear.owned = []; state.gear.equipped = {};
    GEAR.items.filter(i => i.tier === 'legendary').forEach((i, k) => { state.gear.owned.push({ uid: 'u' + k, item: i.id, lvl: 30, ts: k }); grEquip('u' + k); });
    const geared = heroStats(), xp = xpTotal(), c = coins();
    return { atkBase: base.atk.life, atkMore: more.atk.life, hpBase: base.hp.life, hpMore: more.hp.life, capOk: Object.values(geared).every(s => s.gear <= Math.floor(s.life * 0.25)), shareOk: Object.values(geared).every(s => s.life / s.total >= 0.8), xp, c, mapped: Object.keys(geared).sort().join() };
  });
  t.check(r.atkMore > r.atkBase && r.hpMore === r.hpBase, 'work XP raises Attack only; health stat is untouched');
  t.check(r.capOk && r.shareOk, 'gear adds at most 25% of the life part, so life is always >= 80% of a stat');
  t.check(r.xp === 100 && r.c === 10, 'equipping gear changes neither XP nor coins');
  t.check(r.mapped === 'atk,crit,def,hp,spd,sta', 'stats are hp, def, atk, crit, spd, sta');
};
