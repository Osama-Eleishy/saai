/* Economy and rules from docs/DESIGN.md */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'eco@b.co', { name: 'Eco', good: ['Walk'], bad: ['Sugar'] }); const p = app.page;
  const ev = f => p.evaluate(f);
  await ev(() => { window.toast = () => {}; }); // silence toasts

  t.check(await ev(() => levelInfo(0).lvl === 1 && levelInfo(99).lvl === 1 && levelInfo(100).lvl === 2 && levelInfo(229).lvl === 2 && levelInfo(230).lvl === 3), 'level thresholds: 100, then +130');
  t.check(await ev(() => { const l = levelInfo(150); return l.lvl === 2 && l.rem === 50 && l.need === 130; }), 'level progress remainder is correct');

  // good habit: once per day when target is 1
  let r = await ev(() => { const h = state.habits.find(x => x.type === 'good'); doGood(h.id); doGood(h.id); return { n: state.log.filter(e => e.type === 'done').length, xp: xpReal(), c: coins() }; });
  t.check(r.n === 1 && r.xp === 10 && r.c === 5, 'good habit counts once per day (10 XP, 5 coins)');

  // resist once a day, slip once a day, slip never reduces XP
  r = await ev(() => { const h = state.habits.find(x => x.type === 'bad'); doResist(h.id); doResist(h.id); const a = { xp: xpTotal(), c: coins() }; doSlip(h.id); doSlip(h.id);
    return { resists: state.log.filter(e => e.type === 'resist').length, slips: state.log.filter(e => e.type === 'slip').length, xpBefore: a.xp, xpAfter: xpTotal(), cBefore: a.c, cAfter: coins() }; });
  t.check(r.resists === 1 && r.slips === 1, 'resist and slip are each limited to once per habit per day');
  t.check(r.xpAfter === r.xpBefore && r.cAfter === r.cBefore - 5, 'a slip costs coins only (5) and never XP');

  // slip cost is capped by the balance
  r = await ev(() => { state.log = []; const h = state.habits.find(x => x.type === 'bad'); doSlip(h.id); return { c: coins(), e: state.log[0].coins }; });
  t.check(r.c === 0 && r.e === 0, 'a slip with an empty wallet costs nothing (balance never negative)');

  // recovery bonus: resisting within 2 days after a slip = x1.5
  r = await ev(() => { state.log = []; const h = state.habits.find(x => x.type === 'bad');
    state.log.push({ id: 's', ts: 1, date: addDays(today(), -1), type: 'slip', habitId: h.id, label: h.name, xp: 0, coins: 0 }); doResist(h.id);
    const e = state.log.find(x => x.type === 'resist'); return { xp: e.xp, c: e.coins, rec: e.rec }; });
  t.check(r.xp === 15 && r.c === 8 && r.rec === true, 'resist right after a slip earns the x1.5 recovery bonus');
  r = await ev(() => { state.log = []; const h = state.habits.find(x => x.type === 'bad');
    state.log.push({ id: 's', ts: 1, date: addDays(today(), -5), type: 'slip', habitId: h.id, label: h.name, xp: 0, coins: 0 }); doResist(h.id);
    const e = state.log.find(x => x.type === 'resist'); return { xp: e.xp, rec: !!e.rec }; });
  t.check(r.xp === 10 && r.rec === false, 'no bonus when the slip was long ago');

  // welcome-back bonus after >= 3 quiet days, once
  r = await ev(() => { state.log = [{ id: 'o', ts: 1, date: addDays(today(), -4), type: 'done', habitId: 'x', attr: 'health', label: 'old', xp: 10, coins: 5 }];
    const h = state.habits.find(x => x.type === 'good'); doGood(h.id);
    return { bonus: state.log.filter(e => e.type === 'recovery').length, xp: state.log.filter(e => e.type === 'recovery').map(e => e.xp)[0] }; });
  t.check(r.bonus === 1 && r.xp === 15, 'welcome-back bonus (+15 XP) after 4 quiet days');
  r = await ev(() => { const h = state.habits.find(x => x.type === 'good'); h.target = 3; doGood(h.id); return state.log.filter(e => e.type === 'recovery').length; });
  t.check(r === 1, 'welcome-back bonus is given only once per day');

  // streak with one grace day
  r = await ev(() => { state.log = []; const h = state.habits.find(x => x.type === 'good');
    [-1, -2, -4, -5].forEach(d => state.log.push({ id: 'k' + d, ts: 1, date: addDays(today(), d), type: 'done', habitId: h.id, attr: 'work', label: 'w', xp: 1, coins: 0 }));
    const withGrace = streakOf(h);
    state.log = [-1, -2, -5].map(d => ({ id: 'j' + d, ts: 1, date: addDays(today(), d), type: 'done', habitId: h.id, attr: 'work', label: 'w', xp: 1, coins: 0 }));
    return { withGrace, two: streakOf(h) }; });
  t.check(r.withGrace === 4, 'streak survives one missed day');
  t.check(r.two === 2, 'streak breaks after two missed days in a row');

  // undo guard: cannot go negative
  r = await ev(() => { state.log = []; const h = state.habits.find(x => x.type === 'good'); h.target = 1; doGood(h.id);
    const e = state.log[0]; state.log.push({ id: 'b', ts: 1, date: today(), type: 'buy', label: 'x', xp: 0, coins: -5 }); undo(e.id);
    return { stillThere: state.log.some(x => x.id === e.id), coins: coins() }; });
  t.check(r.stillThere === true && r.coins === 0, 'undo is refused when it would make the balance negative');
  r = await ev(() => { state.log = []; const h = state.habits.find(x => x.type === 'good'); doGood(h.id); undo(state.log[0].id); return state.log.filter(e => e.type !== "title").length; });
  t.check(r === 0, "undo removes today's entry");

  // buying
  r = await ev(() => { state.log = [{ id: 'c', ts: 1, date: today(), type: 'done', label: 'x', xp: 10, coins: 30 }]; const it = state.shop.find(s => s.k === 'coffee'); buy(it.id);
    const a = { c: coins(), inv: state.inventory.length }; const it2 = state.shop.find(s => s.k === 'gift'); buy(it2.id); return { a, c2: coins(), inv2: state.inventory.length }; });
  t.check(r.a.c === 5 && r.a.inv === 1 && r.c2 === 5 && r.inv2 === 1, 'buying spends coins; unaffordable items are refused');

  // legacy label migration
  r = await ev(() => { const o = normalize({ log: [{ type: 'buy', label: 'اشتريت: قهوة' }, { type: 'slip', label: 'سكر (زلّة)' }, { type: 'resist', label: 'سكر — تعافٍ ✨' }, { type: 'use', label: 'استمتعت بـ: قهوة' }], shop: [{ id: 'q', name: 'فنجان قهوة بره', price: 25, icon: 'x' }] });
    return { l: o.log.map(e => e.label), rec: o.log[2].rec, k: o.shop[0].k }; });
  t.check(JSON.stringify(r.l) === JSON.stringify(['قهوة', 'سكر', 'سكر', 'قهوة']) && r.rec === true && r.k === 'coffee', 'old saves are migrated to structured labels');

  // titles are awarded once
  r = await ev(() => { state.log = [{ id: 't', ts: 1, date: today(), type: 'done', label: 'x', xp: 5, coins: 0 }]; state.titles = []; checkTitles(); checkTitles(); return state.titles.filter(x => x.id === 'first').length; });
  t.check(r === 1, "a title is awarded only once");
  t.noErrors(app); await app.ctx.close();
};
