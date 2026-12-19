/* Downloadable cards: image output, privacy (no habit/goal names), blank-face avatar, adventure-only wording. */
module.exports = async (t) => {
  const be = new t.Backend();
  const app = await t.freshPlayer(t.browser, be, 'cd@b.co', { name: 'Cd', quest: 'ZZ-secret-goal', good: ['ZZ-secret-habit'], bad: ['ZZ-secret-bad'] });
  const p = app.page, ev = (f, a) => p.evaluate(f, a);
  await ev(() => { window.toast = () => {}; });
  await t.sec(p, 'me');
  t.check(await p.locator('[data-a=card][data-id=life]').count() === 1 && await p.locator('.cardbtn').count() === 2, 'the life card button is at the top of Me');
  await p.click('[data-a=charBack]'); await t.sec(p, 'hero');
  await p.waitForSelector('[data-a=card][data-id=hero]');
  t.check(await p.locator('[data-a=card][data-id=hero]').count() === 1, 'the hero card button is on the Hero page');
  const r = await ev(async () => {
    const texts = []; const orig = CanvasRenderingContext2D.prototype.fillText; CanvasRenderingContext2D.prototype.fillText = function (s, ...a) { texts.push(String(s)); return orig.call(this, s, ...a); };
    state.shadows = [state.habits.find(h => h.type === 'bad').id];
    const life = await drawLifeCard(), hero = await drawHeroCard(); CanvasRenderingContext2D.prototype.fillText = orig;
    return { lw: life.width, lh: life.height, hw: hero.width, hh: hero.height, png: hero.toDataURL('image/png').startsWith('data:image/png'), texts };
  });
  t.check(r.lw === 1080 && r.hw === 1080 && r.lh > 1000 && r.hh > 1800 && r.png, 'both cards render as PNG-capable images');
  t.check(!r.texts.some(x => /ZZ-secret/.test(x)), 'no habit, quit-habit or goal names appear on either card');
  t.check(r.texts.some(x => x === 'Cd'), 'the character name is on the cards');
  await p.locator('[data-a=card][data-id=hero]').click();
  await p.waitForSelector('.cardprev', { timeout: 15000 });
  t.check(await p.locator('a[download]').count() === 1 && /\.png$/.test(await p.locator('a[download]').getAttribute('download')), 'the preview offers a PNG download');
  t.check(await ev(() => !/face|eyes|mouth/i.test(avatarSVG().replace(/aria-label="[^"]*"/, ''))), 'the avatar used on the card keeps a blank face');
};
