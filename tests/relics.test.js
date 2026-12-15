/* Milestone gear: mythic from real goals, unique from long streaks; never rolled, bought or farmable. */
const fs = require('fs'), path = require('path');
module.exports = async (t) => {
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'gear.json'), 'utf8'));
  const slots = G.slots.map(s => s.id);
  t.check(['mythic', 'unique'].every(tier => slots.every(s => G.items.some(i => i.slot === s && i.tier === tier))), 'every slot has a mythic and a unique piece');
  t.check(G.boxes.every(b => !['mythic', 'unique'].includes(b.tier)) && G.gift.odds.length === 5, 'boxes and gifts can never give mythic or unique gear');
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'rl@b.co', { name: 'Rl', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  const r = await ev(() => {
    const day = d => addDays(today(), -d), mk = (n, steps, ageDays) => ({ id: n, title: n, attr: 'work', milestones: steps.map((x, i) => ({ id: n + i, text: 'x', done: x })), habitIds: [], done: null, ts: Date.now() - ageDays * 864e5 });
    const quick = mk('q', [true, true, true], 1), few = mk('f', [true, false, false], 30), real = mk('r', [true, true, true], 20);
    state.goals.push(quick, few, real);
    [quick, few, real].forEach(g => { g.done = today(); relicForGoal(g); });
    const mythic = state.gear.owned.filter(o => o.item.endsWith('_mythic_1')).map(o => o.uid);
    relicForGoal(real);   // again: no duplicates
    return { mythic, again: state.gear.owned.filter(o => o.uid === 'goal:r').length };
  });
  t.check(r.mythic.length === 1 && r.mythic[0] === 'goal:r', 'a goal gives a mythic piece only if it is at least 14 days old with 3+ ticked steps');
  t.check(r.again === 1, 'the same goal never gives a second piece');
  const u = await ev(() => { const h = state.habits[0]; for (let i = 0; i < 60; i++) state.log.push({ id: 's' + i, ts: i, date: addDays(today(), -i), type: 'done', habitId: h.id, attr: 'health', label: 'x', xp: 1, coins: 1 }); checkRelics(); checkRelics(); const un = state.gear.owned.filter(o => o.item.endsWith('_unique_1')); return { n: un.length, xp: xpTotal(), c: coins() }; });
  t.check(u.n === 1, 'a 60-day streak gives exactly one unique piece');
  t.check(u.xp === 60 && u.c === 60, 'relics never change XP or coins');
};
