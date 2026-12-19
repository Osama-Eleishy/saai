# Changelog

## Complete ayat and ahadith in «المرجع», map 1 (2026-12-19)
- Every reference in map 1 is now the full ayah (Quran text from alquran.cloud, cross-checked with a second edition) and the full hadith (Bukhari and Muslim with tashkeel from the fawazahmed0 hadith dataset, cross-checked with its second edition), with book, number, grade and narrator ("رواه أبو هريرة").
- Fixed: the Muslim 1350 Hajj hadith had wording that was not the text of that number; it now shows the exact wording («من أتى هذا البيت فلم يرفث ولم يفسق...»). Muslim 1151 now shows the full hadith, not three words.
- Sura al-Ikhlas shows all four ayat; the zakat/prayer hadith of Mu'adh and the prayer hadith of Malik ibn al-Huwayrith are complete.
How to verify: open any pillar quest: the reference card quotes the whole ayah between «» and the whole hadith, each with source, grade and narrator. Test: every ref is complete with a narrator.

## Shop "Your world" tile and gear around the hero (2026-12-19)
- The "Your world" tile in the Shop now uses the same gold line style as the other three tiles (house with two trees, gold on dark).
- Hero page: equipped gear is back around the hero (four slots each side) showing only the picture and the name, no stats inside the slots. Stats stay in the slot popup and the hero stats card.
How to verify: Shop shows four tiles in one gold style. Character → Hero shows the hero in the middle with gear slots on both sides, names only, usable at 390px.

## Islam track, map 1 "The Foundation", faith choice, guide chat, «المرجع» (2026-12-19)
- First time the world map opens it asks: Muslim (default) / Non-Muslim. Change it later in Character → Edit details. Private: not in the friends card.
- New story file `content/path-m1.json` (Islam): 6 main quests in the order of the pillars (testimony, purity, prayer, zakat, fasting, Hajj) + 3 side quests, a new guide (Hadi), intro chat of 5 frames, 3-frame chats in each quest, and a «المرجع» card (Quran ayah and/or sahih hadith with grade, plus a short meaning from Tafsir al-Sa'di / Ibn Kathir / hadith commentary). Other faiths keep the general story. Map 2 and the matching general story come next.
- Engine: per-track files and regions, per-map guide art and title, chat viewer with replay, lanterns counted per story.
How to verify: open Journey → World map: a picker appears with Muslim highlighted. Choose Muslim: the intro is a chat (tap Next); finishing it shows the choice; at the square pick "The Two Testimonies" (needs a Learning step): the quest page shows a «المرجع» card with «...» quotes and its source label (English: "Quran 47:19", "Sahih al-Bukhari 8"). Switch to Non-Muslim in Edit details: the Lantern Valley story returns. Religious content still needs scholar review before the pilot.

## All Arabic is now Modern Standard Arabic (2026-12-19)
Owner decision: no Egyptian colloquial anywhere. Converted all UI strings (`I18N.ar`), the Lantern Valley and Ember Hills story/quest text, abilities, gear names, raid bosses. Legal pages were already MSA. English text and code untouched.
How to verify: switch to Arabic; onboarding, Home, Character, Journey scenes and quest texts read as simple formal Arabic ("أعود إلى المفترق", not "أرجع للمفترق"). No words like "دلوقتي / عايز / كده / النهاردة" remain.

## Owner round 2026-12-19 (10 screenshots)
- Me: top row has "Customize" (right) and "My card" with a download icon (left); customizing opens under the character; outfit colour also colours the trousers; the goal line is gone; "Edit details" (name and age) moved to Settings. Clothes: filter chips by kind, 15 at a time with "Show more", level gear merged in as ordinary pieces, no shop button or note. Titles: +23 new titles (counts of habits, resisting, good deeds, goals worked on, streaks, active days, levels, rewards), spacing fixed.
- Hero: "Hero card" with download icon inside the worn-gear section; worn pieces show picture, name and their stats; the bag has filters and "Show more"; "In the valley" is now "Hero stats", each stat in its attribute colour.
- Shop: clothes shop has filters, pictures and more spacing. Garden shop: everything costs seeds only (coins are never spent there), coin pill removed. Reward form: price centred, no preview row, no scrollbar on the icons.
- Goals: area chip beside the title, days-left chip and the menu at the far end; button now "I made progress on this goal today" (ar: "سعيت على الهدف ده النهارده").
- Tile art: clothes tile is gold now.
- How to verify: Me > Customize (colour changes trousers), clothes filters, a title > Wear; Hero card inside the worn section; garden items buy with seeds only (coins unchanged).

## Owner round 2026-12-18 (Me page, habit form, map, scenes, tile art)
- Habit form: opened from a section (Build/Quit) or when editing, the type is fixed by the section (no type chooser), title says "New habit to build / to quit".
- Region map: no "you are here" label and no easy/medium/hard key (the colours stay). Story scenes start by themselves when you enter a quest; the replay button is an icon only.
- Me page: layout fixed (name, rank, level in a tidy stack). "My clothes" is a tile that opens the wardrobe (each piece has a picture; level gear lives there too). "Titles" is a tile too; tap an earned title and choose "Wear title" and it shows under your name. Rank card and the bottom "My cards" card are gone: "Life card" sits at the top of Me, "Hero card" at the top of Hero. New field `state.char.title` (additive).
- Tile art: quit (shield with a calm ring, blue dots drift in and fade), hero (one glowing sword), clothes (bright pink shirt with floating cap and shoe).
- How to verify: Build > New habit has no type switch; Quit > New habit too. Open a quest: the scene plays at once. Me > My clothes opens pieces with small pictures; Titles > earned title > Wear title.

## Each tile picture has its own motion (2026-12-18)
- Every tile (Habits 4, Character 2, Shop 4, Journey 4) moves in its own way, endlessly and calmly: a climber walks the stairs, the shield check redraws, the flag waves, the heart beats, swords clash, the gift lid lifts, coins flip, the chest glows, the shirt swings, the route flows, trees sway. CSS only; off with reduced motion.
- How to verify: open the four tile pages; each picture should move differently, none should flicker or jump.

## Hub polish: section header, growth tip inside Build, living tiles (2026-12-18)
- Section header is now title + back on row 1 and the date bar centred on row 2; "New habit" is a full-width gold button under the list. The growth tip moved inside "Build". All hub/Journey tile pictures drift gently and twinkle all the time (CSS only, off with reduced motion).
- How to verify: open Build: tidy header, add button under the habits, growth tip below it (not on the tiles page). Tiles pages: pictures move slowly.

## Hub pages: My habits, Character, Shop open on picture tiles (2026-12-18)
- My habits shows 4 tiles (build, quit, goals, good deed); Character shows Me / Hero; Shop shows 4 stores. Each tile has a picture, a line and a live stat. Inside a section the title sits at the start with the gold back button at the far end; the date row lives inside the habits sections. New file `js/hubs.js`.
- How to verify: open My habits: four tiles; tap "Build": the day bar, your good habits and "New habit"; back returns to the tiles. Character: Me / Hero tiles. Shop: four tiles with coins/gold/threads/seeds. Tapping the bottom tab always returns to the tiles.

## Clothes for the "Me" character
A "Clothes" tab in the Shop and a "My clothes" card in Character > Me. 18 pieces in 7 places (head, glasses, neck, outfit, back, hand, shoes), each for boys, girls or both. Some open by level (cap 4, sneakers 3, scarf 8, square glasses 12, light wings 25), the rest are bought with threads: its own currency, 1 thread per 5 XP of real actions (habits, resisting, goals, good deeds; never Journey). You only see and wear pieces for your character's current gender; what you own stays saved, so switching boy/girl and back brings pieces back. Glasses are an empty frame (no eyes). Friends see what you wear on your card. Cosmetic only.
How to verify: 1) Shop > Clothes: thread balance on top; a boy does not see the dress or tiara. 2) Buy a piece: it appears under "My clothes" and on the character after tapping it. 3) Switch the character to girl and back: boy-only pieces disappear and come back, nothing is lost. 4) Face stays blank.

