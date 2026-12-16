/* The Journey tab: steps are earned from real actions (max 5/day), spent on choices, rewards are campaign-only. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'adv@b.co', { name: 'Adv', good: ['Walk 20 minutes', 'Read two pages', 'Call a friend'], bad: ['Sugar'] });
  const p = app.page; const ev = f => p.evaluate(f);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForSelector('.adv-story');
  t.check((await p.locator('.adv-story').textContent()).length > 20, 'Journey tab shows the first story node (content loaded over fetch)');
  t.check(await p.locator('.adv-story .scene svg').count() === 1 && await ev(() => ADV.nodes.every(n => typeof ART[n.art] === 'function')), 'every story node has an illustration (inline SVG)');
  t.check(await ev(() => ADV.nodes.every(n => !/<(text|image|use|line|polyline)\b/i.test(advScene(n)))), 'illustrations are plain shapes only (no text/images/face-drawing elements)');
  t.check(await p.locator('.adv-story .scene.play').count() === 1, 'opening the Journey plays the 3-second scene animation once');
  await p.emulateMedia({ reducedMotion: 'reduce' }); await ev(() => { ui.playNode = state.adventure.pos || ADV.start; render(); });
  t.check(await p.evaluate(() => { const e = document.querySelector('.scene.play .gl, .scene.play .sway'); return !e || getComputedStyle(e).animationName === 'none'; }), 'reduced-motion users get a still image');
  await p.emulateMedia({ reducedMotion: 'no-preference' });
  // free first step, no step needed
  await p.click('[data-a=advGo]'); await p.waitForSelector('[data-c=c_health]');
  t.check(await p.locator('[data-c=c_health]').isDisabled(), 'a place that needs a Health step is locked until a Health action is logged');
  t.check(/Health|health/.test(await p.locator('.adv-choice').nth(0).innerText()), 'locked choice explains what is needed (no shaming wording)');
  t.check(await p.locator('[data-c=c_great]').isDisabled(), 'the Great Lantern is locked until 6 lanterns are lit');
  // earn a step by a real action
  const before = await ev(() => ({ xp: xpTotal(), coins: coins(), lvl: levelInfo(xpTotal()).lvl }));
  await ev(() => { const h = state.habits.find(x => x.attr === 'health') || state.habits[0]; state.habits.forEach(x => x.attr = 'health'); doGood(state.habits[0].id); });
  await t.goTab(p, 'adv');
  t.check(!(await p.locator('[data-c=c_health]').isDisabled()), 'a Health action opens a Health step');
  await p.click('[data-c=c_health]'); await p.waitForSelector('[data-c=a]');
  const gotLore = await ev(() => { advGo('n03', 'a'); return state.adventure.items.map(i => i.type + ':' + i.id); });
  // that second move needs a step too; we only had one
  t.check(!gotLore.some(x => x.startsWith('lantern')), 'a move without a step available does nothing');
  const after = await ev(() => ({ xp: xpTotal(), coins: coins(), lvl: levelInfo(xpTotal()).lvl }));
  t.check(after.xp === before.xp + 10 && after.coins === before.coins + 5, 'story progress never changes XP, coins or level (only the real action did)');
  // earn more and finish a place
  await ev(() => { for(let i = 0; i < 3; i++) state.log.push({ id: 'e' + i, ts: 10 + i, date: today(), type: 'done', habitId: state.habits[0].id, attr: 'health', label: 'x', xp: 0, coins: 0 }); render(); });
  await ev(() => { advGo('n03', 'a'); });
  t.check(await ev(() => state.adventure.pos) === 'n04' && await ev(() => advHas('lantern', 'health')) && await ev(() => advHas('lore', 'l_health_a')), 'finishing a place gives a lore page and lights its lantern');
  // cap: only the first 5 real actions of a day make steps
  const cap = await ev(() => { state.log = []; state.adventure.spent = []; for(let i = 0; i < 9; i++) state.log.push({ id: 'c' + i, ts: i, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 1, coins: 1 }); return advAvail().work; });
  t.check(cap === 5, 'at most 5 steps are earned per day (got ' + cap + ')');
  // slips and silence cost nothing
  const slip = await ev(() => { state.log = [{ id: 's', ts: 1, date: today(), type: 'slip', habitId: 'h', attr: 'health', label: 'x', xp: 0, coins: 0 }]; state.adventure.spent = []; return advTotal(advAvail()); });
  t.check(slip === 0, 'a slip earns no step and takes none away');
  // all six lanterns open the Great Lantern; ending shows
  await ev(() => { state.adventure.items = ATTRS.map(a => ({ type: 'lantern', id: a.id })); state.adventure.pos = 'n02'; state.log = []; for(let i = 0; i < 5; i++) state.log.push({ id: 'g' + i, ts: i, date: today(), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 1, coins: 1 }); render(); });
  await t.goTab(p, 'adv'); t.check(!(await p.locator('[data-c=c_great]').isDisabled()), 'with 6 lanterns the Great Lantern opens');
  await p.click('[data-c=c_great]'); await p.waitForSelector('.plus');
  t.check(await ev(() => advHas('lore', 'l_end')), 'the ending gives its journal page');
  // journal
  await p.click('[data-a=advView][data-v=quests]'); t.check((await p.locator('.qrow.qd .qlore').count()) >= 1, 'finished quests keep their collected pages');
  // language switch re-renders the story in English
  await ev(() => { lang = 'en'; ui.advView = 'story'; render(); });
  t.check(!/[؀-ۿ]/.test((await p.locator('.adv-story').innerText()).replace(/سِراج/g, '')), 'English mode shows the story in English');
  // sync: adventure progress survives a merge between two devices
  const m = await ev(() => { const a = normalize({ adventure: { pos: 'n04', items: [{ type: 'lantern', id: 'health' }], spent: [{ id: 'x1', attr: 'health' }] } }); const b = normalize({ adventure: { pos: 'n06', items: [{ type: 'lantern', id: 'learning' }], spent: [{ id: 'x2', attr: 'learning' }] } }); const r = mergeStates(a, b).adventure; return { items: r.items.length, spent: r.spent.length }; });
  t.check(m.items === 2 && m.spent === 2, 'adventure progress from two devices is merged, not overwritten');
  t.noErrors(app); await app.ctx.close();
};
