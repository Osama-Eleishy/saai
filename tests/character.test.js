/* Character page: two tabs (me / hero), gamified tiles, head covering always on for female, boxes in the shop. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'ch@b.co', { name: 'Ch', good: ['Walk'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'char');
  t.check(await p.locator('.tabseg button').count() === 2 && await p.locator('.stage .av').count() === 1, 'Character opens on "Me" with the hero stage');
  t.check(await p.locator('.atile').count() === 6 && await p.locator('.medal').count() >= 4 && await p.locator('.rank').count() >= 2, 'six area tiles, a medal shelf and the rank card');
  t.check(await p.locator('.doll').count() === 0 && await p.locator('.hstats').count() === 0, 'game stuff (equipment, stats) is not on the Me tab');
  t.check(await p.locator('[data-k=cover]').count() === 0, 'there is no head-covering yes/no option any more');
  const cov = await ev(() => ['m', 'f'].map(g => { state.char.gender = g; state.char.cover = false; return /M100 28 C66 28/.test(avatarSVG()); }));
  t.check(cov[0] === false && cov[1] === true, 'female avatar always wears the head covering, male never');
  await p.click('[data-a=charView][data-v=hero]'); await p.waitForSelector('.doll .dslot'); await p.waitForSelector('.hstats');
  t.check(await p.locator('.atile').count() === 0 && await p.locator('.hstats').count() === 1, 'Hero tab holds equipment, hero stats, abilities and shadows');
  await t.goTab(p, 'more');
  t.check(await p.locator('.morelist [data-v=gear]').count() === 0, 'gear is no longer under More');
  await t.goTab(p, 'shop');
  t.check(await p.locator('.tabseg button').count() === 2 && await p.locator('[data-a=buy]').count() >= 1 && await p.locator('[data-a=grBuy]').count() === 0, 'Shop opens on My rewards');
  await p.click('[data-a=shopView][data-v=adv]'); await p.waitForSelector('[data-a=grBuy]');
  t.check(await p.locator('[data-a=grBuy]').count() === 5 && await p.locator('[data-a=buy]').count() === 0, 'the Adventure shop sells the boxes');
  t.noErrors(app, 'no console errors'); await app.ctx.close();
};
