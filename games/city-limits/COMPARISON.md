# City Limits balance comparison

1.0.0 → 1.1.0 across 1080 paired matches and 5168 paired city histories. Each pair has the same scenario, seed and seat order. Counts include reversed seats and are correlated.

## Baseline strategies

320 starts per script. Wins include shared first. Opponents beaten gives half credit for ties. Rank changes count paired starts in which the new placement was better, unchanged or worse. Residents are measured at year 100. Shortfalls count years with insufficient operating funds.

| Script | Wins | Opponents beaten (%) | Rank ↑ / = / ↓ | Mean score | Mean residents | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| caretaker | 32 → 39 | 47.30 → 53.34 | 116 / 139 / 65 | 77.04 → 71.59 | 2384 → 2492 | 0.00 → 0.00 |
| growth | 17 → 5 | 24.29 → 7.33 | 38 / 134 / 148 | 75.95 → 68.70 | 2015 → 2045 | 9.73 → 12.47 |
| industry | 18 → 47 | 23.27 → 39.61 | 162 / 110 / 48 | 77.39 → 72.55 | 3462 → 3729 | 0.00 → 0.00 |
| services | 50 → 180 | 40.08 → 78.49 | 216 / 79 / 25 | 76.65 → 71.94 | 2365 → 2306 | 5.09 → 13.38 |
| green | 81 → 83 | 54.16 → 57.88 | 121 / 112 / 87 | 77.02 → 71.73 | 1911 → 2056 | 11.94 → 5.34 |
| transit | 194 → 69 | 81.23 → 57.94 | 46 / 81 / 193 | 78.36 → 71.87 | 1981 → 3025 | 8.15 → 0.80 |
| austerity | 123 → 161 | 77.51 → 81.02 | 107 / 150 / 63 | 77.78 → 72.39 | 2371 → 2498 | 0.00 → 0.00 |
| balanced | 93 → 24 | 52.17 → 24.38 | 52 / 85 / 183 | 76.48 → 68.85 | 1860 → 1324 | 15.70 → 25.40 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| caretaker | 17 → 24 | 9 → 6 | 5 → 5 | 1 → 3 | 0 → 0 | 0 → 0 | 0 → 1 |
| growth | 6 → 5 | 2 → 0 | 0 → 0 | 2 → 0 | 4 → 0 | 0 → 0 | 3 → 0 |
| industry | 14 → 32 | 1 → 8 | 2 → 4 | 1 → 3 | 0 → 0 | 0 → 0 | 0 → 0 |
| services | 43 → 51 | 3 → 19 | 3 → 19 | 1 → 22 | 0 → 29 | 0 → 15 | 0 → 25 |
| green | 27 → 19 | 9 → 10 | 11 → 10 | 14 → 9 | 11 → 9 | 4 → 15 | 5 → 11 |
| transit | 53 → 37 | 20 → 6 | 25 → 8 | 24 → 12 | 22 → 2 | 25 → 3 | 25 → 1 |
| austerity | 39 → 44 | 16 → 12 | 13 → 16 | 14 → 14 | 16 → 23 | 18 → 27 | 7 → 25 |
| balanced | 25 → 12 | 4 → 3 | 5 → 2 | 7 → 1 | 11 → 1 | 17 → 4 | 24 → 1 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Baseline outcomes

Ratings are mean percentages under each revision's definitions. Gross moves count direct outbound person-moves, including repeat movers. Commuting counts worker-years across city borders. Means give each city history equal weight.

