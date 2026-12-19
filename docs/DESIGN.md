# Saai — design reference

## Economy (source of truth: the constants at the top of `js/core.js`)
| Difficulty | XP | Coins |
|---|---|---|
| Routine | 10 | 5 |
| Moderate | 20 | 10 |
| Challenging | 35 | 18 |
| Exceptional | 60 | 30 |

- **Level**: XP needed to leave level L = `100 + (L-1)*30` (level 1→2 needs 100, 2→3 needs 130, …).
- **Attribute level** = `1 + floor(attributeXP / 100)`. Attributes: health, learning, relationships, spirit, work, service.
- **Good habit**: up to `target` completions per day. Streak multiplier = `1 + min(floor(streak/7), 4) * 0.05` (max +20%).
- **Bad habit**: "resist" once per day per habit; "slip" once per day per habit.
  A slip costs the habit's coin value (capped by the current balance) and **never** reduces XP.
  A resist within 2 days after a slip gets a **×1.5 recovery bonus** on XP and coins.
- **Streaks** tolerate one missed day (two consecutive missed days break it). Today not being logged yet is not a miss.
- **Welcome-back bonus**: first earning action after ≥3 days without earning = +15 XP, +8 coins, once per day.
- **Undo**: today's done/resist/slip entries only, and only if the balance would not go negative.
- **Shop**: prices are set by the player; buying adds an inventory item; "I enjoyed it" marks it used.
- **Avatar gear (earned by level)**: 3 sash · 5 satchel · 10 cloak · 20 chest star + calm glow.
- **Life titles**: first step, week of consistency (7-day streak), level 5, level 10, back stronger (recovery), first real reward, balanced (XP in all six attributes).
Anti-inflation principle: reward consistency and recovery over volume; keep numbers small and legible.

## Data model (state JSON, `version: 2`)
`char {name, quest, age, gender, skin, robe}` · `habits[{id,name,type:good|bad,attr,diff,target,archived?}]` ·
`log[{id,ts,date,type:done|resist|slip|buy|use|recovery,habitId?,attr?,label,xp,coins,rec?}]` · `shop[{id,k?|name,price,icon}]` ·
`inventory[{id,name,icon,bought,used}]` · `titles[{id,date}]` · `reflections{date:text}`.
`log` is append-only except same-day undo. Labels are stored as plain names (never translated text).

## Sync model
One row per user in `player_state`. The client keeps a local cache per user, debounces saves (500 ms) and flushes on tab hide.
Multi-device: saves are conditional on `rev` (optimistic concurrency); on conflict the client merges (see `mergeStates`) and retries.

## Decisions
- **Single JSON row per player** — simplest thing that fits the current stage; revisit (separate `log` table) when rows grow past ~1 MB or analytics/multiplayer are needed.
- **Derived XP/coins** — one source of truth, makes undo and merges safe.
- **No file save/import** — accounts + cloud save replaced it (owner decision).
- **Supabase** — email/password now, Google later; RLS enforces isolation; AI calls will go through an Edge Function.
- **Single-file app, no build** — fastest iteration; split into modules only when the file becomes hard to navigate.

## Roadmap
1. Foundation (this plan): docs, tests, sync fix, dev environment, release checklist.
2. Google sign-in + password reset (needs Site URL / redirect URLs configured in Supabase).
3. Account deletion + privacy page.
4. Adventure layer (campaign rewards only) and AI Game Master (Edge Function).


## Adventure (MVP, 2026-12-15)
- Content: `content/lantern-valley.json` (nodes, choices, lore; ar/en inside the file). Loaded with `fetch` at runtime.
- State: `state.adventure = {pos, items[{type,id}], spent[{id,attr}]}` inside `player_state.data` for now (deliberate shortcut: reuses rev-based sync/merge). ADVENTURE_PLAN.md planned a separate table; keep all adventure code behind the `adv*` helpers so moving it later is easy.
- Steps are derived, never stored: per day only the first 5 `done`/`resist` log entries count, each yields 1 step of its attribute; spent steps are recorded in `adventure.spent`. Undo can reduce earned steps; available steps are clamped at 0.
- Rewards are campaign-only: `lore`, `lantern`, `companion` (later `item`, `map`). Tests enforce this.


