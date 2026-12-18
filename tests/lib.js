/* Shared test helpers: a fake Supabase backend + page factory. */
const { chromium } = require('playwright');
const path = require('path');
const http = require('http'), fs = require('fs');
let APP = process.env.APP_URL || null, server = null;
/* Serve the repo folder over http (the app fetches content/*.json, which file:// can't do). */
async function serve(){
  if(APP) return;
  const root = path.resolve(__dirname, '..'), types = { '.html': 'text/html; charset=utf-8', '.json': 'application/json; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8' };
  server = http.createServer((req, res) => {
    const f = path.join(root, decodeURIComponent(req.url.split('?')[0]).replace(/^\/+/, '') || 'index.html');
    if(!f.startsWith(root) || !fs.existsSync(f) || fs.statSync(f).isDirectory()){ res.writeHead(404); return res.end(); }
    res.writeHead(200, { 'Content-Type': types[path.extname(f)] || 'application/octet-stream' }); fs.createReadStream(f).pipe(res);
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  APP = `http://127.0.0.1:${server.address().port}/index.html`;
}
const stopServe = () => server && server.close();

class Backend {
  constructor(){ this.users = {}; this.rows = {}; this.uid = 0; this.pub = {}; this.friends = {}; this.refs = {}; this.events = []; this.admins = []; this.netDown = false; this.confirmOn = false; }
  /* in-memory copy of the friends / referral functions in supabase/migrations/20261217_friends_referrals.sql */
  rpc(name, a, u){
    const norm = c => String(c || '').replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    const byCode = c => Object.keys(this.pub).find(k => this.pub[k].code === norm(c));
    const me = () => { if(!this.pub[u]) this.pub[u] = { code: 'T' + String(u).replace(/\D/g, '').padStart(7, '0'), name: '', card: null, share: true }; return this.pub[u]; };
    const F = () => (this.friends[u] = this.friends[u] || []);
    switch(name){
      case 'my_profile': return { data: { code: me().code, share: me().share } };
      case 'profile_sync': { const m = me(); m.name = String(a.p_name || '').slice(0, 40); m.card = a.p_card; m.share = a.p_share !== false; return { data: null }; }
      case 'profile_new_code': { const m = me(); m.code = 'N' + (++this.uid).toString().padStart(7, '0'); return { data: m.code }; }
      case 'friend_add': { const G = (this.guess = this.guess || {}); G[u] = G[u] || 0; if(G[u] >= 10) return { data: 'locked' }; const f = byCode(a.p_code); if(!f){ G[u]++; return { data: 'not_found' }; } if(f === u) return { data: 'self' }; if(F().includes(f)) return { data: 'exists' }; if(F().length >= 200) return { data: 'full' }; F().push(f); return { data: 'ok' }; }
      case 'friend_remove': this.friends[u] = F().filter(x => x !== a.p_friend); return { data: null };
      case 'friend_list': return { data: F().map(f => ({ friend_id: f, name: this.pub[f].name, card: this.pub[f].share ? this.pub[f].card : null, shared: this.pub[f].share })) };
      case 'referral_claim': { const inv = byCode(a.p_code); if(!inv) return { data: 'not_found' }; if(inv === u) return { data: 'self' }; if(this.refs[u]) return { data: 'already' }; if(this.refs[inv] === u) return { data: 'mutual' }; this.refs[u] = inv; return { data: 'ok' }; }
      case 'referral_stats': { const inv = this.refs[u]; return { data: { count: Object.values(this.refs).filter(x => x === u).length, invitedBy: inv && this.pub[inv] ? this.pub[inv].name : null, claimed: !!inv } }; }
      case 'log_event': this.events.push({ u, name: a.p_name, props: a.p_props }); return { data: null };
      case 'is_admin': return { data: this.admins.includes(u) };
      case 'admin_overview': if(!this.admins.includes(u)) return { error: { message: 'forbidden' } }; return { data: { today: '2026-12-17', totals: { users: 3, with_char: 3, acted_ever: 2, returned: 1, acted_today: 1, acted_7d: 2, opened_7d: 2 }, daily: [{ day: '2026-12-16', new: 1, acted: 1, opened: 2 }, { day: '2026-12-17', new: 2, acted: 1, opened: 2 }], retention: [{ n: 1, eligible: 2, kept: 1 }, { n: 7, eligible: 0, kept: 0 }, { n: 30, eligible: 0, kept: 0 }], features: { with_friend: 1, referrals: 1, duels: 2, notif_off: 0 }, events: { app_open: 4, duel_done: 2 } } };
      case 'admin_users': if(!this.admins.includes(u)) return { error: { message: 'forbidden' } }; return { data: [{ user_id: 'x1', created: '2026-12-16', last_seen: '2026-12-17', email_masked: 'os***@gmail.com', name: 'Osama', lvl: 3, actions: 12, acted_days: 4, last_acted: '2026-12-17', friends: 1, notif_on: true }] };
    }
    return { error: { message: 'unknown rpc ' + name } };
  }
  handle(op, p){
    if(this.netDown) return { netErr: true };
    switch(op){
      case 'signUp': {
        if(this.users[p.email]) return { error: { code: 'user_already_exists', message: 'User already registered' } };
        if(p.password.length < 6) return { error: { code: 'weak_password', message: 'Password should be at least 6 characters' } };
        const u = { id: 'u' + (++this.uid), email: p.email, identities: [1] };
        this.users[p.email] = { ...u, password: p.password };
        return this.confirmOn ? { data: { user: u, session: null } } : { data: { user: u, session: { user: u } } };
      }
      case 'signIn': {
        const u = this.users[p.email];
        if(!u || u.password !== p.password) return { error: { code: 'invalid_credentials', message: 'Invalid login credentials' } };
        const user = { id: u.id, email: u.email };
        return { data: { user, session: { user } } };
      }
      case 'get': { const r = this.rows[p.user_id]; return { data: r ? { data: r.data, rev: r.rev } : null }; }
      case 'insert': {
        if(this.rows[p.user_id]) return { error: { code: '23505', message: 'duplicate key' } };
        this.rows[p.user_id] = { data: p.data, rev: p.rev == null ? 1 : p.rev }; return {};
      }
      case 'update': {
        const r = this.rows[p.user_id];
        if(!r || r.rev !== p.expectRev) return { rows: [] };
        r.data = p.data; r.rev = p.rev; return { rows: [{ rev: r.rev }] };
      }
      case 'upsert': { const r = this.rows[p.user_id]; this.rows[p.user_id] = { data: p.data, rev: r ? r.rev : 0 }; return {}; }
      case 'rpc': return this.rpc(p.name, p.args || {}, p.user_id);
      case 'deleteAccount': { for(const k of Object.keys(this.users)) if(this.users[k].id === p.user_id) delete this.users[k]; delete this.rows[p.user_id]; delete this.pub[p.user_id]; delete this.friends[p.user_id]; delete this.refs[p.user_id]; return {}; }
      case 'del': delete this.rows[p.user_id]; return {};
    }
    return {};
  }
}

/* The script injected into every page: a tiny in-page imitation of supabase-js. */
function mockClientScript(){
  const listeners = [];
  const netFail = () => { const e = new Error('Failed to fetch'); e.name = 'AuthRetryableFetchError'; return e; };
  const authCall = async (op, p) => { const r = await window.__be(op, p); if(r.netErr) throw netFail(); return r; };
  const setSess = s => { if(s) localStorage.setItem('mock_session', JSON.stringify(s)); else localStorage.removeItem('mock_session'); };
  const builder = (kind, payload) => {
    const f = {}; let sel = false;
    const run = async () => {
      let r;
      if(kind === 'select') { r = await window.__be('get', { user_id: f.user_id }); if(r.netErr) return { data: null, error: { message: 'Failed to fetch' } }; return { data: r.data, error: null }; }
      if(kind === 'insert') { r = await window.__be('insert', payload); }
      else if(kind === 'upsert') { r = await window.__be('upsert', payload); }
      else if(kind === 'update') { r = await window.__be('update', { user_id: f.user_id, expectRev: f.rev, rev: payload.rev, data: payload.data }); if(r.netErr) return { data: null, error: { message: 'Failed to fetch' } }; return { data: sel ? r.rows : null, error: null }; }
      else if(kind === 'delete') { r = await window.__be('del', { user_id: f.user_id }); }
      if(r.netErr) return { error: { message: 'Failed to fetch' } };
      return { error: r.error || null };
    };
    const b = {
      eq(c, v){ f[c] = v; return b; },
      select(){ sel = true; return b; },
      async maybeSingle(){ return run(); },
      then(res, rej){ return run().then(res, rej); }
    };
    return b;
  };
  window.__fire = ev => listeners.forEach(f => f(ev));
  window.supabase = { createClient: () => ({
    auth: {
      async getSession(){ const s = localStorage.getItem('mock_session'); return { data: { session: s ? JSON.parse(s) : null } }; },
      async signUp(p){ const r = await authCall('signUp', p); if(r.data && r.data.session) setSess(r.data.session); return r; },
      async signInWithPassword(p){ const r = await authCall('signIn', p); if(r.data && r.data.session) setSess(r.data.session); return r; },
      async signInWithOAuth(p){ window.__oauth = p; return { data: {}, error: null }; },
      async resetPasswordForEmail(email, o){ window.__reset = { email, o }; return { data: {}, error: null }; },
      async updateUser(p){ window.__upd = p; return { data: {}, error: null }; },
      async signOut(){ setSess(null); listeners.forEach(f => f('SIGNED_OUT')); return { error: null }; },
      onAuthStateChange(cb){ listeners.push(cb); return { data: { subscription: {} } }; }
    },
    functions: { async invoke(name){ window.__fn = name; const sess = JSON.parse(localStorage.getItem('mock_session') || 'null'); const r = await window.__be('deleteAccount', { user_id: sess && sess.user.id }); if(r.netErr) return { data: null, error: { message: 'Failed to fetch' } }; return { data: { ok: true }, error: null }; } },
    async rpc(name, args){ const sess = JSON.parse(localStorage.getItem('mock_session') || 'null'); const r = await window.__be('rpc', { name, args, user_id: sess && sess.user && sess.user.id }); if(r.netErr) return { data: null, error: { message: 'Failed to fetch' } }; return { data: r.data === undefined ? null : r.data, error: r.error || null }; },
    from: () => ({
      select: () => builder('select'),
      insert: row => builder('insert', row),
      upsert: row => builder('upsert', row),
      update: row => builder('update', row),
      delete: () => builder('delete')
    })
  }) };
}

async function launch(){ return chromium.launch(); }

async function openApp(browser, backend, opts = {}){
  const ctx = opts.ctx || await browser.newContext({ viewport: { width: opts.width || 900, height: opts.height || 1000 } });
  if(!opts.ctx) await ctx.exposeFunction('__be', async (op, p) => backend.handle(op, p));
  if(!opts.noLib) await ctx.addInitScript(mockClientScript);
  if(opts.lang) await ctx.addInitScript(l => { if(!localStorage.getItem('saai_lang')) localStorage.setItem('saai_lang', l); }, opts.lang);
  if(opts.pre) await ctx.addInitScript(opts.pre);
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push('PAGEERR ' + e.message));
  page.on('console', m => { if(m.type() === 'error' && !/Failed to load resource/.test(m.text())) errors.push('CONSOLE ' + m.text()); });
  await page.route('**/supabase-js@2**', r => r.fulfill({ contentType: 'application/javascript', body: '/* stubbed: tests use an in-page fake */' }));
  await page.goto(APP + (opts.query || ""));
  return { ctx, page, errors };
}

const fillAuth = async (page, email, pw) => {
  await page.fill('input[name=email]', email); await page.fill('input[name=password]', pw);
  if(await page.locator('#agree').count()) await page.check('#agree');
  await page.click('#authf button[type=submit]');
};
async function signUp(page, email, pw = 'secret1'){
  await page.waitForSelector('#authf');
  await page.click('[data-a=authTab][data-v=signup]'); await fillAuth(page, email, pw);
}
async function signIn(page, email, pw = 'secret1'){ await page.waitForSelector('#authf'); await fillAuth(page, email, pw); }
async function createChar(page, { name = 'Tester', good = [], bad = [], gender = 'm', quest = '' } = {}){
  await page.waitForSelector('#obf, .intro');
  if(await page.locator('.intro').count()) await page.click('.intro [data-a=introSkip]');   // the 3 intro screens are skippable
  await page.waitForSelector('#obf');
  await page.fill('input[name=name]', name); if(quest) await page.fill('input[name=quest]', quest);
  await page.fill('textarea[name=good]', good.join('\n')); await page.fill('textarea[name=bad]', bad.join('\n'));
  await page.selectOption('select[name=gender]', gender);
  await page.click('#obf button[type=submit]'); await page.waitForSelector('.top');
}
/* wait for the character form, skipping the intro screens when they show */
async function toCharForm(page){ await page.waitForSelector('#obf, .intro'); if(await page.locator('.intro').count()) await page.click('.intro [data-a=introSkip]'); await page.waitForSelector('#obf'); }
/* sign up a brand-new user in a fresh page and create a character; returns what openApp returns */
async function freshPlayer(browser, backend, email, charOpts = {}, appOpts = {}){
  const app = await openApp(browser, backend, { lang: 'en', ...appOpts });
  await signUp(app.page, email); await createChar(app.page, charOpts);
  return app;
}
/* go to a tab; report/log/settings live under "More" */
async function goTab(page, name){
  if(name === 'hero'){ await goTab(page, 'char'); await page.click('[data-a=charView][data-v=hero]'); return; }
  if(name === 'boxes' || name === 'gear'){ await goTab(page, 'shop'); await page.click('[data-a=shopView][data-v=adv]'); return; }
  if(!['home', 'adv', 'char', 'shop', 'more'].includes(name)){
    if(!(await page.locator(`[data-a=tab][data-v=${name}]`).count())) await page.click('nav [data-a=tab][data-v=more]');
  }
  await page.click(`${['home', 'adv', 'char', 'shop', 'more'].includes(name) ? 'nav ' : ''}[data-a=tab][data-v=${name}]`);
}
/* open a section from the hub tiles: build/quit/goals/khair (habits), me/hero (character), treats/adv/looks/world (shop) */
async function sec(page, v){
  const kind = ['build','quit','goals','khair'].includes(v) ? ['home','homeOpen'] : ['me','hero'].includes(v) ? ['char','charView'] : ['shop','shopView'];
  const sel = `[data-a=${kind[1]}][data-v=${v}]`;
  if(!(await page.locator(sel).count())) await goTab(page, kind[0]);
  if(!(await page.locator(sel).count())) await page.evaluate(k => { ui.homeView = null; ui.charView = null; ui.shopView = null; render(); }, 0);
  await page.click(sel);
}
const settle = ms => new Promise(r => setTimeout(r, ms));
/* the Journey map: show the region around the current crossroads, check a point, open it and start it */
const showMap = (page, region = 0) => page.evaluate(r => { ui.advView = 'map'; ui.mapRegion = r; render(); }, region);
const ptLocked = (page, c) => page.locator('.pt[data-c=' + c + ']').evaluate(e => e.classList.contains('locked'));
const ptEnter = async (page, c) => { await page.click('.pt[data-c=' + c + ']'); await page.click('.ptm [data-a=advQuest]'); };
module.exports = { sec, showMap, ptLocked, ptEnter, goTab, serve, stopServe, appUrl: () => APP, Backend, launch, openApp, signUp, signIn, fillAuth, createChar, freshPlayer, settle, toCharForm };
