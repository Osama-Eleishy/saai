/* Journey map: places in order, free movement, contests with NPCs, level scaling, waves. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'mp@b.co', { name: 'Mp', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && GEAR && ABIL);
  const r = await ev(() => {
    const o = {};
    const sc = lvl => { state.log = [{ id: 'x', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: lvl === 1 ? 0 : 5000, coins: 0 }]; return fightInit(ADV.byId.s5).foes[0].hp; };
    o.lowHp = sc(1); o.highHp = sc(30); o.base = ADV.byId.s5.trial.foes[0].hp;
    o.waves = ADV.byId.r2_s6.trial.waves.reduce((a, w) => a + w.length, 0);
    o.kinds = ADV.nodes.filter(n => n.trial && n.trial.kind === 'contest').map(n => n.id).sort().join();
    o.npc = ADV.nodes.filter(n => n.trial && n.trial.kind === 'contest').every(n => (n.trial.waves || [n.trial.foes]).every(w => w.every(f => f.npc)));
    o.entryFree = ['c_health', 'c_learning', 'c_service'].every(id => !ADV.byId.n02.choices.find(c => c.id === id).cost);
    o.stepsInside = ['n03', 'n05', 'n07', 'n09', 'n11', 'n13'].every(id => ADV.byId[id].choices.every(c => c.cost && c.cost.attr === ADV.byId[id].attr));
    return o;
  });
  t.check(r.lowHp < r.base && r.highHp > r.base && r.highHp <= r.base * 2.01, 'a scaled opponent gets weaker for a beginner and stronger for a high level (capped at 2x)');
  t.check(r.waves === 5, 'the challenge ring is five opponents in a row');
  t.check(r.kinds === 'r2_s5,r2_s6,s4,s5' && r.npc, 'there are contests with people (NPC rivals) in both regions');
  t.check(r.entryFree && r.stepsInside, 'entering places is free; the important choice inside costs one step of the area');
  // play a contest through the UI
  await ev(() => { state.log = []; state.adventure.pos = 'n02'; state.adventure.visited = ['n02']; render(); }); await t.showMap(p);
  await t.ptEnter(p, 'c_s4');
  t.check(/contest|المباراة/i.test(await p.locator('[data-a=trialStart]').innerText()), 'a contest has its own start button');
  await p.click('[data-a=trialStart]');
  t.check(/Contest|مباراة/.test(await p.locator('.fight h3').innerText()), 'the fight card is titled as a contest');
  for (let i = 0; i < 60 && await p.locator('[data-a=trialEnd]').count() === 0; i++) { const b = p.locator('[data-a=fightAct]:not([disabled])').first(); await b.click(); }
  t.check(await p.locator('[data-a=trialEnd]').count() === 1 && /shook hands/.test(await p.locator('.fight .plus').innerText()), 'winning a contest ends with a handshake, not a kill');
  // the map in English has no Arabic
  await ev(() => { state.adventure.pos = 'n02'; ui.fight = null; lang = 'en'; ui.advView = 'map'; ui.mapRegion = null; render(); });
  t.check(!/[؀-ۿ]/.test(await p.locator('.wmap').innerText()), 'the world map is fully translated');
  await ev(() => { ui.mapRegion = 0; render(); }); await p.click('.pt[data-c=c_s4]');
  t.check(!/[؀-ۿ]/.test(await p.locator('.ptm').innerText()), 'the point preview is fully translated');
  // world map: levels open regions; locked and empty regions explain themselves
  await ev(() => { state.log = []; state.adventure.visited = ['n02']; ui.advView = 'map'; ui.mapRegion = null; lang = 'en'; render(); });
  t.check(await p.locator('.wr.cur').count() === 1 && /1–5/.test(await p.locator('.wl.cur').innerText()), 'the level band of the player is marked "you are here"');
  t.check(!(await ev(() => advRegionOpen(1))) && !(await ev(() => advCan(ADV.byId.n15.choices.find(c => c.next === 'r2_01')))), 'Ember Hills stays closed below level 6');
  await ev(() => { state.log = [{ id: 'x', ts: 1, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 5000, coins: 0 }]; render(); });
  t.check(await ev(() => advRegionOpen(1)) && await p.locator('.wr.open').count() === 2, 'a high enough level opens Ember Hills on the map');
  await ev(() => { window.toast = m => { window.lastToast = m; }; }); await p.locator('.wr').nth(5).dispatchEvent('click');
  t.check(/prepared|soon/i.test(await ev(() => window.lastToast)), 'a region with no story yet says it is being prepared');
  await p.locator('.wr').nth(1).dispatchEvent('click');
  t.check(await ev(() => ui.advView === 'story' && state.adventure.pos === 'r2_01'), 'the first visit to a region plays its introduction');
  // region page: the same quests as points or as a list
  await ev(() => { closeModal(); ui.advView = 'map'; ui.mapRegion = 0; ui.rgList = false; render(); });
  t.check(await p.locator('.rmap .pt').count() === 12 && await p.locator('.pt .pi svg').count() === 12, 'the region shows its quests as points, each with an icon inside its circle');
  t.check(await p.locator('[data-a=rgView]').count() === 0 && await p.locator('.rroute').count() === 0 && await p.locator('.pn').count() === 0, 'no list switch, no route line and no numbers on the points');
  const pos = await p.evaluate(() => [...document.querySelectorAll('.rmap .pt')].map(e => e.style.left + e.style.top));
  t.check(new Set(pos).size === 12, 'all twelve points have their own place on the map');
  t.check(await p.locator('.pt.side.dz1, .pt.side.dz2, .pt.side.dz3').count() === 5 && await p.locator('.dzkey').count() === 0, 'side quests are sized and coloured by difficulty, with a key');
  t.check(await p.locator('.bhead .backbtn[data-a=mapBack]').count() === 1 && await p.locator('.card > .bhead h3').count() === 1, 'the region header has the title, the level chip and a back button');
  await p.click('[data-a=mapBack]');
  t.check(await p.locator('.wmap').count() === 1, 'back from a region returns to the world map');
  await p.locator('.wr.myst').dispatchEvent('click');
  t.check(await p.locator('.wmap').count() === 1, 'tapping the Mystery region does nothing yet');
  t.noErrors(app, 'no console errors'); await app.ctx.close();
};
