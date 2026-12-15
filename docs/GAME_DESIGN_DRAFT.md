# Game systems — owner's spec + recommendations (DRAFT, 2026-12-15)
Status: not built. Needs owner decisions marked **[DECIDE]**. Builds on `docs/ADVENTURE_PLAN.md`.

## 1. Owner's spec (as given)
- Two reward kinds: (a) **real-life rewards** — editable defaults the player can delete/change/add (already built: the Shop); (b) **in-game items**, fixed, not editable by the player.
- **Gear slots:** head, body armor, hands/weapon (main), off-hand (shield or 2-handed weapon uses both), legs/feet, 2 rings, bracelet. Item power scales with the player's level when received.
- **Boxes:** 7–8 box types priced in coins. Each box = 1 guaranteed item of the tier matching its price + 1 bonus item rolled from fixed odds (same odds for every box so nobody feels cheated). Tiers: common, uncommon, rare, epic, legendary, mythic, unique (unique/very top may be one-of-a-kind).
- **Price ≈ effort:** common ≈ 3 routine habits; epic ≈ a week of work on yourself; legendary ≈ a month; unique ≈ 6–12 months.
- **Character sheet:** passives (start 1, max 3), buffs (1–3, from good habits), debuffs (1–3, from slips), actives (start 1, max 3), ultimate (from ~level 5, new one every N levels). New option appears with progress; player may replace or ignore. **No classes** — abilities are free-choice; the player's behaviour (habits + decision-tree choices) shapes which abilities are offered. Large ability pool so AI is not needed to generate them.

## 2. Recommendations
1. **Rule check — avatar gear.** CLAUDE.md says avatar gear appears only by level, and modest/blank-face rules apply. **Recommendation:** boxes give *adventure equipment* shown as item cards + stats in the Adventure/Character screen, NOT drawn on the avatar (keeps rules + saves art cost). Avatar's visible gear stays level-based. **[DECIDE]** if the owner wants box gear on the avatar → rule change + modest-clothing art for every item.
2. **Power is adventure-only.** Item/skill stats affect only adventure outcomes (flavour, which options are available), never XP, coins, level, attributes.
3. **Currency.** Real-treat coins vs box currency would compete. **Recommendation:** separate "adventure gold" derived from the log (same amounts as coins, tracked separately), so buying a box never reduces real-life treat money. **[DECIDE]** one or two currencies.
4. **Randomness & ethics.** Random rarity is variable-reward psychology (gambling-like). Mitigations: base item always guaranteed; odds shown in-app; pity counter (every N boxes a guaranteed higher bonus); **never any real money**; top tiers (mythic/unique) are **earned by long-term milestones, not rolled**; no global scarcity ("only 100 exist") — it creates FOMO/race; "unique" = one-of-a-kind *per player*.
5. **Prices must follow the real economy.** With ~25 coins/day average (to be measured from the owner's own log), suggested: common 15, uncommon 50, rare 100, epic 175, legendary 700, mythic/unique via milestones. Store prices in content so they can be retuned. Owner's numbers (epic 100, legendary 300, unique 1000) would be reached ~2–4× too fast for his own effort targets.
6. **Odds (bonus roll), sum = 100:** common 70, uncommon 20, rare 7, epic 2.5, legendary 0.5. Fixed for all boxes.
7. **Debuffs → "Shadows".** Debuffs from slips would punish (against "recovery over punishment"). Recommendation: each bad habit being quit can become a *Shadow* (max 3 chosen by the player). The longer he resists, the weaker the shadow and the more it helps (bonus when weak); a slip only lets the shadow "rest" a bit — never a penalty, never locks content. Wording must never shame; sensitive habits are optional/private.
8. **Buffs** are derived automatically from current streaks/attributes (top 3), not chosen. **Passives/actives/ultimate** are chosen from offers: 3 options drawn from the pool, weighted by which attributes the player actually worked on (this is the "personality without classes"). Slots unlock by level (example: L1 P1+A1+buff; L2 P2; L3 A2; L4 P3; L5 A3 + first ultimate; then an offer every level, a new ultimate offer every 5–10 levels). Replace-or-ignore always allowed.
9. **Pool size for MVP:** ~12 passives, ~14 actives, ~6 ultimates, ~12 buff rules, each tagged with an attribute (healing/shield → health, insight → learning, etc.). All authored; AI later only rewrites flavour text.
10. **Order of building (cheapest validation first):** (1) Region 1 story + earned steps + journal; (2) abilities & offers (personalisation, no money, no randomness); (3) shadows; (4) gear + boxes last (most costly, most ethically sensitive) — only if tests show players want it.

## 3. Data (additive)
`adventure_content` (static JSON first): regions, nodes, abilities, items, box definitions (price/odds/tier) — versioned, ar/en.
`adventure_progress(user_id, data jsonb, rev)`: owned items, equipped slots, chosen abilities, shadows, pity counters, gold ledger entries. Same RLS/rev pattern as `player_state`.
Tests: odds sum to 100, prices strictly increasing, no reward type can touch XP/coins/level, slots limits (≤3/≤3/≤3/1 ultimate), content ar/en parity.
