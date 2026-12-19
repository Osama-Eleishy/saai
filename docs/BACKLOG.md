# Backlog: open items only

Last cleaned: 2026-12-18. Everything finished was removed (see `CHANGELOG.md` for history). Add new ideas here, not in chat.
Order inside each section = order to do. Rank: 10 = first, 1 = last. MoSCoW: M must, S should, C could, W won't now.

## Standing decisions (do not re-open without the owner)
- **Platform**: mobile-first responsive web app. Real push, service worker, store apps (App Store / Google Play) and real-money payments wait until the owner says "now we publish" (انشر). Keep notification texts generic and the app installable-friendly.
- **Money**: garden and avatar looks may be bought with real money later; cosmetic only, never XP, level, progress or achievements (hard rule 5). Nothing payment-related is built before "publish".
- **Browsers**: Salam Web (Android) is not supported (its filter blocks the sign-in CDN). Chrome and Brave work.
- **AI**: not needed now; if ever, never for XP or outcomes (optional Game Master as an Edge Function with a server secret and a per-user quota).
- **Frozen until the pilot shows people come back**: regions 3+ and bosses 3 to 10.

## 1. Next: the pilot (rank 9, M)
- Short Egyptian-Arabic invite message for ~5 young people (boys and girls), 2 to 3 weeks.
- A "what to watch" list for the admin dashboard (active days, return rate, where people stop).
- Free-plan Supabase projects can pause when idle: decide keep-alive or upgrade before the pilot starts.
- Owner will say when to start. After the pilot: recalibrate the KPI targets (70% / 40% / 20% / 30%, provisional) and the prices below.

## 2. Owner review on real devices (rank 8, M)
- Fonts (Amiri / IBM Plex Sans Arabic come from a CDN; screenshots used fallbacks), date picker (iOS/Android), cards (PNG canvas fonts), gear card layout, trials, map point sizes.
- Garden, rooms and clothes on a real phone; multi-device sync of garden, rooms and clothes; friends visiting on the real server (tests are mocked).
- Admin page `/admin/` signed in with the owner's account on Pages, and Google sign-in on that page.
- The owner's list of edge cases in Journey / Abilities (ask for it, then fix).
- Real-device autoplay check before any MP4 scene clips are wired in.

## 3. Balance (needs real play, rank 7, S)
- Prices and numbers that are provisional: seeds, threads, goal XP and levels, garden and furniture prices.
- Trials (intentionally easy at the unlock threshold), Arena bot strength and stamina costs, Raid boss health per party size and ultimate cooldowns.
- Gear prices from the owner's real earnings (about 25 coins/day assumed).
- Trial numbers live in `content/lantern-valley.json` (`trial.foes`) and `FIGHT` in the code.

## 4. Before the public launch (rank 6, M)
- Custom SMTP (built-in email is rate-limited).
- Leaked-password protection (Supabase Auth setting; may need the Pro plan).
- Data export; owner/lawyer review of the privacy page and terms drafts (wording, governing law, real contact email).
- Preview environment: today every push to `main` is live; add a preview deploy so new code is tried on its own URL first.
- Invite gifts: fake accounts are the real gap (no email confirmation). Cheap hardening: count an invitee only after he created a character and logged an action (in `referral_stats`), and rate-limit sign-ups.
- `delete-account` edge function: prefer `JSON.parse(Deno.env.get("SUPABASE_SECRET_KEYS"))["default"]`, fall back to `SUPABASE_SERVICE_ROLE_KEY`. First the owner confirms the new secret exists (Edge Functions > Secrets); deploy to dev, run the real smoke test, then prod. Legacy keys are removed in early 2027.
- Owner's own Supabase account: enable MFA recovery codes. Optional: scoped MCP access (public alpha).
- Real password-reset test in CI (needs a `saai-dev` service key as a GitHub secret; never prod keys). Real Google sign-in stays a manual check in the release checklist.
- Free-tier pause / keep-alive decision (same as in the pilot section).
- Split `log` into its own table when a player's row grows large (about 0.5 MB per year at 10 entries a day).
- The real-service smoke test (`tests/real/smoke.js`) failed twice on the referral step and then passed with no change: cause unknown, a debug print is in place; look at it if it happens again.

## 5. Your world and looks (rank 5, C)
- More clothes and colours; an avatar "hero" look; more furniture and decor.
- Real-money pieces and items: only after "publish".
- Friends can see rooms already; an optional later step is more interaction (still no chat, no rewards for visiting).

