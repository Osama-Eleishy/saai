/* Logging for an earlier day: same rewards, marked late, undoable, never future, no story farming. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'bd@b.co', { name: 'Bd', good: ['Walk'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  t.check(await p.locator('#dayPick').count() === 1 && await p.locator('[data-a=dayNext]').isDisabled(), 'day bar shows today with "next" disabled');
  await p.locator('[data-a=dayPrev]').click();
  const d = await ev(() => viewDay());
  t.check(d === await ev(() => addDays(today(), -1)) && await p.locator('.dyn').count() === 1, 'previous day selected with a friendly banner');
  const xp0 = await ev(() => xpTotal());
  await p.locator('[data-a=good]').first().click();
  const e = await ev(() => state.log.find(x => x.type === 'done'));
  t.check(e.date === d && e.late === true && e.xp > 0, 'entry is dated to the chosen day, marked late, and earns the normal reward');
  t.check(await ev(() => xpTotal()) - xp0 === e.xp && await ev(() => todayEntries(state.habits[0].id, 'done').length) === 1, 'the chosen day shows its own progress');
  await p.locator('[data-a=dayToday]').click();
  t.check(await ev(() => todayEntries(state.habits[0].id, 'done').length) === 0, 'today is unaffected by a late entry');
  // picking a date via the input; the future is refused
  await ev(() => { const i = document.getElementById('dayPick'); i.value = addDays(today(), -3); i.dispatchEvent(new Event('change', { bubbles: true })); });
  t.check(await ev(() => viewDay()) === await ev(() => addDays(today(), -3)), 'date picker selects an earlier day');
  await ev(() => { const i = document.getElementById('dayPick'); i.value = addDays(today(), 2); i.dispatchEvent(new Event('change', { bubbles: true })); });
  t.check(await ev(() => viewDay()) === await ev(() => today()), 'a future date falls back to today');
  // late entries can be undone later; quit-habit flow works for a past day
  await ev(() => { ui.day = addDays(today(), -2); render(); });
  await p.locator('[data-a=resist]').first().click();
  const r = await ev(() => state.log.find(x => x.type === 'resist'));
  t.check(r && r.late && r.date === await ev(() => addDays(today(), -2)), 'resisting works for a past day');
  await ev(() => { ui.day = null; undo(state.log.find(x => x.type === 'resist').id); });
  t.check(await ev(() => !state.log.some(x => x.type === 'resist')), 'a late entry can be undone');
  // a late entry does not trigger the welcome-back bonus and respects the 5-steps-per-day story cap
  t.check(await ev(() => { ui.day = addDays(today(), -5); return maybeReturnBonus(); }) === false, 'no welcome-back bonus while logging a past day');
  const cap = await ev(() => { ui.day = addDays(today(), -4); for (let i = 0; i < 9; i++) state.log.push({ id: 'c' + i, ts: i, date: ui.day, type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 1, coins: 1, late: true }); return advEarned().by.work; });
  t.check(cap === 5, 'backdating cannot farm more than 5 story steps per day');
};
