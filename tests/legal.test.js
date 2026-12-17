/* Terms + privacy pages exist, are bilingual, and the app styles autofilled inputs in brand colours. */
const fs = require('fs'), path = require('path');
module.exports = async (t) => {
  const root = path.join(__dirname, '..');
  for (const f of ['terms.html', 'privacy.html']) {
    const h = fs.readFileSync(path.join(root, f), 'utf8');
    t.check(/data-l="ar"/.test(h) && /data-l="en"/.test(h), f + ' has Arabic and English versions');
    t.check(/delete|حذف/i.test(h) && (f === 'terms.html' || /Supabase/.test(h)), f + ' mentions deletion (and privacy names the data processor)');
    t.check(!/service_role|sb_secret/i.test(h), f + ' leaks no secrets');
  }
  const idx = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(root, 'css', 'app.css'), 'utf8');
  t.check(/:-webkit-autofill/.test(css) && /color-scheme:\s*dark/.test(css), 'autofill + color-scheme dark rules present');
  const be = new t.Backend();
  const app = await t.openApp(t.browser, be, { lang: 'en' }); const p = app.page;
  await p.waitForSelector('#authf');
  t.check(await p.evaluate(() => getComputedStyle(document.documentElement).colorScheme) === 'dark', 'color-scheme is dark');
  await p.click('[data-a=authTab][data-v=signup]');
  const hrefs = await p.$$eval('.agree a', a => a.map(x => x.getAttribute('href')));
  t.check(hrefs.length === 2 && hrefs.every(h => /\?lang=en$/.test(h)), 'consent links open in the current language');
  await p.click('[data-a=google]'); await t.settle(100);
  t.check(/tick/i.test(await p.textContent('#authmsg')), 'Google sign-up is also gated on consent');
  await p.click('[data-a=authTab][data-v=signin]');
  t.check(await p.locator('.agree').count() === 0, 'sign-in tab has no consent box');
  await t.signUp(p, 'l@b.co'); await p.waitForSelector('#obf');
  t.check(be.users['l@b.co'] !== undefined, 'sign-up succeeds once ticked');
  t.noErrors(app, 'no console errors on the auth flow'); await app.ctx.close();
};
