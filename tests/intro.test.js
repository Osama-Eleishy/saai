/* Intro: three skippable screens after the first sign-up, once, then the character form. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.openApp(t.browser, be, { lang: 'en' }); const p = app.page;
  await t.signUp(p, 'in@b.co');
  await p.waitForSelector('.intro');
  t.check(await p.locator('.intro .iart svg').count() === 1 && await p.locator('.idots i').count() === 3, 'after the first sign-up an intro screen shows a picture and three dots');
  t.check(await p.locator('#obf').count() === 0, 'the character form is not shown yet');
  const h1 = await p.textContent('.intro h2'); await p.click('[data-a=introNext]');
  const h2 = await p.textContent('.intro h2'); t.check(h1 !== h2 && await p.locator('.idots i.on').count() === 1, 'Next moves to the second screen');
  t.check(await p.locator('[data-a=introSkip]').count() === 1, 'every screen except the last has Skip');
  await p.click('[data-a=introNext]');
  t.check(await p.locator('[data-a=introSkip]').count() === 1 && /start/i.test(await p.textContent('.intro .acts')), 'the last screen has a single Let\'s start button');
  t.check(!/habit names|shame|مخزي/i.test(await p.textContent('.intro')) && await p.locator('.intro svg [r]').count() > 0, 'screens are pictures and short text');
  await p.click('[data-a=introSkip]'); await p.waitForSelector('#obf');
  t.check(await p.evaluate(() => state.intro === true), 'finishing the intro opens the character form and remembers it');
  await t.createChar(p, { name: 'In', good: ['Walk'], bad: [] });
  await p.waitForTimeout(800); await p.reload(); await p.waitForSelector('.top');
  t.check(await p.locator('.intro').count() === 0, 'the intro never shows again after sign-up');
  // skipping on the first screen works too, and an existing player is never shown it
  const app2 = await t.openApp(t.browser, be, { lang: 'ar' }); await t.signUp(app2.page, 'in2@b.co'); await app2.page.waitForSelector('.intro');
  await app2.page.click('[data-a=introSkip]'); await app2.page.waitForSelector('#obf');
  t.check(true, 'Skip on the first screen goes straight to the form');
  const m = await p.evaluate(() => { const L = JSON.parse(JSON.stringify(state)), R = JSON.parse(JSON.stringify(state)); L.intro = false; R.intro = true; return mergeStates(L, R).intro; });
  t.check(m === true, 'sync merge keeps "intro seen"');
};
