# Agent Mayor balance study

This historical comparison ends at `cc7a4af`. The current company board and
rival visibility rules differ. Script rankings do not predict adaptive play.

[Paired results](COMPARISON.md) · [Script and rule effects](ATTRIBUTION.md) ·
[Council](COUNCIL.md) · [Silent mayors](RESULTS.md) · [Rules](RULES.md)

**Transit’s lead over Services fell from 0.78 to 0.03 points.** Its
lead over Balanced fell from 0.93 to 0.28. These are mean differences
in the games each rival played against Transit. Comparing
pooled scores mixes different opponents and starting worlds.

Transit still won 184 of 320 council starts and 50 of 56 duels.
Services reached 162 wins, Balanced 92. The gap between first and
second fell from 135 wins to 22. The top two together took **346 of
608 games (56.9%)**, up from 323 (53.1%). The lead narrowed while
more of the wins went to two scripts.

## How Transit took the lead

The previous study at `d47facc` compared the same 608 games with
`dccf74a`. It separated changes to the Transit, Growth and Industry
scripts from changes to route operation and freight pooling.

| Mayor | Wins before → after | Script effect | Rule effect |
| --- | ---: | ---: | ---: |
| Transit | 167 → 229 | +7.5 | +54.5 |
| Balanced | 147 → 56 | −64 | −27 |
| Services | 106 → 61 | −32.5 | −12.5 |

- **Transit** gained 88% of its 62 extra wins from the referee changes.
  New buses and metros started small and grew with demand. Operating
  credits for those lines fell from 2.39 to 0.69 per sampled year.
  That left more money and workers available for other services.
  The old comparison bundles the fare and freight changes with crew
  scheduling, so it cannot assign all 54.5 wins to a single rule.
- **Balanced and Services** kept their own scripts. Better rival scripts
  accounted for 70% and 72% of their respective losses. Even with Transit
  absent, Balanced went from 79 wins to 50 in 112 games, and Services
  from 63 to 48 in 104. Of 97 previously won games that Balanced lost,
  49 went to Transit, 29 to Industry and 12 to Growth. Balanced also
  picked up six wins elsewhere. Services lost 59 and picked up 14.

### What was the Transit script actually winning on?

At `d47facc`, Transit finished ahead of Balanced in 193 of 208 games
they shared. Education alone explained 0.67 of the 0.93-point gap.
Finance contributed another 0.29 and mobility 0.10. Balanced had
offsetting advantages in growth and livelihoods. It added schools later
and rotated sites without checking coverage. Removing its flat orders
raised its eight-seat mean score by 0.34. Removing its station and
rail orders separately raised it by 0.20.

Transit beat Services in 191 of 216 shared games **despite losing
0.17 points on mobility**. Transit gained 0.49 on environment, 0.43 on
finances, 0.38 on healthcare and 0.35 on culture. Services averaged
2.5 new fire stations and 1.4 police stations at eight seats. It paid
for roughly 2.24 health, education or safety sites with no hires at an
average term close. Unfilled posts leave wages unpaid, yet the city
still pays for supplies and maintenance and budgets for the full crew.

| Omit from the original Transit plan | Wins out of 64 | Mean score change |
| --- | ---: | ---: |
| Nothing | 30 | — |
| Income tax rise to 12% | 30 | −0.08 |
| Schools | 4 | −0.63 |
| Parks | 20 | −0.28 |
| Retrofits | 24 | −0.27 |
| Elder care | 24 | −0.15 |
| Fare relief | 28 | +0.04 |
| All new transport orders | 34 | −0.02 |

The controls remove orders after planning with no substitute purchase
that turn. Every mayor can react in later terms. These estimates overlap
and cannot be summed. Starter buses remain in service.

## What changed

All 14 score weights are unchanged. Transit, Growth, Industry, Green,
Austerity and Caretaker keep their existing policies.

- **Training.** Previously every eligible upgrade had priority over
  every first qualification. A visitor could take the last place from
  a local applicant. Colleges now draw from one seeded queue and serve
  locals before commuters. Residents trained at the job fair skip the
  queue. A first qualification meets the municipal skill
  requirement for future hiring.
