# Adventure layer — plan (agreed direction, 2026-12-15)

## Principles
1. **Real life creates the hero.** Adventure grants *campaign* rewards only (lore pages, companions, map unlocks, campaign cosmetics). Never XP, coins, level, attributes, titles or avatar gear.
2. **Authored spine, optional AI flavour.** Regions, events and choices are written content in the database. AI (later) only rephrases/personalises text; it never picks outcomes, rewards or limits. The app works fully without AI.
3. **Earned, not bought.** A *step* is earned by a real action (done / resisted), at most **5 per day**. Slips and silence never cost steps and never lock content (no shame, recovery over punishment).
4. **Original world.** We borrow only universal genre structure (hub → road → ruin → boss; quest types; companions), never names, places, quests or art from any existing game (WoW, D&D, etc.).
5. **Ethics:** never claim divine acceptance/rejection; no fear or guilt framing; habits/practices stay private; religious practice is never a "quest to fail".
6. **Server-side limits.** Daily step cap and (later) AI quota live on the server so they can change (plans, tokens) without rewriting the app.

## Data model (additive, separate from `player_state`)
- `adventure_content` (public read): `id`, `version`, `locale-neutral JSON` — see node shape below. Start as a static JSON file in the repo; move to a table when content updates must not need a deploy.
- `adventure_progress(user_id pk, data jsonb, rev int)`: current region, node, visited, collected campaign items, steps earned/spent per day. RLS own-row, same pattern as `player_state`.
- Node shape (text always `{ar, en}`; ids never translated):
```
{ id, region, attr?: "health|learning|relationships|spirit|work|service",
  text: {ar,en}, choices: [{ id, label:{ar,en}, next, requires?: {item|visited} }],
  reward?: { type: "lore|item|companion|map", id } }   // never xp/coins
```
- Tests (like i18n parity): every `next` exists, no unreachable nodes, ar/en both present, no reward of a forbidden type, content has no shaming words list.

## MVP steps
1. **Region 1, no AI** (below), ~15 nodes with branches; steps from real actions; journal screen for collected items. *Question it answers: does the story make people come back without distracting from the habits?*
2. **Optional AI flavour** via Edge Function (key as server secret, per-user daily quota, fallback to authored text, spend limit set by the owner in the provider console).
3. **Measure** (owner + 5–10 people): return days, habits logged before/after, do they skip habits to chase the story?
4. **Then** decide the business model (plans/tokens), reusing the server-side limits.

## Region 1 — "وادي الفوانيس" / The Lantern Valley (original)
A quiet desert valley whose lanterns light up as the traveller does real good in life. Six landmarks, one per attribute, so a real action opens the matching place:
| Attribute | Landmark (working names) |
|---|---|
| Health | عين الماء — the Spring |
| Learning | مكتبة الرمل — the Sand Library |
| Relationships | سوق القافلة — the Caravan Market |
| Spirit | تلّة الهدوء — the Quiet Hill |
| Work | ورشة الحَدّاد — the Smith's Workshop |
| Service | بستان الضيافة — the Orchard of Hospitality |
Event types (generic): meet someone who needs help, find a clue, choose a road, fix/build something, a small trial with two honest ways through (no failure state that punishes), a calm rest scene. Companion: a small lantern-keeper character who comments warmly on the traveller's progress.
Tone: warm, short, Egyptian-colloquial Arabic; no violence focus, no fear, no guilt.
