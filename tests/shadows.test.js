/* Shadows replace debuffs: chosen by the player, never punishing, never affecting XP/coins. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'sh@b.co', { name: 'Sh', good: ['Walk'], bad: ['Sugar', 'Late nights', 'Scrolling', 'Snacks'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await p.click('[data-a=tab][data-v=char]');
  t.check(await p.locator('[data-a=shPick]').count() === 4, 'every habit you are quitting can be turned into a shadow (your choice)');
  await p.locator('[data-a=shPick]').first().click();
  t.check(await ev(() => state.shadows.length) === 1 && (await p.locator('.pb').count()) >= 1, 'picking a shadow shows it with a strength bar');
  await p.locator('[data-a=shPick]').first().click(); await p.locator('[data-a=shPick]').first().click();
  t.check(await ev(() => state.shadows.length) === 3 && await p.locator('[data-a=shPick]').count() === 0, 'at most 3 shadows');
  // strength: starts 100, resisting weakens, slips never strengthen or cost anything
  const r = await ev(() => {
    const h = shActiveHabits()[0], base = { xp: xpTotal(), c: coins() }, s0 = shInfo(h).strength;
    for(let i = 0; i < 7; i++) state.log.push({ id: 'r' + i, ts: i, date: addDays(today(), -i), type: 'resist', habitId: h.id, attr: 'health', label: 'x', xp: 0, coins: 0 });
    const s1 = shInfo(h); const afterXp = xpTotal();
    state.log.push({ id: 'sl', ts: 99, date: today(), type: 'slip', habitId: h.id, attr: 'health', label: 'x', xp: 0, coins: 0 });
    const s2 = shInfo(h);
    for(let i = 7; i < 14; i++) state.log.push({ id: 'q' + i, ts: i, date: addDays(today(), -i), type: 'resist', habitId: h.id, attr: 'health', label: 'x', xp: 0, coins: 0 });
    return { s0, s1: s1.strength, s2: s2.strength, s3: shInfo(h).strength, ally: shInfo(h).ally, label: shInfo(h).label, xpSame: base.xp === afterXp };
  });
  t.check(r.s0 === 100 && r.s1 < r.s0 && r.s2 === r.s1, 'resisting weakens the shadow; a slip does not strengthen it');
  t.check(r.s3 === 10 && r.ally && r.label === 'shd_weak', 'a shadow resisted for 14 days is weak and becomes an ally');
  t.check(r.xpSame, 'shadows never change XP');
  t.check(await ev(() => { const h = shActiveHabits()[0], b = ABIL ? abBuffs().length : 0; render(); return document.body.innerText.includes(t('shd_ally', { n: h.name })); }), 'a tamed shadow is listed with your buffs');
  // silence is not completion: no entries => full strength
  t.check(await ev(() => { state.log = []; return shInfo(shActiveHabits()[1]).strength; }) === 100, 'no entries (silence) is never treated as resisting');
  // remove
  await p.click('[data-a=tab][data-v=home]'); await p.click('[data-a=tab][data-v=char]');
  await p.locator('[data-a=shDrop]').first().click(); t.check(await ev(() => state.shadows.length) === 2, 'a shadow can be removed at any time');
  // archived habit disappears from shadows
  t.check(await ev(() => { state.habits.find(h => h.id === state.shadows[0]).archived = true; return shActiveHabits().length; }) === 1, 'archiving the habit removes its shadow from view');
  t.check(await ev(() => { const a = normalize({ shadows: ['a', 'b'] }), b = normalize({ shadows: ['b', 'c', 'd'] }); return mergeStates(a, b).shadows.length; }) === 3, 'merge keeps at most 3 shadows');
  t.noErrors(app); await app.ctx.close();
};
