# Backlog & ideas (single place to park things — review at each milestone)

## Priority board (owner + Claude, 2026-12-17)
Rank 10 = do first, 1 = last. MoSCoW: M must, S should, C could, W won't now. Ranks are a simple start; when the list grows we can switch to a weighted score (see "How we rank" below).

| Rank | MoSCoW | Item |
|---|---|---|
| 10 | M | Gentle reminders: the in-app notification centre is **done 2026-12-17** |
| — | later | Real push, service worker and mobile apps (App Store / Google Play): parked until the owner says it is time to publish; we stay a mobile-first web app for now |
| 9 | M | Onboarding: 3 picture screens with short text, skippable, shown once after the first sign-up — **done 2026-12-17** |
| 9 | M | Pilot with ~5 people the owner knows (2–3 weeks) after the dashboard is ready |
| 8 | M | Management dashboard: **v1 done 2026-12-17** (Stats + Users + usage events, at `/admin/`). Later tabs: Content/Gear editing, Tasks. KPI targets (70% / 40% / 20% / 30%) are provisional: recalibrate after the pilot |
| 8 | M | Split `index.html` into css/ and js/ files (no build step) before the next big feature — **done 2026-12-17** (further tidy-ups: move MAP_GEOM/tile art to data files) |
| 7 | S | Friend-code guessing limit: **done 2026-12-17** (10 wrong tries, then a 5-minute pause, server side) |
| 6 | S | Goals redesign: **v1 done 2026-12-17** (check-in, 7 goal levels, finish bonus). Later: goal rewards beyond XP, goal art per level, retiring the old `habitIds` field |
| 6 | S | Private good deed: **v1 done 2026-12-17** (one tap a day, 10 XP + 5 coins in the service area, no text, no counter, not shared) |
| 6 | C | Invite gifts check on the server: **assessed 2026-12-17, parked** (see the note under Friends follow-ups) |
| 6 | S | Check invite gifts on the server (today the app grants them) |
| 5 | S | More page as icon tiles: **done 2026-12-17** |
| 5 | C | Avatar look shop (clothes for "Me"): **v1 done 2026-12-18** (18 pieces, threads, level unlocks, gender rules). Later: more pieces and colours, real-money pieces after "publish", hero look |
| 7 | S | "Your world" (garden MVP), owner-approved 2026-12-17, **stages 1+2 done 2026-12-17**; friend visits **done**; garden store + seeds **done**; house interior (rooms, arrows, exit, 16 furniture items) and visiting friends' rooms **done 2026-12-18**; next: avatar looks store (own currency, level unlocks, no faces; female stays modest, head covering always on), interior: stage 1 = 8x8 top-down grid, fixed house in the middle (tent, hut, house by level), place/remove a few items, blank-face avatar standing in it; stage 2 = items unlock by area level (health: fruit trees, learning: books, relationships: benches, spirit: lanterns, work: workshop, service: fountain/well), plants grow with active days and never wither. Later: house interior (one room), friends visit your garden read-only (closed circle), a third store "World" (level unlocks + extra decor for coins; real money only if hard rule 5 is changed to allow garden cosmetics), avatar look shop |
| 3 | W | Regions 3+ and bosses 3–10: frozen until the pilot shows people come back |
| 2 | W | AI features: not needed now; if ever, never for XP |

### How we rank
- Now: a number 1–10 plus MoSCoW, decided together.
- Later (optional weighted score): Priority 1–5, Business value 1–5, User interest 1–5, each times a weight (weights add up to 10), so the maximum is 50. Higher = earlier. Start using it when the board has 30+ items.

## Next, in order (refreshed 2026-12-15 after the integration build)
1. Owner review on real devices (fonts, date picker, cards, trials) and his list of edge cases.
2. Tune trial balance with real play (trials are intentionally easy at the unlock threshold), add more side quests and a second region.
3. Optional AI Game Master (Edge Function, key as server secret, per-user quota; never decides outcomes or progression).
4. Before public launch: custom SMTP, data export (privacy page and terms are done as drafts: owner/lawyer review, governing law, contact email), preview environment, free-tier keep-alive decision.
Done so far: accounts, sync, password reset, account deletion, Journey, abilities (with real effects), shadows, goals, backdating, gear + boxes + milestone relics, hero stats, trials, cards, brand/UI pass, forms.

## Adventure / AI Game Master — direction under discussion (owner's idea, 2026-12-15)
- Authored spine in the database: regions, events as decision trees (branches). AI is an OPTIONAL layer that writes flavour text from the player's real achievements; AI never decides outcomes, economy or permanent progression.
- Story steps are earned by real-life actions with a daily cap (owner suggested ~5), not bought. Business model (tokens/plans) is a later question; design limits/entitlements server-side so the model can change without rewrites.
- Approach: lean validation (MVP with authored content first), not a full canvas up front. Plan agreed: docs/ADVENTURE_PLAN.md. Items/boxes/abilities spec + recommendations: docs/GAME_DESIGN_DRAFT.md (needs owner decisions).

