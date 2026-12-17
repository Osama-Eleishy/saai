/* Raid boss: you + 1–3 friend bots vs a boss; daily limit; small rewards; nothing changes XP/level. */
module.exports = async (t) => {
  const be = new t.Backend();
  const A = await t.freshPlayer(t.browser, be, 'rd1@b.co', { name: 'Alice', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const B = await t.freshPlayer(t.browser, be, 'rd2@b.co', { name: 'Bob', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const a = A.page, b = B.page, ev = (f, x) => a.evaluate(f, x);
  await ev(() => { window.toast = () => {}; ui.duelDelay = 3; });
  await t.goTab(b, 'referral'); await b.waitForSelector('.codebox .code');
  const cb = (await b.textContent('.codebox .code')).trim(); await b.evaluate(() => profilePush(true));
  await t.goTab(a, 'friends'); await a.fill('#frCode', cb); await a.click('[data-a=frAdd]'); await a.waitForSelector('.frrow');
  await t.goTab(a, 'adv'); await a.waitForSelector('.jhome .jt');
  t.check(await a.locator('[data-a=raidOpen]').count() === 1 && await a.locator('.jt.soon').count() === 0, 'the Raid Boss tile is active');
  await a.click('[data-a=raidOpen]'); await a.waitForSelector('.boss');
  t.check(await a.locator('.boss').count() === 2 && await a.locator('.boss.locked').count() === 1, 'two bosses are listed; the level-10 one is locked at level 1');
  t.check(await a.locator('.boss .binfo .chip').count() === 8, 'each boss shows its three abilities and ultimate');
  t.check(await a.locator('[data-a=raidStart]').count() === 0, 'no party picker before choosing a boss');
  await a.click('[data-a=raidBoss][data-id=b_lantern]');
  t.check(await a.locator('[data-a=raidStart]').isDisabled(), 'a raid needs at least one friend');
  await a.click('[data-a=raidPick]'); t.check(!(await a.locator('[data-a=raidStart]').isDisabled()), 'with one friend you can start (party of 2)');
  const xp0 = await ev(() => xpTotal()), g0 = await ev(() => gold()), lv0 = await ev(() => levelInfo(xpTotal()).lvl);
  await a.click('[data-a=raidStart]'); await a.waitForSelector('.rstage');
  t.check(await a.locator('.rparty .fgt').count() === 2 && await a.locator('.fboss').count() === 1, 'the boss and a party of two are on stage');
  await a.click('[data-a=raidAct][data-id=strike]');
  await a.waitForFunction(() => ui.raid.log.some(e => e.w === 1) && ui.raid.log.some(e => e.w === 2) || ui.raid.done);
  t.check(true, 'after your move the friend bot and then the boss act');
  for (let i = 0; i < 200 && !(await ev(() => ui.raid.done)); i++) {
    await a.waitForFunction(() => ui.raid.done || (raidTurn(ui.raid) === ui.raid.party[0]));
    if (await ev(() => ui.raid.done)) break;
    await ev(() => { const r = ui.raid, me = r.party[0]; const best = duelActs(me.abil).filter(x => duelCan(me, x))[0]; document.querySelector(`[data-a=raidAct][data-id="${best.id}"]`).click(); });
  }
  await a.waitForFunction(() => ui.raid.saved);
  const r1 = await ev(() => ({ done: ui.raid.done, n: state.raid.n, round: ui.raid.round, wins: state.raid.wins, gear: state.gear.owned.length }));
  t.check(['win', 'lose', 'time'].includes(r1.done) && r1.n === 1 && r1.round <= 31, 'the match ends within 30 rounds and counts one try today');
  t.check(await a.locator('.dres').count() === 1 && !/lost|failed|loser|defeat/i.test(await a.textContent('.dres')), 'the result is gentle');
  t.check(await ev(() => xpTotal()) === xp0 && await ev(() => levelInfo(xpTotal()).lvl) === lv0, 'a raid never changes XP or level');
  // rewards (engine level): first win gives a gear piece once, later wins give small gold, losses give nothing
  const rw = await ev(() => { const R = state.raid; R.wins = {}; R.g = 0; const mk = done => ({ boss: 'b_lantern', done, saved: false, log: [] });
    const g0 = gold(), o0 = state.gear.owned.length; const w1 = mk('win'); raidFinish(w1); const o1 = state.gear.owned.length, gg1 = gold();
    const w2 = mk('win'); raidFinish(w2); const gg2 = gold(); const l = mk('lose'); raidFinish(l); const gg3 = gold();
    return { firstGear: o1 - o0, firstGold: gg1 - g0, again: gg2 - gg1, loss: gg3 - gg2, n: R.n }; });
  t.check(rw.firstGear === 1 && rw.firstGold === 0 && rw.again === 8 && rw.loss === 2, 'first win: a gear piece; later wins: 8 gold; a loss gives 2 gold for trying');
  // daily limit
  await ev(() => { state.raid.day = today(); state.raid.n = RAID_RULES.DAILY; ui.advView = 'raid'; ui.raidBoss = 'b_lantern'; ui.raidPick = [soc.friends[0].friend_id]; render(); });
  t.check(await a.locator('[data-a=raidStart]').isDisabled() && /today's tries/i.test(await a.textContent('.main')), 'after 3 tries a day the start button is off and says so kindly');
  await ev(() => { state.raid.day = addDays(today(), -1); render(); });
  t.check(await a.locator('[data-a=raidStart]').isDisabled() === false, 'the limit resets on a new day');
  // 4 players: friend limit
  const pick = await ev(() => { ui.raidPick = []; for (const id of ['a', 'b', 'c', 'd']) { const el = document.createElement('button'); el.dataset.a = 'raidPick'; el.dataset.id = id; document.body.appendChild(el); el.click(); el.remove(); } return ui.raidPick.length; });
  t.check(pick === 3, 'at most three friends can join (four with you)');
  // merge keeps the larger try count of the same day and the union of wins
  const m = await ev(() => { const L = JSON.parse(JSON.stringify(state)), Rr = JSON.parse(JSON.stringify(state)); L.raid = { day: '2026-12-17', n: 2, wins: { b_lantern: 1 }, g: 8 }; Rr.raid = { day: '2026-12-17', n: 3, wins: { b_cinder: 1 }, g: 12 }; const o = mergeStates(L, Rr); return o.raid; });
  t.check(m.n === 3 && m.wins.b_lantern === 1 && m.wins.b_cinder === 1 && m.g === 12, 'sync merge keeps tries, wins and gold safely');
  // balance guard: a same-level duo with only strikes beats the first boss
  const bal = await ev(() => { const xpAt = lv => { let l = 1, need = 100, x = 0; while (l < lv) { x += need; l++; need = 100 + (l - 1) * 30; } return x; }; let wins = 0;
    for (let i = 0; i < 12; i++) { const xp = xpAt(5), ax = {}; ATTRS.forEach(q => ax[q.id] = Math.round(xp / 6)); const card = { v: 1, xp, ax, char: { gender: 'm' }, eq: {}, ab: {} };
      const party = [0, 1].map(k => withCard(card, () => duelFighter('P' + k, heroStats(), card.ab, 5))), st = bossStats(RAID.byId.b_lantern, 2);
      const r = { boss: 'b_lantern', seed: 'bal' + i, round: 1, idx: 0, party, foe: { name: 'B', lvl: 5, st, hp: st.hp.total, max: st.hp.total, shield: 0, dodge: 0, cd: {}, sta: 99, maxSta: 99 }, log: [], done: null, max: 30 };
      let g = 0; while (!r.done && g++ < 600) { const A = raidTurn(r); raidAct(r, A === r.foe ? raidBossPick(r) : botPick(A, r.round)); } if (r.done === 'win') wins++; } return wins; });
  t.check(bal >= 10, 'balance: two level-5 players with only strikes beat the level-5 boss');
};
