# City Limits balance study

**Cities rarely ran out of operating money under 1.2.0. Green and Balanced
won 63 of 64 eight-player matches when mayors used the new options.**
Growth finished with more residents and lost every baseline start.

[Same-script comparison](COMPARISON.md) · [Original policies](RESULTS.md) ·
[Council policies and incidents](COUNCIL.md) · [Rules](RULES.md)

## Three runs of the same century

Each run covers the same 1,080 fixtures with 5,168 city histories. The
following totals cover the 608 baseline matches only (2,560 starts). Each
city has 100 annual budgets. The 14 weights are identical across runs.
Safety now reflects actual incidents as well as coverage.

| Measure | 1.1.0 | 1.2.0 original policies | 1.2.0 council policies |
| --- | ---: | ---: | ---: |
| City-years short of operating funds | 18,362 | 1,207 | 2,467 |
| Cities below 500 residents in year 100 | 168 | 6 | 9 |
| Cities above the starting 2,500 in year 100 | 1,401 | 2,025 | 2,006 |
| Mean closing jobs | 887 | 1,162 | 1,160 |
| Mean closing treasury in credits | 254.85 | 436.01 | 425.67 |
| Wins by the top two scripts | 341 | 386 | 380 |
| Seeds where reversing seats changed the winner, out of 304 | 106 | 58 | 67 |

| Script | 1.1.0 wins | Original policies | Council policies | Council wins at 8 seats |
| --- | ---: | ---: | ---: | ---: |
| Green | 83 | 233 | 211 | 42 |
| Balanced | 24 | 153 | 169 | 21 |
| Services | 180 | 125 | 125 | 0 |
| Austerity | 161 | 39 | 39 | 1 |
| Industry | 47 | 29 | 29 | 0 |
| Transit | 69 | 20 | 25 | 0 |
| Caretaker | 39 | 8 | 10 | 0 |
| Growth | 5 | 1 | 0 | 0 |

### What changed in the city accounts

- **Operating costs.** Automatic funding and hiring protect shared starter
  crews before expansions. Some infrastructure uses fewer workers and lower
  upkeep. Partial wear accumulates and closed facilities release their
  operating reserves. With the original policies, Balanced fell from 25.40
  shortfall years per city to zero. In the council run it averaged 0.10.
  None of its 320 starts ended below 500 people in either new run. In 1.1.0
  that happened 115 times.
- **Demand.** A share of paid necessities returns to local shops. Housed,
  connected residents above the founding population attract additional
  recurring funds. With council policies, Growth averaged 2,772 residents
  and 1,037 jobs in year 100, up from 2,045 and 679. It exceeded the starting
  population in 250 of 320 starts. It closed the century with 131,376 open
  property cases across those starts, about 60% of the regional backlog.
  Its education and culture ratings averaged 78.4% and 54.8%. Green averaged
  93.3% and 72.2% on those outcomes.
- **Fiscal pressure.** Services accounted for 2,434 of 2,467 shortfall
  years with council policies. Five other active strategies never had a
  shortfall. Even the original-policy control finished with much larger
  cash reserves. The results suggest a risk of making money too abundant.
- **Competition.** In eight-player fields the more cautious version of
  Balanced went from 39 wins versus 1 for standard Balanced under 1.1.0 to
  19 versus 21 with council policies. In the latter run removing Transit’s
  new transport orders reduced its mean score by 0.22 points. Removing
  flats still raised it by 0.67 points. Neither variant won at eight seats.
  Among eight identical caretakers the mean winner-to-last score gap grew
  from 1.07 to 3.69. Seed and seat effects still matter.

### What mayors actually did

The original scripts remain silent, decline proposals and use no outreach.
In both 1.2.0 runs, the referee settles [crime and fire](CIVIC.md) each
year. In the additional [council policy run](sim/mayors.ts), active mayors
publish local figures and log case counts, treasury and sponsor in their
diaries. Services, Balanced and Transit write to their adjacent seat.
Recipients can add matching offers to their plans. Services, Green and
Balanced compare current open cases with their last diary entry and try
outreach in the worst ward when the backlog rises. Each active policy can
accept [private proposals](INTERESTS.md) based on sponsor, city and strategy.

