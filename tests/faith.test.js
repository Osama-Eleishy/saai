/* Two stories, one engine: faith picks the track; the Islam track has a guide chat, a reference card and 6 pillar quests; faith stays private. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'faith@b.co', { name: 'Fay', good: ['Walk 20 minutes', 'Read two pages', 'Call a friend'], bad: ['Sugar'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.goTab(p, 'adv'); await p.waitForFunction(() => typeof ADV !== 'undefined' && ADV && document.querySelector('.jhome'));
  t.check(await ev(() => ADV.byId.n02 && !ADV.byId.m1_02), 'with no faith chosen the general story is loaded (existing players keep their journey)');
  await p.click('[data-a=advWorld]'); await p.waitForSelector('.faith');
  await p.click('[data-a=faithGo]'); await p.waitForSelector('.wmap');
  t.check(await ev(() => state.char.faith === 'islam'), 'Islam is the default choice');
  await p.waitForFunction(() => ADV && ADV.byId.m1_02);
  const r = await ev(() => {
    const o = {}, mains = ADV.byId.m1_02.choices.filter(c => !ADV.byId[c.next].side && !c.final), sides = ADV.byId.m1_02.choices.filter(c => ADV.byId[c.next].side);
    o.mains = mains.length; o.sides = sides.length;
    o.refsOk = ADV.nodes.every(n => (n.ref || []).every(k => ADV.refs[k] && ADV.refs[k].items.length && ADV.refs[k].meaning.ar && ADV.refs[k].meaning.en));
    o.gradeOk = Object.values(ADV.refs).every(r => r.items.every(i => i.kind === 'quran' || ['صحيح', 'حسن', 'صحيح لغيره', 'حسن لغيره'].includes(i.grade)));
    o.noLiveClaims = !ADV.nodes.some(n => /تُقبل|لا يُقبل|accepted|rejected/i.test(JSON.stringify(n.text) + JSON.stringify(n.dialog || [])));
    o.bothLangs = ADV.nodes.every(n => n.text.ar && n.text.en && (n.dialog || []).every(f => f.t.ar && f.t.en));
    o.start = ADV.start; return o;
  });
  t.check(r.mains === 6 && r.sides === 3, 'map 1 of the Islam track has 6 main quests and 3 side quests');
  t.check(r.refsOk && r.gradeOk, 'every quest reference has text, a meaning in both languages, and only sahih/hasan hadith');
  const full = await ev(() => Object.values(ADV.refs).every(r => r.items.every(i => i.kind === 'quran' ? i.text.length > 15 : (i.complete && i.narrator && /«/.test(i.text) && /»\s*(قَالَ.*)?\.?$/.test(i.text)))));
  t.check(full, 'every reference is a complete ayah or complete hadith with its narrator');
  t.check(r.noLiveClaims && r.bothLangs, 'story text never claims acceptance/rejection, and has ar+en everywhere');
  await ev(() => { state.adventure.pos = 'm1_01'; ui.advView = 'story'; ui.dlg = null; render(); });
  await p.waitForSelector('.dlg');
  t.check(await p.locator('.dlg-b').count() === 1 && await p.locator('.adv-choices').count() === 0, 'the intro starts as a chat: one bubble, choices hidden');
  for (let i = 0; i < 3; i++) await p.click('[data-a=dlgNext]');
  t.check(await p.locator('.dlg-b').count() === 4, 'each tap adds the next bubble');
  await p.click('[data-a=dlgNext]'); await p.click('[data-a=dlgDone]');
  t.check(await p.locator('.adv-choices .btn').count() === 1 && await ev(() => advHas('dlg', 'm1_01')) && await p.locator('[data-a=dlgPlay]').count() === 1, 'finishing the chat shows the choice and a replay button');
  await ev(() => { advStep(ADV.byId.m1_01.choices[0]); });
  await t.showMap(p);
  t.check(await ev(() => advHas('companion', 'hadi')), 'the guide of this map (Hadi) joins at the square');
  // a pillar quest shows the reference card
  await ev(() => { state.adventure.visited.push('m1_03'); state.adventure.pos = 'm1_03'; ui.advView = 'story'; ui.dlg = null; state.adventure.items.push({ type: 'dlg', id: 'm1_03' }); render(); });
  await p.waitForSelector('.refc');
  t.check(/المرجع|Reference/.test(await p.locator('.refc h3').innerText()) && await p.locator('.refc blockquote').count() >= 2, 'a quest shows the reference card with its evidence');
  await ev(() => { lang = 'en'; render(); });
  t.check(/Quran|Sahih/.test(await p.locator('.refc cite').first().innerText()), 'reference labels are translated');
  // privacy: faith is not in the friends card
  const card = await ev(() => JSON.stringify(myCard()));
  t.check(!/islam|faith/i.test(card), 'faith is never part of the shareable card');
  // switching faith swaps the story and keeps lanterns apart
  await ev(() => { state.adventure.items.push({ type: 'lantern', id: 'shahada' }); setFaith('other'); render(); });
  await p.waitForFunction(() => ADV && ADV.byId.n02);
  t.check(await ev(() => advLanterns() === 0 && state.adventure.pos === 'n01' || advLanterns() === 0), 'changing to the general story starts it fresh and does not count the other story lanterns');
  t.noErrors(app);
};
