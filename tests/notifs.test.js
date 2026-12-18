/* Notifications: gold bell with a count in the header, a centre page, tap to go there, a settings switch. */
module.exports = async (t) => {
  const be = new t.Backend();
  const A = await t.freshPlayer(t.browser, be, 'nt@b.co', { name: 'Nt', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const p = A.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; Date.prototype.getHours = () => 10; render(); });
  t.check(await p.locator('header.top .bell').count() === 1, 'the header has a bell');
  t.check(/^1$/.test((await p.textContent('header.top .bell b')).trim()), 'a new player has one notification (welcome) shown as a count on the bell');
  const col = await p.evaluate(() => getComputedStyle(document.querySelector('.bell')).color);
  t.check(/^rgb\((2[0-9]{2}|1[5-9][0-9]),/.test(col), 'the bell is gold');
  await p.click('.bell'); await p.waitForSelector('.nrow');
  t.check(await ev(() => ui.tab) === 'notifs' && await p.locator('.nrow.new').count() === 1, 'tapping the bell opens the notifications page');
  // evening nudge appears only after the evening hour, never names a habit
  await ev(() => { Date.prototype.getHours = () => 20; render(); });
  t.check(await p.locator('.nrow').count() === 2 && !/Walk|Sugar/.test(await p.textContent('.nlist')), 'in the evening a gentle nudge appears, with no habit names');
  // tapping a notification marks it read and goes to its place
  await p.locator('.nrow', { hasText: /small step/i }).click();
  t.check(await ev(() => ui.tab) === 'home' && await ev(() => Object.keys(state.notif.read).some(k => k.startsWith('nudge:'))), 'tapping the nudge opens Today and marks it read');
  // acting removes the nudge (nothing is inferred from silence)
  await t.sec(p, 'build'); await p.locator('.round').nth(0).click();
  t.check(await ev(() => !notifList().some(n => n.id.startsWith('nudge:'))), 'after you log something the nudge is gone');
  t.check(await ev(() => notifList().some(n => n.id.startsWith('steps:'))), 'a real action gives a journey-steps notification');
  await ev(() => { openTab('notifs'); });
  await p.click('[data-a=notifAll]'); await p.waitForSelector('.nrow:not(.new)');
  t.check(await ev(() => notifUnread().length) === 0 && await p.locator('.bell b').count() === 0, 'mark all as read clears the count');
  // the settings switch
  await ev(() => openTab('settings')); await p.uncheck('[data-a=notifOn]');
  t.check(await ev(() => state.notif.on === false) && await p.locator('.bell').count() === 0, 'switching notifications off hides the bell');
  await ev(() => openTab('notifs'));
  t.check(/off/i.test(await p.textContent('.main')) && await p.locator('.nrow').count() === 0, 'the page says they are off');
  // sync: the on/off choice and read marks survive a reload
  await ev(() => flush && flush()); await p.waitForTimeout(800); await p.reload(); await p.waitForSelector('.hab, header.top');
  t.check(await ev(() => state.notif.on === false), 'the choice is saved with the player');
  // merge keeps both devices' read marks
  const m = await ev(() => { const L = JSON.parse(JSON.stringify(state)), R = JSON.parse(JSON.stringify(state)); L.notif = { on: true, read: { a: 1 } }; R.notif = { on: false, read: { b: 2 } }; return mergeStates(L, R).notif; });
  t.check(m.on === true && m.read.a === 1 && m.read.b === 2, 'sync merge unions the read marks');
};
