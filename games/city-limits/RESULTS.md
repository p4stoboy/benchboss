# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| green | 320 | 233 | 75.67 | 89.53% | 2679 | 0.00 |
| balanced | 320 | 153 | 75.96 | 84.69% | 3322 | 0.00 |
| services | 320 | 125 | 75.05 | 77.56% | 2872 | 3.77 |
| austerity | 320 | 39 | 74.28 | 57.01% | 2438 | 0.00 |
| industry | 320 | 29 | 75.00 | 34.55% | 3378 | 0.00 |
| transit | 320 | 20 | 74.22 | 33.89% | 2903 | 0.00 |
| caretaker | 320 | 8 | 73.29 | 22.35% | 2434 | 0.00 |
| growth | 320 | 1 | 70.98 | 0.42% | 2764 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| green | 45 | 17 | 20 | 23 | 30 | 45 | 53 |
| balanced | 44 | 18 | 21 | 20 | 23 | 16 | 11 |
| services | 50 | 21 | 20 | 20 | 11 | 3 | 0 |
| austerity | 31 | 4 | 3 | 1 | 0 | 0 | 0 |
| industry | 25 | 4 | 0 | 0 | 0 | 0 | 0 |
| transit | 20 | 0 | 0 | 0 | 0 | 0 | 0 |
| caretaker | 8 | 0 | 0 | 0 | 0 | 0 | 0 |
| growth | 1 | 0 | 0 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 20 | 21 | -0.17 | 21 |
| no-transport | 8 | 64 | 0 | 0 | -0.29 | 18 |
| no-flats | 2 | 56 | 20 | 25 | 1.26 | 53 |
| no-flats | 8 | 64 | 0 | 0 | 0.55 | 56 |
| cautious | 2 | 56 | 44 | 42 | -0.83 | 10 |
| cautious | 8 | 64 | 11 | 12 | -0.46 | 20 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 0. The cautious balanced script won 17.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 69.72 | 9303 | 0.93 |
| 4 | 16 | 69.69 | 11577 | 1.60 |
| 8 | 16 | 69.29 | 13276 | 3.69 |
