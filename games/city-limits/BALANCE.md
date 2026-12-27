# City Limits balance study

**The old housing advantage disappeared. Wins became slightly more
concentrated.** In 608 baseline matches, the top two scripts won 317
games under 1.0.0 and 341 under 1.1.0 (52.1% → 56.1%). Public services
and austerity now lead, with 25 wins each in the 64 eight-player games.
Doing nothing still beats several active strategies.

[Paired comparison](COMPARISON.md) · [Current results](RESULTS.md) · [Referee rules](RULES.md)

Both studies used identical scenarios, seeds, seat orders, scripts,
automatic budgets and 14 score weights. Each study includes 1,080
century matches and 5,168 city histories. The two revised rating
definitions change the scale of total scores. Compare placements, resident
counts and service outcomes when assessing balance. Each script reacts
to the opening city, so prices and outcomes can change later orders.

## What changed in the same 64 eight-player starts

| Policy tested | Wins in 1.0.0 | Wins in 1.1.0 |
| --- | ---: | ---: |
| Transit as written | 25 | 1 |
| Transit without new transport orders | 62 | 6 |
| Transit without market flats | 0 | 5 |
| Balanced as written | 24 | 1 |
| Balanced with a larger reserve and tighter upkeep limits | 50 | 39 |

- **Housing.** Inaccessible or unserviced vacancies cannot depress market
  rents. Dropping flats from Transit previously cost 2.98 points. It now
  adds 0.52 on average. Mean housing affordability across all baseline
  cities fell from 77.19% to 61.81%. This is a substantial side effect.
- **Mobility.** The primary journey must succeed on time and with reliable
  capacity. Leisure cannot fill in for unemployment or a missed school
  place. Mean mobility moved from 99.29% to 63.29% under that stricter
  definition. Removing transport still improved Transit in 56 of 64 starts,
  by 1.06 points on average. The finance rating rose 7.79 percentage
  points and mobility itself rose 0.53. The tested build sequence still
  spends more than its journeys justify.
- **Budgets.** The cautious Balanced variant lifted mean final population
  from 1,327 to 3,265 in the revised eight-player matches. It eliminated
  26.05 mean shortfall years and all 22 finishes below 500 residents.
  Running both promising original variants together gave cautious Balanced
  34 wins and Transit without new transport two. Six other scripts remained
  in the field. Keeping a reserve and limiting upkeep changed together.

## Growth and regional outcomes across all lobby sizes

- Growth now rewards occupied, serviced homes and discounts shortfalls in
  core services and recurring funding. The mean growth rating moved from
  4.32% to 28.81%. Industry finished above the opening population in all
  320 starts, averaged 3,729 residents, and won 47 times, up from 18.
  It still won no games with six or more players. The Growth script
  finished above 2,500 residents in 101 starts, up from 16. It won just
  five matches, all duels. Its mean final population was 2,045.
- Cheaper agreements, a shared labour market after home-ward hiring and
  shorter rail trips raised outbound commuter-years from 29,786 to
  109,097 across both directions. The 76 cities with any outbound
  commuters represent only 3% of baseline city histories. Balanced
  supplied 96,378 of those worker-years. This is a concentrated result.
  Power buy orders and care proposals fell. Order counts include unmatched
  offers. These runs cannot establish a general return on regional trade.
- Gross direct moves fell from 180.72 to 128.42 people per city per year.
  Among eight identical caretakers, mean moves per city per century fell
  from 30,008 to 15,648. Direct moves remain uncapped. The mean score
  gap from first to last in those matches widened from 0.74 to 1.07.
  Reversing the seats changed the winning script in 106 of 304 baseline
  pairs, down from 118. Reversals also change some pact partners.

## Why the migration rule changed twice

An intermediate full run charged a recent relocation cost but still counted
a missed wage and rent stress as independent reasons to leave. Gross moves
rose to 200.19 per city per year. In a diagnostic sample, many movers
belonged to households where someone still had work. The final rule uses
the unemployed fraction of available workers and counts only the larger
of the income and rent pressures. Homelessness remains a separate concern.
The final pass also reserved three quarters of growth credit for expansion.

For a check on repeat moves, track each resident ID at direct transfer in
eight-seat baseline fixtures 0, 10, 20, 30, 40 and 50 in schedule order
after filtering to eight seats. The share of person-moves where that person
had moved directly in the preceding year was 20.2% originally, 6.9% in
the intermediate run and 1.2% with the final rule. This small diagnostic
is separate from the full study. Re-entry from the outside pool creates
fresh residents.

The next useful test would hold new construction fixed while varying
operating reserves and test transit corridors against observed unmet trips.
The two leading scripts and the budget sensitivity make a stronger case
for those tests than for further changes to overall score weights.

## Experiment design

The [eight scripts](sim/strategies.ts) are deterministic fixtures. Caretaker
issues no orders. Austerity uses low tax and pay with a large buffer. Growth
borrows and promotes relocation. Industry pursues exports and production.
Green prioritises clean power, retrofits and parks. Services funds welfare
and facilities. Transit combines transport and housing. Balanced mixes works
and partnerships. They all use automatic department shares and only propose
orders that pass the opening quote. Baseline plans exercised 44 distinct
order IDs out of 59. These scripts sample the strategy space. No model
agents, live API calls or external shocks were used.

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

## Reproduce both studies

Run from the repository root with Bun and the history for `46428f6`.
Extract only the baseline game into a new directory under `dist/`. Both
versions use the installed workspace dependencies. Adjust parallelism to
suit available resources. A shard writes one JSON array per match.

```sh
set -eu
mkdir -p dist
study=$(mktemp -d dist/city-limits-study.XXXXXXXX)
mkdir "$study/original" "$study/before" "$study/after"
git archive 46428f6 games/city-limits | tar -x -C "$study/original"
run_study() {
  for variant in baseline controls faceoff
  do
    seq 0 7 | xargs -P 8 -n 1 sh -c '
      bun "$1/sim/run.ts" 4 "$4" 8 "$3" > "$2/$3-$4.jsonl"
    ' runner "$1" "$2" "$variant"
  done
}
run_study "$study/original/games/city-limits" "$study/before"
run_study games/city-limits "$study/after"
bun games/city-limits/sim/report.ts 4 "$study"/before/*.jsonl > "$study/before.md"
diff -u "$study/original/games/city-limits/RESULTS.md" "$study/before.md"
bun games/city-limits/sim/report.ts 4 "$study"/after/*.jsonl > "$study/after.md"
diff -u games/city-limits/RESULTS.md "$study/after.md"
bun games/city-limits/sim/compare.ts "$study/before" "$study/after" > "$study/paired.md"
diff -u games/city-limits/COMPARISON.md "$study/paired.md"
```

[The comparison](sim/compare.ts) validates population totals, scores,
placements and fixture completeness for each run before pairing the same
scenario, seed, ordered lineup and seat. The full lineup matters because
reversing an odd-sized field leaves the middle mayor in the same seat.
