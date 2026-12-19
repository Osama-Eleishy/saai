/* Adventure page: back to places, free re-entry, quests tab with needs/rewards, campaign-only rewards, no coins in the header. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'a2@b.co', { name: 'A2', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && GEAR);
  t.check(await p.locator('header.top .coins').count() === 0 && await p.locator('.main [data-a=tab][data-v=gear]').count() === 0, 'no coins in the header and no gear link on the adventure page');
  t.check(await p.locator('.jhome .jt').count() === 4 && await p.locator('.achips2').count() === 0, 'journey home has four tiles and no steps card (it lives inside the world map)');
  // stuck in a place with no steps: you can always go back, and coming back in is free
  await ev(() => { state.adventure.pos = 'n02'; state.adventure.visited = ['n02', 'n10', 'n11']; state.adventure.spent = []; state.adventure.pos = 'n11'; ui.advView = 'story'; render(); });
  t.check(await p.locator('[data-a=advGo]').first().isDisabled(), 'the place needs a step you do not have');
  await p.locator('[data-a=advHub]').first().click();
  t.check(await ev(() => state.adventure.pos) === 'n02', 'back to places returns to the hub');
  t.check(!(await t.ptLocked(p, 'c_work')), 'entering a place spends no step');
  await t.ptEnter(p, 'c_work');
  t.check(await ev(() => state.adventure.pos === 'n11' && state.adventure.spent.length === 0), 'free re-entry spends no step');
  t.check(await p.locator('[data-a=advHub]').count() >= 1, 'the back button shows inside a place');
  await ev(() => { state.char.faith = 'other'; state.adventure.pos = 'n02'; ui.advView = 'home'; ui.mapRegion = null; render(); }); await p.click('[data-a=advWorld]');
  t.check(await p.locator('.wmap').count() === 1 && await p.locator('[data-a=advHome]').count() === 1, 'World map opens from the home tile and has a way back');
  await ev(() => { state.adventure.pos = 'n11'; ui.advView = 'story'; render(); }); await p.locator('[data-a=advHub]').first().click(); await t.ptEnter(p, 'c_work'); await ev(() => { state.adventure.pos = 'n02'; ui.advView = 'story'; render(); });
  await ev(() => { state.adventure.pos = 'n02'; ui.advView = 'story'; render(); });
  t.check(await p.locator('[data-a=advHub]').count() === 0, 'no back button on the hub itself');
  // the quest list of a region
  await ev(() => { ui.advView = 'map'; ui.mapRegion = 0; ui.rgList = true; render(); });
  t.check(await p.locator('.qrow').count() === 12 && await p.locator('.qrow [data-a=advQuest]:disabled').count() === 5 && await p.locator('[data-a=advQuest][data-id=n11]').isEnabled(), 'seven main and three side quests; only the five side quests are locked at the start');
  t.check(await p.locator('.qgrp').count() === 2 && await p.locator('.qrow .qdesc').count() === 12, 'main and side groups, each quest has a description');
  const spring = p.locator('.qrow').first();
  t.check(await spring.locator('.rw-gold').count() === 1 && await spring.locator('.rw-lamp').count() === 1 && await spring.locator('.qchips .chip.a-health').count() === 1, 'a main quest shows its steps need and its rewards (gold + lantern)');
  const sq = p.locator('.qrow:has([data-id=s1])');
  t.check(await sq.locator('.qchips .chip').count() >= 3 && /Vitality|الحيوية/.test(await sq.innerText()), 'a side quest shows its stat need and its gold and gear');
  t.check(await p.locator('.qrow').filter({ hasText: /Ember|الجمر/ }).count() === 0, 'region 2 quests stay hidden until you reach that region');
  // start a quest once its need is met by real progress
  await ev(() => { for (let i = 0; i < 20; i++) state.log.push({ id: 'h' + i, ts: i, date: addDays(today(), -i), type: 'done', habitId: 'h', attr: 'health', label: 'x', xp: 20, coins: 5 }); render(); });
  const before = await ev(() => ({ xp: xpTotal(), c: coins(), g: gold(), own: state.gear.owned.length, lvl: levelInfo(xpTotal()).lvl }));
  await p.locator('[data-a=advQuest][data-id=s1]').click();
  t.check(await ev(() => state.adventure.pos) === 's1' && await p.locator('.adv-story').count() === 1, 'starting a quest opens it in the story view');
  await ev(() => { advCollect({ type: 'trial', id: 's1' }); render(); });
  await p.locator('[data-a=advHub]').first().click();   // leaving a won quest pays it out
  const after = await ev(() => ({ xp: xpTotal(), c: coins(), g: gold(), own: state.gear.owned.filter(o => o.src === 'quest').length, lvl: levelInfo(xpTotal()).lvl, pos: state.adventure.pos }));
  t.check(after.g - before.g === 15 && after.own === 1 && after.pos === 'n02', 'a won quest gives gold and a gear piece');
  t.check(after.xp === before.xp && after.c === before.c && after.lvl === before.lvl, 'quest rewards never change XP, coins or level (campaign only)');
  await ev(() => { state.adventure.pos = 's1'; ui.advView = 'story'; render(); }); await p.click('[data-c=back]');
  t.check(await ev(() => advGoldBonus() === 15 && state.gear.owned.filter(o => o.src === 'quest').length === 1), 'rewards are one-time');
  await ev(() => { ui.advView = 'map'; ui.mapRegion = 0; ui.rgList = true; render(); });
  t.check(await p.locator('.qrow.qd').count() === 1 && await p.locator('.qrow.qd .qlore').count() === 1, 'a finished quest is marked done and keeps its journal page');
  // ability offer from finishing a region
  const ab0 = await ev(() => abOfferCount('active', 1));
  await ev(() => { advCollect(ADV.byId.n15.bonus); });
  t.check(await ev(() => abOfferCount('active', 1)) === ab0 + 1 && await ev(() => levelInfo(xpTotal()).lvl) === before.lvl, 'finishing the region adds an ability offer without touching the level');
  // merge keeps what was visited
  t.check(await ev(() => mergeStates(normalize({ adventure: { visited: ['a'] } }), { adventure: { pos: null, items: [], spent: [], visited: ['b'] } }).adventure.visited.sort().join()) === 'a,b', 'visited places merge as a union');
  // English
  await ev(() => { lang = 'en'; ui.advView = 'map'; ui.mapRegion = 0; ui.rgList = true; render(); });
  t.check(!/[؀-ۿ]/.test(await p.locator('.qrow').first().innerText()), 'quests are fully translated');
  t.noErrors(app, 'no console errors'); await app.ctx.close();
};