## UI/UX & brand pass (planned after the feature plan is done)
- Brand guidelines: owner likes a **black + gold** look (the app is already dark with a gold accent). He referred to "Expedition cert 3" — clarify the reference; we take only the general black/gold mood, never any game's logo, art, fonts or characters.
- Then: a full UI/UX review of every page (rtl + ltr, 390px), consistent type scale/spacing/components, accessibility (contrast, tap sizes), empty states, onboarding polish.
- Owner noticed some **edge cases** in the Journey/Abilities flows — collect them (ask for the list) and fix before the UI pass.

## UI follow-ups (after pass 1)
- Real-device check of fonts (Amiri / IBM Plex Sans Arabic load from CDN; my screenshots used fallbacks).
- Done: hero scene on auth/onboarding. Still to polish: forms (habit/shop/character) spacing and field grouping.
- Richer animated art (optional, later): if painterly motion is wanted, use short WebM/MP4 loops (a few tens of KB each) instead of GIF; keep SVG for everything that can be vector.
- Shop item icons are emoji chosen by the player (kept on purpose). Messages no longer use emoji (some browsers draw squares).
- Add illustrations to the journal pages and the character screen; add a lantern-lighting micro-moment when a lantern is earned.
- Accessibility pass: contrast audit with a tool, focus order, screen-reader labels for the scenes.

## Quality / safety (parked)
- **Preview environment before production**: today every push to `main` is live. Add a preview deploy (separate Pages path or branch) so new code is tried on its own URL first. Do it once there are users other than the owner.
- **Real password-reset test in CI**: needs a `saai-dev` service key as a GitHub secret to generate a recovery link; never use prod keys in CI.
- **Real Google sign-in test**: can't be automated (Google blocks bots); keep as a manual check in the release checklist.
- Occasional fresh-eyes review by a separate agent at milestones (not on every change).
- Pre-release check skill (proposed): keep its steps in sync with `docs/RELEASE_CHECKLIST.md`.

## Product / platform (parked)
- Custom SMTP (built-in email is rate-limited) — before any public launch.
- Leaked-password protection (Supabase Auth setting; may need Pro plan).
- Split `log` into its own table when a player's row grows large (~0.5 MB/year at 10 entries/day).
- Free-tier project pauses after ~1 week of inactivity — decide on upgrade/keep-alive before public launch.
- Data export (privacy page and terms exist as drafts; owner to review wording, add governing law and a real contact email).
- Desktop-app packaging (PWA or wrapper) if wanted.

## MP4 scene clips (prototype done)
- `node tools/render-scenes.js [outDir] [nodeId...]` seeks the CSS animations frame by frame and encodes 640x280, 24 fps, 3 s, H.264, no audio.
- Measured: 15 scenes = 137 KB total (6-18 KB each). Size is not a problem; even 10x richer clips stay small.
- Not wired into the app yet: today the clip is just a raster copy of the SVG animation, so it adds nothing. Wire it in (muted, playsinline, once, poster = SVG, reduced-motion = still) when painterly/richer clips exist. Real-device autoplay behaviour must be checked first.

## Gear follow-ups
- Use gear power in adventure choices (flavour/availability only, never XP/coins).
- Mythic and unique tiers earned by long-term milestones (not rolled); extra box tiers (draft had 7-8).
- Retune prices from the owner's real earnings (~25 coins/day assumed).
- Gear illustrations (cards are text-only now).

## After integration
- Gear power does not yet affect story text beyond side-quest gates; consider gear-gated flavour lines.
- More side quests per region; more unique milestones (levels, 100-day streaks); relic art variants.
- Real-device check of the date picker (iOS/Android) and of gear card layout.

## Cards and effects follow-ups
- Combat/trials engine that actually uses actives and ultimates (cooldowns, targets); today only the numbers exist.
- Check card fonts (Amiri / IBM Plex) on a real device; canvas uses the page fonts, the sandbox only had fallbacks.
- Optional: share-sheet button (Web Share API) for the PNG; extra card themes.

## Trials follow-ups
- Foe variety, multi-wave trials, companion (Siraj) helping in fights, gear/passive synergies; consider a short "practice" mode.
- Trial balance numbers live in `content/lantern-valley.json` (`trial.foes`) and `FIGHT` in index.html.

## Region 2 follow-ups
- Region 2 reuses region-1 scene art; give the Ember Hills its own illustrations.
- More foes/traits (thorns, stun-free effects only), companion help in fights, region 3.
- Owner tests with friends: collect feedback on balance, wording and edge cases here.

## World map follow-ups (owner, 2026-12-17)
- Region 3 (levels 11–15) and every later region (up to 96–100): story, places, side quests, contests, art. Add each to `ADV_REGIONS`, give it point layouts in `MAP_GEOM.layout` (the generator is not in the repo yet: keep `geom.py` next to the content), and an i18n region name.
- Decide how level bands scale foes, rewards and gear tiers as regions go up.
- Mirror the world map in RTL if the owner wants it; real-phone check of point sizes.

## Browser support (owner decision, 2026-12-17)
- Salam Web (Android) cannot load the sign-in library (its filter blocks the CDN). Not supported on purpose: Chrome and Brave work. We tried fallback hosts and a bundled copy, then removed them to keep the code simple.

