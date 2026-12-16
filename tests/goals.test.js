/* Goals: own direction, explicit progress, no shaming, sync-safe merge. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'gl@b.co', { name: 'Gl', quest: 'Learn plumbing', good: ['Walk'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  t.check(await ev(() => state.goals.length) === 1 && await ev(() => state.goals[0].title) === 'Learn plumbing', 'the onboarding goal becomes the first goal');
  t.check(await p.locator('.main [data-a=tab][data-v=goals]').count() >= 1, 'Today shows a direction card linking to goals');
  await t.goTab(p, 'goals');
  await p.click('[data-a=goalForm]');
  await p.fill('#gf_t', 'Run 5k'); await p.locator('#gf .achips .opt').first().click();
  await p.fill('#gf_m', 'Walk 3 times\nRun 2k\nRun 5k'); await p.locator('#gf input[name=hab]').first().check();
  t.check(await p.locator('#gf input[type=date]').count() === 0 && await p.locator('#gf_cal').isHidden(), 'the goal date is not the browser date input (brand calendar, closed at first)');
  await p.click('#gf_dbtn'); t.check(await p.locator('#gf_cal .cd:not([disabled])').count() >= 1, 'the goal calendar opens inline with future days enabled');
  const before = await ev(() => today());
  t.check(await p.locator('#gf_cal .cd[disabled]').count() > 0 || (await ev(() => new Date().getDate())) === 1, 'past days in the goal calendar are disabled');
  await p.locator('#gf_cal .cd:not([disabled])').nth(5).click();
  t.check(await p.locator('#gf_cal').isHidden() && await p.inputValue('#gf_t') === 'Run 5k', 'picking a date closes the calendar and keeps what you typed');
  await p.click('#gf button[type=submit]');
  const g = await ev(() => state.goals.find(x => x.title === 'Run 5k'));
  t.check(g && /^\d{4}-\d\d-\d\d$/.test(g.due) && g.due >= before, 'the chosen date is saved on the goal');
  t.check(g && g.attr === 'health' && g.milestones.length === 3 && g.habitIds.length === 1, 'goal saved with area, steps and linked habit');
  const xp0 = await ev(() => xpTotal()), c0 = await ev(() => coins());
  await p.locator('input[data-a=goalMs]').first().check();
  t.check(await ev(() => goalPct(state.goals.find(x => x.title === 'Run 5k'))) === 33, 'ticking a step moves the progress');
  await p.locator('[data-a=goalDone]').first().click();
  t.check(await ev(() => !!state.goals.find(x => x.title === 'Run 5k').done || !!state.goals[0].done), 'a goal is finished only by an explicit tap');
  t.check(await ev(() => xpTotal()) === xp0 && await ev(() => coins()) === c0, 'goals never change XP or coins');
  // no inference from silence + no shaming for passed dates
  const txt = await ev(() => { state.goals.push({ id: 'old', title: 'Old', attr: 'work', due: addDays(today(), -10), milestones: [], habitIds: [], done: null }); render(); return document.body.innerText; });
  t.check(await ev(() => !state.goals.find(x => x.id === 'old').done) && !/late|overdue|failed|missed|فشل|اتأخرت|متأخر/i.test(txt), 'a passed date is neither completion nor shame');
  // merge
  const m = await ev(() => { const L = JSON.parse(JSON.stringify(state)), R = JSON.parse(JSON.stringify(state));
    L.goals = [{ id: 'g1', title: 'A', attr: 'work', milestones: [{ id: 'm1', text: 'x', done: true }, { id: 'm2', text: 'y', done: false }], habitIds: [], done: null }];
    R.goals = [{ id: 'g1', title: 'A', attr: 'work', milestones: [{ id: 'm1', text: 'x', done: false }, { id: 'm2', text: 'y', done: true }], habitIds: [], done: '2026-01-01' }, { id: 'g2', title: 'B', attr: 'work', milestones: [], habitIds: [], done: null }];
    R.tomb = ['g2']; const o = mergeStates(L, R); const a = o.goals.find(x => x.id === 'g1'); return { n: o.goals.length, ms: a.milestones.every(q => q.done), done: a.done }; });
  t.check(m.n === 1 && m.ms && m.done === '2026-01-01', 'goals merge: ticked steps and finish stay, deleted goals stay deleted');
};
