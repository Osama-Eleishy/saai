/* Two devices, one account: neither may overwrite the other's progress. */
module.exports = async (t) => {
  const be = new t.Backend();
  const A = await t.freshPlayer(t.browser, be, 's@b.co', { name: 'Syn', good: ['Walk', 'Read'], bad: ['Sugar'] });
  await t.settle(900);
  const B = await t.openApp(t.browser, be, { lang: 'en' });
  await t.signIn(B.page, 's@b.co'); await B.page.waitForSelector('.hab');
  const rev0 = be.rows['u1'].rev;
  t.check(rev0 >= 1, 'row has a revision number');

  // A and B both act while "offline from each other"
  await A.page.evaluate(() => { toast = () => {}; doGood(state.habits[0].id); });
  await B.page.evaluate(() => { toast = () => {}; doGood(state.habits[1].id); });
  await t.settle(1200);
  let both = be.rows['u1'].data.log.filter(e => e.type === 'done').length;
  t.check(both === 2, 'concurrent actions on two devices are both kept in the cloud (got ' + both + ')');
  t.check(be.rows['u1'].rev > rev0, 'revision increases on save');
  const aLog = await A.page.evaluate(() => state.log.filter(e => e.type === 'done').length);
  const bLog = await B.page.evaluate(() => state.log.filter(e => e.type === 'done').length);
  t.check(bLog === 2, 'the device that lost the race merged and shows both entries');

  // A picks up B's change when it becomes visible again
  await A.page.evaluate(() => document.dispatchEvent(new Event('visibilitychange'))); await t.settle(400);
  t.check(await A.page.evaluate(() => state.log.filter(e => e.type === 'done').length) === 2, 'the other device refreshes when the tab becomes visible');

  // undo on one device is not resurrected by the other
  const id = await A.page.evaluate(() => state.log.find(e => e.type === 'done').id);
  await A.page.evaluate(i => { undo(i); }, id); await t.settle(900);
  await B.page.evaluate(() => { toast = () => {}; doResist(state.habits.find(h => h.type === 'bad').id); }); await t.settle(1200);
  const ids = be.rows['u1'].data.log.map(e => e.id);
  t.check(!ids.includes(id), 'an undone entry is not brought back by a stale device');
  t.check(be.rows['u1'].data.log.some(e => e.type === 'resist'), "the stale device's new entry is kept");

  // archive on one device wins
  await A.page.evaluate(() => { state.habits[0].archived = true; save(); }); await t.settle(900);
  await B.page.evaluate(() => { doGood(state.habits[1].id); }); await t.settle(1200);
  t.check(be.rows['u1'].data.habits[0].archived === true, 'archiving a habit is not undone by another device');

  // exact total equals the union
  t.check(new Set(be.rows['u1'].data.log.map(e => e.id)).size === be.rows['u1'].data.log.length, 'no duplicate log entries after merges');

  // fresh sign-up race: row created elsewhere between load and first save => merged, not lost
  const be2 = new t.Backend();
  const C = await t.openApp(t.browser, be2, { lang: 'en' }); await t.signUp(C.page, 'r@b.co'); await C.page.waitForSelector('#obf');
  be2.rows['u1'] = { data: { char: { name: 'Other' }, habits: [], log: [{ id: 'remote1', ts: 1, date: '2020-01-01', type: 'done', label: 'x', xp: 10, coins: 5 }], shop: [], inventory: [], titles: [], reflections: {} }, rev: 3 };
  await t.createChar(C.page, { name: 'Mine', good: ['Walk'] }); await t.settle(1200);
  const d = be2.rows['u1'].data;
  t.check(d.log.some(e => e.id === 'remote1') && d.char.name === 'Mine' && d.habits.length === 1, 'first save over an existing row merges instead of overwriting');
  t.noErrors(A); t.noErrors(B); t.noErrors(C);
  for(const x of [A, B, C]) await x.ctx.close();
};
