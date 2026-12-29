# Comeback Mode

**Don't pick up where you left off. Ramp back to it.**

Comeback Mode is a Hevy Labs entry (target category: Best Insight) that helps
lifters return after a training break. It reads your Hevy workout history,
detects how long you've been away and what you were lifting before the break,
and builds a transparent week-by-week ramp-back plan. Nothing is written back
to Hevy without the user's approval.

Built with AI-assisted development, as the Hevy Labs rules explicitly allow.
The builder (Aarush) started with 0 coding experience.

## Status

- ✅ Interactive prototype with demo data + "simulate a break" mode (so judges
  with recent training can still see it work)
- ✅ Editable pre-break weights + shareable plan links (anyone can try it with
  their own numbers before Hevy sign-in is wired up)
- ✅ Hevy OAuth app created + sign-in wired up (serverless functions in
  `api/`, tokens only in an encrypted httpOnly cookie)
- ✅ Real API data: break length + pre-break weights from your last session
- ✅ Write approved comeback routine back to Hevy (only after you confirm)
- ✅ Deployed: https://comeback-mode-rho.vercel.app
- ⬜ Test with real accounts (up to 10 before review), screenshots
- ⬜ Submit by **2027-01-16 23:59 PST**

## Run the prototype

Open `index.html` in a browser, or serve the folder:

```sh
python3 -m http.server 8000
# then visit http://localhost:8000
```

No dependencies, no build step.

## How the ramp works

| Break length | Week 1 load | Week 1 volume | Ramp |
|---|---|---|---|
| ≤ 7 days | 90% | 80% sets | 90% |
| 8–14 days | 80% | 70% sets | 80% → 90% |
| 15–28 days | 70% | 60% sets | 70% → 80% → 90% |
| 29–56 days | 60% | 50% sets | 60% → 70% → 80% → 90% |
| 57+ days | 50% | 50% sets | 50% → 60% → 70% → 80% → 90% |

Percentages apply to the user's own pre-break working weights, rounded to
plate-friendly increments (2.5 kg / 5 lb). Returning from illness dials
week 1 back a further 5%. Injury returns show a caution and treat the
numbers as a ceiling, not a target.

Comeback Mode is a training-planning tool, not medical advice.

## Competition

- Hevy Labs: https://www.hevyapp.com/labs/
- Rules: https://www.hevyapp.com/labs/rules/
- Developers: https://developers.hevy.com/

Not affiliated with Hevy.
