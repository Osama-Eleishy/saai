/* Sign-up / sign-in / sign-out / persistence / migration / offline / error messages */
const AR = /[؀-ۿ]/;
module.exports = async (t) => {
  const be = new t.Backend();

  // --- first device, Arabic ---
  let app = await t.openApp(t.browser, be, { lang: 'ar' }); let p = app.page;
  await p.waitForSelector('#authf');
  t.check(await p.getAttribute('html', 'dir') === 'rtl', 'login is the first screen (no language gate), rtl');
  t.check(await p.locator('.langbtn').count() === 0 && await p.locator('.authlogo').count() === 1, 'logo shown, no language chooser');
  t.check(await p.locator('.agree').count() === 0 && await p.locator('a[href^="terms.html"]').count() === 0, 'no terms/privacy on the sign-in tab');
  await t.fillAuth(p, 'bad', '123456'); t.check(/صحيح/.test(await p.textContent('#authmsg')), 'invalid email message');
  await t.fillAuth(p, 'a@b.co', 'x'); t.check(/ضعيفة/.test(await p.textContent('#authmsg')), 'short password message (client side)');
  await t.fillAuth(p, 'a@b.co', 'secret1'); await t.settle(250); t.check(/غير صحيحة/.test(await p.textContent('#authmsg')), 'unknown user -> wrong credentials message');
  await p.click('[data-a=authTab][data-v=signup]');
  t.check(await p.locator('.agree a[href^="terms.html"]').count() === 1 && await p.locator('.agree a[href^="privacy.html"]').count() === 1, 'sign-up tab shows terms + privacy links');
  await p.fill('input[name=email]', 'a@b.co'); await p.fill('input[name=password]', 'secret1'); await p.click('#authf button[type=submit]');
  t.check(/الشروط/.test(await p.textContent('#authmsg')) && be.users['a@b.co'] === undefined, 'sign-up blocked until the box is ticked');
  await t.fillAuth(p, 'a@b.co', 'secret1');
  await t.createChar(p, { name: 'سالم', good: ['مشي', 'قراءة'], bad: ['سكريات'] });
  await t.sec(p, 'build'); await p.locator('.round').nth(0).click(); await t.settle(900);
  const row = be.rows['u1'];
  t.check(row && row.data.char && row.data.char.name === 'سالم' && row.data.habits.length === 3 && row.data.log.filter(e => e.type !== 'title').length === 1, 'state saved to the backend (debounced)');
  t.check(row && row.rev >= 1, 'row has a revision number');
  await p.reload(); await p.waitForSelector('.jt'); t.check((await p.textContent('.who b')) === 'سالم', 'session persists after reload');
  await t.goTab(p, 'settings'); t.check(/a@b\.co/.test(await p.innerText('#app')), 'settings shows the account email');
  await p.click('[data-a=signout]'); await p.waitForSelector('#authf'); t.check(true, 'sign out -> auth screen');
  await t.fillAuth(p, 'a@b.co', 'wrongpass'); await t.settle(250); t.check(/غير صحيحة/.test(await p.textContent('#authmsg')), 'wrong password message');
  await p.click('[data-a=authTab][data-v=signup]'); await t.fillAuth(p, 'a@b.co', 'secret1'); await t.settle(250);
  t.check(/مسجّل قبل كده/.test(await p.textContent('#authmsg')), 'duplicate sign-up message');
  await p.click('[data-a=authTab][data-v=signin]'); await t.fillAuth(p, 'a@b.co', 'secret1'); await p.waitForSelector('.jt');
  t.check((await p.textContent('.who b')) === 'سالم', 'signing in again restores the data');
  t.noErrors(app, 'device 1: no console/page errors'); await app.ctx.close();

  // --- second device sees the same data; English auth form ---
  app = await t.openApp(t.browser, be, { lang: 'en' }); p = app.page;
  await p.waitForSelector('#authf');
  t.check(!AR.test(await p.innerText('#authf')), 'English auth form contains no Arabic');
  await t.signIn(p, 'a@b.co'); await p.waitForSelector('.jt');
  t.check((await p.textContent('.who b')) === 'سالم' && (await p.evaluate(() => state.habits.length)) === 3, 'device 2 loads the same character and habits');

  // --- offline falls back to the local cache with a warning ---
  await p.evaluate(() => { state.log.push({ id: 'zz', ts: 1, date: today(), type: 'done', habitId: state.habits[0].id, attr: 'health', label: 'x', xp: 5, coins: 1 }); save(); });
  await t.settle(900); be.netDown = true;
  await p.reload(); await p.waitForSelector('.jt'); await t.settle(300);
  t.check(await p.locator('.banner').count() > 0, 'offline: cached data shown with a warning banner');
  be.netDown = false;

  // --- reset deletes the backend row ---
  await p.reload(); await p.waitForSelector('.jt');
  await t.goTab(p, 'settings'); await p.click('[data-a=reset]'); await p.click('#cy');
  await t.toCharForm(p); t.check(!be.rows['u1'], 'reset deletes the backend row');
  await app.ctx.close();

  // --- legacy browser-only data is adopted on first sign-in ---
  app = await t.openApp(t.browser, be, { lang: 'ar', pre: () => {
    if(!localStorage.getItem('saai_v1_migrated') && !localStorage.getItem('saai_cache_u3')){
      localStorage.setItem('saai_v1', JSON.stringify({ version: 2, char: { name: 'قديم', gender: 'm', skin: 0, robe: 0 },
        habits: [{ id: 'h', name: 'مشي', type: 'good', attr: 'health', diff: 'routine', target: 1 }], log: [], shop: [], inventory: [], titles: [], reflections: {} }));
    } } });
  p = app.page; await t.signUp(p, 'm@b.co'); await p.waitForSelector('.jt');
  t.check((await p.textContent('.who b')) === 'قديم', 'legacy local data adopted on first login');
  t.check(await p.evaluate(() => localStorage.getItem('saai_v1')) === null, 'legacy key removed after migration');
  t.check(Object.values(be.rows).some(r => r.data.char && r.data.char.name === 'قديم'), 'legacy data uploaded to the backend');
  await app.ctx.close();

  // --- e-mail confirmation ON asks the user to confirm ---
  be.confirmOn = true; app = await t.openApp(t.browser, be, { lang: 'en' }); p = app.page;
  await t.signUp(p, 'c@b.co'); await t.settle(300);
  t.check(/confirmation email/i.test(await p.textContent('#authmsg')), 'confirm-email ON -> asks to confirm');
  await app.ctx.close(); be.confirmOn = false;

  // --- Google button asks Supabase for the google provider and returns to this page ---
  app = await t.openApp(t.browser, be, { lang: 'en' }); p = app.page; await p.waitForSelector('#authf');
  await p.click('[data-a=google]'); await t.settle(150);
  const oa = await p.evaluate(() => window.__oauth);
  t.check(oa && oa.provider === 'google' && /index\.html|\/$/.test(oa.options.redirectTo), 'Google button starts OAuth with provider=google');
  await app.ctx.close();

  // --- account deletion removes the sign-in account and the data ---
  app = await t.freshPlayer(t.browser, be, 'del@b.co', { name: 'Gone', good: ['Walk'] }); p = app.page; await t.settle(900);
  const delId = Object.keys(be.users).map(k => be.users[k]).find(u => u.email === 'del@b.co').id;
  t.check(!!be.rows[delId], 'account to delete has cloud data');
  await t.goTab(p, 'settings'); await p.click('[data-a=delAcc]'); await p.click('#cy'); await p.waitForSelector('#authf'); await t.settle(200);
  t.check(!be.users['del@b.co'] && !be.rows[delId], 'delete account: sign-in account and data are gone');
  t.check(/تم|اتحذف|deleted/i.test(await p.textContent('#authmsg')), 'delete account: friendly confirmation shown');
  await p.click('[data-a=authTab][data-v=signin]'); await t.fillAuth(p, 'del@b.co', 'secret1'); await t.settle(250);
  t.check(/Incorrect|غير صحيحة/.test(await p.textContent('#authmsg')), 'deleted account can no longer sign in');
  t.noErrors(app); await app.ctx.close();

  // --- password reset: request link, then set a new password after the email link ---
  app = await t.openApp(t.browser, be, { lang: 'en' }); p = app.page; await p.waitForSelector('#authf');
  await p.click('[data-a=forgot]'); await p.waitForSelector('#authf');
  t.check(await p.locator('input[name=password]').count() === 0, 'forgot screen asks for the email only');
  await p.fill('input[name=email]', 'bad'); await p.click('#authf button[type=submit]'); t.check(/valid/i.test(await p.textContent('#authmsg')), 'forgot: invalid email message');
  await p.fill('input[name=email]', 'a@b.co'); await p.click('#authf button[type=submit]'); await t.settle(200);
  t.check(await p.evaluate(() => window.__reset && window.__reset.email) === 'a@b.co', 'forgot: asks Supabase to send the reset email');
  t.check(/If that email/.test(await p.textContent('#authmsg')), 'forgot: neutral confirmation message');
  await p.click('[data-a=authTab][data-v=signin]'); await p.waitForSelector('input[name=password]');
  await p.evaluate(() => window.__fire('PASSWORD_RECOVERY')); await p.waitForSelector('#newpf');
  await p.fill('#newpf input[name=password]', '123'); await p.click('#newpf button[type=submit]'); t.check(/6 characters/.test(await p.textContent('#authmsg')), 'new password: too short is refused');
  await p.fill('#newpf input[name=password]', 'newsecret1'); await p.click('#newpf button[type=submit]'); await t.settle(300);
  t.check(await p.evaluate(() => window.__upd && window.__upd.password) === 'newsecret1', 'new password sent to Supabase');
  t.noErrors(app); await app.ctx.close();

  // reset link that comes back in another shape (?code=...) after we requested a reset still shows the new-password screen
  app = await t.openApp(t.browser, be, { lang: 'en', pre: () => { if(!sessionStorage.getItem('rp')){ sessionStorage.setItem('rp','1'); localStorage.setItem('saai_reset_pending', String(Date.now())); localStorage.setItem('mock_session', JSON.stringify({ user: { id: 'u1', email: 'a@b.co' } })); } }, query: '?code=abc' });
  await app.page.waitForSelector('#newpf'); t.check(true, 'reset link without #type=recovery still shows the new-password screen');
  await app.ctx.close();

  // --- supabase library missing ---
  app = await t.openApp(t.browser, be, { lang: 'ar', noLib: true }); p = app.page; await p.waitForSelector('.modal');
  t.check(/تعذّر تحميل/.test(await p.innerText('.modal')), 'library missing -> clear message'); await app.ctx.close();
};
