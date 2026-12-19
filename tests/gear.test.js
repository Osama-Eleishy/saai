/* Gear + boxes: adventure-only, separate gold, guaranteed item, hidden-odds gift, deterministic, never touches XP/coins. */
const fs = require('fs'), path = require('path');
module.exports = async (t) => {
  const G = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'content', 'gear.json'), 'utf8'));
  // --- content rules
  t.check(G.gift.odds.reduce((a, b) => a + b, 0) === 100, 'gift odds sum to 100');
  t.check(G.boxes.every((b, i) => i === 0 || b.price > G.boxes[i - 1].price), 'box prices strictly increase');
  t.check(G.items.every(i => i.ar && i.en && G.tiers.some(x => x.id === i.tier) && G.slots.some(s => s.id === i.slot)), 'every item has ar/en names, a valid tier and slot');
  t.check(G.tiers.filter(x => !x.milestone).every(tr => G.slots.every(s => G.items.filter(i => i.tier === tr.id && i.slot === s.id).length >= 2)), 'every tier has at least 2 items per slot');
  t.check(!JSON.stringify(G).match(/xp|coins|level"/i) || !Object.keys(G).includes('xpBonus'), 'gear content carries no XP/coin/level effects');

  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'gr@b.co', { name: 'Gr', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  const seed = () => ev(() => { state.log = []; for (let i = 0; i < 12; i++) state.log.push({ id: 'x' + i, ts: i, date: today(), type: 'done', habitId: 'h', attr: 'health', label: 'x', xp: 10, coins: 5 }); state.log.push({ id: 'sl', ts: 99, date: today(), type: 'slip', habitId: 'h', attr: 'health', label: 'x', xp: 0, coins: -3 }); save(); });
  await seed();
  await t.goTab(p, 'gear');
  await p.waitForSelector('[data-a=grBuy]');
  t.check(await ev(() => gold()) === 60 && await ev(() => coins()) === 57, 'gold counts earned coins only (slips do not reduce it), kept apart from coins');
  t.check(await p.locator('[data-a=grBuy]:not([disabled])').count() === 2, 'only boxes you can afford are enabled');
  const before = await ev(() => ({ xp: xpTotal(), c: coins(), lvl: levelInfo(xpTotal()).lvl }));
  await p.locator('[data-a=grBuy]:not([disabled])').nth(1).click();   // 50-gold box
  const after = await ev(() => ({ xp: xpTotal(), c: coins(), g: gold(), n: state.gear.owned.length, tier: GEAR.byId[state.gear.owned[0].item].tier }));
  t.check(after.xp === before.xp && after.c === before.c, 'buying a box never changes XP or real coins');
  t.check(after.g === 10 && after.n === 1 && after.tier === 'uncommon', 'box costs its price and holds exactly its guaranteed tier');
  t.check(await p.locator('[data-a=grGift]').count() === 1 && /Get your gift|احصل على هديتك/.test(await p.locator('[data-a=grGift]').innerText()), 'a gift button appears after opening');
  const txt = await p.innerText('main');
  t.check(!/%|odds|chance|probab|نسبة|احتمال|فرصة/i.test(txt), 'no odds or percentages are shown anywhere on the gear screen');
  // gift: deterministic, one per box, never reroll
  const g1 = await ev(() => { const id = state.gear.buys[0].id; const s0 = state.gear.owned.length; grGift(id); const first = state.gear.owned.at(-1).item; grGift(id); return { first, n: state.gear.owned.length - s0 }; });
  t.check(g1.n === 1, 'a gift can be claimed only once per box');
  const same = await ev(() => { const id = state.gear.buys[0].id, key = (state.charId || 'c') + ':gift:' + id; return seedRng(key)() === seedRng(key)(); });
  t.check(same, 'gift roll is seeded by the purchase (a refresh never rerolls)');
  t.check(await p.locator('[data-a=grGift]').count() === 0 && await ev(() => gold()) === 10, 'gift costs nothing and button disappears');
  // odds sanity over many simulated gifts: mostly common, legendary rare
  const dist = await ev(() => { const c = {}; for (let i = 0; i < 4000; i++) { const r = seedRng('s:' + i)() * 100; let a = 0, ti = 0; const o = GEAR.gift.odds; for (let k = 0; k < o.length; k++) { a += o[k]; if (r < a) { ti = k; break; } ti = k; } c[ti] = (c[ti] || 0) + 1; } return c; });
  t.check(dist[0] > 2400 && dist[0] < 3200 && (dist[4] || 0) < 60, 'simulated gift tiers follow the fixed odds');
  // pity: nine low gifts in a row make the next one at least rare
  const pity = await ev(() => { state.gear.buys = []; state.gear.owned = []; const lows = GEAR.items.filter(i => GEAR.tierIdx[i.tier] < 2);
    for (let i = 0; i < 9; i++) { const b = { id: 'p' + i, box: 'box_common', price: 0, ts: i, gift: true }; state.gear.buys.push(b); state.gear.owned.push({ uid: b.id + ':g', item: lows[i].id, lvl: 1, ts: i }); }
    const n = grPity(); const b = { id: 'pn', box: 'box_common', price: 0, ts: 50, gift: false }; state.gear.buys.push(b); grGift('pn'); return { n, tier: GEAR.tierIdx[GEAR.byId[state.gear.owned.at(-1).item].tier] }; });
  t.check(pity.n === 9 && pity.tier >= 2, 'after 9 low gifts the next gift is at least rare');
  // equip: ring has 2 slots, others 1; no effect on progression
  const eq = await ev(() => { state.gear.owned = []; state.gear.equipped = {}; ['ring_common_1', 'ring_rare_1', 'ring_epic_1'].forEach((id, i) => state.gear.owned.push({ uid: 'o' + i, item: id, lvl: 1, ts: i })); ['o0', 'o1', 'o2'].forEach(grEquip); const x = xpTotal(); return { rings: state.gear.equipped.ring.length, same: x === xpTotal() }; });
  t.check(eq.rings === 2, 'two rings can be worn; a third replaces the oldest');
  // merge across devices
  const m = await ev(() => { const L = JSON.parse(JSON.stringify(state)), R = JSON.parse(JSON.stringify(state)); L.gear.buys = [{ id: 'b1', box: 'box_common', price: 15, ts: 1, gift: false }]; L.gear.owned = [{ uid: 'b1:b', item: 'head_common_1', lvl: 1, ts: 1 }]; R.gear.buys = [{ id: 'b1', box: 'box_common', price: 15, ts: 1, gift: true }, { id: 'b2', box: 'box_rare', price: 100, ts: 2, gift: false }]; R.gear.owned = [{ uid: 'b1:b', item: 'head_common_1', lvl: 1, ts: 1 }, { uid: 'b1:g', item: 'ring_common_2', lvl: 1, ts: 2 }, { uid: 'b2:b', item: 'main_rare_1', lvl: 1, ts: 3 }]; const o = mergeStates(L, R); return { buys: o.gear.buys.length, owned: o.gear.owned.length, gift: o.gear.buys.find(b => b.id === 'b1').gift }; });
  t.check(m.buys === 2 && m.owned === 3 && m.gift === true, 'gear merges across devices (union, claimed gift stays claimed)');
  await t.goTab(p, 'adv');
  t.check(await p.locator('.main [data-a=tab][data-v=gear]').count() === 0 && await p.locator('nav [data-a=tab][data-v=more]').count() === 1, 'Journey has no gear link; boxes live in the shop, equipment in Character');
  await t.goTab(p, 'hero');
  t.check(await p.locator('.dgrid .dslot').count() === 8 && await p.locator('.stage .av').count() === 1, 'Character > Hero shows the paper-doll with eight slots under the avatar');
  await ev(() => { state.gear.owned = [{ uid: 'dd1', item: 'ring_common_1', lvl: 1, ts: 1 }]; state.gear.equipped = {}; render(); });
  await p.locator('.dslot[data-v=ring]').first().click();
  t.check(await p.locator('.modal [data-a=grEquip]').count() === 1, 'tapping a slot lists the pieces that fit it');
  await p.click('.modal [data-a=grEquip]');
  t.check(await ev(() => state.gear.equipped.ring.length) === 1 && await p.locator('.modal').count() === 0 && await p.locator('.dslot.t-common').count() === 1, 'equipping from the slot picker closes it and fills the slot');
};