## UI system (2026-12-15)
Tokens/type/shape/nav/icon/imagery rules live in `docs/BRAND.md`. Implementation: CSS variables at the top of `css/app.css`; `ICON_PATHS` + `ico()` for icons; `NAV_ITEMS`/`MORE_KEYS` for navigation; `ART`/`advScene()` for scene art (data field `art` on each content node). Tests use `goTab()` because Report/Log/Settings are under More.


## Gear and boxes (built 2026-12-15)
- Data: `content/gear.json` (tiers, boxes/prices, slots, 70 items, gift odds 70/20/7/2.5/0.5, pity 9). State: `state.gear = {owned[], equipped{slot:[uid]}, buys[]}`; merged by union (claimed gift wins).
- Adventure gold = sum of positive coin entries in the log minus box prices. Separate from coins (coins/XP never change).
- Owner decision: the gift odds are NOT shown in the UI; the gift is presented as a free surprise. Mitigations that make this acceptable: the paid part is always known and guaranteed, the gift can't be bought, no real money, pity protects against dry streaks, no scarcity/timers, gear is adventure-only. Odds stay documented here and in the content file. Revisit if gear ever gets real-money or competitive effects (it must not).
- Not yet: gear has no gameplay effect (power is display-only until adventure choices use it); mythic/unique tiers (milestone-earned) are not built.

## Integration (2026-12-15), see docs/INTEGRATION_PLAN.md
- Backdating: `viewDay()`/`ui.day`; entries get `late:true`; no welcome-back bonus on past days; story steps still capped 5/day.
- Goals: `state.goals[{id,title,attr,due,milestones[],habitIds[],done,ts}]`, merge by id (ticks and finish win), deletions via tomb.
- Hero stats: area XP -> sqrt curve; gear <= 25% of the life part; adventure-only, one-way arrow.
- Side quests: `requires.stat`; reward type `gold` (<=100, one-time) is campaign gold, never XP/coins. Main path never gated by stats.
- Relics: mythic (old goal, 3+ steps), unique (60-day streak), deterministic uids `goal:<id>` / `streak:<habitId>`.

## Effects and cards (2026-12-15)
- `fx` in content/abilities.json: passives/buffs `{stat,pct}`, actives/ultimates `{kind,stat,mult,cd,targets}`. Gear + passives + buffs + allies share one cap of 25% of the life part per stat.
- Cards are drawn on a canvas (page fonts), never include habit/goal names or reflections (tested by spying fillText).

## Trials (2026-12-15)
- `node.trial.foes[{id,name,hp,atk,def,spd}]` only on side quests (tested). Engine: `fightInit/fightAct` (pure, seeded by charId+node+attempt). Hero stats are snapshotted at start. Win records item `{type:"trial",id}`; defeat changes nothing.
- Formulas: hero damage = stat*mult - 0.3*foe.def (min 1), crit chance = min(40, Insight/2)%, x1.5; foe damage = atk*10/(10+Defense); actives cost 4 stamina (restore kinds 0), ultimate 8 and a 6-turn cooldown; Rest +40% stamina.

## Region 2 and trial traits (2026-12-15)
- Regions are separate JSON files; `ADV_MORE` lists optional extra files. A region file may carry `entry:{from,choice}` which the loader appends to the previous region's final node (`endRegion`). Reward type `ember` + `requires.embers` mirrors lanterns.
- Trial foe traits: `ward` (damage soaked first), `regen` (heal per turn), `count` (expanded to several foes), `trial.waves` (list of waves). Defeat of the hero never costs anything.

## Auth screen
Sign-in is the first screen. Language defaults to the saved choice, else the browser language. Terms and Privacy (`terms.html`, `privacy.html`) are accepted by a tick box on the sign-up tab only; consent version is stored in auth user metadata, not in player state.

## Quest rewards (campaign only)
Side quests and region endings may grant adventure gold, a gear piece (box tiers only, deterministic uid `quest:<id>`) and extra ability offers (adventure items of type `ability`). They never grant XP, coins or levels. `state.adventure.visited` lists entered places; re-entering one is free. Hubs are nodes with `hub:true`.

