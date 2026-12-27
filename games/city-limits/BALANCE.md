# City Limits balance study

**Balanced beat Transit in 207 of their 208 shared starts under 1.3.0.
With 1.4.0 and the revised scripts, Transit won their head-to-head
comparison 124 times.** Services went from beating Balanced in 8 of 188
shared games to 82. Balanced's script stayed fixed.

[Four-way attribution and controls](ATTRIBUTION.md) ·
[Paired council results](COMPARISON.md) · [Silent mayors](RESULTS.md) ·
[Council policies and incidents](COUNCIL.md) · [Rules](RULES.md)

## Why the previous revision hurt both specialists

Version 1.3.0 changed the Growth policy and the referee. Transit and Services kept
their previous scripts. Their **absolute scores rose** from 74.23 to
75.29 and 74.95 to 75.34 respectively, but they beat fewer opponents.
We used the 1.2.0 and 1.3.0 council runs from the study at `7dd173d`.
Each row measures the mean share of opponents beaten across 320 starts.

| Mayor | 1.2 | Growth script only | Rules only | 1.3 | Growth effect (pp) | Rules effect (pp) |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Balanced | 83.60% | 82.83% | 92.50% | 88.16% | −2.55 | +7.11 |
| Transit | 35.81% | 28.55% | 20.76% | 7.72% | −10.15 | −17.94 |
| Services | 77.00% | 73.34% | 43.82% | 30.73% | −8.38 | −37.89 |

Splitting the interaction equally, the rules accounted for **64% of
Transit's decline and 82% of Services'**. Growth's stronger policy
accounted for the rest. The same rule changes helped Balanced. Restoring
only the old pay cutoff in eight-seat games under 1.3.0 raised Transit's share from
11.6% to 43.5%. Restoring free operation for parks, cycleways and solar
raised Services from 22.8% to 44.6%. Those changes affected migration,
demand and competitors too. We retained the gradual pay scale and operating
costs.

### What the scripts did

In 64 eight-seat games, Transit trailed Balanced by 1.40 points and
Services by 1.24. Education and environment together accounted for 1.10
points against Transit and 1.18 against Services. Balanced's other
advantages were partly offset by worse housing and safety.
For the following comparisons we removed a group of orders from one mayor,
without substituting other orders that turn, then let everyone react to
the changed world for the rest of the century.

- **Balanced** ordered schools in all 320 starts. In eight-seat fields it
  combined care, jobs, utility connections and retrofits. Removing clinic,
  school, childcare and elder-care construction together cut its wins
  from 36 to 1. Removing retrofits alone left 26. The advantage came
  primarily from sustained coverage.
- **Transit** bought 1,275 stations across 320 starts. Only 38 starts saw
  a rail agreement. It never built a school and spent heavily on flats.
  Removing rail orders alone left it winless at eight seats. It also
  trailed Balanced on mobility despite operating more routes. Its fare
  relief was conditional on intercity commuters, so a busy local bus
  could receive no relief.
- **Services** spent its opening budget on research, a care offer,
  welfare, a clinic and childcare before it could afford a school. It
  built no schools in 226 of 320 starts. Removing just the new childcare
  orders lifted school coverage from 86.4% to 98.0% and wins from 0 to
  40 at eight seats. Removing welfare alone earned three wins. These
  experiments change later construction, staffing and migration. They
  do not establish that childcare is generally harmful.

## What changed in 1.4.0

**Scripts.** Transit now waits for a station in its partner city before
building a single station. It checks real local ridership and recurring
surplus for fare relief, keeps its cycleways and metro links, limits new
flats and adds schools, clinics, elder care and retrofits. Services
prioritises school capacity and funds welfare when the previous recurring
margin can cover it. It retains childcare, targets care and education at
the least covered wards and researches Medicine and Coordination. Both leave
four credits in reserve for discretionary works. The other six scripts
are unchanged. We rejected an earlier variant that also gave Services a
full retrofit programme and won 47 of 64 eight-seat games.

**Referee.** Residents could take a free 40-minute transfer past a direct
10-minute metro and lose mobility credit. Route selection now prefers
trips that meet the existing reliability test, with slower routes still
available. Traffic counts vehicle loads. Municipal bus and metro receipts
offset the cost of operating the line that carried the passenger. Welfare
uses this year's household needs, including rent, fares and dependants.
The same rules apply to everyone. All 14 weights, migration rules and
the 100-year horizon are unchanged.

## Script and referee effects

We replayed 608 council games with the same seeds and seat orders. Each
policy made 320 starts. B and D use the two revised scripts together. C and D
use the new referee. Counts below are first places.

| Mayor | A · 1.3 | B · Scripts only | C · Rules only | D · Both | Script effect | Rule effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Transit | 2 | 143 | 1 | 167 | +153.5 | +11.5 |
| Balanced | 218 | 130 | 245 | 147 | −93 | +22 |
| Services | 33 | 120 | 57 | 106 | +68 | +5 |
| Green | 126 | 79 | 110 | 72 | −42.5 | −11.5 |
| Austerity | 119 | 93 | 89 | 60 | −27.5 | −31.5 |
| Growth | 59 | 18 | 55 | 23 | −36.5 | +0.5 |
| Caretaker | 21 | 16 | 23 | 22 | −3 | +4 |
| Industry | 30 | 9 | 28 | 11 | −19 | 0 |

