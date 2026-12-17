/* Friends + invites: codes, one-time inviter, gifts (adventure only), friend card privacy. */
module.exports = async (t) => {
  const be = new t.Backend();
  const A = await t.freshPlayer(t.browser, be, 'sa@b.co', { name: 'Alice', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const B = await t.freshPlayer(t.browser, be, 'sb@b.co', { name: 'Bob', quest: 'Q', good: ['Walk'], bad: ['Sugar'] });
  const a = A.page, b = B.page;
  for (const p of [a, b]) await p.evaluate(() => { window.toast = () => {}; });
  const code = async p => { await t.goTab(p, 'referral'); await p.waitForSelector('.codebox .code'); return (await p.textContent('.codebox .code')).trim(); };
  const ca = await code(a);
  t.check(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/.test(ca), 'my invite code is shown as XXXX-XXXX');
  t.check(await a.locator('.rfg').count() === 5, 'five gift milestones are listed (5, 10, 20, 50, 100)');
  // Bob enters Alice's code in the "who invited me" tab
  await code(b); await b.click('[data-a=refTab][data-v=enter]');
  await b.fill('#refCode', ca.toLowerCase()); await b.click('[data-a=refSend]');
  await b.waitForFunction(() => /recorded/i.test(document.getElementById('refMsg')?.textContent || '') || /Invited by/.test(document.body.textContent));
  t.check(/Invited by Alice/.test(await b.textContent('.main')), 'the invitee sees who invited him, and the box is gone');
  t.check(await b.locator('#refCode').count() === 0, 'only one inviter code per player');
  await t.goTab(a, 'home'); await t.goTab(a, 'referral');
  await a.waitForFunction(() => /1 friends joined/.test(document.body.textContent));
  t.check(true, 'the inviter sees the joined count');
  // Alice cannot use her own code; Bob cannot enter Alice\'s inviter back (mutual)
  await t.goTab(a, 'referral'); await a.click('[data-a=refTab][data-v=enter]');
  await a.fill('#refCode', ca); await a.click('[data-a=refSend]');
  await a.waitForFunction(() => /your own code/i.test(document.getElementById('refMsg')?.textContent || ''));
  const cb = await b.evaluate(() => soc.code).then(c => c.slice(0, 4) + '-' + c.slice(4));
  await a.fill('#refCode', cb); await a.click('[data-a=refSend]');
  await a.waitForFunction(() => /joined with your code/i.test(document.getElementById('refMsg')?.textContent || ''));
  t.check(true, 'self and mutual invites are refused with a friendly message');
  // gifts: 5 friends needed; forge the count to test claim once, no XP change
  await a.evaluate(() => { soc.count = 5; ui.refTab = 'mine'; render(); });
  const xp0 = await a.evaluate(() => xpTotal()), g0 = await a.evaluate(() => gold());
  await a.click('[data-a=giftClaim][data-n="5"]');
  t.check(await a.evaluate(() => gold()) === g0 + 20 && await a.evaluate(() => xpTotal()) === xp0, 'the gift gives gold only and never XP');
  t.check(await a.locator('[data-a=giftClaim][data-n="5"]').count() === 0, 'a gift can be claimed once');
  // friends: Alice adds Bob by code; sees his card; Bob has sharing on
  await t.goTab(a, 'friends'); await a.waitForSelector('#frCode');
  await a.fill('#frCode', cb); await a.click('[data-a=frAdd]');
  await a.waitForSelector('.frrow');
  await b.evaluate(() => profilePush(true)); await a.evaluate(() => socLoad(true));
  await a.waitForFunction(() => soc.friends.length === 1 && soc.friends[0].name === 'Bob');
  await a.click('.frrow');
  const html = await a.innerHTML('.fcard');
  t.check(/Bob/.test(html) && /Level 1/.test(html) && /Shadows: \d/.test(html), 'the friend card shows name, level and the shadow count');
  t.check(!/Walk|Sugar|habit/i.test(html), 'the friend card never shows habits or shadow names');
  t.check(await a.locator('.fcard .fav svg').count() === 1, 'the friend card draws his avatar');
  // privacy off hides the card
  await a.evaluate(() => closeModal());
  await b.evaluate(() => { soc.share = false; return profilePush(true); });
  await a.evaluate(() => socLoad(true)); await a.waitForFunction(() => soc.friends[0] && soc.friends[0].card === null);
  await t.goTab(a, 'friends');
  t.check(/hidden/.test(await a.textContent('.frrow')), 'a friend who turns sharing off shows as hidden');
  // remove
  await a.evaluate(() => { friendCardModal({ friend_id: soc.friends[0].friend_id, name: 'Bob', card: { xp: 0, char: { gender: 'm' }, eq: {}, ab: {}, sh: 0 } }); });
  await a.click('[data-a=frRemove]'); await a.waitForFunction(() => soc.friends.length === 0);
  t.check(true, 'a friend can be removed');
  // unknown code
  await t.goTab(a, 'friends'); await a.fill('#frCode', 'ZZZZ-ZZZZ'); await a.click('[data-a=frAdd]');
  await a.waitForFunction(() => /doesn't exist/.test(document.getElementById('frMsg')?.textContent || ''));
  t.check(true, 'an unknown code gets a clear message');
  // guessing limit: after 10 wrong codes the server answers "locked", and the message is calm
  for(let i = 0; i < 9; i++){ await a.fill('#frCode', 'ZZZZ-ZZZ' + i); await a.click('[data-a=frAdd]'); await a.waitForTimeout(60); }
  await a.fill('#frCode', 'ZZZZ-ZZZZ'); await a.click('[data-a=frAdd]');
  await a.waitForFunction(() => /Too many wrong codes/.test(document.getElementById('frMsg')?.textContent || ''));
  t.check(!/hack|attack|ban|blocked/i.test(await a.textContent('#frMsg')), 'after 10 wrong codes the player is asked to wait 5 minutes (no scary wording)');
  await A.ctx?.close?.(); await B.ctx?.close?.();
};
