# Comeback Mode — Hevy Labs submission draft

- **Live link:** https://comeback-mode-rho.vercel.app
- **Repo:** https://github.com/aarushreddyvurady/comeback-mode
- **Category:** Best Insight (also hoping for Staff Favorite / Community Choice)
- **Deadline:** 2027-01-16 23:59 PST

## One-liner

Don't pick up where you left off. Ramp back to it.

## Description (draft)

Everyone knows the session that ruins a comeback: two weeks off, you load
your old working weights, and you're destroyed for four days. Comeback Mode
fixes the first weeks back.

Connect Hevy and it reads your workout history to find how long you've been
away and what you were actually lifting before the break. Then it builds a
transparent week-by-week ramp: week 1 at a reduced percentage of your old
working weights and set volume, stepping up each week until you're ready to
test your old numbers again. Every number shows its reasoning — break length
sets the starting point, your own history sets the weights, and returning
from illness dials week 1 back further with clear caution for injury.

You approve before anything is written: one click saves session one as a
routine in Hevy, and nothing else in your account changes.

Judges (or anyone) with recent training can use the built-in
simulate-a-break mode: drag the slider, edit the pre-break weights to your
own numbers, and watch the whole plan recalculate — no login needed. Plans
can also be shared as a link that restores the exact plan.

Privacy: only workout, routine, and exercise scopes. Tokens live in an
encrypted cookie in the user's browser; there is no database of anyone's
training.

Built with AI-assisted development, as the rules allow — I started with
zero coding experience.

## Screenshots to take (3)

1. Hero + connected state ("Connected as …", last workout, real weights)
2. Ramp-back plan cards at a 21–28 day simulated break
3. Session-one table showing before-break vs comeback weights (+ save button)

## Checklist

- [x] OAuth app created (4 least-privilege scopes)
- [x] Live link judges can open without an account
- [x] Public repo
- [x] Test save-routine write with a real account (2026-12-29; free-account 4-routine limit found and handled)
- [x] 3 screenshots
- [ ] Apply for integration review if needed before public launch
- [x] Submitted by Aarush on 2026-12-29 (Insight category, Typeform intake)
- [ ] Share for Community Choice (genuine connected users, counted Jan 19)
