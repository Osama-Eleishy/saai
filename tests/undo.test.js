/* Tap again to undo; one-month limit for logging back; coins hidden on the habits page. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'un@b.co', { name: 'Un', good: ['Walk', 'Read'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; state.habits[1].target = 3; render(); });
  t.check(await p.locator('header.top .coins').count() === 0, 'coins are not shown on the habits page');
  const xp0 = await ev(() => xpReal());
  await t.sec(p, 'build'); await p.locator('.hab').nth(0).locator('.round').click();
  t.check(await ev(() => xpReal()) > xp0 && await p.locator('.hab.done').count() === 1, 'tap marks the habit done');
  await p.locator('.hab').nth(0).locator('.round').click();
  t.check(await ev(() => xpReal()) === xp0 && await p.locator('.hab.done').count() === 0 && await ev(() => state.log.filter(e => e.type !== "title").length) === 0, 'tapping the check again undoes it (xp and coins back)');
  await p.locator('.hab').nth(1).locator('.round').click(); await p.locator('.hab').nth(1).locator('.round').click();
  t.check(await ev(() => state.log.filter(e => e.type !== "title").length) === 2 && await p.locator('.chip.cnt').count() === 1, 'multi-count habit shows a tappable counter');
  await p.locator('.chip.cnt').click();
  t.check(await ev(() => state.log.filter(e => e.type !== "title").length) === 1, 'tapping the counter removes one count');
  await t.sec(p, 'quit'); await p.locator('[data-a=resist]').click();
  t.check(await ev(() => state.log.filter(x => x.type === 'resist').length) === 1, 'resist recorded');
  await p.locator('[data-t=resist]').click();
  t.check(await ev(() => state.log.filter(x => x.type === 'resist').length) === 0, 'tapping "resisted" again undoes it');
  await p.locator('[data-a=slip]').click();
  t.check(await ev(() => state.log.filter(x => x.type === 'slip').length) === 1, 'slip recorded');
  await p.locator('[data-t=slip]').click();
  t.check(await ev(() => state.log.filter(x => x.type === 'slip').length) === 0, 'a slip can be undone');
  // one-month limit
  const lim = await ev(() => { ui.day = addDays(today(), -100); return { v: viewDay(), m: minDay(), n: daysBetween(minDay(), today()) }; });
  t.check(lim.v === lim.m && lim.n === 30, 'far past days clamp to 30 days back');
  await ev(() => render());
  t.check(await p.locator('[data-a=dayPrev]').first().isDisabled(), 'previous-day arrow stops at the limit');
  await ev(() => { ui.day = null; render(); });
  await p.locator('[data-a=dayOpen]').first().click();
  for (let i = 0; i < 3; i++) { const b = p.locator('[data-a=calMonth][data-v="-1"]'); if (await b.isDisabled()) break; await b.click(); }
  t.check(await p.locator('[data-a=calMonth][data-v="-1"]').isDisabled(), 'calendar cannot go back past the limit month');
  const open = await p.$$eval('.cal .cd:not([disabled])', a => a.map(x => x.dataset.v));
  const min = await ev(() => minDay());
  t.check(open.length > 0 && open.every(d => d >= min), 'no enabled calendar day is older than 30 days');
  await ev(() => closeModal());
  await ev(() => { ui.tab = 'report'; render(); });
  t.check(await p.locator('header.top .coins').count() === 1, 'coins stay visible on other pages');
  t.noErrors(app, 'no console errors'); await app.ctx.close();
};
