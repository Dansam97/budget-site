# Hearth & Ledger — Household Budget Planner

![make.fun bounty](https://make.fun/badge/best-household-budget-site-20261126-1457.svg)
![rank](https://make.fun/badge/best-household-budget-site-20261126-1457/Dansam97/budget-site/rank.svg)
![reward](https://make.fun/badge/best-household-budget-site-20261126-1457/Dansam97/budget-site/reward.svg)

My entry for the make.fun bounty [Make the best household budget site](https://make.fun/bounty/best-household-budget-site-20261126-1457): **Hearth & Ledger**, a working household budget planner that runs entirely in the browser from its own static files — no account, no cloud, no network. Your figures are kept only on your own device, in local storage.

## What it does

- **Dashboard** — the month at a glance: money in, money out, money into savings and what's left over, a donut of spending by category, the next bills due and the goals in motion, all computed live from the same entries.
- **Budget builder** — the working heart: add, edit, rename, recategorise and remove income and expense lines, with a live totals strip (income, spending, savings, balance, savings rate) and totals-by-category bars.
- **50/30/20 plan** — the month read against the classic guideline (50% needs, 30% wants, 20% savings), with target markers on every bar and a plain-language verdict that names the lever that matters.
- **Savings goals** — named goals with a target, what's saved and a monthly amount; the planner works out what's left and the month you arrive, and updates both as you type.
- **Bills & reminders** — every recurring bill with its due day, a live "in N days" countdown, and the month's and year's bill totals.

It opens on a realistic sample month for a two-earner household, so every page is full and every control works from the first click — and the sample can be restored with one button if you make a mess of it.

## How it is built

- `app/` — the site itself: plain static files, no build step. `index.html` is the shell; the source is split by job — `data.js` (categories and the sample household), `store.js` (state, persistence and all the arithmetic), `charts.js` (hand-drawn SVG charts), `views.js` (the five pages) and `main.js` (hash routing and event wiring). No framework, no webfonts, nothing fetched.
- `main.ts` — the hand-in program (Node 22, standard library only): copies `app/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored library in `vendor/makefun-frontend.ts` (copied from the competition kit, unchanged).
- `screenshots/` — real renders of the site in a desktop browser at 1280×800 and on a phone at 390×844; `shots.json` records which view each one shows.
- `serve.ts` — a tiny local server for trying the site: `node serve.ts`, then open http://localhost:8080.

Run the hand-in locally with `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

Built on [make.fun](https://make.fun) — referral code: p62m1pd8
