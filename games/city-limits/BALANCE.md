# City Limits balance study

**The original Growth script finished last in all 320 council starts under
both referees.** Its replacement won 16 under the old rules and 59 under
the new rules. The original two leaders won 344 of 608 games together,
down from 380. Balanced alone won more often.

[Four-way attribution and controls](ATTRIBUTION.md) ·
[Paired council results](COMPARISON.md) · [Silent mayors](RESULTS.md) ·
[Council policies and incidents](COUNCIL.md) · [Rules](RULES.md)

## What drove the difference

All four cells used the same council lineups, seeds, order of seats and
100-year horizon. The only differences were the referee revision and the
Growth policy. Each number in the first four columns counts wins over 608
games. The last two columns split the change in wins by averaging the two
possible orders of switching rules and script.

| Script | A · 1.2 classic | B · 1.2 managed | C · 1.3 classic | D · 1.3 managed | Growth script effect | Rules effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced | 169 | 177 | 250 | 218 | −12 | +61 |
| Green | 211 | 194 | 117 | 126 | −4 | −81 |
| Austerity | 39 | 47 | 113 | 119 | +7 | +73 |
| Growth | 0 | 16 | 0 | 59 | +37.5 | +21.5 |
| Services | 125 | 126 | 46 | 33 | −6 | −86 |
| Industry | 29 | 20 | 47 | 30 | −13 | +14 |
| Caretaker | 10 | 7 | 25 | 21 | −3.5 | +14.5 |
| Transit | 25 | 21 | 10 | 2 | −6 | −17 |

Growth beat 0%, 24.21%, 0% and 51.06% of opponents in A through D,
averaging each start equally. A script change alone helped, and the new
rules amplified it. Splitting that interaction equally assigns **37.64
percentage points to the script and 13.42 to the referee** (74% and 26%).
The same convention assigns 64% and 36% of the win gain. Win counts
depend on field size and on passing the strongest rival. These shares
describe this experiment and depend on how the interaction is assigned.

### Why the original leaders won

The 64 eight-seat council matches contain all eight policies in every game.
Score differences below are mean contributions out of 100, calculated
from the 14 weighted ratings. To test a policy, we also removed selected
orders from just one script for a full century under 1.2.0. The script
could adapt on later turns. It got no replacement order on the same turn.

- **Green** led Growth by 4.69 points. Education contributed 1.34,
  environment 1.00, culture 0.88 and life expectancy 0.26. Green averaged
  six retrofits. Removing them cut its wins from 42 to 9 and its mean
  score by 0.78. The old air and noise limits could remove a ward's
  entire environmental credit, also affecting survival and migration.
  Parks, solar and cycleways delivered capacity without ongoing cost.
- **Balanced** led by 4.45 points, including education 0.97, serviced
  growth 0.93, affordable housing 0.90 and livelihoods 0.60. Dropping new
  clinics, schools, childcare and elder care together cost 1.23 points
  and all 21 wins. Dropping retrofits left ten wins. Dropping offices
  increased wins to 27 despite losing 703 more residents to other cities
  on average. Keeping residents served mattered more than office volume.
- **Growth** ordered capacity for 1,184 homes on average, recruited every
  turn and built no schools, clinics, offices, police or fire stations.
  It gained 4,021 residents net from outside and lost 3,992 net to rivals.
  These are flows over a century, including repeat moves. Dropping housing
  orders alone gained 1.93 points and reversed the net intercity loss.
  Dropping recruitment alone gained 0.35 points. Neither won a match.
  Unused housing and new arrivals did little for the other 13 outcomes.

### What changed

- **Managed Growth** keeps the opening bond and 8% income tax. It targets
  recruitment at affordable wards with reliable services, builds
  housing where rents support it and the existing supply has utilities,
  and mixes jobs, schools, healthcare and emergency services into its
  construction choices. It holds back five credits when quoting discretionary works.
  It targets Energy, Planning, Logistics and Efficiency. The other seven
  policies are unchanged. In eight-seat games it ordered 289 housing
  places on average, finished with 3,281 residents instead of 2,984 and
  lost 283 net to rivals. Its score rose from 71.60 to 76.10.
- **Referee 1.3.0** phases in livelihood credit from 400 to 800 cents of
  take-home pay. A worker netting 792 cents earns 98% instead of zero.
  Air and noise have separate graduated scales. Housing credit counts
  up to four affordable places per home. Residents get water before
  vacancies. Empty homes reserve spare power after trade without triggering
  fuel use or imports. Parks, cycleways and solar require crews and
  maintenance. All 14 weights, the outside pool, migration freedom and
  the 100-year scoring window are unchanged. Every mayor follows the same rules.