## Journey home: next steps (owner, 2026-12-17)
- Done 2026-12-17: **Arena** (friend bot matches) and **Raid Boss** (first two bosses). See their follow-ups below.
- **Mystery region** (red cell next to 96–100): special content, to be decided with the owner.
- Optional: show the list beside the map on wide screens instead of the Map / List switch.

## Friends and invites follow-ups (2026-12-17)
- Arena: the owner will say what it does with friends (next).
- Rate-limit friend codes / referral_claim guesses (8 chars from 32 symbols, but add a limit).
- Optional consent step before being added as a friend; mutual friends list; remove-me.
- Move the invite gift table to server-side validation (count is read from the server but gifts are claimed on the client).

## Arena follow-ups (2026-12-17)
- Balance pass on real data (bot strength, stamina costs); show the weapon in the avatar swing; sounds (optional).
- Friend rematch counter / simple stats per friend; Raid Boss next.
- Replace the remaining emoji used as reward icons with SVG icons if the owner's browser draws squares.

## Raid Boss follow-ups (2026-12-17)
- Bosses 3–10 (level 15, 20 … 50): 3 abilities + ultimate each; art; per-boss tier and gold.
- Balance on real players (boss health per party size, ultimate cooldowns).
- Per-boss history of attempts; first-ever-raid chest (today the first win of each boss gives a gear piece).
- Chat-style recap of the match for the friends who took part (opt-in).

## Owner ideas to design before building (2026-12-17)
- **Goals, simpler and richer**: a goal works like a habit with levels (no need to pick supporting habits). It feeds XP in its area, has its own level/progress, and finishing it gives a reward. Decide: levels per goal, what a finished goal unlocks, how it differs from a habit.
- **Private good deed ("عملت خير النهارده")**: one tap, no name and no text, a small reward, nothing shared with anyone (not in friend cards, reports or cards). The app never asks what it was and never says anything about acceptance (hard rule 3). Guardrails to confirm with the owner: small daily cap, no streak or counter shown, neutral wording, small coins/XP only.
- **More page as icon tiles** (instead of stacked rows): a grid of squares with icons (Goals, Friends, Invites, Report, Log, Settings).
- **Product reality check** (see the critique in chat): pilot with 5–10 real users for 2–3 weeks before more game content; privacy-friendly basic usage counts; reminders/notifications; decide the business model and the "why" (personal tool, community, or business); answer the First Meeting Questions in a short project brief.

## Notifications follow-ups (2026-12-17)
- Real push: service worker, push subscription per device, a scheduled Edge Function, a per-device permission prompt shown at a kind moment; iPhone needs the app added to the Home Screen.
- More notification kinds once the pilot shows what people need (friend sent a match? new boss open? backlog of steps?). Keep each one generic and never guilt-based.

## Platform decision (owner, 2026-12-17)
- We stay a **mobile-first responsive web app** (most players will open it on a phone; desktop works the same). Real push notifications, a service worker, subscriptions and store apps (App Store / Google Play) wait until the owner says "now we publish". Nothing in the code should block that later (keep notification texts generic, keep the web app installable-friendly).

## Invite gifts: assessment (2026-12-17)
Today the app grants the gift from the invite count the server reports. A player who edits his own saved data could add the gift himself, but the same is true of XP, coins and everything else in `player_state` (the whole state is written by the client), so checking only gifts on the server would protect almost nothing. A server trigger that strips gifts when the invite count is lower would also hurt honest players (if a friend deletes his account the count drops after the gift was earned legitimately). Because there are no prizes or rankings between players (hard rule 5) and gifts are adventure-only, cheating mostly harms the cheater. The real gap is fake accounts: sign-up needs no email confirmation, so one person can invite himself with throw-away accounts. Cheap hardening if it ever matters: count an invitee only after he created a character and logged an action (computed in `referral_stats`), and rate-limit sign-ups. Decision: park it; revisit before the public launch.

## Supabase 2026 updates check (2026-12-17)
Both projects run Postgres 17 (Postgres 14 end of support does not touch us). We use the publishable key in the browser, so the legacy `anon` key deprecation does not affect the app. One thing to do before the legacy keys are removed (docs say early 2027, exact date not given): the `delete-account` edge function reads `SUPABASE_SERVICE_ROLE_KEY`; change it to prefer `JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS"))["default"]` and fall back to the legacy variable, after the owner checks the new variable exists under Edge Functions > Secrets, then deploy to dev first and run the real smoke test. Not affected: OpenAPI spec via anon key (we never fetch it), extension version pinning (our migrations create no extensions), `@supabase/server` adapters (not used), Management API logs.all (not used).

## Owner decision 2026-12-17: money and the garden
The garden has its own currency. Some garden items can be bought with normal coins, others with real money. Avatar looks (clothes) can also be bought with real money. All of it is cosmetic only (hard rule 5 in CLAUDE.md was updated). Real-money payments need a payment provider and store rules, so nothing is built before the owner says "publish".
