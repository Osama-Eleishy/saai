/* Private good deed: one tap a day, no text, no counter, nothing shared, no tracking. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'kh@b.co', { name: 'Kh', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  t.check(await p.locator('[data-a=khair]').count() === 1, 'Today has a single good-deed button');
  const x0 = await ev(() => xpReal()), c0 = await ev(() => coins());
  await p.click('[data-a=khair]');
  t.check(await ev(() => xpReal()) === x0 + 10 && await ev(() => coins()) === c0 + 5, 'one tap gives a small fixed reward (10 XP, 5 coins)');
  const e = await ev(() => state.log.find(x => x.type === 'khair'));
  t.check(e && e.label === '' && e.attr === 'service' && !e.habitId, 'the entry has no name or text and sits in the service area');
  await p.click('[data-a=khair]');
  t.check(await ev(() => state.log.filter(x => x.type === 'khair').length) === 0 && await ev(() => xpReal()) === x0, 'tapping again the same day takes it back (no second reward)');
  await p.click('[data-a=khair]'); await p.click('[data-a=khair]'); await p.click('[data-a=khair]');
  t.check(await ev(() => state.log.filter(x => x.type === 'khair').length) === 1, 'never more than one per day, however many taps');
  const body = await p.textContent('.main');
  t.check(!/\d+\s*(deeds|good deeds|مرة)|streak/i.test(body.replace(/Recorded today/, '')), 'no counter or streak is shown');
  t.check(!/accept|reward from God|ثواب|مقبول|يتقبل/i.test(body), 'no claim about divine acceptance');
  const card = await ev(() => JSON.stringify(myCard()));
  t.check(!/khair|good deed/i.test(card), 'the friend card does not contain it');
  await p.waitForTimeout(500);
  t.check(!JSON.stringify(be.events).match(/khair|deed/i), 'it is never sent as a usage event');
  t.check(await ev(() => lastEarnDate() === today()), 'it counts as a real action for the welcome-back logic');
  t.check(app.errors.length === 0, 'no page errors' + (app.errors[0] ? ': ' + app.errors[0] : ''));
};