Across baseline matches the referee delivered 17,760 letters, recorded
44,800 diary entries and settled 9,125 of 38,366 private proposals. Outreach
ran for 38,890 city-years. Police closed 7,054,969 of 7,274,292 property
reports. Fire crews contained 886,672 of 979,477 fires. The case counts
reconcile in each history. The 48 all-caretaker fixtures have identical
economic and population outcomes in both 1.2.0 runs.

The first comparison changes all referee rules together. The second adds
several optional decisions together. Neither isolates one mechanism. These
are scripted choices with invented game rates. They do not estimate how
human or model mayors would negotiate, or how real cities behave.

## Experiment design

The [eight scripts](sim/strategies.ts) are deterministic fixtures. Caretaker
issues no orders. Austerity uses low tax and pay with a large buffer. Growth
borrows and promotes relocation. Industry pursues exports and production.
Green prioritises clean power, retrofits and parks. Services funds welfare
and facilities. Transit combines transport and housing. Balanced mixes works
and partnerships. They all use automatic department shares and only propose
orders that pass the opening quote. The original scripts exercised 44 distinct
order IDs and the council run exercised 45 of the 60 available in 1.2.0.
No model agents or live API calls were used.

- Baseline uses four complete two-player round robins and four circular
  schedules for each of three through eight players. Reverse every field
  on the same seed. This yields 608 matches and 320 starts per strategy.
  Different sizes contribute different numbers of starts. No baseline
  first-place ties occurred.
- Controls replay 120 starts per policy change, covering 56 duels and 64
  eight-seat games. Drop selected orders after candidate selection without
  substituting another purchase that turn. Later plans adapt to the new
  state. The cautious variant raises the balanced script's spending buffer
  from three credits to ten for discretionary purchases and deducts three
  credits from the prior surplus available for new upkeep after turn one.
  In a further 64 games, run the cautious and no-transport variants together.
- Mirror controls use 16 fresh seeds each with two, four or eight caretakers.
  Together these give 1,080 distinct match scenarios and 5,168 city histories.
  A reversed seating and a changed policy reuse the original seed. The sample
  is paired, so individual starts are correlated.
- A funding shortfall means opening funds after debt, capital, emergency
  deposits and annual holds cannot cover requested upkeep. Unfilled wages
  can still leave unspent funds at closing. Each snapshot stores year,
  population, jobs, outside headcount, score so far and treasury credits.

## Reproduce all three runs

Use Bun at the repository root with workspace dependencies installed.
Extract only the historical runner and source so archived tests stay out
of discovery. Adjust the eight parallel workers to suit the machine.

```sh
set -eu
mkdir -p dist
study=$(mktemp -d dist/city-limits-study.XXXXXXXX)
mkdir "$study/original" "$study/before" "$study/after" "$study/council"
git archive d60474a games/city-limits/src games/city-limits/sim games/city-limits/RESULTS.md | tar -x -C "$study/original"
run_study() {
  for variant in baseline controls faceoff
  do
    seq 0 7 | xargs -P 8 -n 1 sh -c '
      bun "$1/sim/run.ts" 4 "$5" 8 "$3" "$4" > "$2/$3-$5.jsonl"
    ' runner "$1" "$2" "$variant" "$3"
  done
}
run_study "$study/original/games/city-limits" "$study/before" original
run_study games/city-limits "$study/after" original
run_study games/city-limits "$study/council" council
for mode in before after council
do
  bun games/city-limits/sim/report.ts 4 "$study/$mode"/*.jsonl > "$study/$mode.md"
done
diff -u "$study/original/games/city-limits/RESULTS.md" "$study/before.md"
diff -u games/city-limits/RESULTS.md "$study/after.md"
diff -u games/city-limits/COUNCIL.md "$study/council.md"
bun games/city-limits/sim/compare.ts "$study/before" "$study/after" > "$study/paired.md"
diff -u games/city-limits/COMPARISON.md "$study/paired.md"
bun games/city-limits/sim/compare.ts "$study/before" "$study/council" > "$study/with-council.md"
```

[The comparison](sim/compare.ts) validates population totals, scores,
placements and fixture completeness for each run before pairing the same
scenario, seed, ordered lineup and seat. The full lineup matters because
reversing an odd-sized field leaves the middle mayor in the same seat.