## 6. Goals and good deed (rank 5, S/C)
- Goals later: rewards beyond XP, goal art per level, retire the old `habitIds` field.
- Good deed: nothing open (stays private, no counter, no sharing).

## 7. Management dashboard (rank 5, S)
- Later tabs: Content/Gear editing, Tasks.
- The dashboard is Arabic only.

## 8. Friends, Arena, Raid (rank 4, C)
- Friends: optional consent step before being added; mutual friends list; "remove me".
- Arena: friend rematch counter and simple stats per friend; weapon in the avatar swing; sounds (optional).
- Raid: per-boss history of attempts; first-ever-raid chest (today the first win of each boss gives a gear piece); optional chat-style recap for the friends who took part.
- Fights engine: use actives and ultimates properly (cooldowns, targets; today only the numbers exist); foe variety, multi-wave trials, a companion (Siraj) helping, gear and passive synergies, an optional "practice" mode.

## 9. Content (rank 3, W until the pilot says go)
- Story scenes: first version moves (hero walks in, particles, Siraj in the first scene). Next: per-node beats (light a lantern when you earn it, meet a character), short captions, more art per place, richer region map backgrounds. Owner asked to keep building this.
- Region 3 (levels 11 to 15) and every later region up to 96 to 100: story, places, side quests, contests, art. Add each to `ADV_REGIONS`, give it point layouts in `MAP_GEOM.layout` (keep the generator `geom.py` next to the content; it is not in the repo yet), and an i18n region name. Decide how level bands scale foes, rewards and gear tiers.
- Bosses 3 to 10 (levels 15, 20 ... 50): 3 abilities and an ultimate each, art, tier and gold.
- Mystery region (red cell next to 96 to 100): content to be decided with the owner.
- Region 2 uses region-1 art: give the Ember Hills its own illustrations. More foes and traits (thorns, stun-free effects only), more side quests per region, more unique milestones (levels, 100-day streaks), relic art variants.
- Gear: use gear power in adventure choices (flavour and availability only, never XP or coins), mythic and unique tiers earned by long-term milestones (not rolled), extra box tiers, gear illustrations (cards are text-only).
- Optional AI Game Master (see Standing decisions).

## 10. UI polish and accessibility (rank 4, S)
- Contrast audit with a tool, focus order, screen-reader labels for the scenes.
- Forms (habit / shop / character) spacing and field grouping.
- Illustrations for the journal pages and the character screen; a lantern-lighting moment when a lantern is earned.
- Replace the remaining emoji reward icons with SVG if the owner's browser draws squares.
- Optional: list beside the map on wide screens; mirror the world map in RTL; share-sheet button (Web Share API) for card PNGs; extra card themes.
- MP4 scene clips (prototype exists: `node tools/render-scenes.js`, 15 scenes = 137 KB): wire in only when richer or painterly clips exist (muted, playsinline, once, poster = SVG, reduced motion = still).
- Optional: painterly motion as short WebM/MP4 instead of GIF.

## 11. Notifications (rank 4, S)
- More kinds once the pilot shows what people need (a friend sent a match, a new boss is open, a backlog of steps). Each one generic, never guilt-based.
- Real push (service worker, subscription per device, scheduled Edge Function, a permission prompt at a kind moment; iPhone needs the app on the Home Screen): after "publish".

## 12. Code tidy-ups (rank 3, C)
- Move `MAP_GEOM` and the tile art out of the js files into data files.
- Occasional fresh-eyes review by a separate agent at milestones (not on every change).
- Keep the pre-release check skill in sync with `docs/RELEASE_CHECKLIST.md`.
- Desktop packaging (PWA or wrapper) if wanted.

## 13. Product questions for the owner (rank 6, S)
- Answer the First Meeting Questions in a short project brief: is it a personal tool, a community, or a business; the "why".
- Business model (tokens, plans, entitlements designed server-side so the model can change without rewrites): later.
- Brand: black and gold mood is in place. Clarify the "Expedition cert 3" reference if it matters (we take only the general mood, never any game's logo, art, fonts or characters).

## 14. Story tracks follow-ups (2026-12-19)
- Map 2 (Islam): 12 main + 4 side, new guide; then bring the general story to 6/12 mains with the same events.
- Check Quranic script (Uthmani marks) renders on real iOS/Android devices; fallback font stack is set but untested there.
- Scholar review of every «المرجع» text and meaning before the pilot; re-verify hadith grades from printed sources.
- Per-frame illustrations for chats (frames currently reuse the scene art with the guide).
