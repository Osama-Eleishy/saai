/* Region 2 (Ember Hills): reachable from region 1, ember gate, new foe traits (ward, regen, waves), balance. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'r2@b.co', { name: 'R2', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && ABIL && GEAR);
  t.check(await ev(() => ADV.byId.n15.choices.some(c => c.next === 'r2_01')), 'the valley ending leads on to the Ember Hills');
  const r = await ev(() => {
    const o = {};
    // path through region 2 never needs a stat or a trial
    const seen = new Set(['r2_01']), q = ['r2_01'];
    while (q.length) { const n = ADV.byId[q.pop()]; for (const c of n.choices) { if (c.requires && c.requires.stat) continue; if (!seen.has(c.next)) { seen.add(c.next); q.push(c.next); } } }
    o.endReach = seen.has('r2_15'); o.noTrialOnPath = [...seen].every(id => !ADV.byId[id].trial);
    // ember gate
    state.adventure.visited = []; const gate = ADV.byId.r2_02.choices.find(c => c.id === 'c_great'); o.gateClosed = !advCan(gate);
    state.adventure.items = ADV.nodes.filter(n => n.reward && n.reward.type === 'ember').map(n => ({ type: 'ember', id: n.reward.id })); o.gateOpen = advCan(gate);
    // traits
    const mk = (foes) => { ui.fightN = 0; const f = fightInit({ id: 'x', trial: { foes } }); f.st = { hp: { total: 80 }, def: { total: 10 }, atk: { total: 20 }, crit: { total: 0 }, spd: { total: 10 }, sta: { total: 10 } }; f.hero.hp = f.hero.max = 80; return f; };
    let f = mk([{ id: 'w', name: { ar: 'و', en: 'w' }, hp: 50, atk: 1, def: 0, spd: 1, ward: 25 }]); fightAct(f, 'strike'); o.ward = f.foes[0].ward < 25 && f.log.some(e => e.k === 'ward');
    f = mk([{ id: 'r', name: { ar: 'ر', en: 'r' }, hp: 100, atk: 1, def: 0, spd: 1, regen: 5 }]); fightAct(f, 'strike'); o.regen = f.log.some(e => e.k === 'regen' && e.n === 5);
    ui.fightN = 0; f = fightInit({ id: 'w', trial: { waves: [[{ id: 'a', name: { ar: 'أ', en: 'a' }, hp: 10, atk: 1, def: 0, spd: 1 }], [{ id: 'b', name: { ar: 'ب', en: 'b' }, hp: 10, atk: 1, def: 0, spd: 1 }]] } });
    fightAct(f, 'strike'); o.wave1 = f.wave === 1 && !f.done && f.foes[0].id === 'b'; fightAct(f, 'strike'); fightAct(f, 'strike'); o.waveWin = f.done === 'win';
    // balance: at each trial's unlock threshold, plain strikes win and the hero keeps some health
    o.bal = {};
    for (const n of ADV.nodes.filter(n => n.trial && n.region === 'ember')) {
      const req = n.id, gate = ADV.byId.r2_02.choices.find(c => c.next === n.id).requires.stat, st = {};
      ['hp', 'def', 'atk', 'crit', 'spd', 'sta'].forEach(k => st[k] = { total: 30 + 8 });   // a hero a bit above the starting stats
      Object.entries(gate).forEach(([k, v]) => st[k] = { total: v });
      ui.fightN = 0; const g = fightInit(n); g.st = st; g.hero.hp = g.hero.max = Math.max(st.hp.total, 60); g.hero.sta = g.hero.maxSta = st.sta.total;
      let k = 0; while (!g.done && k < 120) { const act = fightActions(g).filter(a => fightCan(g, a)).sort((x, y) => (y.kind === 'damage') - (x.kind === 'damage'))[0]; fightAct(g, act.id); k++; }
      o.bal[req] = { res: g.done, hp: g.hero.hp };
    }
    return o;
  });
  t.check(r.endReach && r.noTrialOnPath, 'the Ember Hills ending is reachable without any stat or trial');
  t.check(r.gateClosed && r.gateOpen, 'the Great Hearth opens after the sixth place');
  t.check(r.ward && r.regen && r.wave1 && r.waveWin, 'foe traits work: ward soaks damage, regen heals, waves follow each other');
  t.check(Object.values(r.bal).every(x => x.res === 'win'), 'every Ember Hills trial can be won at its unlock threshold (' + JSON.stringify(r.bal) + ')');
};
