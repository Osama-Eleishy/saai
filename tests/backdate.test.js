/* Logging for an earlier day: same rewards, marked late, undoable, never future, no story farming. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'bd@b.co', { name: 'Bd', good: ['Walk'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.sec(p, 'build');
  t.check(await p.locator('[data-a=dayOpen]').count() >= 1 && await p.locator('[data-a=dayNext]').isDisabled(), 'day bar shows today with "next" disabled');
  await p.locator('[data-a=dayPrev]').click();
  const d = await ev(() => viewDay());
  t.check(d === await ev(() => addDays(today(), -1)) && await p.locator('.dyn').count() === 1, 'previous day selected with a friendly banner');
  const xp0 = await ev(() => xpReal());
  await p.locator('[data-a=good]').first().click();
  const e = await ev(() => state.log.find(x => x.type === 'done'));
  t.check(e.date === d && e.late === true && e.xp > 0, 'entry is dated to the chosen day, marked late, and earns the normal reward');
  t.check(await ev(() => xpReal()) - xp0 === e.xp && await ev(() => todayEntries(state.habits[0].id, 'done').length) === 1, 'the chosen day shows its own progress');
  await p.locator('[data-a=dayToday]').click();
  t.check(await ev(() => todayEntries(state.habits[0].id, 'done').length) === 0, 'today is unaffected by a late entry');
  // picking a date in the brand calendar; future days are disabled
  await p.locator('[data-a=dayOpen]').first().click();
  t.check(await p.locator('.cal').count() === 1 && await p.locator('.cal .cd:not([disabled])').count() > 0 && await p.locator('input[type=date]').count() === 0, 'custom calendar opens (no native date input)');
  const three = await ev(() => addDays(today(), -3));
  if(await ev(() => addDays(today(), -3).slice(0, 7) !== today().slice(0, 7))) await p.locator('[data-a=calMonth][data-v="-1"]').click();
  await p.locator('[data-a=calPick][data-v="' + three + '"]').click();
  t.check(await ev(() => viewDay()) === three && await p.locator('.cal').count() === 0, 'calendar selects an earlier day and closes');
  await p.locator('[data-a=dayOpen]').first().click();
  t.check(await p.locator('.cal .cd.sel').count() === 1 && await p.locator('[data-a=calMonth][data-v="1"]').isDisabled(), 'selected day highlighted; cannot browse into the future');
  t.check(await ev(() => document.querySelectorAll('.cal .cd:disabled').length === (new Date(Number(today().slice(0,4)), Number(today().slice(5,7)), 0).getDate() - Number(today().slice(8)))), 'days after today are disabled');
  await p.locator('[data-a=calToday]').click();
  t.check(await ev(() => viewDay()) === await ev(() => today()), 'calendar "today" returns to today');
  // late entries can be undone later; quit-habit flow works for a past day
  await t.sec(p, 'quit');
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