## Character, gear and shop layout (2026-12-16)
- Character page: tabs Me (attributes, rank, titles, avatar gear by level, cards) and Hero (paper-doll equipment, bag, valley stats, abilities, shadows).
- Shop page: tabs "My rewards" (real-life treats, coins) and "Adventure shop" (boxes, adventure gold). Gear is no longer under More.
- Owner decision: the female avatar ALWAYS wears a head covering; there is no option. `char.cover` is no longer used (old saved values are ignored).

## Titles give a one-time XP gift (2026-12-16)
- Each life title has `rw:[[attr,xp],...]` (First Step +20 work, Week of Consistency +40 health, Level 5 +50 learning, Level 10 +80 work, Back Stronger +40 spirit, First Real Reward +20 relationships, Balanced +15 in each area). Granted as log entries `{id:"title:<id>:<attr>", type:"title", titleId, attr, xp}`; fixed ids keep two devices from doubling it.
- Title tests use `xpReal()` (XP without title gifts), so a gift can never unlock another title by itself.
- Avatar: `avatarSVG("me")` draws level gear; `avatarSVG("hero")` draws equipped adventure gear (`gearLayer`) and no level gear. Gear never covers the face.

## Auto-assigned loadout (2026-12-16)
- `autoAssign()` (run in `render`, idempotent): fills open ability slots with the first offered ability (passive 3, active 3, ultimate 1) and puts each quit-habit not yet considered (`habit.shAuto`) into the 3 shadow slots. Offers once slots are full are choose-and-replace.
- Removing a shadow never re-adds it; `shAuto` marks a habit as already considered.

## Gear stats and shadow debuffs (2026-12-16)
- `grAttrs(o)`: primary stat by slot (`SLOT_STAT`; rings seeded per item) + (tier index) distinct extra stats seeded by the item id, valued 40% of the primary. Total gear per stat still capped by `GEAR_CAP` (25% of the life part).
- `shDeb(h)`: a shadow lowers `STAT_OF_ATTR[h.attr]` by 10% (strong) or 5% (fading), max 15% per stat; ally shadows give +`ALLY_PCT`. Adventure stats only.
- `GEAR_SHAPE` maps weapon/off-hand items to their drawing in `heldArt`.

## World map (2026-12-17)
- `ADV_REGIONS` lists regions with content (id, hub, start node, level band); region i covers levels 5i+1..5i+5, 20 regions in total. `MAP_GEOM` holds generated polygon shapes (world view and region view) plus point layouts for regions with content (made once by a Voronoi script; not computed at runtime).
- A region is open when it has content and (player level >= its first level OR its hub was seen). Gate `requires.level` also guards the Ember Hills entry choice.
- The Journey has no tabs: home (steps card + World map / Arena / Raid Boss tiles) > world map (21 cells: 20 level bands from the top-right, then Mystery) > region (points or list). Story only plays inside a place. Hub choices are shown only as map points; tapping a point opens a preview and Start runs `advQuestStart`. Arriving at a crossroads returns to its region map.
- Permanent progression is untouched: the map and its rewards are campaign-only.

