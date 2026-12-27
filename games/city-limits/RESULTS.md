# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 320 | 228 | 76.36 | 89.34% | 2787 | 0.00 |
| industry | 320 | 78 | 77.14 | 58.60% | 3419 | 0.00 |
| balanced | 320 | 75 | 75.85 | 52.40% | 3008 | 0.00 |
| services | 320 | 66 | 76.01 | 55.38% | 3159 | 0.00 |
| growth | 320 | 56 | 75.28 | 45.06% | 2747 | 0.00 |
| green | 320 | 46 | 75.12 | 43.11% | 2483 | 0.00 |
| austerity | 320 | 41 | 74.69 | 42.12% | 2194 | 0.00 |
| caretaker | 320 | 18 | 74.14 | 13.98% | 2279 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 49 | 21 | 25 | 31 | 35 | 35 | 32 |
| industry | 25 | 3 | 10 | 6 | 7 | 8 | 19 |
| balanced | 34 | 10 | 3 | 5 | 6 | 10 | 7 |
| services | 32 | 6 | 6 | 9 | 7 | 4 | 2 |
| growth | 23 | 9 | 8 | 6 | 4 | 4 | 2 |
| green | 25 | 6 | 5 | 2 | 4 | 3 | 1 |
| austerity | 23 | 6 | 6 | 4 | 1 | 0 | 1 |
| caretaker | 13 | 3 | 1 | 1 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 49 | 48 | 0.25 | 30 |
| no-transport | 8 | 64 | 32 | 19 | -0.23 | 25 |
| no-flats | 2 | 56 | 49 | 49 | -0.28 | 25 |
| no-flats | 8 | 64 | 32 | 37 | -0.02 | 30 |
| cautious | 2 | 56 | 34 | 25 | -0.50 | 20 |
| cautious | 8 | 64 | 7 | 0 | -0.33 | 22 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 33. The cautious balanced script won 1.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 71.14 | 9004 | 0.72 |
| 4 | 16 | 70.32 | 11872 | 2.04 |
| 8 | 16 | 69.73 | 13527 | 3.94 |
