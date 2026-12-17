/* "Your world": grid, house, place/remove, unlock by area level, growth, merge, face stays blank, pure decoration. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'wd@b.co', { name: 'Wd', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForSelector('[data-a=worldOpen]');
  t.check(await p.locator('.jt').count() === 4, 'the Journey home has four tiles (map, your world, arena, raid)');
  await p.click('[data-a=worldOpen]'); await p.waitForSelector('.wgrid');
  t.check(await p.locator('.wc').count() === 64 - 4 - 1, 'the garden is 8x8 minus the house (4 cells) and the avatar cell');
  t.check(await p.locator('.witem:not([disabled])').count() === 3, 'a new player can use only the three always-open items');
  const x0 = await ev(() => xpTotal()), c0 = await ev(() => coins());
  await p.click('.witem[data-k=flower]'); await p.click('.wc[data-x="0"][data-y="0"]');
  t.check(await ev(() => worldCells()['0,0'].k) === 'flower', 'tapping an empty square places the selected item');
  await p.click('.witem[data-k=path]'); await p.click('.wc[data-x="0"][data-y="0"]');
  t.check(await ev(() => worldCells()['0,0'].k) === 'path', 'placing on a filled square replaces it');
  await p.click('.witem[data-k=erase], [data-k=erase]'); await p.click('.wc[data-x="0"][data-y="0"]');
  t.check(await ev(() => worldCells()['0,0'].k) === '', 'the remove tool clears a square');
  t.check(await ev(() => xpTotal()) === x0 && await ev(() => coins()) === c0, 'decorating gives no XP and no coins');
  t.check(await ev(() => { worldPlace(3, 3, 'flower'); worldPlace(4, 5, 'flower'); return !worldCells()['3,3'] && !worldCells()['4,5']; }), 'the house and the avatar squares cannot be built on');
  t.check(await ev(() => { worldPlace(1, 1, 'fountain'); return !worldCells()['1,1']; }), 'a locked item cannot be placed (even by calling the function)');
  await ev(() => { state.log.push({ id: 'sv1', type: 'done', habitId: 'x', attr: 'service', label: 'x', xp: 400, coins: 0, date: today(), ts: Date.now() }); worldPlace(1, 1, 'fountain'); });
  t.check(await ev(() => worldCells()['1,1'].k) === 'fountain', 'service level 4 (400 XP) unlocks the fountain');
  t.check(await ev(() => { worldPlace(2, 2, 'flower'); const c = worldCells()['2,2']; c.ts = Date.now() - 20 * 864e5; const it = worldItem('flower'); const a = worldStage(c, it);
    for (let d = 0; d < 12; d++) state.log.push({ id: 'g' + d, type: 'done', habitId: 'x', attr: 'work', label: 'x', xp: 5, coins: 0, date: addDays(today(), -d), ts: 1 }); return a === 0 && worldStage(c, it) === 2; }), 'plants grow with active days since planting');
  t.check(await ev(() => { const m = mergeStates({ world: { cells: { '5,5': { k: 'bush', ts: 10 } } } }, { world: { cells: { '5,5': { k: '', ts: 20 }, '6,6': { k: 'path', ts: 5 } } } }); return m.world.cells['5,5'].k === '' && m.world.cells['6,6'].k === 'path'; }), 'merging two devices keeps the newest change per square (removals included)');
  t.check(await ev(() => { const h = worldHouseStage(); return ['tent', 'hut', 'house'].includes(h); }) && await ev(() => worldHouseStage()) === 'tent', 'a beginner has a tent');
  await p.waitForSelector('.wavatar svg');
  t.check(await p.locator('.wavatar svg').count() === 1, 'your blank-faced character stands in front of the house');
  // visiting: the card carries only squares, item ids and growth stages; a friend's garden is read-only and sanitised
  const card = await ev(() => myCard());
  t.check(Array.isArray(card.wd) && card.wd.every(a => a.length === 4 && typeof a[2] === 'string') && card.hs === 'tent' && !/ts"/.test(JSON.stringify(card.wd)), 'my card carries the garden as [x, y, item id, stage] only');
  await ev(() => friendWorldModal({ friend_id: 'f1', name: '<img src=x onerror=window.__x=1>', card: { v: 1, xp: 10, ax: {}, char: { gender: 'm', skin: 0, robe: 0 }, eq: {}, ab: {}, sh: 0, hs: 'house', wd: [[0, 0, 'flower', 1], [9, 9, 'flower', 0], [1, 1, 'nope', 0], [3, 3, 'fruit', 2], [2, 2, 'fountain', 'x'], 'junk'] } }));
  await p.waitForSelector('.tm .wgrid');
  t.check(await p.locator('.tm .wgrid .wc').count() === 0 && await ev(() => window.__x === undefined), 'a friend garden has no tap targets and the name is escaped');
  t.check(await p.locator('.tm .wgrid > g[transform]').count() === 2 + 1, 'bad entries (outside the grid, unknown item, on the house) are ignored; valid ones are drawn');
  t.check(app.errors.length === 0, 'no page errors' + (app.errors[0] ? ': ' + app.errors[0] : ''));
};
