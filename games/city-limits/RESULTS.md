# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| services | 320 | 180 | 71.94 | 78.49% | 2306 | 13.38 |
| austerity | 320 | 161 | 72.39 | 81.02% | 2498 | 0.00 |
| green | 320 | 83 | 71.73 | 57.88% | 2056 | 5.34 |
| transit | 320 | 69 | 71.87 | 57.94% | 3025 | 0.80 |
| industry | 320 | 47 | 72.55 | 39.61% | 3729 | 0.00 |
| caretaker | 320 | 39 | 71.59 | 53.34% | 2492 | 0.00 |
| balanced | 320 | 24 | 68.85 | 24.38% | 1324 | 25.40 |
| growth | 320 | 5 | 68.70 | 7.33% | 2045 | 12.47 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| services | 51 | 19 | 19 | 22 | 29 | 15 | 25 |
| austerity | 44 | 12 | 16 | 14 | 23 | 27 | 25 |
| green | 19 | 10 | 10 | 9 | 9 | 15 | 11 |
| transit | 37 | 6 | 8 | 12 | 2 | 3 | 1 |
| industry | 32 | 8 | 4 | 3 | 0 | 0 | 0 |
| caretaker | 24 | 6 | 5 | 3 | 0 | 0 | 1 |
| balanced | 12 | 3 | 2 | 1 | 1 | 4 | 1 |
| growth | 5 | 0 | 0 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 37 | 34 | 1.35 | 45 |
| no-transport | 8 | 64 | 1 | 6 | 1.06 | 56 |
| no-flats | 2 | 56 | 37 | 42 | 1.42 | 47 |
| no-flats | 8 | 64 | 1 | 5 | 0.52 | 51 |
| cautious | 2 | 56 | 12 | 49 | 4.32 | 50 |
| cautious | 8 | 64 | 1 | 39 | 4.78 | 62 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 2. The cautious balanced script won 34.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 69.15 | 10686 | 0.31 |
| 4 | 16 | 69.31 | 13874 | 1.11 |
| 8 | 16 | 69.61 | 15648 | 1.07 |