## Journey map and contests (2026-12-16)
- Hub choices carry `requires:{seen:<node>}` (place i opens when place i-1's end node was visited), `final:true` marks the Great place. Entering is free; the place's two inner choices cost one step of `node.attr`. `advMap(hub)` draws the map; `advChoiceDone` decides done-ness.
- `trial.kind:"contest"` marks fights against NPC rivals (`foe.npc`); `trial.scale:true` scales rival hp/atk/def by `clamp(0.7+0.05*level, 0.8, 2)`. `trial.waves` gives opponents in a row. Losing never costs anything; retry is free.
- Adventure gold has its own icon (ingot) and amber colour, distinct from real-life coins.

## Friends and invites (2026-12-17)
- Tables `player_public` (code, display name, card jsonb, share flag), `friends` (one-way), `referrals` (one inviter per invitee). RLS on, no policies: all access goes through security-definer RPCs keyed on `auth.uid()` (`my_profile`, `profile_sync`, `profile_new_code`, `friend_add`, `friend_remove`, `friend_list`, `referral_claim`, `referral_stats`). Migration: `supabase/migrations/20261217_friends_referrals.sql`.
- Card = `{v,xp,char,eq,ab,sh}`: ids only, translated and drawn by the viewer. Only name, level, look, gear, abilities and the shadow count leave the device; never habits, journal, shadow names or spiritual practice. Sharing is on by default and can be switched off.
- The invite code is the consent to be added as a friend (one-way, max 200). Code guessing is not rate-limited yet (see BACKLOG).
- Invite gifts (5/10/20/50/100 friends) are campaign rewards (gold + gear, no mythic/unique), claimed once through `advCollect`, and never touch XP or level (hard rule 1).

## Arena (2026-12-17)
- A match is you against a bot built from a friend's card (`cardState` makes a stand-in state; `heroStats` gives his stats from his per-area XP, without shadow debuffs or weekly buffs). Computed on your device; the friend learns nothing. No rewards, no XP/level/gold effect (hard rule 1).
- Rules: 30 rounds, you first, then the bot; draw if nobody falls. Actions: strike, active abilities (cost 4 stamina, own cooldown), one ultimate (cost 8, cooldown 5–8 by strength via `duelUltCd`), rest. Damage = value*10/(10+defence), crit and shield/dodge as in trials. Bot (`duelBotPick`): heal when low, ultimate and strongest damage when ready, shield early or when hurt.
- History: `state.duels` (max 20, newest first, merged by id): `{id,ts,date,opp,myLvl,oppLvl,res,rounds,log:[{r,w,a,k,n}]}`.
- Loss wording is gentle ("this one went to your friend").

## Raid Boss (2026-12-17)
- Content: `content/raid-bosses.json` (id, region, lv, art, tier, gold, scale, 3 abilities + ultimate using the same `fx` vocabulary as abilities). A boss has the stats of an average hero of its level (`bossStats`) times its scale; health x1.2 and +55% per extra party member (`RAID_RULES`). Balance check in tests: two level-5 players with only strikes beat the level-5 boss.
- Party = you (real state) + 1–3 friend cards played by `botPick`; friends are never told. Turn order: you, friends, boss; 30 rounds; win, lose (all fell) or time. Boss picks the ultimate when ready, else a random ready ability (shield only if unshielded), else strike. Single-target boss hits choose a living party member by seeded random.
- Limits and prizes: `state.raid = {day,n,wins,g}`; 3 finished tries per day (a try counts when the match ends; leaving mid-match is free). First win per boss: one gear piece of the boss tier (`advCollect`); later wins: `gold` added to `state.raid.g` (counted in `gold()`); a loss or timeout: 2 gold for trying. Campaign-only, never XP/level (hard rule 1; 80/20 life/adventure: at most 3 x 12 gold a day). Merge: max tries for the same day, union of wins, max gold.

## Code layout (2026-12-17)
- `index.html` is only the page shell. `css/app.css` has the styles. `js/*.js` are classic scripts loaded in this order: core, i18n, data, actions, avatar, adventure, abilities, social, notifs, views, gear, goals, cards, fights, ui, events, main. They share one global scope exactly like the old single script, so nothing changed in behaviour; `tests/syntax-check.js` checks every file and that none is forgotten in `index.html`.
- `node tools/stamp.js` stamps `?v=` on the links so a deploy never mixes old and new files in a browser cache.
- Next code-health steps (BACKLOG): move big data (MAP_GEOM, tile art) to JSON/files, then group views per feature if a file passes ~500 lines.

## Notifications (2026-12-17)
- `js/notifs.js`. The list is derived from the state (`notifList`); only `state.notif = {on, read:{id:ts}}` is stored (reads older than 60 days are dropped; merge = union of reads, `on` from this device). Texts are generic: never a habit, goal or practice name, so they are safe on a shared screen. Nothing is inferred from silence: the evening nudge only invites, and disappears once anything is logged.
- Real push (while the app is closed) needs a service worker, a push subscription table and a scheduled sender; lock-screen text must stay generic. Not built yet.

## Clothes (2026-12-18)
`js/looks.js`. `state.looks={owned:[{id,price,ts}],worn:{slot:{id,ts}}}` ("" = off, merged per slot by newest ts; owned merged by id). `LOOKS` entries: slot, gender `g` (m/f/u), `lvl` (free at level) or `price` in threads. Threads = realCoinsEarned() minus the price of owned pieces. Rendering: `lookLayers("back"|"front", f)` inside `avatarSVG` for the "me" mode only (hero mode shows adventure gear). Gender rule: `lookWorn` and the store ignore pieces that do not match `state.char.gender`; ownership is never removed. Friend card field `lk:{slot:id}` (worn ids only). Face rule exception (owner, 2026-12-18): a glasses frame with no fill/eyes. Real-money pieces: later, after "publish".

## Seeds and the garden store (2026-12-17)
Seeds are derived, never stored: `sum of positive coins of log types done/resist/goal/gfin/khair (realCoinsEarned) - sum price of state.world.bought entries paid in seeds`. Items with a price are in `WORLD_ITEMS` (`cur` coins or seeds); `state.world.bought=[{id,cur,price,ts}]` (merged by id). Coin purchases also log `{type:"wbuy", item, coins:-price, xp:0}`. Owner decisions: 100% of real actions feed seeds (no daily cap), Journey/Arena/Raid never do; the "look" (avatar customs) store will have its own currency earned the same way plus level unlocks; real-money items come only after "publish".

## Your world (2026-12-17)
`js/world.js`. Friend card field `wd:[[x,y,itemId,stage],...]` and `hs` (house stage); the viewer validates every entry (grid bounds, known ids, not on the house) and draws with fixed art, so a bad card cannot inject anything; no new migration (card limit 12 KB is far from reached). `state.world.cells["x,y"] = {k:itemId|"", ts}`; "" marks a removed square so two devices merge per square by newest `ts`. Grid 8x8; the house covers (3..4,3..4) and the avatar stands on (4,5), neither can be built on. Items (`WORLD_ITEMS`) belong to a life area (or none) and unlock at area level `need` (area level = level curve over the XP of that area in the log). Plant stage (0..2) = distinct active days in the area since `ts` (3 and 10 days), never decreases below what days allow and never withers. House stage by player level (1 tent, 5 hut, 12 house). No XP, coins or level come from the garden (hard rule 5). Planned: friends visit read-only through the friend card, a garden currency, a third store "World", interior room.

## Private good deed (2026-12-17)
Log type `khair`: `{type, attr:"service", label:"", diff, xp, coins}` where `diff` is one of the four DIFF sizes (small = routine 10 XP/5 coins ... very big = exceptional 60/30); up to 5 per day (`KHAIR_CAP`); only today's count is shown, with undo of the last one; no lifetime counter. Not in `myCard`, cards, reports' text, usage events or the dashboard. XP and coins still count toward the totals, so the per-area XP in a friend card moves slightly (accepted: it reveals nothing specific). Hard rule 3: no wording about acceptance or reward from God.

## Goals (2026-12-17)
`state.goals[{id,title,attr,diff,due,milestones[],done,ts}]` (old `habitIds` kept in data but unused). Log types `goal` (check-in: `goalId, attr, label, xp, coins`) and `gfin` (one-time finish bonus). Rules: one check-in per goal per day, 3 goals per day; XP = difficulty XP; goal level = work days thresholds `GOAL_LVL`; bonus = 3x difficulty only if work days >= 3 and never twice (checked in the log). Steps give nothing (no farming). Check-ins are real logged actions (hard rule 1). Dashboard "active day" includes type `goal` (migration `20261217_admin_goal_activity.sql`).

## Code-guess limit (2026-12-17)
Migration `20261217_code_guess_limit.sql`: table `code_guesses(user_id, fails, locked_until)` (RLS on, no policies). `friend_add` and `referral_claim` call `_guess_open` first (returns `locked` during a pause) and `_guess_fail` on an unknown code; 10 fails set a 5-minute pause, then the count resets. Never raises (a raise would roll the count back).

## Owner dashboard (2026-12-17)
Migration `20261217_admin_dashboard.sql`. Tables `admins(user_id)` and `events(id,user_id,name,props,ts)`: RLS on, no policies, so only the security-definer functions touch them. `log_event(name, props)` (any signed-in player) accepts only a fixed name list, props under 300 bytes, 300 events/day/player, and never raises for bad input. `is_admin()`, `admin_overview(days)` and `admin_users()` raise `forbidden` unless the caller is in `admins`; they return aggregates and masked emails, never habit/goal names or text. **Admin access** is granted by hand on each project: `insert into public.admins(user_id) values ('<auth user id>')` (owner id on prod is not kept in the migration file). The page `admin/index.html` + `admin/admin.js` (Arabic only, outside `js/`) signs in with the same Supabase session as the app. "Active day" = a log entry of type done/resist (Cairo dates). Privacy: aggregates only, deleting an account cascades its events.

## Intro screens (2026-12-17)
- `state.intro` (boolean, merged with OR). Shown by `openOnboarding` only while there is no character and `intro` is false; finishing or skipping sets it. Pictures are plain SVG shapes (no faces; figures are blank). Texts are in `in_*` keys. Responsive: mobile-first, same layout on wide screens (most players will use a phone).

## House interior
`state.world.cells` also holds room cells under keys `R{rx}_{ry}:x,y` (same merge: newest ts per cell). Rooms by house stage: tent [0_0], hut + [1_0], house + [0_1],[1_1]. Items with `in:"home"` only go in rooms, others only in the garden. The garden card field `wd` ignores room keys; rooms go in a separate card field `wr` = `[roomIndex,x,y,itemId]` (index in `ROOM_KEYS`, capped at 120 entries), shown to friends only when the share switch is on, read-only; the viewer re-validates every entry and shows only rooms that the friend's house stage has. Pure decoration; same economy as garden items.

## Currency parity (owner decision 2026-12-18)
Every coin earned by a good habit, a goal check-in or finish, a good deed or resisting a bad habit (`realCoinsEarned()`, positive coins of log types done/resist/goal/gfin/khair) adds one point to each balance: treat coins, adventure gold (`gold()`), threads and seeds. Spending in one store never touches the others. Slips (negative coins) only reduce the treat coins. Prices of garden and clothes items were set for the old rate (1 per 5 XP) and are now cheaper in effort: retune after the pilot.

## Price tuning (2026-12-18, provisional until the pilot)
Assumption: a typical active day earns about 25 to 30 coins (4 to 6 habits, sometimes a goal check-in or a good deed), and every coin counts in every wallet (see Currency parity). Targets: a small piece or item is 3 to 5 days of play, a medium one 6 to 12 days, a big prize 3 to 4 weeks. Adventure boxes stay as they were (15 / 50 / 100 / 175 / 700 gold: common half a day, legendary about 4 weeks).
- Clothes (threads): beanie, flower pin 100; straw hat, ribbon, round glasses 125; curly hair, bag, boots 150; umbrella 175; vest 200; tiara, dress 300; dark wings 750.
- Garden and house (seeds): pond 150; oak 200; cherry 250; pavilion 375; windmill 550; clock 250; aquarium 300; piano 500.
- Owner decision 2026-12-19: ALL garden and house decor is paid in seeds only (cheap items 25 to 50 seeds); treat coins are never spent in the garden shop.
Old prices were multiplied by 2.5 because the wallets used to grow at 1 per 5 XP and now grow at 1 per coin (about 2.5 times faster). Already-bought items keep the price paid.

## Region map and story scenes (2026-12-18)
Main places have no `requires.seen` any more (any order); the Great place requires 6 lanterns (valley) or 6 embers (ember hills). Point positions come from `rgLayout()` (seeded random inside the region shape, polygon test, minimum gaps) and are not stored; background marks are decoration only. Side difficulty = `sideDiff(node)` from the trial foes (hp + 5 atk + 3 def): under 90 easy, under 180 medium, else hard. The old quest list stays in code only as a test hook (`ui.rgList`); players only get the map. `advScene(node, true)` adds the player's own avatar and a replay button; animations are CSS only and respect reduced motion. Next for scenes: per-node beats (arrive, light a lantern, meet a character) and short captions.
- Owner decision 2026-12-19: story tracks by faith (see CLAUDE.md "Story tracks"). Data: `state.char.faith` (private). Content file adds `dialog` frames per node, `refs` map (items + meaning ar/en) and `ref` keys per node; `ADV_TRACKS` in `js/adventure.js` picks files and regions; lanterns/embers count only for the loaded story.
- Owner decision 2026-12-19: all Arabic text (UI, story, onboarding, legal) is Modern Standard Arabic (فصحى), simple, short and warm; no Egyptian colloquial.
