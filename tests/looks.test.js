/* Clothes: gender rules, level vs thread items, threads from real actions only, saved across gender switches, face stays blank. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'lk@b.co', { name: 'Lk', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  const T0 = await ev(() => threads());
  await ev(() => state.log.push({ id: 'l1', type: 'done', habitId: 'x', attr: 'work', label: 'x', xp: 100, coins: 500, date: today(), ts: Date.now() }, { id: 'l2', type: 'adv', attr: 'work', label: 's', xp: 900, coins: 0, date: today(), ts: Date.now() }));
  t.check(await ev(() => threads()) === T0 + 500, 'threads come from real actions only (500 coins earned = 500 threads; Journey XP gives none)');
  await ev(() => { state.char.gender = 'm'; });
  await ev(() => { lookBuy('dress'); lookBuy('tiara'); });
  t.check(await ev(() => looksOwned().length) === 0, 'a boy cannot buy girl-only pieces (and could not afford them yet)');
  await ev(() => state.log.push({ id: 'l3', type: 'done', habitId: 'x', attr: 'work', label: 'x', xp: 2000, coins: 0, date: today(), ts: Date.now() }));
  await ev(() => { lookBuy('dress'); });
  t.check(await ev(() => looksOwned().length) === 0, 'even with enough threads, a boy still cannot buy the dress');
  const T1 = await ev(() => threads()); await ev(() => { lookBuy('curly'); lookBuy('curly'); lookBuy('glassesRound'); });
  t.check(await ev(() => threads()) === T1 - 150 - 125 && await ev(() => looksOwned().length) === 2, 'buying costs the price once per piece');
  await ev(() => { lookWear('curly'); lookWear('glassesRound'); lookWear('sneakers'); });
  t.check(await ev(() => !!lookWorn('head') && !!lookWorn('face') && !!lookWorn('feet')), 'owned and level-opened pieces can be worn (sneakers open at level 3)');
  t.check(await ev(() => { lookWear('wingsLight'); return lookWorn('back') === null; }) || await ev(() => levelInfo(xpTotal()).lvl) >= 25, 'a level-25 piece cannot be worn below level 25');
  t.check(await ev(() => { lookWear('tiara'); return lookWorn('head') && lookWorn('head').id === 'curly'; }), 'a girl-only piece cannot be worn by a boy');
  await ev(() => { state.char.gender = 'f'; });
  t.check(await ev(() => lookWorn('head') === null && lookWorn('face') && lookWorn('face').id === 'glassesRound'), 'switching to girl hides boy-only pieces but keeps the unisex ones');
  t.check(await ev(() => !/lk-curly/.test(avatarSVG('me')) && /lk-glassesRound/.test(avatarSVG('me'))), 'the girl avatar does not draw boy-only pieces');
  await ev(() => { state.char.gender = 'm'; });
  t.check(await ev(() => lookWorn('head') && lookWorn('head').id === 'curly' && looksOwned().length === 2), 'switching back brings the boy pieces back (nothing was lost)');
  t.check(await ev(() => { const c = lookCard(); return c.head === 'curly' && c.face === 'glassesRound' && Object.keys(c).every(k => LOOK_SLOTS.includes(k)); }) && !(await ev(() => JSON.stringify(myCard()))).includes('"owned"'), 'the friend card carries only worn ids, not what you own');
  t.check(await ev(() => mergeStates({ looks: { owned: [{ id: 'bag' }], worn: { head: { id: 'cap', ts: 5 } } } }, { looks: { owned: [{ id: 'boots' }], worn: { head: { id: '', ts: 9 } } } }).looks.owned.length) === 2, 'two devices merge owned pieces');
  t.check(await ev(() => { const m = mergeStates({ looks: { owned: [], worn: { head: { id: 'cap', ts: 5 } } } }, { looks: { owned: [], worn: { head: { id: '', ts: 9 } } } }); return m.looks.worn.head.id === ''; }), 'taking a piece off on one device wins over an older wear on another');
  t.check(await ev(() => xpTotal() === xpTotal()) && await ev(() => { const x = xpTotal(), c = coins(); lookBuy('boots'); lookWear('boots'); return xpTotal() === x && coins() === c; }), 'clothes never change XP or coins');
  // faces: with everything on, the base face area (skin ellipse) is still drawn first, the only face item is a frame with no fill
  t.check(await ev(() => { state.looks.worn.face = { id: 'glassesRound', ts: 9 }; const s = avatarSVG('me'); const m = s.match(/<g class="lk lk-glassesRound">(.*?)<\/g>/); return !!m && /fill="none"/.test(m[1]) && !/<ellipse|<circle[^>]*fill="#/.test(m[1].replace(/fill="none"/g, '')); }), 'glasses are an empty frame: no eyes, no filled shapes');
  await t.sec(p, 'me'); await p.locator('[data-a=lkWear]').count() === 0 && await p.click('[data-a=meSec][data-id=clothes]'); await p.waitForSelector('[data-a=lkWear]');
  t.check(await p.locator('[data-a=lkWear]').count() >= 2, 'Character > Me lists your pieces to wear');
  await t.goTab(p, 'shop'); await p.click('[data-a=shopView][data-v=looks]'); await p.waitForSelector('.item');
  t.check(!/تاج صغير|Small tiara|Loose dress|فستان/.test(await p.textContent('.main')), 'the boy store does not list girl-only pieces');
  t.check(app.errors.length === 0, 'no page errors' + (app.errors[0] ? ': ' + app.errors[0] : ''));
};