| Script | Housing | Mobility | Growth | Gross moves per year | Commuter years per century |
| --- | --- | --- | --- | --- | --- |
| caretaker | 69.34 → 55.06 | 99.59 → 59.52 | 1.27 → 25.30 | 242.06 → 131.14 | 0.00 → 0.00 |
| growth | 81.79 → 56.08 | 98.61 → 58.37 | 0.71 → 23.19 | 127.34 → 148.57 | 0.00 → 0.00 |
| industry | 79.41 → 72.29 | 99.75 → 69.63 | 25.28 → 45.01 | 189.57 → 124.22 | 0.00 → 0.00 |
| services | 81.48 → 71.17 | 99.66 → 68.44 | 2.09 → 29.82 | 213.45 → 135.44 | 0.00 → 0.00 |
| green | 69.88 → 53.56 | 98.98 → 58.53 | 0.50 → 21.23 | 196.32 → 119.09 | 0.00 → 0.00 |
| transit | 90.17 → 74.20 | 99.72 → 70.66 | 0.74 → 37.48 | 75.37 → 122.99 | 1.45 → 39.75 |
| austerity | 68.89 → 54.77 | 99.42 → 58.75 | 1.42 → 25.32 | 237.42 → 129.59 | 0.00 → 0.00 |
| balanced | 76.59 → 57.34 | 98.60 → 62.41 | 2.56 → 23.15 | 164.26 → 116.33 | 91.63 → 301.18 |
| All | 77.19 → 61.81 | 99.29 → 63.29 | 4.32 → 28.81 | 180.72 → 128.42 | 11.64 → 42.62 |

## Regional activity

Baseline totals. Orders count submissions including unmatched offers. Commuting cities count starts with at least one outbound commuter.

| Script | Rail proposals | Care proposals | Power buy orders | Power offers | Export bids | Commuting cities | Commuter years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| growth | 0 → 0 | 0 → 0 | 385 → 344 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| industry | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6400 → 6400 | 0 → 0 | 0 → 0 |
| services | 0 → 0 | 5309 → 4738 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| green | 0 → 0 | 0 → 0 | 0 → 0 | 5440 → 5440 | 0 → 0 | 0 → 0 | 0 → 0 |
| transit | 379 → 593 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 28 → 38 | 465 → 12719 |
| balanced | 378 → 335 | 4433 → 3796 | 0 → 0 | 0 → 0 | 0 → 0 | 34 → 38 | 29321 → 96378 |
| All | 757 → 928 | 9742 → 8534 | 385 → 344 | 5440 → 5440 | 6400 → 6400 | 62 → 76 | 29786 → 109097 |

## Paired policy controls

Score changes compare each altered strategy with its own baseline in the same revision, seed and seat. Faceoff changes both strategies together.

| Scenario | Script | Seats | Starts | Wins | Mean score change | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| no-transport | transit | 2 | 56 | 55 → 34 | 2.39 → 1.35 | 0.00 → 0.00 |
| no-transport | transit | 8 | 64 | 62 → 6 | 2.59 → 1.06 | 0.00 → 0.00 |
| no-flats | transit | 2 | 56 | 21 → 42 | -2.72 → 1.42 | 7.00 → 0.61 |
| no-flats | transit | 8 | 64 | 0 → 5 | -2.98 → 0.52 | 4.13 → 1.27 |
| cautious | balanced | 2 | 56 | 50 → 49 | 2.44 → 4.32 | 0.00 → 0.00 |
| cautious | balanced | 8 | 64 | 50 → 39 | 2.18 → 4.78 | 0.00 → 0.00 |
| faceoff | transit | 8 | 64 | 58 → 2 | 2.71 → 1.13 | 0.00 → 0.00 |
| faceoff | balanced | 8 | 64 | 6 → 34 | 2.44 → 5.18 | 0.00 → 0.00 |

## All-caretaker controls

| Seats | Matches | Mean score | Mean winner to last gap | Mean direct moves per city per century |
| --- | --- | --- | --- | --- |
| 2 | 16 | 74.43 → 69.15 | 0.35 → 0.31 | 29451 → 10686 |
| 4 | 16 | 75.69 → 69.31 | 0.53 → 1.11 | 29665 → 13874 |
| 8 | 16 | 76.19 → 69.61 | 0.74 → 1.07 | 30008 → 15648 |
