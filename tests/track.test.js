/* Usage events for the owner's dashboard: fixed names, nothing a player typed, never breaks the app. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.openApp(t.browser, be, { lang: 'en' }); const p = app.page;
  await t.signUp(p, 'tr@b.co'); await p.waitForSelector('.intro');
  await p.click('[data-a=introNext]'); await p.click('[data-a=introNext]'); await p.click('[data-a=introSkip]'); await p.waitForSelector('#obf');
  await t.createChar(p, { name: 'SecretName', good: ['SecretHabit'], bad: [] });
  await p.waitForSelector('.top'); await p.waitForTimeout(600);
  const names = be.events.map(e => e.name);
  t.check(names.includes('intro_done') && names.includes('char_created') && names.includes('app_open'), 'intro_done, char_created and app_open are logged: ' + names.join(','));
  t.check(!JSON.stringify(be.events).match(/Secret/), 'no habit name, player name or text is ever sent');
  const before = be.events.length;
  await p.evaluate(() => { track('app_open'); track('app_open'); });
  await p.waitForTimeout(300);
  t.check(be.events.length === before, 'app_open is throttled (not more than once per 30 minutes)');
  const bad = await p.evaluate(() => { const o = sb.rpc; sb.rpc = () => { throw new Error('boom'); }; try{ track('habit_added'); return 'ok'; }catch(e){ return 'threw'; } finally { sb.rpc = o; } });
  t.check(bad === 'ok', 'a failing event call never breaks the app');
  t.check(app.errors.length === 0, 'no page errors' + (app.errors[0] ? ': ' + app.errors[0] : ''));
};
