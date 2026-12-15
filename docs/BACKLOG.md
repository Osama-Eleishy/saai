# Backlog & ideas (single place to park things — review at each milestone)

## Next, in order (agreed with the owner)
1. Account deletion (auth user; needs an Edge Function with the service role kept server-side).
2. The game itself: AI Game Master (Edge Function, API key as server secret) and adventure layer (campaign rewards only, never permanent progression).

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
- Privacy page / data export (sensitive habits and spiritual practices).
- Desktop-app packaging (PWA or wrapper) if wanted.