## Garden store and seeds
The Shop has a third tab, "Your world". Seeds are the garden currency: 1 seed per 5 XP from real actions only (habits, resisting, goal check-ins, goal finishes, good deeds); Journey, Arena, Raid and titles give none, and old history counts too. With seeds you buy pond, oak, cherry tree, pavilion and windmill; with normal coins tulips, hedge, wooden fence and rocks. An item is bought once and can be placed any number of times. No real-money items yet.
How to verify: 1) Shop > Your world: seed and coin balances on top. 2) Do a habit: seeds go up. 3) Buy the pond: seeds drop by its price, button changes to "Owned". 4) Your world: the pond is now available to place.

## Friends can visit your garden
A friend's card now has a "Visit garden" button: his garden opens read-only (no tapping, no changes) with the house, plants at their growth stage and his character in front. Only squares, item ids and growth stages travel; it follows the same "share my card" switch as the rest of the card.
How to verify: 1) With a friend who has placed a few items, open his card and press "Visit garden". 2) You can look but not place anything. 3) Turn off sharing on his side: the card (and garden) becomes private.

## Your world (garden, stages 1 and 2)
A fourth tile on the Journey page, "Your world": an 8x8 garden around your house with your blank-faced character standing in front. Pick an item, tap a square to place it, use "Remove" to clear. Items unlock with the level of their life area (two per area at levels 2 and 4; flowers, bush and path are always open). The house grows from a tent to a hut (level 5) to a house (level 12). Plants grow with the days you were active in their area and never wither. Pure decoration: no XP, no coins, no level.
How to verify: 1) Journey: four tiles. 2) Open "Your world", place flowers and a path, remove one. 3) Do a service action until level 4 (about 390 XP): the fountain unlocks. 4) Reopen on another device: the garden is the same.

## More page as icon tiles
The More page is now a grid of big icon tiles (2 columns on a phone, 3 on a wide screen) instead of a list of rows; Goals has its own target icon instead of the Journey compass.
How to verify: 1) More: six tiles with icons. 2) Tap each: it opens the right page. 3) Arabic and English both look balanced.

## Private good deed
A quiet button on Today: "I did a good deed today". One tap a day gives 10 XP and 5 coins in the service area; tapping again the same day takes it back. It stores no name or text, shows no counter or streak, never appears in friend cards, share cards or usage events, and the app says nothing about acceptance.
How to verify: 1) Today: the button sits under your habits with the line "just between you and yourself". 2) Tap: reward, button changes to "Recorded today". 3) Tap again: it is taken back. 4) Open a friend card of yours: nothing about it.

## Goals work like habits with levels
A goal now has a difficulty (like a habit: 10/20/35/60 XP) and a button "I worked on it today": once per day per goal, at most 3 goals a day, XP and coins go to the goal's area, and it can be undone the same day. The goal has a level (1 to 7) that grows with the days you worked on it (3, 7, 14, 30, 60, 100). Reaching a goal after at least 3 work days gives a one-time bonus of 3 times its difficulty XP and coins; reaching it with no work gives nothing. Goals no longer ask for linked habits (old links are ignored). Dashboard counts a goal check-in as an active day.
How to verify: 1) Goals: a goal card shows "Level 1" and the button. 2) Tap the button: you get XP, the card says 1 work day. 3) Tap again the same day: "already logged". 4) The log shows the check-in with an undo button.

## Friend-code guessing limit
After 10 wrong codes (friend code and invite code count together) the server pauses code entry for 5 minutes and the app says "Too many wrong codes. Wait 5 minutes." A right code never counts; after the pause the count starts again.
How to verify: 1) on Friends type 10 made-up codes: the 10th answers with the wait message. 2) An 11th try (even a real code) gets the same message. 3) After 5 minutes a real code works again.

