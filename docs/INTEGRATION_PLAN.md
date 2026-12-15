# Saai: how everything feeds everything (integration plan)
Status: approved 2026-12-15 with all recommended options (one adventure gold; backdate any past day; stat mapping as listed). Principle from the owner: **real life drives ~80%, the game ~20%.**

## The loop (nothing orphaned)
1. **Compass (goals)**: what I want to reach, what I want to overcome, what I repeat daily. Goals are tagged to one of the 6 areas and linked to habits.
2. **Daily life**: habits (build / quit) + goals' milestones. Any past day can be filled in (backdating).
3. **Six areas**: XP per area comes only from the log (as today). Level, titles, avatar gear stay real-life only (hard rule 1).
4. **Hero stats (adventure only)**: each area level becomes one game stat. [DECIDE mapping, recommended below]
5. **Story**: main story is never blocked by stats. Optional side quests/trials have requirements (stat >= X, gear power >= Y). Rewards are campaign-only (lore, companion, items, gold, boxes).
6. **Gear/boxes**: gold buys boxes; gear adds a bonus to stats, capped (see 80/20 rule). Mythic/unique gear is earned by **goal milestones** from step 1, not rolled.
Everything points back to step 2: the strongest way to progress in the game is to live your goals.

## 1. Compass (goals and direction)
- Three lists on one screen: **Reach** (goals, optional target date, 1-5 milestones, linked habits), **Overcome** (quit-habits, already have Shadows), **Daily** (habits).
- Goal progress is derived from linked habit logs and ticked milestones. Never infer completion from silence (rule 3); no overdue shaming, a passed date just asks "move it or keep going?".
- Onboarding gets an optional "What do you want to reach?" step. Existing `char.quest` becomes the first goal.
- Data: `state.goals=[{id,title,attr,due?,milestones:[{id,text,done?}],habitIds[]}]`, merged by id union (done wins), deletions via tomb.

## 2. Backdating
- "Add for another day": date picker, today back to the player's first entry, never the future. Entry is marked `late:true` for transparency only (same rewards, no penalty, no shame).
- Streaks and reports recalculate from dates. Adventure steps keep the existing cap of 5 per date, so backdating cannot farm story progress. Sync is unaffected (log is an id-union).
- [DECIDE] limit: any past date (recommended, it is a private diary) or last 30 days.

## 3. Hero stats (adventure only)
Recommended mapping (change freely): health -> **HP**, spirit -> **Defense** (steadiness), work -> **Attack**, learning -> **Crit** (insight), relationships -> **Speed** (initiative, teamwork), service -> **Stamina** (endurance).
- life part = base + curve(area level) with diminishing returns. Gear part = sum of equipped power mapped to stats, **capped at 25% of the life part** => life >= 80% of any stat.
- Stats never feed back into XP, coins, level, attributes (one-way arrow: life -> game).
- Show on the Character screen as a small "In the valley" card.

## 4. Story and side quests
- Add `requires: {stat:{attack:12}, gear:8}` to optional nodes only (side quests/trials); main path has none. Failing a requirement shows what real-life area would raise it, never a penalty or lock-out wording.
- Side quests grant campaign rewards only. [DECIDE] currency: **one adventure gold** fed ~80% by life and ~20% by side quests (recommended, nothing to juggle), or a separate story coin (3 currencies: coins, gold, story coin).

## 5. Missing gear tiers
- Mythic and unique: awarded at goal milestones (e.g. finish a goal, 60-day streak in an area), one-of-a-kind per player, never rolled or bought.
- Cards get inline-SVG art in the brand style: one object silhouette per slot, tinted/glow by tier, no faces or avatar overlays.

## Build order (small commits, each with tests)
1. Backdating. 2. Compass + onboarding. 3. Hero stats + gear bonus cap + stat card. 4. Side-quest requirements + rewards. 5. Mythic/unique via milestones. 6. Gear card art. 7. Polish, docs, real-device check.
