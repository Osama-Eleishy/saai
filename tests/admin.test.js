/* Owner dashboard (admin/index.html): closed to non-admins, shows stats and users to the admin. Mock data = our logic only. */
module.exports = async (t) => {
  const be = new t.Backend();
  const url = t.appUrl().replace('index.html', 'admin/index.html');
  const app = await t.openApp(t.browser, be, { lang: 'en' }); const p = app.page;
  await t.signUp(p, 'ad@b.co'); await p.waitForSelector('.intro');
  await p.goto(url); await p.waitForSelector('.adm .msg');
  t.check(/مش مسموح/.test(await p.textContent('.adm')) && await p.locator('.kpis').count() === 0, 'a signed-in player who is not an admin sees no numbers');
  t.check(await p.locator('meta[name=robots][content*=noindex]').count() === 1, 'the page asks search engines not to index it');
  // make this account an admin (server-side list) and reload
  const uid = Object.keys(be.users).length ? await p.evaluate(() => JSON.parse(localStorage.getItem('mock_session')).user.id) : null;
  be.admins.push(uid); await p.reload(); await p.waitForSelector('.kpis');
  t.check(await p.locator('.kpi').count() >= 4 && await p.locator('.light').count() === 4, 'admin sees the totals and four health lights');
  t.check(await p.locator('.funnel .fr').count() === 5 && await p.locator('.chart .col').count() === 2, 'funnel and daily chart are drawn');
  t.check((await p.textContent('.adm')).includes('أقل من 20'), 'a small-sample warning is shown when there are under 20 players');
  await p.click('[data-t=users]');
  t.check((await p.textContent('.adm table')).includes('os***@gmail.com') && !/@gmail\.com/.test((await p.textContent('.adm table')).replace('os***@gmail.com', '')), 'users tab shows masked emails only');
  await p.setViewportSize({ width: 390, height: 800 });
  t.check(await p.evaluate(() => document.documentElement.scrollWidth <= 392), 'fits a 390px phone without sideways scrolling of the page');
  await p.click('#out'); await p.waitForSelector('#lf');
  t.check(true, 'sign out returns to the login form');
  t.check(app.errors.length === 0, 'no page errors' + (app.errors[0] ? ': ' + app.errors[0] : ''));
};
