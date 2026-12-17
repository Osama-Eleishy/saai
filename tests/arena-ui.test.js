/* Arena screens: pick a friend, play against the bot, result without shaming, history kept, friend never told. */
module.exports = async (t) => {
  const be = new t.Backend();
  const A = await t.freshPlayer(t.browser, be, 'au1@b.co', { name: 'Alice', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const B = await t.freshPlayer(t.browser, be, 'au2@b.co', { name: 'Bob', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const a = A.page, b = B.page;
  await a.evaluate(() => { window.toast = () => {}; ui.duelDelay = 5; });
  await t.goTab(b, 'referral'); await b.waitForSelector('.codebox .code');
  const cb = (await b.textContent('.codebox .code')).trim(); await b.evaluate(() => profilePush(true));
  await t.goTab(a, 'adv'); await a.waitForSelector('.jhome .jt');
  t.check(await a.locator('[data-a=arenaOpen]').count() === 1 && await a.locator('.jt.soon').count() === 1, 'the Arena tile is active; only Raid Boss says coming soon');
  await a.click('[data-a=arenaOpen]'); await a.waitForFunction(() => /no friends/i.test(document.querySelector('.main').textContent));
  t.check(/no friends/i.test(await a.textContent('.main')), 'with no friends the Arena points to adding one');
  await t.goTab(a, 'friends'); await a.fill('#frCode', cb); await a.click('[data-a=frAdd]'); await a.waitForSelector('.frrow');
  await t.goTab(a, 'adv'); await a.waitForSelector('[data-a=duelStart]');
  t.check(/Bob/.test(await a.textContent('.main')), 'the friend list shows Bob with a Challenge button');
  const xp0 = await a.evaluate(() => xpTotal()), g0 = await a.evaluate(() => gold());
  await a.click('[data-a=duelStart]'); await a.waitForSelector('.stage .fgt.fme');
  t.check(await a.locator('.stage .fgt').count() === 2 && await a.locator('.stage .fav2 svg').count() === 2, 'two fighters are on stage, each with an avatar');
  const order = await a.evaluate(() => [...document.querySelectorAll('.stage .fgt b')].map(e => e.textContent));
  t.check(order[0] === 'Bob' && order[1] === 'Alice', 'the friend is on the left and you on the right');
  await a.click('[data-a=duelAct][data-id=strike]');
  await a.waitForFunction(() => ui.duel.log.some(e => e.w === 'foe') || ui.duel.done);
  t.check(await a.locator('.dlog div').count() >= 2, 'the move log shows your move and the bot answer');
  // play to the end
  for (let i = 0; i < 80 && !(await a.evaluate(() => ui.duel.done)); i++) {
    await a.waitForFunction(() => ui.duel.turn === 'me' || ui.duel.done);
    if (await a.evaluate(() => ui.duel.done)) break;
    await a.evaluate(() => { const d = ui.duel; const best = duelActs(d.me.abil).filter(x => duelCan(d.me, x)).sort((x, y) => (y.kind === 'damage') - (x.kind === 'damage'))[0]; document.querySelector(`[data-a=duelAct][data-id="${best.id}"]`).click(); });
  }
  const res = await a.evaluate(() => ({ done: ui.duel.done, hist: state.duels.length, round: ui.duel.round }));
  t.check(['win', 'lose', 'draw'].includes(res.done) && res.hist === 1 && res.round <= 31, 'the match ends and is saved once in the history');
  t.check(await a.locator('.dres').count() === 1 && !/lost|failed|lose|defeat|loser/i.test(await a.textContent('.dres')), 'the result message never shames');
  t.check(await a.evaluate(() => xpTotal()) === xp0 && await a.evaluate(() => gold()) === g0, 'no rewards: XP and gold are unchanged');
  await a.click('[data-a=duelsOpen]'); await a.waitForSelector('[data-a=duelOpen]');
  await a.click('[data-a=duelOpen]'); await a.waitForSelector('.tm .dlog');
  t.check(await a.locator('.tm .drd').count() >= 1 && /Bob/.test(await a.textContent('.tm h2')), 'history opens the details: rounds and moves');
  await a.evaluate(() => closeModal());
  // the friend is never told: his state and card are untouched
  t.check(await b.evaluate(() => (state.duels || []).length === 0 && state.log.length === 0), 'the friend has no trace of the match');
};
