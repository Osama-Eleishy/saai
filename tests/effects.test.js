/* Abilities are real effects tied to hero stats; capped so life stays >= 80%; adventure-only. */
const fs = require('fs'), path = require('path');
module.exports = async (t) => {
  const A = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'abilities.json'), 'utf8'));
  const STATS = ['hp', 'def', 'atk', 'crit', 'spd', 'sta'];
  t.check(['passive', 'ultimate'].concat('active').every(k => A[k].every(x => x.fx && STATS.includes(x.fx.stat))) && A.buffs.every(x => x.fx && STATS.includes(x.fx.stat)), 'every ability, buff and ultimate has a concrete effect on a hero stat');
  t.check(A.passive.every(x => x.fx.pct > 0 && x.fx.pct <= 8) && A.buffs.every(x => x.fx.pct > 0 && x.fx.pct <= 8), 'passive and buff bonuses are small');
  t.check(A.active.every(x => ['damage', 'heal', 'shield', 'restore', 'haste'].includes(x.fx.kind) && x.fx.mult > 0 && x.fx.cd >= 1) && A.ultimate.every(x => x.fx.targets === 'all' && x.fx.cd >= 4), 'actives have kind/multiplier/cooldown; ultimates hit or help everyone and are slow');
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'fx@b.co', { name: 'Fx', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'hero'); await p.waitForFunction(() => ABIL && typeof GEAR !== 'undefined');
  const r = await ev(async () => {
    if(!GEAR) await loadGear();
    state.log = []; for (let i = 0; i < 30; i++) state.log.push({ id: 'x' + i, ts: i, date: addDays(today(), -(i % 5)), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 40, coins: 5 });
    state.abilities.passive = []; state.abilities.active = []; const base = heroStats().atk;
    state.abilities.passive = ['p_focus']; const withP = heroStats().atk;
    const heal0 = fxText(ABIL.active.find(x => x.id === 'a_stretch'));
    state.abilities.passive = ['p_focus', 'p_curious', 'p_calm']; state.abilities.active = ['a_first'];
    const all = heroStats(), x0 = xpTotal(), c0 = coins();
    return { base, withP, dmg: fxText(ABIL.active.find(x => x.id === 'a_first')), dmgVal: Math.round(all.atk.total * 1.2), heal0, capOk: Object.values(all).every(s => s.gear + s.abil <= Math.floor(s.life * 0.25) && s.life / s.total >= 0.8), x0, c0 };
  });
  t.check(r.withP.abil > 0 && r.withP.total > r.base.total, 'a passive raises its stat');
  t.check(r.dmg.includes(String(r.dmgVal)), 'an active shows its real number, computed from your current stat');
  t.check(r.capOk, 'gear + abilities + buffs never exceed 25% of the life part');
  t.check(r.x0 === 1200 && r.c0 === 150, 'effects never change XP or coins');
  await ev(() => { state.abilities.passive = ['p_focus']; render(); });
  t.check(await p.locator('.acard .afx').count() >= 1, 'effects are shown on the Character screen');
};
