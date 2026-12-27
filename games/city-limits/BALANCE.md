# City Limits balance study

[Paired results](COMPARISON.md) · [Script and rule effects](ATTRIBUTION.md) ·
[Council](COUNCIL.md) · [Silent mayors](RESULTS.md) · [Rules](RULES.md)

**Growth and Industry recovered mainly through better scripts.** Transit
became the clear leader. Skipping new transport still delivered four
more wins in the 64 main eight-seat council games, down from 19.
It no longer improved the mean score, and on the extra seeds it cost
one win. Duels still favoured skipping construction by 0.23 points.

## Why Growth and Industry fell behind

The previous study compared `7dd173d` with `dccf74a`. Growth and
Industry kept their scripts while Transit and Services changed theirs.
Both losing policies did slightly better in games without those two
rivals. In games with at least one of them, their results collapsed.

| Council field | Growth wins | Industry wins |
| --- | ---: | ---: |
| Transit or Services present | 43 → 5 of 238 | 21 → 1 of 242 |
| Neither present | 16 → 18 of 82 | 9 → 10 of 78 |
| All starts | 59 → 23 of 320 | 30 → 11 of 320 |

Averaging the effects across both orders of changing scripts and rules
assigned −36.5 Growth wins to rival scripts and +0.5 to the referee.
For Industry the same calculation assigned −19 to scripts and zero
to the referee.

- **Growth** lost an average of 742 residents per century in net direct
  migration to rivals, up from 333. It ordered 349 blocks of public
  housing and 1,026 infill projects over 320 starts, but only 17
  waterworks and 15 sewer expansions. Dropping just those housing orders
  at eight seats improved its mean score by 0.83 and its share of
  opponents beaten from 18.75% to 57.37%. Dropping welcome programmes
  alone left it winless.
- **Industry** built seven factories per game, filling all 24 sites at
  eight seats without a single new school or clinic. It beat Transit in
  197 of 202 shared starts before the last changes and six after them.
  The education deficit alone cost 1.33 weighted points against Transit,
  more than the 1.02-point overall gap. Removing all new factories
  made Industry worse by 2.09 points in eight-player games. Production
  mattered, but much of the new capacity sat idle.
- **Transit** already had four starter buses covering the four adjacent
  ward pairs. Adding extra buses and two high-capacity diagonal metros
  hired scarce staff and drew electricity ahead of employers. Even an idle
  new metro requested ten staff and power for 640 directional seats.
  A fare waiver also cost two credits per year on top of lost receipts.

### Which orders hurt Transit?

On the 64 eight-seat starts at `dccf74a`, Transit won 23 times. Removing
only the additional buses raised this to 31. Removing only metros also yielded 31.
Removing cycleways, fare waivers or rail plans separately yielded 22, 19
and 22. Removing all six transport orders together yielded 42. These
effects interact. The full network earned 0.09 weighted points through
mobility but cost 0.34 through recurring cost coverage. In the 56 starts
where Transit built no station, skipping transport still added 0.22 points.

The omission control leaves starter service intact. It removes orders
after selection, leaves the slots unused that turn and lets every player
adapt afterwards. The comparison includes changes in construction, taxes,
migration and opponents' behaviour over the century.

## Changes tested

The manifest remains unchanged. This experiment uses `dccf74a` as the
baseline. All 14 scoring weights, starting resources, migration rules and
the 100-year horizon are fixed. The referee applies the same rules to
every city and has no access to policy names.

| Area | Script | Referee |
| --- | --- | --- |
| Transit | Add a parallel bus only when prior starter boardings reach 80% of one direction's capacity. Keep cycleways, diagonal metro and partner-dependent rail. | Expand or shrink public bus and metro schedules with actual demand while retaining full maintenance. Honour each selected fare waiver and charge only the lost receipts. |
| Growth | Open with jobs and schooling. Put grid, sewers and water in the same high-rent ward before expanding there. Keep the opening bond, low tax and targeted recruitment. | Existing utility, housing and migration rules still apply. |
| Industry | Build a factory and a yard near production, keep bidding for exports, add education and training, and require occupied office capacity before expanding it. | A single yard can fill its contract from multiple nearby factories. On-site freight goes first. Only shipped off-site units add traffic. No second sale or payroll. |

We dropped an early pilot in which Industry won 24 of 32 eight-seat
games. The selected policies still favour Transit. All mayors have the
same orders available. No script-specific bonus enters the referee.

## Separating script changes from rule changes

Wins in 608 council matches, with 320 starts per script. A and C use
the original scripts. A and B use the original referee. We run both
orders of applying the changes and take the average contribution of
each. This splits their interaction equally. The effects add to D − A.

| Mayor | A · Before | B · Scripts only | C · Rules only | D · Both | Script effect | Rule effect |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Transit | 167 | 187 | 234 | 229 | +7.5 | +54.5 |
| Growth | 23 | 65 | 20 | 58 | +40 | −5 |
| Industry | 11 | 101 | 10 | 94 | +87 | −4 |
| Balanced | 147 | 65 | 102 | 56 | −64 | −27 |
| Services | 106 | 77 | 97 | 61 | −32.5 | −12.5 |
| Austerity | 60 | 46 | 65 | 48 | −15.5 | +3.5 |
| Green | 72 | 44 | 63 | 42 | −24.5 | −5.5 |
| Caretaker | 22 | 23 | 17 | 20 | +2 | −4 |

The script effect includes stronger opponents. All three updated
policies changed together. The [single-policy controls](ATTRIBUTION.md)
also isolate each one under the new rules. The scripts added 24.13
percentage points to Growth's share of opponents beaten and 39.27 to
Industry's. The rules contributed −1.08 and +0.03 points respectively.
For Transit the split was +1.20 and +8.57. The rules explain about 88%
of Transit's win gain.

