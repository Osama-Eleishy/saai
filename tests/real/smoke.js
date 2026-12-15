/* Real-world smoke test: the REAL supabase-js library against the saai-dev project (no mocks).
   Run in CI (needs internet): node tests/real/smoke.js
   Prereq: "Confirm email" is OFF in saai-dev. Creates a throw-away account each run. */
const { chromium } = require('playwright');
const path = require('path');
const APP = process.env.APP_URL || 'file://' + path.resolve(__dirname, '..', '..', 'index.html');
const { signUp, signIn, createChar, settle } = require('../lib');
let fails = 0; const check = (ok, m) => { console.log((ok ? '  PASS ' : '  FAIL ') + m); if(!ok) fails++; };
(async () => {
  const browser = await chromium.launch();
  const email = `ci+${Date.now()}@example.com`;
  const ctx = await browser.newContext(); await ctx.addInitScript(() => localStorage.setItem('saai_lang', 'en'));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(APP + '?env=dev');
  check(await page.evaluate(() => typeof supabase !== 'undefined' && typeof supabase.createClient === 'function'), 'the real supabase-js library loaded from the CDN');
  await signUp(page, email); await createChar(page, { name: 'CI', good: ['Walk'], bad: ['Sugar'] });
  await page.locator('.round').nth(0).click(); await settle(2500);
  await page.reload(); await page.waitForSelector('.hab', { timeout: 15000 });
  check((await page.textContent('.who b')) === 'CI', 'sign-up + character + action survive a reload (cloud save)');
  await page.click('[data-a=tab][data-v=settings]'); await page.click('[data-a=signout]'); await page.waitForSelector('#authf');
  check(await page.locator('[data-a=google]').count() === 1, 'Google button is present on the sign-in screen');
  await signIn(page, email); await page.waitForSelector('.hab', { timeout: 15000 });
  check(await page.evaluate(() => state.log.length >= 1), 'sign-in again restores the data');
  // delete the throw-away account through the real Edge Function, then make sure it can't sign in
  await page.click('[data-a=tab][data-v=settings]'); await page.click('[data-a=delAcc]'); await page.click('#cy');
  await page.waitForSelector('#authf', { timeout: 15000 });
  await page.click('[data-a=authTab][data-v=signin]'); await page.fill('input[name=email]', email); await page.fill('input[name=password]', 'secret1'); await page.click('#authf button[type=submit]'); await settle(2500);
  check(/Incorrect/i.test(await page.textContent('#authmsg')), 'deleted account (real Edge Function) can no longer sign in');
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
  await browser.close();
  if(fails){ console.log(fails + ' failed'); process.exit(1); } console.log('smoke OK');
})().catch(e => { console.error(e); process.exit(1); });
