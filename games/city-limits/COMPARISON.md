# City Limits balance comparison

1.1.0 → 1.2.0 across 1080 paired matches and 5168 paired city histories. Each pair has the same scenario, seed and seat order. Counts include reversed seats and are correlated.

## Baseline strategies

320 starts per script. Wins include shared first. Opponents beaten gives half credit for ties. Rank changes count paired starts in which the new placement was better, unchanged or worse. Residents are measured at year 100. Shortfalls count years with insufficient operating funds.

| Script | Wins | Opponents beaten (%) | Rank ↑ / = / ↓ | Mean score | Mean residents | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| caretaker | 39 → 8 | 53.34 → 22.35 | 10 / 85 / 225 | 71.59 → 73.29 | 2492 → 2434 | 0.00 → 0.00 |
| growth | 5 → 1 | 7.33 → 0.42 | 1 / 229 / 90 | 68.70 → 70.98 | 2045 → 2764 | 12.47 → 0.00 |
| industry | 47 → 29 | 39.61 → 34.55 | 78 / 136 / 106 | 72.55 → 75.00 | 3729 → 3378 | 0.00 → 0.00 |
| services | 180 → 125 | 78.49 → 77.56 | 76 / 121 / 123 | 71.94 → 75.05 | 2306 → 2872 | 13.38 → 3.77 |
| green | 83 → 233 | 57.88 → 89.53 | 213 / 86 / 21 | 71.73 → 75.67 | 2056 → 2679 | 5.34 → 0.00 |
| transit | 69 → 20 | 57.94 → 33.89 | 35 / 93 / 192 | 71.87 → 74.22 | 3025 → 2903 | 0.80 → 0.00 |
| austerity | 161 → 39 | 81.02 → 57.01 | 13 / 98 / 209 | 72.39 → 74.28 | 2498 → 2438 | 0.00 → 0.00 |
| balanced | 24 → 153 | 24.38 → 84.69 | 280 / 33 / 7 | 68.85 → 75.96 | 1324 → 3322 | 25.40 → 0.00 |

## Baseline population and finances

Population thresholds count cities at year 100. Jobs and treasury balances are per-city means at that point. Total shortfall years sum the years of insufficient operating funds across all starts in the row.

| Script | Below 500 | Above 2,500 | Mean jobs | Mean credits | Total shortfall years |
| --- | --- | --- | --- | --- | --- |
| caretaker | 1 → 1 | 181 → 164 | 734 → 921 | 778.78 → 893.84 | 0 → 0 |
| growth | 10 → 1 | 101 → 244 | 679 → 1042 | 14.74 → 211.68 | 3990 → 0 |
| industry | 0 → 0 | 320 → 319 | 1645 → 1547 | 435.52 → 667.06 | 0 → 0 |
| services | 26 → 0 | 169 → 291 | 897 → 1227 | 20.79 → 22.93 | 4280 → 1207 |
| green | 15 → 2 | 107 → 239 | 633 → 984 | 50.91 → 286.04 | 1709 → 0 |
| transit | 1 → 0 | 275 → 295 | 1273 → 1305 | 76.93 → 387.36 | 255 → 0 |
| austerity | 0 → 2 | 180 → 172 | 723 → 907 | 639.71 → 757.95 | 0 → 0 |
| balanced | 115 → 0 | 68 → 301 | 512 → 1363 | 21.40 → 261.20 | 8128 → 0 |
| All | 168 → 6 | 1401 → 2025 | 887 → 1162 | 254.85 → 436.01 | 18362 → 1207 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| caretaker | 24 → 8 | 6 → 0 | 5 → 0 | 3 → 0 | 0 → 0 | 0 → 0 | 1 → 0 |
| growth | 5 → 1 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| industry | 32 → 25 | 8 → 4 | 4 → 0 | 3 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| services | 51 → 50 | 19 → 21 | 19 → 20 | 22 → 20 | 29 → 11 | 15 → 3 | 25 → 0 |
| green | 19 → 45 | 10 → 17 | 10 → 20 | 9 → 23 | 9 → 30 | 15 → 45 | 11 → 53 |
| transit | 37 → 20 | 6 → 0 | 8 → 0 | 12 → 0 | 2 → 0 | 3 → 0 | 1 → 0 |
| austerity | 44 → 31 | 12 → 4 | 16 → 3 | 14 → 1 | 23 → 0 | 27 → 0 | 25 → 0 |
| balanced | 12 → 44 | 3 → 18 | 2 → 21 | 1 → 20 | 1 → 23 | 4 → 16 | 1 → 11 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Baseline outcomes

Ratings are mean percentages under each revision's definitions. Gross moves count direct outbound person-moves, including repeat movers. Commuting counts worker-years across city borders. Means give each city history equal weight.

