/* Character page: two tabs (me / hero), gamified tiles, head covering always on for female, boxes in the shop. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'ch@b.co', { name: 'Ch', good: ['Walk'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'char');
  t.check(await p.locator('.jt').count() === 2 && await p.locator('.stage .av').count() === 0, 'Character opens on two tiles: Me and Hero');
  await t.sec(p, 'me');
  t.check(await p.locator('.stage .av').count() === 1 && await p.locator('.backbtn').count() === 1, 'Me opens with the hero stage and a back button');
  t.check(await p.locator('.atile').count() === 6 && await p.locator('.secbtn').count() === 2 && await p.locator('.medal').count() === 0 && await p.locator('.cardbtn').count() === 1, 'six area tiles; clothes and titles sit behind two tiles; the life card button is on top');
  t.check(await p.locator('.doll').count() === 0 && await p.locator('.hstats').count() === 0, 'game stuff (equipment, stats) is not on the Me tab');
  t.check(await p.locator('[data-k=cover]').count() === 0, 'there is no head-covering yes/no option any more');
  const cov = await ev(() => ['m', 'f'].map(g => { state.char.gender = g; state.char.cover = false; return /M100 28 C66 28/.test(avatarSVG()); }));
  t.check(cov[0] === false && cov[1] === true, 'female avatar always wears the head covering, male never');
  await p.click('[data-a=charBack]'); await p.click('[data-a=charView][data-v=hero]'); await p.waitForSelector('.doll .dslot'); await p.waitForSelector('.hstats');
  t.check(await p.locator('.atile').count() === 0 && await p.locator('.hstats').count() === 1, 'Hero tab holds equipment, hero stats, abilities and shadows');
  await t.goTab(p, 'more');
  t.check(await p.locator('.morelist [data-v=gear]').count() === 0, 'gear is no longer under More');
  await t.goTab(p, 'shop');
  t.check(await p.locator('.jt').count() === 4 && await p.locator('[data-a=buy]').count() === 0, 'Shop opens on four store tiles');
  await t.sec(p, 'treats');
  t.check(await p.locator('.backbtn').count() === 1 && await p.locator('[data-a=buy]').count() >= 1 && await p.locator('[data-a=grBuy]').count() === 0, 'Shop opens on My rewards');
  t.check(await p.locator('header.top .coins').count() === 0 && await p.locator('.card .row .coins').count() === 1, 'Shop: the coins moved from the header to sit beside the add-reward button');
  await p.click('[data-a=shopForm]'); t.check(await p.locator('.emojis button').count() >= 40, 'the reward form offers many icons'); await p.click('.modal [data-a=close]');
  await p.click('[data-a=shopBack]'); await p.click('[data-a=shopView][data-v=adv]'); await p.waitForSelector('[data-a=grBuy]');
  t.check(await p.locator('[data-a=grBuy]').count() === 5 && await p.locator('[data-a=buy]').count() === 0, 'the Adventure shop sells the boxes');
  t.check(await p.locator('.item.bx').count() === 5 && await p.locator('.item.bx .pb').count() === 5 && await p.locator('.card .row .coins').count() === 1, 'one box card per rarity, styled like the rewards, with gold progress');
  // --- titles: tap for details; the one-time XP gift is exact and never doubled
  await t.goTab(p, 'char'); await p.click('[data-a=charView][data-v=me]');
  const g0 = await ev(() => ({ x: xpTotal(), w: attrXp('work') }));
  await ev(() => { doGood(state.habits.find(h => h.type === 'good').id); });
  const g1 = await ev(() => ({ x: xpTotal(), w: attrXp('work'), n: state.log.filter(e => e.type === 'title').length }));
  t.check(g1.n === 1 && g1.x - g0.x === 10 + 20, 'first real action earns the "First Step" title with a one-time +20 XP gift');
  await ev(() => { checkTitles(); checkTitles(); });
  t.check(await ev(() => state.log.filter(e => e.type === 'title').length) === 1, 'a title gift is never granted twice');
  await p.click('[data-a=meSec][data-id=titles]'); await p.click('[data-a=titleOpen][data-id=first]');
  const tmTxt = await p.locator('.modal .tm').innerText();
  t.check(await p.locator('.modal .tm .rw .chip').count() === 1 && /20/.test(tmTxt), 'tapping a title shows its icon, description and reward');
  await p.click('.modal [data-a=titleEq]'); t.check(await ev(() => state.char.title) === 'first' && await p.locator('.mytitle').count() === 1, 'a title you earned can be worn and shows under your name');
  await p.click('[data-a=titleOpen][data-id=first]'); await p.click('.modal [data-a=close]');
  await p.click('[data-a=titleOpen][data-id=streak7]');
  t.check(await p.locator('.modal .tm .big svg').count() === 1 && await p.locator('.modal .tm .rw .chip').count() === 1, 'a locked title still explains what it takes and what it gives');
  await p.click('.modal [data-a=close]');
  // --- customize stays open while choosing
  await p.evaluate(() => { document.querySelector('details.custom').open = true; });
  await p.click('[data-k=skin][data-v="2"]');
  t.check(await ev(() => document.querySelector('details.custom').open), 'Customize look stays open after picking an option');
  t.check(await p.locator('details.custom summary').evaluate(e => getComputedStyle(e, '::marker').content !== 'normal' || getComputedStyle(e).listStyleType === 'none'), 'no arrow marker on Customize look');
  // --- avatar: no band across the male face; hero avatar shows equipped adventure gear
  const male = await ev(() => { state.char.gender = 'm'; return avatarSVG(); });
  t.check(!/C121 50 112 44/.test(male.replace(/\s+/g, ' ')) || /<ellipse cx="100" cy="66"/.test(male), 'male hair is part of the head shape');
  await t.sec(p, 'hero'); await p.waitForSelector('.doll .dslot');
  const base = await ev(() => avatarSVG('hero').length);
  const geared = await ev(async () => { const it = GEAR.items.find(x => x.slot === 'main'); state.gear.owned.push({ uid: 'tm1', item: it.id, lvl: 1 }); state.gear.equipped.main = ['tm1']; return avatarSVG('hero').length; });
  t.check(geared > base, 'an equipped piece is drawn on the hero avatar');
  t.check(await ev(() => !/<rect x="66" y="152"/.test(avatarSVG('hero'))), 'the hero avatar shows adventure gear only, not level gear');
  t.noErrors(app, 'no console errors'); await app.ctx.close();
};
