/* The Journey tab: steps are earned from real actions (max 5/day), spent on choices, rewards are campaign-only. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'adv@b.co', { name: 'Adv', good: ['Walk 20 minutes', 'Read two pages', 'Call a friend'], bad: ['Sugar'] });
  const p = app.page; const ev = f => p.evaluate(f);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && ADV.byId.r2_02 && document.querySelector('.jhome'));
  t.check(await p.locator('.jhome .jt').count() === 4 && await p.locator('.advseg').count() === 0 && await p.locator('.achips2').count() === 0, 'the Journey opens on a home page with four tiles, no tabs and no steps card');
  await p.click('[data-a=advWorld]'); await p.waitForSelector('.faith'); t.check(await p.locator('.faith .btn.gold').count() === 1 && /Islam|الإسلام/.test(await p.locator('.faith .btn.gold').innerText()), 'the first time the world map opens it asks for the faith, Islam is the default'); await p.click('[data-a=faithPick][data-v=other]'); await p.click('[data-a=faithGo]'); await p.waitForSelector('.wmap'); t.check(await p.locator('.wmap path.wr.open').count() === 1 && await p.locator('.wmap path.wr.locked').count() === 1 && await p.locator('.wmap .wl').count() === 21 && await p.locator('.wmap .wl.myst').count() === 1, 'the Journey opens on the world map: 20 regions, only the first open, Ember Hills locked by level, and a Mystery region');
  await p.locator('.wr').nth(0).dispatchEvent('click'); await p.waitForSelector('.adv-story');
  t.check(await p.locator('.adv-story .scene .actor svg').count() === 1 && await p.locator('.adv-story .scene .replay').count() === 1, 'the story scene shows your hero and a replay button');
  t.check((await p.locator('.adv-story').textContent()).length > 20, 'Journey tab shows the first story node (content loaded over fetch)');
  t.check(await p.locator('.adv-story .scene > svg').count() === 1 && await ev(() => ADV.nodes.every(n => typeof ART[n.art] === 'function')), 'every story node has an illustration (inline SVG)');
  t.check(await ev(() => ADV.nodes.every(n => !/<(text|image|use|line|polyline)\b/i.test(advScene(n)))), 'illustrations are plain shapes only (no text/images/face-drawing elements)');
  t.check(await p.locator('.adv-story .scene.play').count() === 1, 'opening the Journey plays the 3-second scene animation once');
  await p.emulateMedia({ reducedMotion: 'reduce' }); await ev(() => { ui.playNode = state.adventure.pos || ADV.start; render(); });
  t.check(await p.evaluate(() => { const e = document.querySelector('.scene.play .gl, .scene.play .sway'); return !e || getComputedStyle(e).animationName === 'none'; }), 'reduced-motion users get a still image');
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  // free first step, no step needed
  await p.click('[data-a=advGo]'); await p.waitForSelector('.pt[data-c=c_health]');
  t.check(await p.locator('.rmap').count() === 1 && await p.locator('.rmap .pt.main').count() === 6 && await p.locator('.rmap .pt.side').count() === 5 && await p.locator('.rmap .pt.final').count() === 1, 'arriving at the crossroads shows the region map: six places, five side challenges and the Great place');
  t.check(!(await t.ptLocked(p, 'c_health')), 'the first place is open without any step (moving around is free)');
  t.check(!(await t.ptLocked(p, 'c_learning')) && !(await t.ptLocked(p, 'c_service')), 'main places can be entered in any order');
  await p.click('.pt[data-c=c_s1]'); t.check(await t.ptLocked(p, 'c_s1') && await p.locator('.ptm [data-a=advQuest]').count() === 0 && !/fail|shame|فشل/.test(await p.locator('.ptm').innerText()), 'a locked side quest says what it needs (no shaming wording) and has no Start button'); await p.click('.ptm [data-a=close]');
  t.check(await t.ptLocked(p, 'c_great'), 'the Great place is locked until the six places are finished');
  await p.click('.pt[data-c=c_health]'); t.check(await p.locator('.ptm .pscene svg').count() === 1 && await p.locator('.ptm h2').count() === 1 && await p.locator('.adv-story').count() === 0, 'tapping a point opens a preview (picture, title, what to do, reward) and does not enter yet'); await p.click('.ptm [data-a=advQuest]'); await p.waitForSelector('[data-c=a]');
  t.check(await p.locator('[data-c=a]').isDisabled(), 'the important decision inside a place needs a step of that area');
  const before = await ev(() => ({ xp: xpReal(), coins: coins(), lvl: levelInfo(xpReal()).lvl }));
  await ev(() => { state.habits.forEach(x => x.attr = 'health'); doGood(state.habits[0].id); });
  await t.goTab(p, 'adv');
  t.check(!(await p.locator('[data-c=a]').isDisabled()), 'a Health action opens the Health step');
  await ev(() => { advGo('n03', 'a'); });
  t.check(await ev(() => state.adventure.pos) === 'n04' && await ev(() => advHas('lantern', 'health')) && await ev(() => advHas('lore', 'l_health_a')), 'finishing a place gives a lore page and lights its lantern');
  const after = await ev(() => ({ xp: xpReal(), coins: coins(), lvl: levelInfo(xpReal()).lvl }));
  t.check(after.xp === before.xp + 10 && after.coins === before.coins + 5, 'story progress never changes XP, coins or level (only the real action did)');
  await ev(() => { advHub(); });
  await t.showMap(p); t.check(!(await t.ptLocked(p, 'c_learning')), 'finishing a place opens the next one on the map');
  // cap: only the first 5 real actions of a day make steps
  const cap = await ev(() => { state.log = []; state.adventure.spent = []; for(let i = 0; i < 9; i++) state.log.push({ id: 'c' + i, ts: i, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 1, coins: 1 }); return advAvail().work; });
  t.check(cap === 5, 'at most 5 steps are earned per day (got ' + cap + ')');
  // slips and silence cost nothing
  const slip = await ev(() => { state.log = [{ id: 's', ts: 1, date: today(), type: 'slip', habitId: 'h', attr: 'health', label: 'x', xp: 0, coins: 0 }]; state.adventure.spent = []; return advTotal(advAvail()); });
  t.check(slip === 0, 'a slip earns no step and takes none away');
  // finishing the sixth place opens the Great place; ending shows
  await ev(() => { state.adventure.items = ATTRS.map(a => ({ type: 'lantern', id: a.id })); state.adventure.visited = ['n02', 'n14']; state.adventure.pos = 'n02'; state.log = []; for(let i = 0; i < 5; i++) state.log.push({ id: 'g' + i, ts: i, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 1, coins: 1 }); render(); });
  await t.goTab(p, 'adv'); await t.showMap(p); t.check(!(await t.ptLocked(p, 'c_great')), 'after the sixth place the Great place opens');
  await t.ptEnter(p, 'c_great'); await p.waitForSelector('.plus');
  t.check(await ev(() => advHas('lore', 'l_end')), 'the ending gives its journal page');
  // journal
  await ev(() => { ui.advView = 'map'; ui.mapRegion = 0; ui.rgList = true; render(); }); t.check((await p.locator('.qrow.qd .qlore').count()) >= 1, 'finished quests keep their collected pages');
  // language switch re-renders the story in English
  await ev(() => { lang = 'en'; ui.advView = 'story'; render(); });
  t.check(!/[؀-ۿ]/.test((await p.locator('.adv-story').innerText()).replace(/سِراج/g, '')), 'English mode shows the story in English');
  // sync: adventure progress survives a merge between two devices
  const m = await ev(() => { const a = normalize({ adventure: { pos: 'n04', items: [{ type: 'lantern', id: 'health' }], spent: [{ id: 'x1', attr: 'health' }] } }); const b = normalize({ adventure: { pos: 'n06', items: [{ type: 'lantern', id: 'learning' }], spent: [{ id: 'x2', attr: 'learning' }] } }); const r = mergeStates(a, b).adventure; return { items: r.items.length, spent: r.spent.length }; });
  t.check(m.items === 2 && m.spent === 2, 'adventure progress from two devices is merged, not overwritten');
  t.noErrors(app); await app.ctx.close();
};