| Script | Housing | Mobility | Growth | Gross moves per year | Commuter years per century |
| --- | --- | --- | --- | --- | --- |
| caretaker | 55.06 → 58.93 | 59.52 → 66.53 | 25.30 → 24.38 | 131.14 → 111.82 | 0.00 → 0.00 |
| growth | 56.08 → 59.10 | 58.37 → 65.21 | 23.19 → 32.67 | 148.57 → 160.74 | 0.00 → 0.00 |
| industry | 72.29 → 74.84 | 69.63 → 74.15 | 45.01 → 47.07 | 124.22 → 102.91 | 0.00 → 0.00 |
| services | 71.17 → 76.38 | 68.44 → 75.94 | 29.82 → 36.59 | 135.44 → 124.65 | 0.00 → 0.00 |
| green | 53.56 → 59.65 | 58.53 → 66.58 | 21.23 → 29.50 | 119.09 → 115.99 | 0.00 → 0.00 |
| transit | 74.20 → 76.50 | 70.66 → 75.68 | 37.48 → 36.92 | 122.99 → 116.45 | 39.75 → 193.41 |
| austerity | 54.77 → 58.95 | 58.75 → 65.72 | 25.32 → 25.31 | 129.59 → 111.56 | 0.00 → 0.00 |
| balanced | 57.34 → 67.56 | 62.41 → 71.60 | 23.15 → 45.34 | 116.33 → 109.11 | 301.18 → 718.63 |
| All | 61.81 → 66.49 | 63.29 → 70.17 | 28.81 → 34.72 | 128.42 → 119.15 | 42.62 → 114.01 |

## Regional activity

Baseline totals. Orders count submissions including unmatched offers. Commuting cities count starts with at least one outbound commuter.

| Script | Rail proposals | Care proposals | Power buy orders | Power offers | Export bids | Commuting cities | Commuter years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| growth | 0 → 0 | 0 → 0 | 344 → 415 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| industry | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6400 → 6400 | 0 → 0 | 0 → 0 |
| services | 0 → 0 | 4738 → 5530 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| green | 0 → 0 | 0 → 0 | 0 → 0 | 5440 → 5440 | 0 → 0 | 0 → 0 | 0 → 0 |
| transit | 593 → 608 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 38 → 38 | 12719 → 61891 |
| balanced | 335 → 608 | 3796 → 5920 | 0 → 0 | 0 → 0 | 0 → 0 | 38 → 38 | 96378 → 229963 |
| All | 928 → 1216 | 8534 → 11450 | 344 → 415 | 5440 → 5440 | 6400 → 6400 | 76 → 76 | 109097 → 291854 |

## Paired policy controls

Score changes compare each altered strategy with its own baseline in the same revision, seed and seat. Faceoff changes both strategies together.

| Scenario | Script | Seats | Starts | Wins | Mean score change | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| no-transport | transit | 2 | 56 | 34 → 21 | 1.35 → -0.17 | 0.00 → 0.00 |
| no-transport | transit | 8 | 64 | 6 → 0 | 1.06 → -0.29 | 0.00 → 0.00 |
| no-flats | transit | 2 | 56 | 42 → 25 | 1.42 → 1.26 | 0.61 → 0.00 |
| no-flats | transit | 8 | 64 | 5 → 0 | 0.52 → 0.55 | 1.27 → 0.00 |
| cautious | balanced | 2 | 56 | 49 → 42 | 4.32 → -0.83 | 0.00 → 0.00 |
| cautious | balanced | 8 | 64 | 39 → 12 | 4.78 → -0.46 | 0.00 → 0.00 |
| faceoff | transit | 8 | 64 | 2 → 0 | 1.13 → -0.32 | 0.00 → 0.00 |
| faceoff | balanced | 8 | 64 | 34 → 17 | 5.18 → -0.19 | 0.00 → 0.00 |

## Eight-player operating reserves

The same Balanced seats play each field twice per revision. Cautious holds a larger cash buffer and limits the upkeep of new projects. Both rows keep all seven rival strategies unchanged.

| Policy | Starts | Wins | Mean residents | Below 500 | Above 2,500 | Mean credits | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Balanced | 64 | 1 → 11 | 1327 → 3508 | 22 → 0 | 14 → 64 | 22.79 → 270.27 | 26.05 → 0.00 |
| Cautious | 64 | 39 → 12 | 3265 → 3486 | 0 → 0 | 60 → 62 | 171.05 → 350.63 | 0.00 → 0.00 |

## All-caretaker controls

| Seats | Matches | Mean score | Mean winner to last gap | Mean direct moves per city per century |
| --- | --- | --- | --- | --- |
| 2 | 16 | 69.15 → 69.72 | 0.31 → 0.93 | 10686 → 9303 |
| 4 | 16 | 69.31 → 69.69 | 1.11 → 1.60 | 13874 → 11577 |
| 8 | 16 | 69.61 → 69.29 | 1.07 → 3.69 | 15648 → 13276 |
