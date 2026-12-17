/* Side quests: optional, gated by hero stats (life-first), campaign gold only, one-time, never blocks the main story. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'sq@b.co', { name: 'Sq', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && GEAR);
  await ev(() => { state.adventure.pos = 'n02'; state.adventure.visited = ['n02']; render(); }); await t.showMap(p);
  const locked = await t.ptLocked(p, 'c_s1'); await p.click('.pt[data-c=c_s1]');
  t.check(locked && /Vitality|الحيوية/.test(await p.innerText('.ptm')), 'a side quest is locked with a friendly hint naming the stat and the life area that raises it');
  await p.click('.ptm [data-a=close]'); t.check(await p.locator('.pt[data-c=c_great]').count() === 1, 'the main path is still offered');
  // raise health through real log entries, never by gear alone
  await ev(() => { for (let i = 0; i < 20; i++) state.log.push({ id: 'h' + i, ts: i, date: addDays(today(), -i), type: 'done', habitId: 'h', attr: 'health', label: 'x', xp: 20, coins: 5 }); render(); });
  t.check(!(await t.ptLocked(p, 'c_s1')), 'real-life progress unlocks the side quest');
  const before = await ev(() => ({ xp: xpTotal(), c: coins(), g: gold() }));
  await t.ptEnter(p, 'c_s1');
  t.check(await p.locator('[data-c=back]').count() === 0 && await p.locator('[data-a=trialStart]').count() === 1, 'the trial must be faced before the way back opens');
  await p.click('[data-a=trialStart]');
  for (let i = 0; i < 40 && await p.locator('[data-a=trialEnd]').count() === 0; i++) await p.locator('[data-a=fightAct][data-id=strike]').click();
  await p.click('[data-a=trialEnd]'); await p.click('[data-c=back]');
  const after = await ev(() => ({ xp: xpTotal(), c: coins(), g: gold(), lore: state.adventure.items.some(x => x.type === 'lore' && x.id === 'l_s1'), gi: state.adventure.items.filter(x => x.type === 'gold').length }));
  t.check(after.g - before.g === 15 && after.lore && after.gi === 1, 'finishing it gives its small adventure gold and a lore page');
  t.check(after.xp === before.xp && after.c === before.c, 'side quests never change XP or coins');
  await ev(() => { state.adventure.pos = 'n02'; render(); }); await t.showMap(p);
  await t.ptEnter(p, 'c_s1'); await p.click('[data-c=back]');
  t.check(await ev(() => advGoldBonus()) === 15, 'the gold is given only once');
};