- **Eight-seat results.** Green and Balanced went from 63 combined wins
  to 46. Balanced won 36, Austerity 11, Green 10 and Growth 7. Neither
  change alone earned Growth a win at eight seats. Its 16 wins with only
  the script change were all in two- or three-player games.
- **Fresh seeds.** We selected the changes using the original fixtures,
  then ran all four cells on 16 additional eight-seat seeds in both
  directions. Growth's mean rank moved from 7.97 to 4.03, close to the
  original improvement from 8.00 to 3.97. It won just 1 of 32 and
  Balanced won 24. First-place rates are sensitive to the seed set.
  Reversing seats on the original 304 council seeds changed the winner
  119 times under D, up from 67 under A.

### Which rules mattered at eight seats

Starting with D, we restored each old rule separately and replayed all
64 starts. The [rule table](ATTRIBUTION.md#restoring-one-old-mechanic-at-a-time)
shows the largest change in Growth's rank came from restoring the
environmental cutoff. Its mean finish slipped from 3.97 to 7.02 and
Green went from 10 wins to 24. Restoring only the pay threshold pushed
Growth to 5.52. Either cutoff alone erased all seven Growth wins.

Restoring unlimited housing credit raised Balanced from 36 to 46 wins.
Free operation for parks, solar and cycleways raised Green from 10 to 18
and Balanced from 36 to 44, and erased Austerity's 11 wins. Restoring old
utility allocation left Growth with two wins. These effects overlap because
mayors, hiring and household moves respond to the altered city each year.

## Repeating the two full studies

Each column covers the 608 baseline games within a complete 1,080-game
study. Silent mayors decline proposals. The [council policies](sim/mayors.ts)
use mail, private offers, diaries and outreach. Both variants simulate
crime and fire. A revision comparison here includes the new Growth script.

| Baseline result | Silent 1.2 | Silent 1.3 | Council 1.2 | Council 1.3 |
| --- | ---: | ---: | ---: | ---: |
| Growth wins | 1 | 42 | 0 | 59 |
| Green and Balanced wins | 386 | 371 | 380 | 344 |
| City-years short of operating funds | 1,207 | 535 | 2,467 | 1,289 |
| Cities below 500 residents at year 100 | 6 | 8 | 9 | 10 |
| Cities above the starting 2,500 | 2,025 | 2,028 | 2,006 | 2,032 |
| Mean closing jobs | 1,162 | 1,124 | 1,160 | 1,122 |
| Mean closing treasury in credits | 436.01 | 357.48 | 425.67 | 349.33 |

**Remaining risks.** Balanced is still the strongest script. Transit won
only two games and Services accounted for 1,281 of the 1,289 shortfall
years. Austerity won 119 games despite finishing below the starting
population on average. The study tests fixed strategies with invented
rates. It does not establish equal competitive viability or predict
human or model play. In the [policy controls](COMPARISON.md#paired-policy-controls),
removing Transit's transport orders still cost it 0.17 points at eight
seats, while removing its flats gained 0.20. The cautious Balanced variant
won 28 of 64 instead of 36.

## Experiment design

The [eight scripts](sim/strategies.ts) are deterministic fixtures. Caretaker
issues no orders. Austerity uses low tax and pay with a large buffer. Growth
borrows and promotes relocation. Industry pursues exports and production.
Green prioritises clean power, retrofits and parks. Services funds welfare
and facilities. Transit combines transport and housing. Balanced mixes works
and partnerships. They all use automatic department shares and only propose
orders that pass the opening quote. The silent scripts exercised 43 distinct
order IDs and the council run exercised 44 of the 60 available in 1.3.0.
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

## Reproduction

Run `bash games/city-limits/sim/study.sh` from the repository root with Bun,
workspace dependencies and Git history available. The [runner](sim/study.sh)
uses eight workers by default. Set `WORKERS` to a value from 1 to 32. It
checks both archived 1.2.0 reports against the classic script, rebuilds
the 1.3.0 reports, and checks the paired and attribution tables with
`diff`. Temporary referees and raw results go under `dist/`.

[Comparison](sim/compare.ts) checks complete schedules and pairs the
scenario, seed, ordered lineup and seat. [Attribution](sim/attribution.ts)
requires every Growth start in each cell. B and C rerun all 320 affected
games. Their other 288 results come from A and D respectively because
those lineups have no Growth player. Six order removals and five separate
rule reversions each rerun all 64 eight-seat starts. The extra seed check
uses blocks 4 and 5 after the original blocks 0 through 3.