## Owner dashboard (`/admin/`) and usage events
Separate page (not linked from the app, noindex) for the owner only. Stats: players, active today / 7 days, four health lights vs provisional targets (started 70%, back next day 40%, back after 7 days 20%, has a friend 30%), funnel, daily chart, feature counts, event counts. Users tab: name, masked email, level, actions, last active, friends. The app sends a fixed list of anonymous events (`app_open`, `intro_done`, `intro_skip`, `char_created`, `notif_open`, `friend_added`, `referral_claimed`, `duel_done`, `raid_done`, `goal_done`, `habit_added`), never any text a player typed.
How to verify: 1) open `.../saai/admin/` and sign in with your own account: you see the numbers. 2) Sign in there with any other account: "not allowed", no numbers. 3) Use the app for a minute, press "تحديث": app_open shows in the events table. 4) On a phone the page does not scroll sideways.

## Intro screens (onboarding)
- After the first sign-up, three short screens with a picture and a few words explain the idea: your real life builds your hero; no guilt or pressure (coins buy rewards you price yourself); a journey, friends you know, and your privacy. Skip is on every screen except the last (which says "Let's start"). Then the usual character form.
- They show once per player and never again (even after a reload or on another device).
- How to verify: sign up with a new email: you see the first intro screen with three dots; Next goes through them; Skip or Let's start opens the character form; after creating the character, sign out and in: no intro.

## Notifications (in-app centre)
- A gold bell sits in the header (top left in Arabic, top right in English). A small gold count shows how many notifications are new. Tap it to open the Notifications page; tapping a notification takes you to its place and marks it read. "Mark all as read" clears the count.
- The first notifications: welcome; a gentle evening nudge when nothing was logged today (after 6 pm, never names a habit); journey steps ready; an invite gift ready to claim; a goal date that is close. They are worked out from your data, so they disappear by themselves once they no longer apply.
- Settings > Notifications has one switch: receive notifications, on or off. Off hides the bell. Notifications show when you open the app; real alerts while the app is closed come in the next step.
- How to verify: open the app: the bell shows 1 (welcome). After 6 pm with nothing logged it shows 2; tap it, tap the nudge and land on Today; log a habit and a journey-steps notification appears; Settings > Notifications off: the bell disappears.

## Raid Boss (first two bosses)
- Journey > Raid Boss: pick a boss and bring one to three friends (a party of 2–4 with you). Your friends play as bots with their real gear and abilities, and are never told. The boss has a normal strike, three abilities and an ultimate, each with its own cooldown; 30 rounds, you move first, then your friends, then the boss.
- Two bosses so far: the Hollow Lantern (level 5, open from the start) and the Cinder Colossus (level 10, opens with the Ember Hills). More bosses later; the boss gets more health with a bigger party, and a strong friend simply helps more.
- Small prizes, campaign-only: your first win over each boss gives a gear piece (uncommon / rare); later wins give a little gold (8 / 12). A finished match that you did not win gives 2 gold for trying, and is never shamed. Up to 3 tries per day in total. Nothing changes XP or level.
- How to verify: add a friend, Journey > Raid Boss > choose the Lantern > add a friend > Start; play a few moves and watch your friend and the boss answer; win once to get a gear piece; after 3 tries in a day the Start button turns off with a kind note.

