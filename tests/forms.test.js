/* Add/edit forms: radio-based controls keep the same field names; stepper, type toggle, preview. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'fm@b.co', { name: 'Fm', good: ['Walk'], bad: [] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await ev(() => habitForm());
  t.check(await p.locator('#hf input[name=attr]').count() === 6 && await p.locator('#hf input[name=diff]').count() === 4, 'attribute chips (6) and difficulty cards (4) are radio inputs');
  t.check(await p.locator('#hf_times').isVisible(), 'times stepper shown for a habit I am building');
  await p.locator('#hf .seg .opt').nth(1).click();
  t.check(await p.locator('#hf_times').isHidden(), 'times stepper hidden when quitting a habit');
  await p.locator('#hf .seg .opt').nth(0).click();
  await p.locator('#hf [data-step="1"]').click(); await p.locator('#hf [data-step="1"]').click();
  t.check(await p.inputValue('#hf_target') === '3', 'stepper increases times');
  await p.fill('#hf_name', 'Read pages');
  await p.locator('#hf .achips .opt').nth(1).click(); await p.locator('#hf .dcards .opt').nth(2).click();
  await p.click('#hf button[type=submit]');
  const h = await ev(() => state.habits.find(x => x.name === 'Read pages'));
  t.check(h && h.attr === 'learning' && h.diff === 'challenging' && h.target === 3 && h.type === 'good', 'saved habit has chosen type, area, difficulty and times');
  await ev(id => habitForm(id), h.id);
  t.check(await p.locator('#hf input[name=attr]:checked').getAttribute('value') === 'learning' && await p.locator('#hf input[name=diff]:checked').getAttribute('value') === 'challenging', 'edit form preselects saved choices');
  t.check(await p.locator('#hf .factions [data-a=archiveHabit]').count() === 1 && await p.locator('#hf .factions [type=submit]').count() === 1, 'save, cancel and remove sit in one action row under the divider');
  await ev(() => closeModal());
  await ev(() => shopForm());
  await p.fill('#sf_name', 'Coffee'); await p.locator('#sf [data-e="☕"]').click(); await p.locator('#sf [data-p="10"]').click();
  t.check(await p.inputValue('#sf_icon') === '☕' && await p.inputValue('#sf_price') === '60' && await p.locator('.fprev').count() === 0, 'icon and price follow the taps; there is no preview row');
  await p.click('#sf button[type=submit]');
  t.check(await ev(() => state.shop.some(x => x.name === 'Coffee' && x.icon === '☕' && x.price === 60)), 'shop item saved from the new form');
};
