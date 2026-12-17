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
  await p.fill('#gf_m', 'Walk 3 times\nRun 2k\nRun 5k');
  t.check(await p.locator('#gf input[type=date]').count() === 0 && await p.locator('#gf_cal').isHidden(), 'the goal date is not the browser date input (brand calendar, closed at first)');
  await p.click('#gf_dbtn'); t.check(await p.locator('#gf_cal .cd:not([disabled])').count() >= 1, 'the goal calendar opens inline with future days enabled');
  const before = await ev(() => today());
  t.check(await p.locator('#gf_cal .cd[disabled]').count() > 0 || (await ev(() => new Date().getDate())) === 1, 'past days in the goal calendar are disabled');
  await p.locator('#gf_cal .cd:not([disabled])').nth(5).click();
  t.check(await p.locator('#gf_cal').isHidden() && await p.inputValue('#gf_t') === 'Run 5k', 'picking a date closes the calendar and keeps what you typed');
  await p.click('#gf button[type=submit]');
  const g = await ev(() => state.goals.find(x => x.title === 'Run 5k'));
  t.check(g && /^\d{4}-\d\d-\d\d$/.test(g.due) && g.due >= before, 'the chosen date is saved on the goal');
  t.check(g && g.attr === 'health' && g.milestones.length === 3 && g.diff === 'moderate', 'goal saved with area, steps and the default difficulty');
  const xp0 = await ev(() => xpTotal()), c0 = await ev(() => coins());
  await p.locator('input[data-a=goalMs]').first().check();
  t.check(await ev(() => goalPct(state.goals.find(x => x.title === 'Run 5k'))) === 33, 'ticking a step moves the progress');
  await p.locator('[data-a=goalDone]').first().click();
  t.check(await ev(() => !!state.goals.find(x => x.title === 'Run 5k').done || !!state.goals[0].done), 'a goal is finished only by an explicit tap');
  t.check(await ev(() => xpTotal()) === xp0 && await ev(() => coins()) === c0, 'finishing a goal with no work on it earns nothing (no create-and-finish farming)');
  t.check(await p.locator('input[name=hab]').count() === 0, 'goals no longer ask for linked habits');
  // work check-ins: once a day per goal, daily cap, levels, finish bonus after real work, undo
  const G = await ev(() => { const g = { id: 'w1', title: 'Work goal', attr: 'learning', diff: 'moderate', due: '', milestones: [], done: null, ts: Date.now() }; state.goals.push(g);
    ['w2', 'w3', 'w4'].forEach(i => state.goals.push({ id: i, title: i, attr: 'work', diff: 'routine', due: '', milestones: [], done: null, ts: Date.now() })); return goalLevel(g); });
  t.check(G.lvl === 1 && G.days === 0, 'a new goal starts at level 1');
  const x1 = await ev(() => xpReal()); await ev(() => goalWork('w1'));
  t.check(await ev(() => xpReal()) === x1 + 20, 'working on a goal gives its difficulty XP (moderate = 20) in its area');
  t.check(await ev(() => state.log.some(e => e.type === 'goal' && e.goalId === 'w1' && e.attr === 'learning')), 'the check-in is a real logged action in the goal area');
  await ev(() => goalWork('w1')); t.check(await ev(() => xpReal()) === x1 + 20, 'a second check-in for the same goal on the same day gives nothing');
  await ev(() => { goalWork('w2'); goalWork('w3'); goalWork('w4'); });
  t.check(await ev(() => state.log.filter(e => e.type === 'goal' && e.date === today()).length) === 3, 'at most 3 goals count per day');
  const U = await ev(() => { const e = state.log.filter(e => e.type === 'goal').at(-1); undo(e.id); return state.log.some(x => x.id === e.id); });
  t.check(U === false, 'a check-in can be undone the same day');
  await ev(() => { const g = state.goals.find(x => x.id === 'w1'); [-1, -2, -3].forEach(d => state.log.push({ id: 'z' + d, type: 'goal', goalId: 'w1', attr: 'learning', label: 'x', xp: 20, coins: 10, date: addDays(today(), d), ts: 1 })); });
  t.check(await ev(() => goalLevel(state.goals.find(x => x.id === 'w1')).lvl) === 2, '4 days of work reach level 2 (level 2 starts at 3 days)');
  const x2 = await ev(() => xpReal()); await ev(() => goalFinish(state.goals.find(x => x.id === 'w1')));
  t.check(await ev(() => xpReal()) === x2 + 60, 'finishing after real work gives a one-time bonus (3 x the difficulty XP)');
  await ev(() => { const g = state.goals.find(x => x.id === 'w1'); g.done = null; goalFinish(g); });
  t.check(await ev(() => state.log.filter(e => e.type === 'gfin' && e.goalId === 'w1').length) === 1, 'the finish bonus can never be paid twice');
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