## Arena: compete with a friend (bot match)
- Journey > Arena: pick a friend and press Challenge. You are on the right, your friend on the left. He is a bot that plays with his real gear and abilities (from his card); he is never told and nothing changes for him.
- 30 rounds, you move first, then the bot. Strike, your abilities, your ultimate (cooldown 5–8 turns by its strength, not once per match) and Rest. Small 2D moves: a lunge with a spark for hits, a green glow for healing, a blue ring for shields. If nobody falls in 30 rounds it is a draw. Matches give no rewards and never change XP, level or gold.
- Every match is saved in your Match history (date, levels, result, and every round's moves). The result messages are gentle: a loss reads "this one went to your friend".
- Cards now carry XP per area, so the bot has the friend's real stats.
- How to verify: add a friend, Journey > Arena > Challenge; play a few moves and watch the log and the glows; finish the match, open Match history and tap the match to see the rounds.

## No more empty squares in messages
- Pop-up messages (gains, slips, titles, saved) no longer contain emoji, which some browsers/fonts draw as an empty square. The coin emoji is now the word "coins" / "عملة".
- How to verify: finish a habit; the pop-up reads "+10 XP  +5 coins" with no square. Same for slip, buy, title and save messages.

## Friends and invites (Arena step 1)
- More now has two new pages: **Friends** and **Invites**. Every player has an 8-character invite code (shown as XXXX-XXXX) with Copy and Send buttons.
- Invites has two tabs: "My code" (progress bar and gifts at 5, 10, 20, 50 and 100 friends) and "Who invited me" (type one friend's code, once only; it counts for them). Gifts are gold and gear only; they never change level or XP.
- Friends: add by code; tap a friend to see his adventurer card (look, level, gear, abilities, and only the NUMBER of shadows). Habits, journal and shadow names are never shared. A switch in Friends lets you hide your card, and you can make a new code.
- The Journey home tiles now have pictures. Database: new tables player_public, friends, referrals, reached only through security-definer functions (additive; the old app is unaffected).
- How to verify: More > Invites shows your code; on a second account, enter it under "Who invited me" and the first account shows "1 friends joined"; More > Friends > add the code and open the card (name, level, gear, "Shadows: n", no habits); switch sharing off and the friend shows "Their card is hidden".

## Journey home and a better world map
- The Journey page has no tabs any more. It opens with the steps card on top and three tiles under it: World map, Arena and Raid Boss (the last two say "coming soon"). The story only plays inside a place.
- The world map reads from the top to the bottom, starting at the top-right (levels 1–5 first) in both languages. Next to 96–100 there is a red Mystery region (not open yet). Level bands keep their digit order in Arabic.
- Inside a region the quests show as points or as a list (a Map / List switch). Icons now sit in the middle of their circles, and the quest preview no longer crops its picture and has full-width buttons.
- How to verify: Journey > World map > tap 1–5 > switch Map / List; tap a circle: the preview shows the whole picture and a Start button; the Mystery cell is red and does nothing yet.

## A real world map for the Journey
- The Journey opens on a world map of 20 polygon regions, one per five levels (1–5, 6–10 … 96–100). Only regions that have a story are open; the rest are dimmed and say when they open or that they are being prepared. Your own level band is marked "you are here".
- Tap an open region to see its map: gold circles are the main places (numbered, in order, the lantern is the Great place), purple circles are side quests; each circle carries its life-area icon, or a lock / check.
- Tap a circle for a preview (small picture, what it is, what it needs, the exact reward) and press Start; nothing is entered until then.
- The Ember Hills open at level 6 (or once you have been there). The Journey page has three tabs: Map / Story / Quests.
- How to verify: Journey > Map shows the regions; tap 1–5 > the valley map; tap a gold circle > a preview card with Start; the Ember Hills region is locked at level 1 and says "Opens at level 6".

## Journey map, free movement, contests with people
- The Journey hub is now a map: the six places sit on a dashed path and open in order (finish one to open the next); side challenges sit beside the path; the Great place opens after the sixth place. The "light 6 lanterns" gate is gone (lanterns and embers are now rewards only).
- Moving around is free. A step (from your real habits) is spent only on the important decision inside a place, and it must be a step of that place's area.
- New contests against people: a stone-throw contest and training with the valley guard in the Lantern Valley; a jousting match and a five-opponent challenge ring (three waves) in the Ember Hills. They use the turn-based fight (your abilities, shield, health); rivals scale with your level (0.8x to 2x). Winning ends with a handshake; losing is "practice", with free retries.
- Rewards stay campaign-only (gold, gear, lore); nothing changes XP, coins or level.
- How to verify: open Journey and see the map (the second place is locked with "Finish the previous place first"); enter the first place for free, make its choice with a Health step and see the next place open; tap the stone-throw contest, start it and win with a handshake; the challenge ring shows three waves.

## Two currencies, two looks
- Real-life coins keep the ring icon in pale gold. Adventure gold now has its own ingot icon in warm amber (header chip in the Adventure shop, box progress, quest rewards), so the two are never confused.
- How to verify: Shop > My rewards shows the ring coin; Shop > Adventure shop shows an amber ingot beside the gold amount and on every box card; a quest reward "15 gold" has the ingot.

## Goal date uses the brand calendar
- The goal form's date is now the same brand calendar (black and gold) instead of the browser's date input. It opens inside the form, so what you typed is never lost. Past days are greyed out; "No date" clears it.
- How to verify: Goals > New goal, tap the date row, pick a day and see it close with the date shown; the title you typed is still there.

## Shop: coins beside the add button, more icons, box cards per rarity
- The coin counter left the header on the Shop page; it now sits next to the "+ Reward" button. The reward form offers 50+ icons (scrollable).
- The Adventure shop looks like the rewards shop: one card per rarity (common, uncommon, rare, epic, legendary), each with a chest in its rarity colour, a soft glow that grows with rarity, a gold progress bar, how much gold you have against the price and how much is missing.
- How to verify: open Shop > My rewards and see the coins beside "+ Reward"; tap it and scroll the icons; open the Adventure tab and see five coloured box cards with progress bars.

## Gear stats by rarity, shadow debuffs, weapons that look like weapons
- Every gear piece has one primary stat plus one more, different stat for each step up in rarity: common 1 stat in all, uncommon 2, rare 3, epic 4, legendary 5, mythic 6, unique 7 (primary + all six). The primary is fixed by the slot (weapon = attack, shield = defense, body = health, boots = speed, bracelet = stamina; rings vary). The extras are random but fixed per piece, so every device shows the same. Gear cards list the stats; the total is still capped at 25% of the life part.
- Each shadow now lowers the stat of its habit's area in the adventure: -10% while strong, -5% while fading; a weak shadow stops and becomes an ally. Shown on the shadow card and in the valley stats. Never touches XP, coins or level.
- Held items are drawn as what they are: sword, dagger, staff, spear, hammer, sickle, bow, scepter; shield, book, lantern, mirror, bell.
- Coins are hidden on the Character page; the valley note has space under it.
- How to verify: Character > Hero, equip "Spark blade" and see a sword, a shield in the other hand; open a gear card and see the primary stat in gold with extras; a rare piece lists 3 stats; a strong shadow card shows "-10%" with its stat; the top of Character has no coin counter.

## Abilities and shadows as cards; first 3 are automatic; age removed
- Passives, actives, the ultimate, buffs and shadows are now cards (icon, name, a short clamped description, the effect). Tap a card for the full details. Slots not unlocked yet show as locked cards.
- The first 3 passives, 3 actives and the first ultimate are placed on your hero automatically. After that you are offered 3 choices; tap one and pick which of your current ones it replaces (or ignore the offer).
- The first 3 habits you are quitting become shadows automatically. Tap a shadow to swap it for another habit or remove it; a shadow you removed is not added back. Each habit is considered only once.
- The age no longer shows at the top of the Me tab (it stays in Edit name and goal).
- How to verify: open Character > Hero and see cards in a grid with the first abilities already worn; tap one for details; with 4 habits you quit, see 3 shadow cards, tap one and swap it; Me tab shows no age.

## Avatar, title details, gear tiles, Customize stays open
- The male avatar's black band across the forehead is gone: the hair is now part of the head shape. Both avatars got soft shading. Faces stay blank.
- Equipment shows on the figure. On "Me" the level gear (sash, satchel, cloak, star) is drawn; on "Hero" the adventure pieces you wear (head, body, legs, weapon, shield, bracelet, rings) are drawn in their tier colour. Body pieces are loose and opaque; the face is never covered.
- Tap a title to see its icon, description, what it takes and what it gives. Each title now gives a one-time small XP gift in the attribute(s) it names (First Step +20 Work, Week of Consistency +40 Health, and so on). The gift is a log entry of type `title` with a fixed id, so it can't be doubled. Titles still depend only on real actions. Note: undoing the action that earned a title keeps the title and its gift (titles are permanent).
- "Your gear" is now tiles like the titles, each with its level. The arrow on "Customize look" is gone and it stays open while you pick options.
- How to verify: open Character > Me, tap "First Step" and see the description and +20 XP; open Customize look, pick a skin tone and see it stay open; in Hero equip a weapon and see it in the figure's hand; the male avatar has no dark band on the head.

## Character in two tabs, gear moved, Shop with two tabs, head covering always on
- Character has two tabs. "Me" is the person: big avatar, rank badge, level and XP bar, six attribute tiles with progress rings, rank ladder, life-title medals, avatar gear by level. "Hero" is the game: a paper-doll (tap a slot to equip, swap or take off), your bag, valley stats, abilities, shadows.
- Gear left More. Boxes and adventure gold moved to the Shop, which now has two tabs: "My rewards" (your real-life treats) and "Adventure shop" (boxes bought with adventure gold).
- The head-covering yes/no option is gone: the female avatar always wears it (owner decision; the face stays blank).
- How to verify: open Character and switch Me/Hero; in Hero tap a doll slot and equip a piece; open Shop and see two tabs, buy a box from the Adventure tab; More no longer lists Gear; choose female in Customise and see the head covering with no option to remove it.

## Quests merged: main + side, each with description, needs and rewards
- Journal is gone; everything is under Quests, grouped per region into Main quests (the six places and the Great one) and Side quests. Each row has a short description, what it needs (steps, lanterns/embers or a hero stat) and what it gives (small gold, lantern/ember, gear, ability offer). Finished quests keep their story page under "Read the page".
- A "Places" button sits next to the Story/Quests switcher in every view and returns to the first page of the region.
- How to verify: open Journey > Quests and see two groups with rewards on every row; go into a place, open Quests, tap Places and land on the region's first page.

## Journey page: quests, back to places, rewards
- Journey has three views: Story, Quests, Journal. The old "Pages" list is the Journal; Quests lists side quests per region with what each needs (hero stat) and what it gives.
- "Back to places" is always there inside any place, so you can never get stuck (this fixed being stuck in the Blacksmith's workshop with no steps). Places you already paid to enter are free to re-enter.
- Rewards are campaign-only: small gold when you finish each place, gold + a gear piece for each side quest, and an extra ability offer when a region ends. Never XP, coins or level (hard rule 1).
- Coins are hidden on this page; the gear and boxes link left the page (gear is still under More until it moves to Character). Step chips use the attribute colours.
- How to verify: open Journey, tap Quests and see needs/rewards; go into a place with no steps and tap Back to places; finish a side quest and see gold and a gear piece arrive.

## Undo by tapping, 30-day limit, neutral type picker
- Tapping a done habit's check again undoes it (XP and coins return). Multi-count habits show a tappable counter that removes one count; "resisted" and "slip" buttons toggle too. A small hint appears once something is done.
- Logging back is limited to 30 days: the calendar greys out older days and stops month browsing, the previous-day arrow stops, and `viewDay()` clamps anything older. Enforced in the app only (not in the database).
- Coins are hidden on the habits page (still shown on other pages).
- Build/quit picker is neutral again (no green/red).
- How to verify: tick a habit, tick it again and it unticks; open the calendar and see days older than a month greyed; the top bar on Habits has no coin counter.

## Habits screen round 2: 13 rank tiers, alignment, form colours
- Rank badges now continue every 10 levels up to 100 (30 Steadfast ... 100 Saai Legend), each richer than the last; level 100 gently shimmers (not when reduced motion is on).
- Date icon sits at the start of the title (right in Arabic, left in English); the "x of y today" line is gone, so the title and "New habit" share one line. Chips share one height and centre their icon and text.
- Habit form: type, area and difficulty options use the same colours as the chips; "times per day" is centred; Save and Cancel sit under the divider with "Remove habit" at the other end of the same row (reward form too). Remove asks first and keeps the XP you earned.
- How to verify: open Edit habit and see coloured areas/difficulties and one action row; a high-level hero shows a richer badge (try `state.log` with lots of XP on dev).

## Habits screen polish: rank badge, colours, calendar
- Level title is now a badge next to the name: Beginner has none; higher levels get a richer gold treatment (5 tiers).
- Attribute chips have their own colour (spirit lavender, learning blue, health green, relationships rose, work gold, service teal); difficulty chips show signal bars and warm up from ash to bright gold. Same chips on quit-habits.
- Tab "Today" is now "My habits"; the "+" button on a habit is now a check mark.
- Date picker is our own brand-coloured calendar (no browser popup); days after today are disabled, days with entries have a dot. `DATE_UI` in index.html switches the date control between "head" (arrows around the title, default) and "row" (separate row).
- How to verify: Habits tab shows the badge by your name; tap the date title and a dark gold calendar opens; chips are coloured per attribute; the circles show a check.

## Login-first page, logo, Terms and Privacy, autofill fix
- The first screen is now sign-in (no language chooser). Language = saved choice, else the browser language (Arabic browsers get Arabic, everything else English); a small language button stays at the bottom.
- Saai lantern logo (`assets/logo.svg`, also the favicon) is centered at the top; the hero picture was removed from this page.
- New `terms.html` and `privacy.html` (Arabic/English). Shown only on the sign-up tab as a required tick box (email and Google both gated); also linked in Settings. Consent version/date is saved in the auth user metadata. The legal text is a draft and needs the owner's review.
- Inputs keep the brand colours on paste/autofill (`color-scheme: dark` + `:-webkit-autofill` rules).
- Wordmark: Arabic shows only "سعي"; English shows "Saai" in Poppins with a gold gradient and a flame as the dot of the i. English UI now uses Poppins (Arabic text falls back to IBM Plex Sans Arabic).
- How to verify: open the site, you land on sign-in with the logo; switch to Create account and see the tick box with two links; paste an email, the field stays dark; Settings > Legal opens both pages.

## Unreleased
- **Region 2, Ember Hills (تلال الجمر):** opens from the end of the Lantern Valley. Six paths (one per life area) light six embers; the Great Hearth opens with all six. Four new side quests with higher stat gates. `content/ember-hills.json` is optional: if it fails to load, region 1 still works. The main path never needs a stat or a trial (tested).
- **More trials and varied foes:** wards (absorb damage first), regeneration, multi-wave trials, groups of small foes (ember mites), armoured wardens, fast crows. Wording is "defeated". A balance simulation in `tests/region2.test.js` checks every Ember Hills trial can be won at its unlock threshold.
- Guard added after a stray comma broke the page: `tests/syntax-check.js` runs first in `tests/run-all.sh` and fails fast on a syntax error in index.html.
- How to verify: finish the Lantern Valley (or set 6 lanterns) -> "Continue to the Ember Hills" -> crossroads with six paths and side quests (locked ones tell you which life area raises the stat) -> a trial like the Ruin Gate has two waves and a ward bar.
- **Trials (gentle turn-based fights, adventure only):** each side quest now has a trial. You act with Strike, your chosen actives, your ultimate (hits every foe) or Rest; stamina is the resource, actives have cooldowns, shields absorb, haste halves touches, crits come from Insight (seeded, so replays are identical). Winning opens the way back and gives the side quest's small campaign reward. Losing is never a penalty: you rest at the lantern, nothing is lost, try again at full health. Foes are defeated (no killing, no gore: just "defeated"). XP, coins and level are untouched. Tests: `tests/fight.test.js`.
- Fix found in the review: Journey now loads ability data too, so passives/buffs count toward side-quest gates even if you never opened Character.
- How to verify: Journey -> crossroads -> a side quest you meet the stat for -> "Face the trial" -> use Strike / an active / the ultimate; the numbers on the buttons match Character; step back and nothing is lost.
- **Abilities are real effects now (adventure only):** every passive, buff and tamed shadow adds a small % to one hero stat; every active has a kind (damage / heal / shield / stamina / speed), a multiplier of your current stat and a cooldown; ultimates hit or help everyone. The Character screen shows the actual numbers. Gear + passives + buffs + allies together can add at most 25% of the life part, so 80%+ of any stat stays real life. No combat engine yet: numbers drive side-quest gates and the cards. Tests: `tests/effects.test.js`.
- **Downloadable cards (PNG):** Character -> "My cards". Life card (level, six areas, active days, streak, goals, titles) and Hero card (blank-faced avatar with gear around it, six stats, passives/actives/ultimate/buffs with their numbers, shadows). No habit or goal names ever appear on a card; shadows show only the area and strength. Tests: `tests/cards.test.js`.
- How to verify: Character -> My cards -> Hero card -> preview appears -> "Download image" saves a PNG; pick a passive and see "+6% Attack" and a bigger Attack number; actives show "Damage N · One target · Cooldown 1".
- **Hero stats (adventure only):** Character tab shows "In the valley": Health->Vitality, Spirit->Defense, Work->Attack, Learning->Insight, Relationships->Speed, Service->Stamina. Computed from your area XP; gear adds at most 25% of the life part, so 80%+ of every stat is real life. Stats never feed back into XP, coins or level. Tests: `tests/stats.test.js`.
- **Side quests:** three optional trials at the crossroads (old well, corridor of echoes, smith's workshop) need a hero stat; locked ones say which life area raises it. They give a small one-time adventure gold + a lore page. The main path never needs a stat (tested). Tests: `tests/sidequest.test.js`.
- **Mythic and unique gear:** mythic = finish a goal that is 14+ days old with 3+ ticked steps; unique = a 60-day streak on a habit. Never rolled, bought or given by boxes/gifts; same milestone gives the same piece on every device, once. Tests: `tests/relics.test.js`.
- **Gear card art:** seven original object silhouettes (no avatar overlay, no faces), coloured and glowing by rarity.
- How to verify: Character shows six stats; Journey at the crossroads shows side quests locked with a hint, unlocking after real habit progress; finishing an old goal with 3 steps adds a mythic piece to Gear; cards show icons tinted by rarity.
- **Goals (your direction):** More -> Goals, plus a "Your direction" card on Today. A goal has a title, an area, an optional date, up to 8 steps and linked habits. Progress is only what you tick; finishing is an explicit "I reached it"; a passed date just offers to move it, never shames. Your onboarding "main goal" becomes the first goal; quit-habits are listed as "things you are overcoming". Goals never change XP or coins. Tests: `tests/goals.test.js`.
- How to verify goals: More -> Goals -> New goal, add 3 steps and link a habit -> tick a step and the bar moves -> "I reached it" moves it to "Reached" and nothing about XP/coins changes.
- **Log an earlier day:** on Today, a day bar (previous/next arrows + date picker) lets you record habits for any past day (never the future). Same rewards as today, entries are marked `late`, can be undone, no welcome-back bonus is triggered, and the story still caps at 5 steps per day so it can't be farmed. Plan: `docs/INTEGRATION_PLAN.md`. Tests: `tests/backdate.test.js`.
- How to verify: Today -> tap the back arrow -> banner says you are logging for that day -> complete a habit -> it appears in the Log under that date and today stays empty; "Back to today" returns.
- **Gear and boxes (adventure-only):** More → Gear (also linked from Journey). Adventure gold grows from the same habit rewards as coins but is tracked separately, so opening boxes never touches your real treat coins. Five boxes by rarity (15 / 50 / 100 / 175 / 700 gold); each always holds one piece of gear of its rarity. After opening, "Get your gift" gives one extra piece as a free surprise: it has no price, can't be bought, and no odds or percentages are shown (owner decision). 7 slots (2 rings), wear/take off, 70 authored items (ar/en). Gear never changes XP, level or coins.
- Safeguards kept: gift is seeded by the purchase (refresh/other device never rerolls), one gift per box, pity (9 low gifts in a row -> next is at least rare), prefers items you don't own yet, no real money, no scarcity or timers. Tests: `tests/gear.test.js`.
- How to verify gear: earn some coins, open More → Gear, open the cheapest box → the item shown matches the box rarity and the gold drops by its price while your coins stay the same; tap "Get your gift" once → one more item, button gone; look for any % or "chance" text (there should be none).
- **Forms polish (habit and reward):** type is a two-way switch, area is an icon grid, difficulty is four cards showing XP and coins, times-per-day is a stepper (hidden when quitting a habit), the hide/delete action sits apart at the bottom. Reward form has a price stepper, emoji quick-picks and a live preview. Field names unchanged, so saved data is unaffected. New test: `tests/forms.test.js`.
- How to verify forms: Today → New habit → tap "A habit I'm quitting" and the times stepper disappears; pick an area and a difficulty, save, then edit it and see the same choices selected. Shop → New reward → tap ☕ and "+" and watch the preview change.
- **Scene animation (3 s, calm in / calm out):** when you open Journey or move to a new place, the scene plays once (lantern glow, water ripple, forge flame, Siraj's lantern sway). Pure CSS inside the SVG (no GIF/video), still image for reduced-motion users.
- Auth and onboarding screens now open with a valley scene; report statuses use lit/unlit dots instead of emoji.
- **UI/UX + brand pass (v1):** black + gold identity ("gold is the only light": done habits are lit, pending are unlit), Amiri + IBM Plex Sans Arabic (loaded from CDN, system fallback), bottom navigation on phones / side rail on desktop (Today, Journey, Character, Shop, More; Report/Log/Settings under More), page titles, one inline-SVG icon set replacing emoji chrome, a single "ignite" animation when you complete a habit (respects reduced motion). See `docs/BRAND.md`.
- **Illustrations:** 15 small inline-SVG scenes for the Lantern Valley (hooded faceless companion Siraj, lanterns that light as you progress). Tests check every node has art and that art uses plain shapes only.
- How to verify: open the app on a phone-width window → bottom bar with 5 items; complete a habit → its circle lights gold; open Journey → scene above the story; More → Report/Log/Settings.
- **Shadows (replace debuffs):** in the Character tab, up to 3 habits you are quitting can become a Shadow. Strength comes only from logged resist days in the last 14 days (silence is never counted, a slip never strengthens it). A weak shadow becomes an ally in your buffs. No effect on XP/coins.
- Test added: duplicate keys in the i18n dictionaries (found and fixed a real collision with the shop title).
- How to verify shadows: Character tab → "Make it a shadow" on a quit-habit → resist it a few days → its bar shrinks; log a slip → nothing gets worse.
- **Abilities (no classes, no AI):** Character tab shows passives (max 3), actives (max 3), one ultimate and current buffs. New offers (3 options, weighted toward the attributes you actually worked on, stable across devices) appear by level; pick, replace or skip. Pool: 12 passives, 14 actives, 6 ultimates, 6 buffs in `content/abilities.json`. Abilities never change XP/coins.
- How to verify abilities: reach level 1 → Character tab shows "New offer — Passive/Active" with 3 options → pick one; it appears under your abilities and the offer disappears.
- **Journey tab (adventure MVP, no AI):** Lantern Valley story with choices. Steps are derived from the log (first 5 real actions per day, by attribute); a step is spent to move to a place. Rewards are journal pages and lanterns only — never XP, coins or level. Slips cost nothing. Progress is stored in `state.adventure` and merged across devices.
- How to verify the Journey tab: log a Health habit → open Journey → "The Spring" unlocks → pick a choice → a journal page and a lantern appear; XP/coins don't change from the story.
- Adventure content: Region 1 "Lantern Valley" (15 nodes, `content/lantern-valley.json`) + validation tests. No UI yet. Readable draft: `docs/lantern-valley-preview-ar.md`.
- Account deletion: Settings → "Delete my account permanently" removes the sign-in account and all data (Edge Function `delete-account`, source in `supabase/functions/`; deployed to both Supabase projects).
- How to verify account deletion: create a throw-away account, delete it from Settings, then try to sign in with it → "Incorrect email or password".
- CI (GitHub Actions): mocked tests + real-library smoke test against `saai-dev`. `docs/BACKLOG.md` added.
- How to verify password reset: tap "Forgot password?", open the emailed link in the same browser → a "New password" screen appears; save → you are signed in.
- Project docs (`CLAUDE.md`, `docs/DESIGN.md`).
- Automated tests (`tests/run-all.sh`): auth, sync, i18n parity, avatar face/modesty, economy rules.
- **Multi-device safety**: cloud row has a `rev`; saves are conditional and conflicts are merged (log/habits/shop/inventory by id, deletions tracked in `tomb`). Tab refreshes from the cloud when it becomes visible.
- Removed an unused translation key.
- Google sign-in.
- Password reset: "Forgot password?" sends an email link; the link opens a "new password" screen.
- Dev environment: second Supabase project `saai-dev`, selected with `?env=dev`.

## 0.3 — Accounts
- Email + password sign-up / sign-in (Supabase), cloud save per player with row-level security.
- Earlier browser-only data is moved into the account on first sign-in.
- Offline fallback to the last local copy with a warning banner.

## 0.2 — Languages
- Language screen (ar/en), full translation, rtl/ltr switching; log labels stored as structured data.

## 0.1 — First version
- Habits (build / quit), XP, coins, levels, streaks with grace day, recovery bonus.
- Real-life rewards shop and inventory, character card with blank-face avatar, titles, daily report.

## House interior (inside "Your world")
Tap the house in the garden to go in. Rooms are 6x6 squares: tent = living room only, hut = + kitchen to the right, house = + bedroom upstairs and study. Arrows (right/left/up/down) go to the neighbouring rooms; the red exit arrow (living room only) goes back to the garden. 16 furniture items (free, level-unlock, shop with coins/seeds). Decoration only: no XP, level or progress. Friends still see only the garden.
How to verify:
- Garden > tap the house: a room with arrows and a red Exit button opens.
- Pick Rug, tap a square: it appears; leave and re-enter: still there.
- A hut shows one arrow (right); a level-12 house shows up/right arrows and four rooms.
- Shop > World tab lists "For the garden" and "For the house".

## Visiting a friend's rooms
On a friend's garden (Visit garden) tap their house to go inside; same arrows between rooms, red exit arrow back to the garden. View only, follows the share switch.
How to verify:
- Two accounts, friends, both sharing: A furnishes a room; B opens A's card > Visit garden > tap the house: A's furniture shows.
- Arrows only go to rooms A's house has; Exit returns to the garden.
- A turns sharing off: B can no longer open it.

## Owner feedback pass (2026-12-18)
Same coins in every store: each coin earned from a good habit, goal, good deed or resisting a bad habit adds one point to treat coins, gold, threads and seeds. Intro screens 1 and 2 redone (no figure on the stairs; screen 2 is now about rewards you choose). Goals: cleaner card (no level line, no bonus hint, no "habits you overcome" box), "N days left" label, brand-coloured checkboxes, button row like habits (save and cancel at the start, delete at the end). "10 خبرة" written in full. Number steppers lose the native arrows. Good deed: several a day (max 5) with a size, only today's count.
How to verify:
- Do a habit worth 5 coins: Shop shows +5 in treats, gear gold, clothes threads and world seeds.
- Goals page: card has title, area, "متبقي X أيام", steps, and two buttons; no level text.
- Today page: the good-deed card shows four sizes; tapping adds one, "Today: n" and undo appear.

## Store prices retuned (2026-12-18)
Clothes and garden/house seed prices were multiplied by 2.5 to match the new equal-coins rule (a small piece is about 4 days of play, a big prize about 4 weeks).
How to verify:
- Shop > Looks: beanie shows 100 threads, dark wings 750.
- Shop > World: pond 150 seeds, windmill 550.

## Journey pass 2 (2026-12-18)
Goals: area chips are coloured like habits; the goal card shows the area and the days left as coloured labels right under the title. Journey: steps card only inside the World map; tiles aligned for RTL; every sub-page has the title at the start and a clearly clickable back button (door icon, gold border) at the far end; region page has no list and no "n of 6". Region map: places are scattered at random (stable per region), no route line, no numbers, small background marks; main places can be done in any order, the Great place opens after all six lanterns/embers; side quests are sized and coloured by difficulty with a key. Battle actions (trial, Arena, Raid) are coloured cards with an icon per kind. Story scenes now move: your own hero walks in, Siraj approaches in the first scene, small particles drift, and a replay button.
How to verify:
- Goals page: the area label and "متبقي N يوم" are coloured like the area, near the steps.
- Journey home: four tiles, text aligned right in Arabic, no steps card; World map page shows the steps card.
- Region page: back button on the far left (Arabic), title on the right, scattered points, any main place opens.
- Open a story place: your hero walks in; tap "شاهد المشهد تاني" to see it again.

## Story scenes, beats (2026-12-18)
A scene now plays a short sequence: caption with the place's first sentence fades in, your hero walks in, the companion comes in on places where he travels with you, a faceless foe fades in on the far side when the place has a trial, and the lantern or ember glow pulses after you arrive. Replay button; still only CSS; off with reduced motion.
How to verify:
- Open a place with a trial (a side quest): a dark shape appears on the side opposite your hero.
- Open any place: the first sentence appears over the picture for a few seconds, then fades.

## A scene of its own for every place (2026-12-18)
Valley: the lit lanterns glow one after another. Spring: ripples and swaying reeds. Library: pages float up from the shelves. Market: swinging lamps and breathing awnings. Hill: drifting clouds and twinkling stars. Workshop: chimney smoke and sparks. Orchard: swaying crowns and a falling fruit. Great place: slowly turning rays. Your hero now stands at the start side so he does not cover the picture.
How to verify:
- Open each of the six places and the Great place from the map: each has its own movement; Replay plays it again.

## Journey tiles and the hero entrance (2026-12-18)
World map and Your world tiles are on the start side (right in Arabic, left in English). In scenes your hero now fades in at the entrance edge and stops in the first quarter, so the place itself stays in focus; the lantern glow follows sooner.
How to verify:
- Arabic Journey: World map top right, Your world under it; English: both on the left.
- Open any place: the hero fades in at the edge, never in the middle.

## Fix: friend/invite code message could vanish (2026-12-18)
If the page was redrawn while a code was being checked, the answer ("doesn't exist", "added"...) was written to an element that was no longer on screen. It is now written to the element currently shown. This was also the likely cause of the unexplained CI smoke failures on the referral step.

## Small icon beside every card title (2026-12-18)
Every card heading now has a small gold icon matching its subject (shop, friends, gear, notifications, reports...), like the good-deed card.
How to verify: open Character, Shop, More, Settings: each card title has a small icon on its start side.
