# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 320 | 194 | 78.36 | 81.23% | 1981 | 8.15 |
| austerity | 320 | 123 | 77.78 | 77.51% | 2371 | 0.00 |
| balanced | 320 | 93 | 76.48 | 52.17% | 1860 | 15.70 |
| green | 320 | 81 | 77.02 | 54.16% | 1911 | 11.94 |
| services | 320 | 50 | 76.65 | 40.08% | 2365 | 5.09 |
| caretaker | 320 | 32 | 77.04 | 47.30% | 2384 | 0.00 |
| industry | 320 | 18 | 77.39 | 23.27% | 3462 | 0.00 |
| growth | 320 | 17 | 75.95 | 24.29% | 2015 | 9.73 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 53 | 20 | 25 | 24 | 22 | 25 | 25 |
| austerity | 39 | 16 | 13 | 14 | 16 | 18 | 7 |
| balanced | 25 | 4 | 5 | 7 | 11 | 17 | 24 |
| green | 27 | 9 | 11 | 14 | 11 | 4 | 5 |
| services | 43 | 3 | 3 | 1 | 0 | 0 | 0 |
| caretaker | 17 | 9 | 5 | 1 | 0 | 0 | 0 |
| industry | 14 | 1 | 2 | 1 | 0 | 0 | 0 |
| growth | 6 | 2 | 0 | 2 | 4 | 0 | 3 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 53 | 55 | 2.39 | 54 |
| no-transport | 8 | 64 | 25 | 62 | 2.59 | 64 |
| no-flats | 2 | 56 | 53 | 21 | -2.72 | 2 |
| no-flats | 8 | 64 | 25 | 0 | -2.98 | 2 |
| cautious | 2 | 56 | 25 | 50 | 2.44 | 45 |
| cautious | 8 | 64 | 24 | 50 | 2.18 | 58 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 58. The cautious balanced script won 6.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 74.43 | 29451 | 0.35 |
| 4 | 16 | 75.69 | 29665 | 0.53 |
| 8 | 16 | 76.19 | 30008 | 0.74 |
