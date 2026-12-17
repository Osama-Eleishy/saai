# Release checklist

Run before every push to `main` (production).

1. `bash tests/run-all.sh` — all green (auth, sync, i18n parity, avatar face/modesty, economy).
2. Database changes (if any): additive only, applied with `apply_migration`, then Supabase security advisors checked.
3. Screenshots reviewed: Arabic (rtl) and English (ltr), desktop and 390px width.
4. Rules check (CLAUDE.md "Hard rules"): blank face, modest female avatar, no shame wording, no permanent progression from campaign/adventure.
5. No secrets in the diff (`service_role`, DB password, `.env`). Publishable key only.
6. `CHANGELOG.md` updated; `docs/DESIGN.md` updated if rules, economy or data model changed.
7. After push: open the live site, sign in on an existing account, log one action, reload, confirm it persisted.

## Dev environment
Supabase project `saai-dev` (ref `qkfxbgyjujpzadohljhq`). Open the site with `?env=dev` (e.g. `.../saai/?env=dev`) to use it; a DEV badge shows. `?env=prod` goes back. Apply every migration to dev first, test there, then to prod. Dev accounts are separate from prod accounts.

- Run `node tools/stamp.js` when css/ or js/ changed (cache stamp), then run the full tests.