- **Safety.** Previously, an unsolved report reduced safety only in its
  first year. It affects up to two protected residents when missed and one
  in each later year it remains open. Solving it removes that ongoing
  effect immediately. Retail losses still apply just once. Each ward
  can only lose safety for residents with both fire and patrol coverage.
- **Balanced.** Open with a school. Target education and care gaps. Build
  at most one block of flats where rents and service connections justify
  it. Only propose a station in the fourth plan if the partner has
  researched Transit. After the opening, raise income tax from 10% to 12%
  below one credit of annual operating headroom. Return to 10% once
  headroom reaches four credits.
- **Services.** Keep the welfare and outreach decisions, add at most one
  new station of each emergency service and study Efficiency after
  Coordination. Consider retrofitting polluters in wards above the air
  limit of 70 after the usual facility proposals. Both updated scripts
  prefer wards where existing sites with upkeep have at least one hire.

We rejected a pilot that gave Services a recurring retrofit programme.
It won 22 of the first 32 eight-seat council games. The selected pilot
used local exposure to decide whether to retrofit. Pilot games reused
the main schedule. Blocks 4 and 5 were reserved for evaluation.

## Scripts versus referee on the same schedules

A is `d47facc`. B changes just the two scripts, C just the referee and
D changes both. The script effect averages B − A and D − C. The
rule contribution averages C − A and D − B. Each receives half the
interaction. Contributions can be fractional even though wins are whole.

| Mayor | A | B | C | D | Scripts | Rules |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Transit | 229 | 196 | 227 | 184 | −38 | −7 |
| Services | 61 | 150 | 77 | 162 | +87 | +14 |
| Balanced | 56 | 85 | 67 | 92 | +27 | +9 |
| Industry | 94 | 57 | 96 | 57 | −38 | +1 |
| Growth | 58 | 52 | 55 | 47 | −7 | −4 |
| Austerity | 48 | 29 | 34 | 26 | −13.5 | −8.5 |
| Green | 42 | 23 | 33 | 24 | −14 | −4 |
| Caretaker | 20 | 16 | 19 | 16 | −3.5 | −0.5 |

- Transit lost 43 wins in the 270 games involving one or both revised
  mayors and two in the other 50. Industry fell from 63 to 20 wins when
  facing them, yet improved from 31 to 37 elsewhere. Growth went from
  36 to 26 with them and 22 to 21 elsewhere.
- Balanced lifted education from 90.8% to 98.6% across 320 starts and
  erased the education gap to Transit. It now beats Transit in 54 of
  their 208 meetings, up from 15. Healthcare costs it 0.49 points against
  Transit as its average closing population rises from 2,996 to 3,264.
- Services now beats Transit in 100 of 216 meetings, up from 25.
  Its gains come with a trade-off. Mean final population rose from 3,148
  to 3,514, but healthcare fell from 77.0% to 72.0% and safety from
  71.5% to 67.2%. It ended with 11 open cases on average, down from 49.
  Fewer open cases cannot replace missing fire and patrol coverage.

## Where the lead changed

| Baseline result | Silent before | Silent after | Council before | Council after |
| --- | ---: | ---: | ---: | ---: |
| Transit wins | 228 | 164 | 229 | 184 |
| Services wins | 66 | 176 | 61 | 162 |
| Balanced wins | 75 | 109 | 56 | 92 |
| Wins by the two leaders in each run | 306 | 340 | 323 | 346 |
| Winner changed on seat reversal, out of 304 | 134 | 120 | 113 | 130 |
| City-years short of operating funds | 0 | 0 | 32 | 11 |
| Cities ending below 500 people | 17 | 9 | 17 | 8 |
| Cities ending above 2,500 people | 1,805 | 2,006 | 1,831 | 2,018 |
| Mean final jobs | 1,095 | 1,201 | 1,088 | 1,203 |

In the main eight-player council field Transit won 28 of 64, Services
25 and Balanced seven. Industry and Growth managed two each. In the 32
holdout games Transit fell from 17 wins to eight, Services rose from
three to 17 and Balanced fell from four to two. The main result is
sensitive to the sample. Services also led the silent run, in which
all mayors decline private contracts and ignore mail and diaries.

