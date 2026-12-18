/* Real-world smoke test: the REAL supabase-js library against the saai-dev project (no mocks).
   Run in CI (needs internet): node tests/real/smoke.js
   Prereq: "Confirm email" is OFF in saai-dev. Creates a throw-away account each run. */
const { chromium } = require('playwright');
const path = require('path');
const lib = require('../lib'); const { signUp, signIn, createChar, settle } = lib;
let fails = 0; const check = (ok, m) => { console.log((ok ? '  PASS ' : '  FAIL ') + m); if(!ok) fails++; };
(async () => {
  await lib.serve(); const APP = lib.appUrl();
  const browser = await chromium.launch();
  const email = `ci+${Date.now()}@example.com`;
  const ctx = await browser.newContext(); await ctx.addInitScript(() => localStorage.setItem('saai_lang', 'en'));
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto(APP + '?env=dev');
  check(await page.evaluate(() => typeof supabase !== 'undefined' && typeof supabase.createClient === 'function'), 'the real supabase-js library loaded from the CDN');
  await signUp(page, email); await createChar(page, { name: 'CI', good: ['Walk'], bad: ['Sugar'] });
  await lib.sec(page, 'build'); await page.locator('.round').nth(0).click(); await settle(2500);
  await page.reload(); await page.waitForSelector('.jt', { timeout: 15000 });
  check((await page.textContent('.who b')) === 'CI', 'sign-up + character + action survive a reload (cloud save)');
  await lib.goTab(page, 'settings'); await page.click('[data-a=signout]'); await page.waitForSelector('#authf');
  check(await page.locator('[data-a=google]').count() === 1, 'Google button is present on the sign-in screen');
  await signIn(page, email); await page.waitForSelector('.jt', { timeout: 15000 });
  check(await page.evaluate(() => state.log.length >= 1), 'sign-in again restores the data');
  // friends / invites RPCs against the real dev database (account is deleted right after)
  await lib.goTab(page, 'referral'); await page.waitForSelector('.codebox .code', { timeout: 15000 });
  check(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test((await page.textContent('.codebox .code')).trim()), 'real my_profile: invite code is created');
  await page.click('[data-a=refTab][data-v=enter]'); await page.fill('#refCode', 'ZZZZ-ZZZZ'); await page.click('[data-a=refSend]');
  await page.waitForFunction(() => /doesn't exist/.test((document.getElementById('refMsg') || {}).textContent || ''), null, { timeout: 15000 }).catch(async e => { console.log('DEBUG refMsg=', await page.evaluate(() => [document.getElementById('refMsg') && document.getElementById('refMsg').textContent, ui.tab, document.querySelector('.main') && document.querySelector('.main').innerText.slice(0, 300)])); throw e; });
  check(true, 'real referral_claim: unknown code is refused');
  check(await page.evaluate(() => profilePush(true).then(() => true)), 'real profile_sync accepts the card');
  // dashboard functions against the real dev database: events are accepted, admin data is closed to non-admins
  const ev = await page.evaluate(async () => ({ ok: await sb.rpc('log_event', { p_name: 'app_open', p_props: {} }), bad: await sb.rpc('admin_overview', { p_days: 7 }), adm: await sb.rpc('is_admin'), usr: await sb.rpc('admin_users') }));
  check(!ev.ok.error, 'real log_event accepts an event');
  check(ev.adm.data === false, 'real is_admin is false for a normal player');
  check(/forbidden/.test((ev.bad.error || {}).message || '') && /forbidden/.test((ev.usr.error || {}).message || ''), 'real admin_overview and admin_users refuse a non-admin');
  // delete the throw-away account through the real Edge Function, then make sure it can't sign in
  await lib.goTab(page, 'settings'); await page.click('[data-a=delAcc]'); await page.click('#cy');
  await page.waitForSelector('#authf', { timeout: 15000 });
  await page.click('[data-a=authTab][data-v=signin]'); await page.fill('input[name=email]', email); await page.fill('input[name=password]', 'secret1'); await page.click('#authf button[type=submit]'); await settle(2500);
  check(/Incorrect/i.test(await page.textContent('#authmsg')), 'deleted account (real Edge Function) can no longer sign in');
  check(errors.length === 0, 'no page errors' + (errors.length ? ': ' + errors[0] : ''));
  await browser.close();
  if(fails){ console.log(fails + ' failed'); process.exit(1); } console.log("smoke OK"); lib.stopServe(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
