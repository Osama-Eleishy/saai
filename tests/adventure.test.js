/* Content checks for the adventure: structure, translations, reachability, and the "campaign rewards only" rule. */
const fs = require('fs'), path = require('path');
module.exports = async (t) => {
  const dir = path.resolve(__dirname, '..', 'content');
  const files = fs.readdirSync(dir).filter(f => f.endsWith('.json') && Array.isArray(JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')).nodes));
  t.check(files.length > 0, 'adventure content files exist');
  const ATTRS = ['health', 'learning', 'relationships', 'spirit', 'work', 'service'];
  const REWARD_OK = new Set(['lore', 'lantern', 'companion', 'item', 'map', 'gold', 'trial', 'ember', 'gear', 'ability']);
  const BAD = /فشل|فاشل|عيب|عقاب|ذنب|failure|failed|shame|punish|guilt|sinful|you lost/i;
  for(const f of files){
    const d = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')), nodes = new Map(d.nodes.map(n => [n.id, n]));
    const tr = o => o && typeof o.ar === 'string' && o.ar.trim() && typeof o.en === 'string' && o.en.trim();
    t.check(nodes.size === d.nodes.length, f + ': node ids are unique');
    t.check(nodes.has(d.start), f + ': start node exists');
    t.check(d.nodes.every(n => tr(n.text)), f + ': every node has Arabic and English text');
    const choices = d.nodes.flatMap(n => n.choices.map(c => ({ n, c })));
    t.check(choices.every(({ c }) => tr(c.label)), f + ': every choice has Arabic and English label');
    t.check(choices.every(({ c }) => nodes.has(c.next)), f + ': every choice leads to an existing node');
    t.check(choices.every(({ c }) => !c.cost || (c.cost.steps >= 1 && (!c.cost.attr || ATTRS.includes(c.cost.attr)))), f + ': step costs are valid');
    t.check(d.nodes.every(n => !n.attr || ATTRS.includes(n.attr)), f + ': attributes are valid');
    // reachability
    const seen = new Set([d.start]), q = [d.start];
    while(q.length){ const n = nodes.get(q.pop()); for(const c of n.choices) if(!seen.has(c.next)){ seen.add(c.next); q.push(c.next); } }
    const unreachable = d.nodes.filter(n => !seen.has(n.id)).map(n => n.id);
    t.check(unreachable.length === 0, f + ': every node is reachable' + (unreachable.length ? ': ' + unreachable : ''));
    t.check(d.nodes.filter(n => n.end).every(n => n.choices.length === 0) && d.nodes.some(n => n.end), f + ': there is an ending and it has no exits');
    // rewards: campaign-only
    const rewards = [...d.nodes.map(n => n.reward), ...d.nodes.flatMap(n => n.bonus || []), ...choices.map(({ c }) => c.reward), ...choices.flatMap(({ c }) => c.rewards || [])].filter(Boolean);
    t.check(rewards.filter(r => r.type === 'gear').every(r => ['common', 'uncommon', 'rare', 'epic', 'legendary'].includes(r.tier)) && rewards.filter(r => r.type === 'ability').every(r => ['passive', 'active'].includes(r.kind)), f + ': gear rewards use box tiers only (no milestone gear); ability rewards are valid');
    t.check(d.nodes.some(n => n.hub) && d.nodes.filter(n => n.side).every(q => q.choices.some(c => d.nodes.find(h => h.hub && h.id === c.next))), f + ': there is a hub and every side quest leads back to it');
    t.check(rewards.every(r => REWARD_OK.has(r.type)), f + ': rewards are campaign types only (never xp/coins/level)');
    t.check(rewards.filter(r => r.type === 'lore').every(r => d.lore[r.id] && tr(d.lore[r.id].title) && tr(d.lore[r.id].text)), f + ': every lore page exists in both languages');
    // gate must be satisfiable: required lanterns <= lanterns obtainable
    const lanterns = new Set(rewards.filter(r => r.type === 'lantern').map(r => r.id));
    const need = Math.max(0, ...choices.map(({ c }) => (c.requires && c.requires.lanterns) || 0));
    t.check(lanterns.size >= need, f + ': the lantern gate can be opened (' + lanterns.size + ' obtainable, ' + need + ' needed)');
    const embers = new Set(rewards.filter(r => r.type === 'ember').map(r => r.id)), needE = Math.max(0, ...choices.map(({ c }) => (c.requires && c.requires.embers) || 0));
    t.check(embers.size >= needE, f + ': the ember gate can be opened (' + embers.size + ' obtainable, ' + needE + ' needed)');
    if(d.entry){ const other = files.filter(x => x !== f).map(x => JSON.parse(fs.readFileSync(path.join(dir, x), 'utf8'))); t.check(other.some(o => o.nodes.some(n => n.id === d.entry.from)) && nodes.has(d.entry.choice.next) && tr(d.entry.choice.label), f + ': the link from the previous region is valid'); }
    // side quests: main path to the ending never needs a stat; gold rewards are small, one-time and capped
    { const seen2 = new Set([d.start]), q2 = [d.start]; let blocked = false;
      while(q2.length){ const n = nodes.get(q2.pop()); for(const c of n.choices){ if(c.requires && c.requires.stat) continue; if(!seen2.has(c.next)){ seen2.add(c.next); q2.push(c.next); } } }
      const end = d.nodes.find(n => n.end); t.check(seen2.has(end.id), f + ': the ending is reachable without any stat requirement'); }
    t.check(rewards.filter(r => r.type === 'gold').every(r => r.amt > 0 && r.amt <= 100), f + ': gold rewards are small and capped');
    t.check(d.nodes.filter(n => n.trial).every(n => n.side && (n.trial.waves || [n.trial.foes]).every(w => w.length > 0 && w.every(x => x.hp > 0 && x.atk > 0 && tr(x.name)))), f + ': trials exist only in side quests and have well-formed, named foes');
    t.check(d.nodes.filter(n => n.side).every(n => !n.end), f + ': side quests never end the story');
    // each attribute has a place
    t.check(ATTRS.every(a => d.nodes.some(n => n.attr === a)), f + ': every life attribute has a place in the story');
    t.check(d.nodes.every(n => n.art), f + ': every node names its illustration');
    // tone
    const all = JSON.stringify([d.nodes.map(n => [n.text, n.choices.map(c => c.label)]), Object.values(d.lore)]);
    t.check(!BAD.test(all), f + ': no shaming / punishing wording');
  }
};
