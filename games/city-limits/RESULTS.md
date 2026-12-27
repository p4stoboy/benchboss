# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 320 | 244 | 76.66 | 89.54% | 3202 | 0.00 |
| green | 320 | 127 | 75.82 | 79.35% | 2587 | 0.00 |
| austerity | 320 | 103 | 75.38 | 70.65% | 2411 | 0.00 |
| growth | 320 | 42 | 75.30 | 46.02% | 3005 | 0.00 |
| services | 320 | 39 | 75.42 | 35.13% | 2987 | 1.67 |
| caretaker | 320 | 28 | 74.64 | 29.99% | 2343 | 0.00 |
| industry | 320 | 23 | 76.49 | 42.83% | 3039 | 0.00 |
| transit | 320 | 2 | 75.28 | 6.49% | 2920 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 46 | 18 | 26 | 31 | 36 | 41 | 46 |
| green | 43 | 15 | 12 | 18 | 18 | 13 | 8 |
| austerity | 42 | 13 | 19 | 10 | 5 | 5 | 9 |
| growth | 26 | 6 | 5 | 1 | 2 | 1 | 1 |
| services | 24 | 7 | 0 | 3 | 1 | 4 | 0 |
| caretaker | 20 | 4 | 2 | 1 | 1 | 0 | 0 |
| industry | 21 | 1 | 0 | 0 | 1 | 0 | 0 |
| transit | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 2 | 1 | 0.02 | 30 |
| no-transport | 8 | 64 | 0 | 0 | -0.19 | 28 |
| no-flats | 2 | 56 | 2 | 5 | 0.15 | 38 |
| no-flats | 8 | 64 | 0 | 0 | 0.27 | 51 |
| cautious | 2 | 56 | 46 | 48 | -0.71 | 16 |
| cautious | 8 | 64 | 46 | 17 | -0.52 | 15 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 0. The cautious balanced script won 23.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 70.86 | 9238 | 0.66 |
| 4 | 16 | 70.40 | 11592 | 1.73 |
| 8 | 16 | 69.83 | 13675 | 3.47 |
