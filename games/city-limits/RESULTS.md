# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 320 | 151 | 75.87 | 77.65% | 2806 | 0.00 |
| balanced | 320 | 147 | 76.10 | 72.95% | 2975 | 0.00 |
| services | 320 | 106 | 76.09 | 66.55% | 3065 | 0.00 |
| green | 320 | 86 | 75.36 | 64.48% | 2451 | 0.00 |
| austerity | 320 | 74 | 74.78 | 56.09% | 2165 | 0.00 |
| growth | 320 | 18 | 74.46 | 21.51% | 2705 | 0.00 |
| caretaker | 320 | 17 | 74.28 | 18.77% | 2163 | 0.00 |
| industry | 320 | 9 | 76.32 | 22.00% | 3023 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 44 | 15 | 13 | 18 | 20 | 20 | 21 |
| balanced | 37 | 16 | 15 | 13 | 20 | 25 | 21 |
| services | 39 | 8 | 13 | 15 | 9 | 9 | 13 |
| green | 34 | 7 | 10 | 12 | 11 | 6 | 6 |
| austerity | 35 | 11 | 12 | 5 | 4 | 4 | 3 |
| growth | 13 | 3 | 1 | 1 | 0 | 0 | 0 |
| caretaker | 14 | 3 | 0 | 0 | 0 | 0 | 0 |
| industry | 8 | 1 | 0 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 44 | 52 | 1.23 | 45 |
| no-transport | 8 | 64 | 21 | 28 | 0.45 | 49 |
| no-flats | 2 | 56 | 44 | 40 | -0.04 | 22 |
| no-flats | 8 | 64 | 21 | 25 | 0.27 | 35 |
| cautious | 2 | 56 | 37 | 35 | -0.36 | 24 |
| cautious | 8 | 64 | 21 | 5 | -0.28 | 25 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 30. The cautious balanced script won 8.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 71.14 | 9004 | 0.72 |
| 4 | 16 | 70.32 | 11872 | 2.04 |
| 8 | 16 | 69.73 | 13527 | 3.94 |
