# STAMPED!

**How many countries have you actually *slept* in?**

Officer Stampwell — a faux pretentious passport officer AI — interrogates you one country at a time, Pudding-style, roasts your answers, and stamps (or denies) your very unofficial passport.

## The rules

- Stamps are for **countries only** — no cities, no states, no regions. Dubai counts as UAE. Bali counts as Indonesia.
- Connect Instagram (demo: the connected @ttl_dreamer__ account) and Stampwell auto-detects countries from your post location tags.
- Every finished passport is saved, scored and ranked — Couch Goblin up to Unemployable, Probably Abroad.
- Download your brag card as a PNG (Feed 1080×1350 or Story 1080×1920), or use the Instagram buttons: they download the card, copy your caption, and open Instagram ready to paste & post.

Benchmark to beat: **Abi — 5 countries** (Australia, India, UAE, Indonesia, Nepal). Beat my 5. Bet you can't.

## What's in this repo

- `/index.html` + `/assets/` — the built site, ready for GitHub Pages.
- `/app/` — the full source of the database version (React client in `client/src`, server actions and passport schema in `server/src`, SQL migrations in `drizzle/`).

## Hosting note

GitHub Pages serves the front-end from this repo. The database features (saved passports, leaderboard, find-my-passport) need the server in `/app/` running — Pages alone can't run a database, so the full database version runs on a host that supports a server + database, with this repo as its source.
