/* Private good deed: several a day with a size, no text, no lifetime counter, nothing shared, no tracking. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'kh@b.co', { name: 'Kh', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.sec(p, 'khair');
  t.check(await p.locator('[data-a=khair]').count() === 4, 'the good-deed card has four size buttons');
  const x0 = await ev(() => xpReal()), c0 = await ev(() => coins());
  await p.click('[data-a=khair][data-s=routine]');
  t.check(await ev(() => xpReal()) === x0 + 10 && await ev(() => coins()) === c0 + 5, 'a small deed gives 10 XP and 5 coins (same as a routine habit)');
  const e = await ev(() => state.log.find(x => x.type === 'khair'));
  t.check(e && e.label === '' && e.attr === 'service' && e.diff === 'routine' && !e.habitId, 'the entry has no name or text, sits in the service area and keeps only its size');
  await p.click('[data-a=khair][data-s=challenging]');
  t.check(await ev(() => state.log.filter(x => x.type === 'khair').length) === 2 && await ev(() => xpReal()) === x0 + 10 + 35, 'more than one deed a day is allowed and the size sets the reward');
  await p.click('[data-a=khairUndo]');
  t.check(await ev(() => state.log.filter(x => x.type === 'khair').map(x => x.diff).join()) === 'routine' && await ev(() => xpReal()) === x0 + 10, 'undo takes back only the last one');
  for (let i = 0; i < 6; i++) await p.click('[data-a=khair][data-s=routine]', { force: true }).catch(() => {});
  t.check(await ev(() => state.log.filter(x => x.type === 'khair').length) === 5, 'a gentle cap of five a day');
  const body = await p.textContent('.main');
  t.check(!/streak|total deeds|إجمالي/i.test(body), 'no streak or lifetime counter is shown (only today)');
  t.check(!/accept|reward from God|ثواب|مقبول|يتقبل/i.test(body), 'no claim about divine acceptance');
  const card = await ev(() => JSON.stringify(myCard()));
  t.check(!/khair|good deed/i.test(card), 'the friend card does not contain it');
  await p.waitForTimeout(500);
  t.check(!JSON.stringify(be.events).match(/khair|deed/i), 'it is never sent as a usage event');
  t.check(await ev(() => lastEarnDate() === today()), 'it counts as a real action for the welcome-back logic');
  t.check(app.errors.length === 0, 'no page errors' + (app.errors[0] ? ': ' + app.errors[0] : ''));
};
