# Saai (سعي) — project brief (answers to the First Meeting Questions)
Owner: Osama. Written 2026-12-17 after a product review. Open items are marked **(open)**.

## 1. Goals and success
- **Goal:** help people build good real-life habits gently. Real life creates the hero; rewards are real treats the player prices himself. A personal project with a purpose (to help); money is not the aim.
- **First audience:** young adults, about 20–30, Arabic-speaking (Egyptian tone), Muslims who want gentle gamified habits. Individuals, with a small closed circle of friends.
- **Status:** launched (live on GitHub Pages + Supabase). Next: a pilot with ~5 known people.
- **What success looks like (KPIs; numbers to be set after the pilot gives a baseline) (open):**
  - 3 months: people finish sign-up and log a first habit (activation); share who come back on day 1 and day 7; friends added per user.
  - 6 months: day-30 retention; habits logged per active user per week; invites used.
  - 12 months: monthly active users; churn rate; share of users with a friend; (if cosmetics exist) share who buy one.

## 2. Problem
Habit trackers pressure with streaks and shame. Saai: recovery over punishment (a slip costs a few coins, never XP), no inference from silence, and respect for the privacy of spiritual practice. Alternatives: Habitica, Streaks, Finch, Fabulous, LifeUp Pro. Not enough for this audience: not Arabic-first, no sensitivity to religious practice, shaming mechanics.

## 3. Users
- Primary: the audience above. Secondary: the owner as admin (management dashboard, planned).
- Validation: pilot with ~5 people the owner knows, then simple usage counts and short talks.

## 4. Competition
Top: Habitica, Streaks, Finch, LifeUp Pro (the owner's list). Standing out: Arabic/Egyptian tone, hero vs "me" character, gentle ethics, closed friends circle, no pay-to-progress. Competitor tracking: informal for now.

## 5. Risks
Covered: row-level security on every table, account deletion, privacy and terms drafts, friend features only through server functions. Known: Supabase free tier pauses after inactivity; custom SMTP before public launch; guessing friend codes needs a limit; a few checks still run in the app, not on the server; one big file (being split); not supported on Salam Web (owner decision).

## 6. Resources
Owner + Claude. Timeline and budget: open on purpose (revisit when the project grows).

## 7. Priorities
See `docs/BACKLOG.md` (Priority board). MVP is built.

## 8. Measuring
No analytics today. Plan: management dashboard (stats, users, content/gear, tasks), then KPIs above. Privacy first: counts and events, never habit names or journal text.

## 9. Stakeholders
Owner only.

## 10. Future
Frozen content: 2 regions, 2 bosses until the pilot shows people return. Later: reminders, onboarding, goals redesign, private good deed, garden, avatar cosmetics. Plan by quarter once real users give trends.

## Revenue idea (for now)
Only cosmetics for the "me" character (clothes/colours). Rule: money never buys XP, level, progress or achievements. AI only if it clearly helps and never touches XP.

## Closed circle, on purpose
Friends are added by code between people who know each other, to encourage one another. No global list, no chat with strangers.