### What changed on the ground

The [operating measurements](ATTRIBUTION.md#operating-measurements-at-eight-seats)
sample all 64 eight-seat council games at five-year intervals.

- Transit ran 167 powered seats per sampled year on new bus and metro
  lines, down from 1,248. Boardings fell from 65 to 38. That lifted
  utilisation from 5.2% to 23.0% while operating cost fell from 2.39 to
  0.69 credits. Citywide mobility fell from 75.1% to 74.0%. The
  sample measures total bookings, so it cannot distinguish diverted
  passengers from residents who stopped travelling.
- Growth provided 1,184 serviced homes instead of 1,159 while building
  less. The average number of homes missing at least one service fell
  from 141 to six. This counts vacancies alongside occupied homes.
- Industry filled 410 factory posts out of 520, up from 387 out of
  1,256. Shipments rose from 82 to 159 units per sampled year. Its
  education coverage rose from 83.2% to 94.7%.

### Is it still better to skip transport?

These four comparisons use identical eight-player starts. A positive
score change means the policy gained by omitting the network orders.

| Field | Wins with → without | Mean score with → without | Gain from omission |
| --- | ---: | ---: | ---: |
| A · Before | 23 → 42 | 76.497 → 76.747 | +0.249 |
| B · Scripts only | 31 → 34 | 76.356 → 76.458 | +0.102 |
| C · Rules only | 35 → 42 | 76.683 → 76.747 | +0.064 |
| D · Both | 30 → 34 | 76.479 → 76.458 | −0.021 |

The original 19-win advantage fell to four. Changes in the three
scripts accounted for 9.5 of the reduction and the referee for 5.5.
In score terms the referee explained about 57% of the correction.
Differences use unrounded scores.

**This is a close trade-off.** In D, omitting the network turned
18 losses into wins but also turned 14 wins into losses. The full policy
beat 88.39% of opponents against 87.28% without transport. At the seed
level, averaging the two seat orders, omission helped in 17 of 32 seeds.
The standard error of the paired mean across those seeds was 0.088
points, larger than the estimated 0.021-point benefit of building.

In duels, omission still helped. It earned 53 wins instead of 52 in
56 starts, with a mean score advantage of 0.23, down from 1.28.
Duel finances alone gained 0.26 points by skipping the network.
The eight duels in which Transit built a station had a larger mean
omission gain (+0.67) than the other 48 (+0.15). Those groups had
different opponents, so that comparison cannot isolate rail costs.

On 32 extra eight-seat council starts, skipping the network used to
raise wins from 11 to 19 and mean score from 76.37 to 76.77. It now
changes wins from 17 to 16, with mean scores of 76.62 and
76.63 respectively. With silent mayors in the main eight-seat schedule,
skipping the network cut wins from 32 to 19. Council decisions and seed
choice both matter.

## Results across the full schedules

| Baseline result | Silent before | Silent after | Council before | Council after |
| --- | ---: | ---: | ---: | ---: |
| Transit wins | 151 | 228 | 167 | 229 |
| Growth wins | 18 | 56 | 23 | 58 |
| Industry wins | 9 | 78 | 11 | 94 |
| Wins by the two leaders in each run | 298 | 306 | 314 | 323 |
| Winner changed on seat reversal, out of 304 | 148 | 134 | 144 | 113 |
| City-years short of operating funds | 0 | 0 | 9 | 32 |
| Cities ending below 500 people | 21 | 17 | 16 | 17 |
| Cities ending above 2,500 people | 1,724 | 1,805 | 1,750 | 1,831 |
| Mean final jobs | 1,060 | 1,095 | 1,066 | 1,088 |

**Remaining imbalance.** Transit took 229 of its 320 starts. The top
two scripts won a larger share of the council games, 53.1% versus 51.6%.
Balanced and Services lost 91 and 45 wins. Balanced recorded 20
shortfall years, Services 12. These results measure deterministic
scripts. Human and model play remain untested.

## Experiment design

The [eight scripts](sim/strategies.ts) are deterministic fixtures. Caretaker
issues no orders. Austerity uses low tax and pay with a large buffer. Growth
borrows and promotes relocation. Industry pursues exports and production.
Green prioritises clean power, retrofits and parks. Services funds welfare
and facilities. Transit prioritises network links and schools. Balanced
mixes works and partnerships. They all use automatic department shares and only propose
orders that pass the opening quote. The silent scripts exercised 43 distinct
order IDs and the council run exercised 44 of the 60 available.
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
It compares both original reports with the archived files at `dccf74a`
and checks the current reports, paired results and attribution with
`diff`. Temporary copies and raw results go under `dist/`.

[Comparison](sim/compare.ts) requires the same scenario, seed, ordered
lineup and seat. [Attribution](sim/attribution.ts) pairs 608 council
matches across all four combinations. B and C rerun the 510 starts
containing Transit, Growth or Industry. The other 98 use A and D
respectively, since all participants keep their original scripts.
The study adds ten order omissions, three single-script controls and
the two missing no-transport comparisons for B and C, each covering
64 games. Eight-seat council baselines sample operations at the end
of every five-year term. All four combinations also play 32 extra
starts from blocks 4 and 5, separate from the main blocks 0 through 3.

For the additional no-transport check, take the eight-seat games from
`fixtures(2, 4)` and call
`simulate({ ...fixture, variant: "no-transport" }, true, policy)`
in each of the two runners. Use `"revised"` with the archived referee
and `"adaptive"` with the current one. The earlier loss decomposition
uses the results in `dccf74a:games/city-limits/ATTRIBUTION.md`.