### Which referee change mattered?

With the original scripts at eight seats, including carried cases alone
moved Transit from 30 to 28 wins, Balanced from three to six and Services
from six to eight. Changing colleges alone yielded 37, seven and five.
Together the rules yielded 40, three and five. Transit beat
88.39% of opponents under both the original and combined rules. A shift
from second to first can change the win count sharply even when the
overall share of opponents beaten stays flat.

The revised scripts also competed with each other. Under the new rules,
updating Balanced alone raised its wins from three to 19, while updating
Services alone took it from five to 30. With both changes in play they
won seven and 25 respectively. The joint effect on wins understates how
much each script improved against the original field.

### Did the staffing changes help?

At each five-year close we count new health, education and safety
sites with positive operating expenditure and no hires. Each value
below is a mean over 1,280 such dates per policy, 20 per eight-seat game.

| Policy | Funded sites | Sites with no hires | Credits spent on those sites |
| --- | ---: | ---: | ---: |
| Transit | 4.38 → 4.43 | 0.96 → 0.80 | 0.42 → 0.35 |
| Balanced | 6.48 → 6.78 | 1.09 → 0.50 | 0.48 → 0.22 |
| Services | 10.62 → 11.42 | 2.24 → 0.78 | 0.99 → 0.34 |

Both updated scripts funded more sites while paying less for sites
with no workers. These measurements include changes to siting, training,
population and opponents. They cannot isolate the effect of siting alone.

### Does Transit benefit from building transport?

In the 64 main eight-seat council games, dropping the new network
lowered Transit from 28 wins to nine. Omission turned 26 wins into
losses and seven losses into wins. Averaging each seed's two seat
orders first, skipping the network raised the mean score on only seven
of 32 seeds. The mean change was −0.252 points with a standard error
of 0.061 across seeds. The decline from the earlier −0.021 amounts
to −0.12 from opposing scripts and −0.11 from referee changes.

The extra seeds tell a different story. Skipping the network increased
wins from eight to 12 yet changed the mean score by just −0.012 points
with a standard error of 0.159. Eight of 16 seeds favoured each plan.
In duels, skipping the network raised the mean by 0.214 but lowered
wins from 50 to 48. Transport has a measurable benefit in the main
eight-seat field and no clear advantage across every setting.

## Experiment design

The [eight scripts](sim/strategies.ts) are deterministic fixtures. Caretaker
issues no orders. Austerity uses low tax and pay with a large buffer. Growth
borrows and promotes relocation. Industry pursues exports and production.
Green prioritises clean power, retrofits and parks. Services funds welfare
and facilities. Transit prioritises network links and schools. Balanced
mixes works and partnerships. All use automatic department shares and
submit orders that pass the opening quote. The silent scripts exercised 43 distinct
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

Run `bash games/agent-mayor/sim/study.sh` from the repository root with
Bun, workspace dependencies and Git history available. The [runner](sim/study.sh)
uses eight workers by default. Set `WORKERS` to a value from 1 to 32.
It compares both original reports with the archived files at `d47facc`
and checks the reports, paired comparison and attribution at `cc7a4af` with
`diff`. Temporary copies and raw results stay under `dist/`.

[Comparison](sim/compare.ts) validates scenario, seed, ordered lineup
and seat. [Attribution](sim/attribution.ts) aligns all four council
runs. B and C rerun the 452 matches containing Balanced or Services.
The other 156 use A and D respectively, since those participants have
identical policies. Reversed seat orders share the same seed. Wins
include tied first places. The opponent share gives half credit for ties.

Each of the 13 order omissions, two single-mayor substitutions, two
single-rule controls and two extra transport comparisons for B and C
replays the same 64 eight-seat games. In addition, all four combinations
play 32 holdout games from blocks 4 and 5 and both endpoints repeat
them without new transport. The holdout uses distinct seeds but repeats
the first two lineup permutations. It tests seed sensitivity with the
same scripts and a limited set of council partners.

For the earlier attribution, see
`git show d47facc:games/city-limits/ATTRIBUTION.md`. To count transfers
of first place across two runs, join baseline winners on seed and ordered
lineup and count the changes.
