# City Limits balance study

**The baseline favours cheap housing and restrained operating commitments.**
A mayor can win consistently while losing residents. The [full tables](RESULTS.md)
break out every lobby size. These runs use the original score weights.

## What drove the wins

The transit script won 194 of 608 baseline games. Its plan mixes transit,
offices, flats, power, training and a 12% income tax. The name alone gives
a misleading explanation for its performance.

| Same 64 eight-player starts | First places | Mean score change |
| --- | ---: | ---: |
| Original transit script | 25 | — |
| Omit cycleways, buses, metro, stations, rail pacts and fare relief | 62 | +2.59 |
| Omit market flats instead | 0 | −2.98 |
| Omit transport and also let the balanced rival conserve cash | 58 | Different opponent |

Removing the transport orders improved the script's score in **all 64**
eight-player starts. It eliminated its average 10.08 years of insufficient
operating funds. The finance rating rose 9.3 percentage points, healthcare
5.1 and safety 5.2. Mobility barely moved. The starter buses and walking
access to any service already cover most people. Across all baseline
city histories the mean mobility rating was 99.29%.

Omitting flats reduced housing by 8.2 percentage points, livelihoods by
12.0 and retention by 7.9. These cities ended with **656 more people on
average**. Lower service pressure and lower rents can beat high population.
More housing alone does not guarantee more residents. These comparisons
include downstream changes in rents, employment, spending and migration.

The balanced script lost the most residents during fiscal trouble. In 45
of 320 starts it ended below 500 residents. In eight-player matches a
larger cash buffer and stricter limits on new upkeep lifted its wins from
24 to 50 and eliminated six such collapses. Against the stronger transit
variant it won the other six of the 64 combined tests.

## Other pressure points

- **Lobby size matters.** Services won 43 of 56 duels and zero of 64
  eight-player starts. Growth won 17 of 320 starts overall. Industry
  averaged 3,462 final residents and 1,590 jobs but won just 18 times.
  High population strains education, care and exposure scores. Compare
  within a lobby before interpreting differences in pooled mean scores.
- **Movement is frequent.** Eight identical caretakers averaged 30,008
  outbound person-moves per city over a century. These are repeatable
  movements, including dependants. The average top-to-bottom score gap
  was 0.74 points. Reversing seats changed the winning script in 118 of
  304 baseline pairs. Reversal also changes neighbours for some pact
  proposals, so this is sensitivity to starting conditions and partnerships.
- **Growth contributes little for most scripts.** Across all baseline
  cities its mean rating was 4.32%, worth 0.26 of six possible points.
  The industrial script was an exception. Conversely, a caretaker with no
  orders averaged 77.04 points and ended with 767 credits in the bank.
- **Regional trade remains lightly exercised.** Transit averaged only 1.5
  outbound commuter worker-years per city over 100 years. The scripts
  rarely align stations, rail bids and labour demand. Dedicated bilateral
  play is needed before making claims about the value of regional rail.

## What to test next

1. Replace the mobility check with the share able to reach a qualifying job
   or essential service under a travel-time and reliability constraint.
   Preserve walkable neighbourhoods. Count failed trips explicitly.
2. Compare the current rent adjustment against a version where unserviced
   or inaccessible empty flats exert less downward pressure. Test a modest
   cost for servicing extra housing stock. Keep the same demand and migration
   draws for comparisons wherever household identities still match.
3. Test identical budget policies at several operating buffers. Separate
   preventable maintenance failure from the value of the underlying building.
   Keep migration uncapped and monitor both gross moves and net transfers.

These are proposed experiments. The checked-in rules retain the measured
parameters.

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
  first-place ties occurred. The baseline was repeated and all scores,
  ranks and recorded demographic snapshots matched.
- Controls replay 120 starts per policy change, covering 56 duels and 64
  eight-seat games. Drop selected orders after candidate selection without
  substituting another purchase that turn. Later plans adapt to the new
  state. The cautious variant raises the balanced script's spending buffer
  from three credits to ten for discretionary purchases and deducts three
  credits from the prior surplus available for new upkeep after turn one.
  In a further 64 games run both promising variants together.
- Mirror controls use 16 fresh seeds each with two, four or eight caretakers.
  Together these give 1,080 distinct match scenarios and 5,168 city histories.
  A reversed seating and a changed policy reuse the original seed. The sample
  is paired, so individual starts are correlated.
- A funding shortfall means opening funds after debt, capital, emergency
  deposits and annual holds cannot cover requested upkeep. Unfilled wages
  can still leave unspent funds at closing. Each snapshot stores year,
  population, jobs, outside headcount, score so far and treasury credits.

## Reproduce

Run from the repository root with Bun. Each shard writes one JSON array per
match. Set parallelism to suit available resources. The report rejects
missing or duplicate fixtures and inconsistent scores, ranks or population
totals. The last command compares the regenerated output with the recorded
tables.

```sh
mkdir -p dist/city-limits/study
for variant in baseline controls faceoff
do
  seq 0 7 | xargs -P 8 -n 1 sh -c '
    bun games/city-limits/sim/run.ts 4 "$1" 8 "$0" > "dist/city-limits/study/$0-$1.jsonl"
  ' "$variant" || exit 1
done
bun games/city-limits/sim/report.ts 4 dist/city-limits/study/*.jsonl > dist/city-limits/study/report.md
diff -u games/city-limits/RESULTS.md dist/city-limits/study/report.md
```
