/* Arena engine: a bot plays your friend's card; 30 rounds; draw if nobody falls; no rewards, no XP change. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'du@b.co', { name: 'Du', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(async () => { await loadAbil(); await loadGear(); });
  await p.waitForFunction(() => typeof ABIL !== 'undefined' && ABIL && GEAR);
  const card = { v: 1, xp: 400, ax: { health: 100, work: 150, spirit: 50, learning: 50, relationships: 25, service: 25 }, char: { gender: 'm', skin: 0, robe: 0 }, eq: {}, ab: { passive: [], active: ['a_first', 'a_stretch', 'a_pause'], ultimate: ['u_forge'] }, sh: 2 };
  const xp0 = await ev(() => xpTotal()), c0 = await ev(() => coins()), g0 = await ev(() => gold());
  const acts = await ev((c) => withCard(c, () => duelActs(c.ab).map(a => a.id + ':' + a.cd)), card);
  t.check(acts.includes('u_forge:8') && acts.includes('a_first:1') && acts[0].startsWith('strike'), 'the friend\'s card gives him strike, his active abilities and his ultimate (cooldown 8 for the strongest)');
  t.check(await ev(() => [{ kind: 'shield', mult: 1.2 }, { kind: 'heal', mult: 0.8 }, { kind: 'damage', mult: 2.4 }].map(duelUltCd).every(n => n >= 5 && n <= 8)), 'ultimate cooldowns stay between 5 and 8');
  const r = await ev((c) => { const d = duelInit(c, 'Bob'); let n = 0; const first = d.turn;
    while (!d.done && n++ < 200) { if (d.turn === 'me') duelAct(d, 'me', 'strike'); else duelBotTurn(d); }
    return { first, done: d.done, round: d.round, log: d.log.length, names: [d.me.name, d.foe.name], foeStats: d.foe.st.atk.total }; }, card);
  t.check(r.first === 'me' && ['win', 'lose', 'draw'].includes(r.done) && r.round <= 31, 'a match ends (win, lose or draw) within 30 rounds, I move first');
  t.check(r.foeStats > 10, 'the bot has stats built from his real XP per area, not mine');
  // draw: two sides that only rest never end it before 30
  const dr = await ev((c) => { const d = duelInit(c, 'Bob'); d.me.hp = d.me.max = 9999; d.foe.hp = d.foe.max = 9999; let n = 0; while (!d.done && n++ < 200) { if (d.turn === 'me') duelAct(d, 'me', 'rest'); else duelAct(d, 'foe', 'rest'); } return { done: d.done, round: d.round }; }, card);
  t.check(dr.done === 'draw' && dr.round === 31, 'nobody falls in 30 rounds: it is a draw');
  // ultimate cooldown: blocked after use, usable again later, not once per match
  const u = await ev((c) => { const d = duelInit(c, 'Bob'); d.me.abil.ultimate = ['u_forge']; d.me.sta = 99; d.me.maxSta = 99; const a = duelAct(d, 'me', 'u_forge'); const cdv = d.me.cd.u_forge; duelBotTurn(d);
    const again = duelCan(d.me, duelActs(d.me.abil).find(x => x.id === 'u_forge')); for (let i = 0; i < 9; i++) { d.me.cd.u_forge > 0 && d.me.cd.u_forge--; } return { a, cdv, again, back: duelCan(d.me, duelActs(d.me.abil).find(x => x.id === 'u_forge')) }; }, card);
  t.check(u.a && u.cdv === 8 && !u.again && u.back, 'the ultimate has a cooldown (not once per match) and comes back');
  t.check(await ev(() => !duelAct((() => { const d = duelInit({ v: 1, xp: 0, char: { gender: 'm' }, eq: {}, ab: {} }, 'x'); d.turn = 'foe'; return d; })(), 'me', 'strike')), 'you cannot act on the bot\'s turn');
  t.check(await ev(() => xpTotal()) === xp0 && await ev(() => coins()) === c0 && await ev(() => gold()) === g0, 'a match never changes XP, coins or gold');
  t.check(await ev(() => state.char.name) === 'Du' && await ev(() => state.log.every(e => e.id !== 'fwork')), 'the real state is untouched by the friend\'s stand-in state');
};
