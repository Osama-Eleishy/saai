/* Trial engine: deterministic, uses stats/actives/ultimate, gentle on defeat, adventure-only. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'ft@b.co', { name: 'Ft', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && ABIL && GEAR);
  const r = await ev(() => {
    const node = ADV.byId.s2, base = { xp: xpTotal(), c: coins(), g: gold() };
    state.log = []; for (let i = 0; i < 12; i++) state.log.push({ id: 'x' + i, ts: i, date: addDays(today(), -i), type: 'done', habitId: 'h', attr: 'work', label: 'x', xp: 40, coins: 5 });
    state.abilities.active = ['a_first', 'a_pause', 'a_stretch']; state.abilities.ultimate = ['u_forge']; state.abilities.passive = [];
    const x0 = xpTotal(), c0 = coins(), out = {};
    // 1) determinism: same seed + same actions = same log
    const run = (seq) => { ui.fightN = 0; const f = fightInit(node); seq.forEach(a => fightAct(f, a)); return f; };
    const A = run(['strike', 'a_first', 'a_pause']), B = run(['strike', 'a_first', 'a_pause']);
    out.det = JSON.stringify(A.log) === JSON.stringify(B.log) && A.hero.hp === B.hero.hp;
    // 2) ultimate hits every foe; costs stamina; cooldown blocks reuse
    ui.fightN = 0; let f = fightInit(node); const before = f.foes.map(x => x.hp); fightAct(f, 'u_forge');
    out.ultAll = f.foes.every((x, i) => x.hp < before[i]); out.ultCost = f.hero.sta === f.hero.maxSta - FIGHT.ULT_COST + 0 || f.hero.sta < f.hero.maxSta;
    out.cdBlocks = !fightCan(f, fightActions(f).find(a => a.id === 'u_forge'));
    // 3) shield absorbs; heal restores; rest restores stamina; dodge halves
    ui.fightN = 0; f = fightInit(node); fightAct(f, 'a_pause'); out.absorb = f.log.some(e => e.k === 'absorb') || f.hero.shield > 0;
    ui.fightN = 0; f = fightInit(node); f.hero.hp = 10; fightAct(f, 'a_stretch'); out.heal = f.log.some(e => e.k === 'heal' && e.n > 0);
    ui.fightN = 0; f = fightInit(node); f.hero.sta = 0; fightAct(f, 'rest'); out.rest = f.hero.sta > 0;
    ui.fightN = 0; f = fightInit(node); f.hero.sta = 0; out.noSta = !fightCan(f, fightActions(f).find(a => a.id === 'a_first'));
    // 4) winning with plain strikes is possible; defeat is gentle
    ui.fightN = 0; f = fightInit(node); for (let i = 0; i < 60 && !f.done; i++) fightAct(f, 'strike'); out.win = f.done === 'win';
    ui.fightN = 0; f = fightInit(node); f.hero.hp = 1; f.foes.forEach(x => { x.atk = 99; }); fightAct(f, 'strike'); out.lose = f.done === 'lose';
    out.safe = xpTotal() === x0 && coins() === c0;
    return out;
  });
  t.check(r.det, 'the same trial with the same actions always plays out identically');
  t.check(r.ultAll && r.cdBlocks, 'the ultimate hits every foe, then waits for its cooldown');
  t.check(r.absorb && r.heal && r.rest && r.noSta, 'shield, heal, rest work and abilities need stamina');
  t.check(r.win, 'a trial can be won with plain strikes');
  t.check(r.lose, 'defeat is a calm outcome (state "lose"), not a penalty');
  t.check(r.safe, 'fighting never changes XP or coins');
  await ev(() => { state.adventure.pos = 'n02'; state.adventure.visited = ['n02']; render(); });
  await ev(() => { state.log = []; for (let i = 0; i < 20; i++) state.log.push({ id: 'z' + i, ts: i, date: addDays(today(), -i), type: 'done', habitId: 'h', attr: 'health', label: 'x', xp: 40, coins: 1 }); render(); });
  await t.showMap(p); await t.ptEnter(p, 'c_s1'); await p.click('[data-a=trialStart]');
  t.check(await p.locator('.fight .facts .btn').count() >= 2 && /Strike|ضربة/.test(await p.innerText('.fight')), 'the trial screen shows the hero, the foe and the actions');
  await p.click('[data-a=trialLeave]');
  t.check(await p.locator('.fight').count() === 0 && await ev(() => !advHas('trial', 's1')), 'stepping back leaves nothing lost and the trial still open');
};
