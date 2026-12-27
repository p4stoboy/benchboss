# Agent Mayor simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| services | 320 | 176 | 78.28 | 83.34% | 3510 | 0.00 |
| transit | 320 | 164 | 77.60 | 81.63% | 2930 | 0.00 |
| balanced | 320 | 109 | 77.61 | 70.76% | 3257 | 0.00 |
| industry | 320 | 47 | 78.16 | 47.73% | 3312 | 0.00 |
| growth | 320 | 35 | 76.58 | 45.85% | 2868 | 0.00 |
| green | 320 | 32 | 76.18 | 33.94% | 2582 | 0.00 |
| austerity | 320 | 26 | 75.68 | 27.49% | 2390 | 0.00 |
| caretaker | 320 | 19 | 75.01 | 9.26% | 2342 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| services | 46 | 15 | 12 | 19 | 28 | 28 | 28 |
| transit | 48 | 15 | 22 | 21 | 15 | 21 | 22 |
| balanced | 39 | 11 | 10 | 14 | 16 | 8 | 11 |
| industry | 21 | 8 | 5 | 6 | 2 | 3 | 2 |
| growth | 18 | 5 | 5 | 1 | 2 | 3 | 1 |
| green | 22 | 5 | 5 | 0 | 0 | 0 | 0 |
| austerity | 17 | 2 | 3 | 2 | 1 | 1 | 0 |
| caretaker | 13 | 3 | 2 | 1 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 48 | 46 | 0.12 | 24 |
| no-transport | 8 | 64 | 22 | 18 | -0.05 | 33 |
| no-flats | 2 | 56 | 48 | 47 | -0.18 | 24 |
| no-flats | 8 | 64 | 22 | 27 | 0.13 | 37 |
| cautious | 2 | 56 | 39 | 26 | -0.68 | 13 |
| cautious | 8 | 64 | 11 | 1 | -0.78 | 10 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 18. The cautious balanced script won 1.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 70.98 | 9108 | 0.71 |
| 4 | 16 | 70.35 | 11765 | 2.56 |
| 8 | 16 | 69.85 | 13431 | 3.16 |