The [attribution report](ATTRIBUTION.md) averages both orders of applying
the script and rule changes. That convention assigns **93% of each
specialist's win gain** to the scripts. Measured by opponents beaten,
the script shares were **97% for Transit and 82% for Services**. The
interaction matters. With the old scripts the new rules added 24 Services
wins. With the revised scripts they cost it 14. Balanced still benefited
from the referee changes, but faced much stronger opponents.

Both specialists built schools in every start. Transit's station orders
fell from 1,275 to 38 while the number of starts with rail agreements
stayed at 38. Its school coverage rose from 86.6% to 98.2% and mobility
from 72.5% to 73.8%. Services' school coverage rose from 87.5% to 99.0%
and its years short of funds fell from 1,281 to 9.

## Where the lead shifted

Keeping the new rules and revising just one policy at a time in the
64 eight-player games gave Transit 26 wins on its own and Services 23
on its own. With both revised, Transit won 23 games, Balanced 22,
Services 10, Green 5, Austerity 3 and Industry 1. Adding the Transit
change cost the revised Services policy 13 wins. Adding the Services
change cost the revised Transit policy three wins.

**Transport remains expensive.** On the revised Transit script, omitting
new cycleways, buses, metro, stations, rail pacts and fare relief raised
eight-seat wins from 23 to 42 and mean score from 76.50 to 76.75.
Keeping those orders raised mobility from 73.99 to 75.11, worth 0.09
points, but reduced finances from 97.11 to 93.29, costing 0.34 points.
Neither version missed upkeep. Finances reward recurring coverage with a
10% margin, so solvent cities can still lose points. In duels the same
omission raised wins from 46 to 51 of 56 and mean score by 1.28. Later
plans, population and the other cities also changed. The experiment
measures the whole policy, including the opportunity cost of its purchases.
It leaves starter infrastructure in place.

The extra 32 eight-seat starts on 16 seeds gave Balanced 24 wins under
1.3.0. With both changes, Transit and Services each won 11, Balanced 6,
Austerity 3 and Caretaker 1. These seeds are separate from the main
schedule and were also used as a check in the previous study.

| Baseline result | Silent 1.3 | Silent 1.4 | Council 1.3 | Council 1.4 |
| --- | ---: | ---: | ---: | ---: |
| Transit wins | 2 | 151 | 2 | 167 |
| Balanced wins | 244 | 147 | 218 | 147 |
| Services wins | 39 | 106 | 33 | 106 |
| Wins by the two leaders in each run | 371 | 298 | 344 | 314 |
| Winner changed after reversing seats, out of 304 | 95 | 148 | 119 | 144 |
| City-years short of operating funds | 535 | 0 | 1,289 | 9 |
| Cities ending below 500 people | 8 | 21 | 10 | 16 |
| Cities ending above 2,500 people | 2,028 | 1,724 | 2,032 | 1,750 |
| Mean final jobs | 1,124 | 1,060 | 1,122 | 1,066 |

**Remaining risks.** The top two policies took 314 of 608 council games,
down from 344. Transit alone won 167 of its 320 starts. Growth and Industry lost
36 and 19 council wins, respectively. Growth went from seven eight-seat
wins to zero. Fewer cities grew past the starting population. Reversing
seats changed the winner in 144 of 304 council pairs, so small differences
between policies need more seeds. These results describe scripted play.

## Experiment design

The [eight scripts](sim/strategies.ts) are deterministic fixtures. Caretaker
issues no orders. Austerity uses low tax and pay with a large buffer. Growth
borrows and promotes relocation. Industry pursues exports and production.
Green prioritises clean power, retrofits and parks. Services funds welfare
and facilities. Transit prioritises network links and schools. Balanced
mixes works and partnerships. They all use automatic department shares and only propose
orders that pass the opening quote. The silent scripts exercised 43 distinct
order IDs and the council run exercised 44 of the 60 available in 1.4.0.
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

Run `bash games/city-limits/sim/study.sh` from the repository root with
Bun, workspace dependencies and Git history available. The [runner](sim/study.sh)
uses eight workers by default. Set `WORKERS` to a value from 1 to 32.
It checks the archived 1.3.0 reports from `7dd173d`, rebuilds both
1.4.0 reports and checks the paired and attribution tables with `diff`.
Temporary referee copies and raw results go under `dist/`.

[Comparison](sim/compare.ts) pairs the scenario, seed, ordered lineup
and seat. [Attribution](sim/attribution.ts) requires the exact council
schedule. B and C each rerun 424 starts containing Transit or Services.
The other 184 results come from A and D respectively because neither
script participates. Five order omissions, two single-script experiments
and two intermediate referee variants each rerun 64 eight-seat games.
The extra seed check repeats all four combinations on blocks 4 and 5
after the main schedule's blocks 0 through 3.

For the historical 1.2.0 to 1.3.0 decomposition, use the study script
at `7dd173d`. Its B and C contain the 320 Growth games. Reuse A and D
for the other 288, then average each strategy's fraction of opponents
beaten across its starts. Split effects using the same formulas as in
the current attribution report.
