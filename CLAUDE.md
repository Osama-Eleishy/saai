# Saai (سعي) — project instructions

A life-first RPG habit tracker. Real-life actions build a persistent character; rewards are real-life treats the owner prices himself.
Owner: Osama (Arabic/Egyptian speaker; the UI is bilingual ar/en). Live site: GitHub Pages from `main` (`index.html`).

## Architecture (keep it this simple until it hurts)
- **Small set of plain files, no build step** (owner decision 2026-12-17: split from one file): `index.html` (page shell), `css/app.css`, and `js/*.js` loaded in order by `<script src>` tags (shared globals, `"use strict"` in each; no modules, no npm dependencies in the app). Order and what lives where: core, i18n, data (repo/state), actions, avatar, adventure, abilities, social, notifs, views, gear, goals, cards, fights (trials/Arena/Raid), world (garden), looks (clothes), ui, events, main. A new file needs its `<script>` tag (tests fail if one is missing). Run `node tools/stamp.js` before committing css/js changes (adds ?v= so browsers never mix old and new files). `@supabase/supabase-js@2` is loaded from jsdelivr.
- **Backend**: Supabase project `saai` (ref `xxxxuxjvnfrqhlhpojaa`, region eu-central-1).
  Table `public.player_state(user_id pk -> auth.users, data jsonb, updated_at, rev int)`; RLS = each user touches only his own row.
  Dev project `saai-dev` (ref `qkfxbgyjujpzadohljhq`), used via `?env=dev`; apply migrations to dev first.
  Auth: email + password (Confirm email is OFF) and Google sign-in (live).
- **Data layer**: everything goes through the `repo` object in `js/data.js`. Never call Supabase from views/actions directly.
- **State** is one JSON object per player. XP and coins are **derived** by summing `state.log`; never store them as fields.
- Keys: the publishable key in the file is public by design. NEVER commit `service_role`/secret keys, DB passwords, or any `.env`.

## Hard rules (from the original Saai design docs — do not break)
1. **Real life creates the hero.** Permanent progression (XP, level, attributes, titles, avatar gear) comes only from real-life actions the player logs.
   Any future adventure/campaign layer may grant only *campaign* rewards and must never raise permanent progression.
2. **Avatar**: the player character ALWAYS has a completely blank, featureless face (no eyes, brows, nose, mouth, ears-as-features, marks). Female characters wear fully opaque, loose, modest, non-clinging clothing that does not outline the body; the head covering is always on (owner decision, 2026-12-16) and respectful. A level-1 character looks like a beginner; gear appears only when earned by level. Owner decision 2026-12-18: clothes for the "Me" character (hats, bag, wings, shoes, umbrella, dress...) are allowed; the only face item is a glasses FRAME with no eyes; girls' pieces stay opaque, loose and modest over the always-on head covering (girls get head accessories, not hair; boys may have hair styles).
3. **Ethics**: never shame, guilt or frighten the player. Recovery over punishment (a slip costs a few coins, never XP; resisting afterwards earns a bonus). Do not infer completion from silence. Never claim divine acceptance/rejection of religious practice. Protect privacy: habits and spiritual practices are sensitive.
4. **No file-based "returning player" flow.** The owner removed it; accounts replace it.
5. **No public rankings or prizes between players** (owner decision 2026-12-17). Friends, Arena and Raid are a closed circle of people who know each other, only to encourage one another: no global leaderboards, no strangers, no chat, no rewards for beating a friend. Money never buys XP, level, progress or achievements (only cosmetics: avatar looks and, since 2026-12-17, garden decoration). Garden decor has its own currency (seeds), paid in seeds only since 2026-12-19; some pieces may cost real money later; none of it gives XP, level or progress.

## Story tracks (owner decision 2026-12-19)
- Two stories on one engine, chosen by `state.char.faith` (`islam` | `other` = Muslim / non-Muslim only; asked once when the world map first opens, default Muslim, editable in profile details; private: never in `myCard()`, never shown to friends).
- Islam track (`content/path-m*.json`, ids `m1_*`, `m2_*`): based only on the Quran and sahih/hasan hadith (hasan labelled), in the order a new Muslim learns. Each map opens with a ~5-frame chat with a NEW guide for that map; every quest has a «المرجع» card (`refs`, with source and grade). Maps: 1 = 6 main + 3 side (pillars), 2 = 12 main + 4 side (iman, ihsan, character), later 16 + 5. Story text never says a prayer is accepted or rejected (hard rule 3); no invented speech for the Prophet or companions; scholar review before any pilot. Sources and cautions: `docs/STORY-SOURCES.md`.
- Other track (valley + hills files): general encouraging story, no religious references; to be brought to the same counts.

## Conventions
- **i18n**: every visible string lives in `I18N.ar` and `I18N.en` with identical keys. Do not store translated text in data; store ids/types and translate when rendering (see `entLabel`, `shopName`).
- Escape all user-provided text with `esc()` before putting it in HTML.
- Dates are local `YYYY-MM-DD` strings; use the helpers (`today`, `addDays`, `daysBetween`).
- Database changes must be **additive** and backward compatible with the currently deployed `index.html` (use `apply_migration`; run Supabase advisors after DDL).
- Arabic UI and story texts are Modern Standard Arabic (فصحى), simple, short and warm (owner decision 2026-12-19; replaces the earlier Egyptian-colloquial tone). Technical words may stay in English.

## Definition of done (every change)
1. `tests/run-all.sh` passes (auth flows, sync, i18n key parity, avatar face check).
2. `node tools/stamp.js` run if css/js changed. `CHANGELOG.md` updated; `docs/DESIGN.md` updated if rules/economy/data model changed.
3. Looked at screenshots in both languages (rtl + ltr) and on a 390px-wide viewport.
4. **Real-service rule**: a feature that depends on an outside service (Supabase auth/email, Google, CDN library) is not done until it was tried against the real service on `?env=dev` (CI smoke test or by hand). Mocked tests prove our logic only, not the service's behaviour.
5. Each feature adds 3–4 lines to `CHANGELOG.md` under "How to verify" (what the owner should see when it works).
6. Small commits with clear messages. `main` is production; try risky changes on `?env=dev` first.

## Backlog
See `docs/BACKLOG.md` (next steps, parked ideas, quality items). Add new ideas there; do not lose them in chat.
