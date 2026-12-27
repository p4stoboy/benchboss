# City Limits balance comparison

1.3.0 → 1.4.0 across 1080 paired matches and 5168 paired city histories. Each pair has the same scenario, seed and seat order. Counts include reversed seats and are correlated.

The standard study changes the referee and the Transit and Services policies together. See [the attribution study](ATTRIBUTION.md) for separate council comparisons.

## Baseline strategies

320 starts per script. Wins include shared first. Opponents beaten gives half credit for ties. Rank changes count paired starts in which the new placement was better, unchanged or worse. Residents are measured at year 100. Shortfalls count years with insufficient operating funds.

| Script | Wins | Opponents beaten (%) | Rank ↑ / = / ↓ | Mean score | Mean residents | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| caretaker | 21 → 22 | 27.32 → 20.90 | 70 / 124 / 126 | 74.65 → 74.30 | 2332 → 2171 | 0.00 → 0.00 |
| growth | 59 → 23 | 51.06 → 24.70 | 45 / 80 / 195 | 75.41 → 74.65 | 3053 → 2728 | 0.00 → 0.00 |
| industry | 30 → 11 | 45.31 → 23.97 | 35 / 99 / 186 | 76.56 → 76.33 | 3049 → 3035 | 0.00 → 0.00 |
| services | 33 → 106 | 30.73 → 65.53 | 225 / 56 / 39 | 75.34 → 76.05 | 2943 → 3103 | 4.00 → 0.03 |
| green | 126 → 72 | 76.64 → 60.47 | 61 / 86 / 173 | 75.73 → 75.23 | 2567 → 2465 | 0.00 → 0.00 |
| transit | 2 → 167 | 7.72 → 80.40 | 300 / 19 / 1 | 75.29 → 75.95 | 2934 → 2786 | 0.00 → 0.00 |
| austerity | 119 → 60 | 73.06 → 53.54 | 62 / 85 / 173 | 75.34 → 74.83 | 2422 → 2219 | 0.00 → 0.00 |
| balanced | 218 → 147 | 88.16 → 70.49 | 47 / 129 / 144 | 76.56 → 75.99 | 3223 → 3043 | 0.03 → 0.00 |

## Baseline population and finances

Population thresholds count cities at year 100. Jobs and treasury balances are per-city means at that point. Total shortfall years sum the years of insufficient operating funds across all starts in the row.

| Script | Below 500 | Above 2,500 | Mean jobs | Mean credits | Total shortfall years |
| --- | --- | --- | --- | --- | --- |
| caretaker | 3 → 3 | 132 → 88 | 846 → 757 | 893.55 → 909.98 | 0 → 0 |
| growth | 1 → 4 | 286 → 230 | 1181 → 1046 | 137.76 → 148.19 | 0 → 0 |
| industry | 0 → 0 | 315 → 306 | 1316 → 1314 | 565.93 → 593.68 | 0 → 0 |
| services | 0 → 0 | 295 → 287 | 1177 → 1439 | 28.22 → 143.61 | 1281 → 9 |
| green | 3 → 4 | 222 → 185 | 947 → 865 | 117.07 → 128.76 | 0 → 0 |
| transit | 0 → 1 | 302 → 245 | 1296 → 1127 | 303.54 → 188.28 | 0 → 0 |
| austerity | 3 → 4 | 169 → 122 | 892 → 782 | 651.52 → 666.01 | 0 → 0 |
| balanced | 0 → 0 | 311 → 287 | 1319 → 1197 | 97.01 → 103.28 | 8 → 0 |
| All | 10 → 16 | 2032 → 1750 | 1122 → 1066 | 349.33 → 360.22 | 1289 → 9 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| caretaker | 18 → 15 | 2 → 2 | 0 → 2 | 1 → 2 | 0 → 1 | 0 → 0 | 0 → 0 |
| growth | 26 → 15 | 10 → 4 | 5 → 0 | 3 → 1 | 6 → 1 | 2 → 2 | 7 → 0 |
| industry | 24 → 9 | 1 → 1 | 3 → 0 | 1 → 0 | 1 → 0 | 0 → 0 | 0 → 1 |
| services | 19 → 35 | 7 → 13 | 3 → 11 | 0 → 14 | 1 → 14 | 3 → 9 | 0 → 10 |
| green | 41 → 36 | 15 → 9 | 14 → 7 | 14 → 7 | 16 → 8 | 16 → 0 | 10 → 5 |
| transit | 2 → 46 | 0 → 13 | 0 → 21 | 0 → 24 | 0 → 19 | 0 → 21 | 0 → 23 |
| austerity | 43 → 27 | 11 → 11 | 16 → 8 | 19 → 7 | 11 → 2 | 8 → 2 | 11 → 3 |
| balanced | 51 → 41 | 18 → 11 | 23 → 15 | 26 → 9 | 29 → 19 | 35 → 30 | 36 → 22 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Baseline outcomes

Ratings are mean percentages under each revision's definitions. Gross moves count direct outbound person-moves, including repeat movers. Commuting counts worker-years across city borders. Means give each city history equal weight.

| Script | Housing | Mobility | Growth | Gross moves per year | Commuter years per century |
| --- | --- | --- | --- | --- | --- |
| caretaker | 55.63 → 54.77 | 68.19 → 67.17 | 23.60 → 22.99 | 107.30 → 108.28 | 0.00 → 0.00 |
| growth | 62.72 → 61.88 | 71.20 → 70.41 | 46.05 → 42.28 | 112.85 → 120.10 | 0.00 → 0.00 |
| industry | 64.82 → 64.75 | 75.30 → 74.93 | 44.86 → 44.94 | 91.68 → 108.06 | 0.00 → 0.00 |
| services | 63.05 → 60.23 | 73.60 → 76.44 | 42.07 → 41.14 | 130.01 → 106.62 | 0.00 → 0.00 |
| green | 57.11 → 56.07 | 68.58 → 67.85 | 28.80 → 26.71 | 111.72 → 110.96 | 0.00 → 0.00 |
| transit | 63.49 → 58.70 | 72.53 → 73.84 | 39.42 → 34.10 | 102.18 → 113.15 | 139.98 → 60.33 |
| austerity | 56.57 → 55.63 | 67.66 → 66.67 | 24.75 → 23.66 | 108.21 → 106.48 | 0.00 → 0.00 |
| balanced | 60.96 → 60.23 | 74.12 → 73.24 | 44.32 → 41.39 | 100.41 → 108.47 | 555.26 → 155.42 |
| All | 60.54 → 59.03 | 71.40 → 71.32 | 36.73 → 34.65 | 108.05 → 110.27 | 86.91 → 26.97 |

## Regional activity

Baseline totals. Orders count submissions including unmatched offers. Commuting cities count starts with at least one outbound commuter.

| Script | Rail proposals | Care proposals | Power buy orders | Power offers | Export bids | Commuting cities | Commuter years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| growth | 0 → 0 | 920 → 920 | 26 → 31 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| industry | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6400 → 6400 | 0 → 0 | 0 → 0 |
| services | 0 → 0 | 5571 → 5919 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| green | 0 → 0 | 1520 → 1520 | 0 → 0 | 5440 → 5440 | 0 → 0 | 0 → 0 | 0 → 0 |
| transit | 608 → 570 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 38 → 38 | 44795 → 19304 |
| balanced | 608 → 570 | 5912 → 5920 | 0 → 0 | 0 → 0 | 0 → 0 | 38 → 38 | 177683 → 49733 |
| All | 1216 → 1140 | 13923 → 14279 | 26 → 31 | 5440 → 5440 | 6400 → 6400 | 76 → 76 | 222478 → 69037 |

## Paired policy controls

Score changes compare each altered strategy with its own baseline in the same revision, seed and seat. Faceoff changes both strategies together.

| Scenario | Script | Seats | Starts | Wins | Mean score change | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| no-transport | transit | 2 | 56 | 0 → 51 | -0.11 → 1.28 | 0.00 → 0.00 |
| no-transport | transit | 8 | 64 | 0 → 42 | -0.17 → 0.25 | 0.00 → 0.00 |
| no-flats | transit | 2 | 56 | 5 → 47 | 0.29 → 0.00 | 0.00 → 0.00 |
| no-flats | transit | 8 | 64 | 0 → 22 | 0.20 → -0.09 | 0.00 → 0.00 |
| cautious | balanced | 2 | 56 | 46 → 38 | -1.23 → -0.80 | 0.00 → 0.00 |
| cautious | balanced | 8 | 64 | 28 → 9 | -0.41 → -0.47 | 0.00 → 0.00 |
| faceoff | transit | 8 | 64 | 0 → 39 | -0.29 → 0.04 | 0.00 → 0.00 |
| faceoff | balanced | 8 | 64 | 29 → 10 | -0.21 → -0.33 | 0.00 → 0.00 |

## Eight-player operating reserves

The same Balanced seats play each field twice per revision. Cautious holds a larger cash buffer and limits the upkeep of new projects. Both rows keep all seven rival strategies unchanged.

| Policy | Starts | Wins | Mean residents | Below 500 | Above 2,500 | Mean credits | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Balanced | 64 | 36 → 22 | 3285 → 3155 | 0 → 0 | 63 → 60 | 106.79 → 105.96 | 0.00 → 0.00 |
| Cautious | 64 | 28 → 9 | 3279 → 3072 | 0 → 0 | 64 → 59 | 251.20 → 249.32 | 0.00 → 0.00 |

## All-caretaker controls

| Seats | Matches | Mean score | Mean winner to last gap | Mean direct moves per city per century |
| --- | --- | --- | --- | --- |
| 2 | 16 | 70.86 → 71.14 | 0.66 → 0.72 | 9238 → 9004 |
| 4 | 16 | 70.40 → 70.32 | 1.73 → 2.04 | 11592 → 11872 |
| 8 | 16 | 69.83 → 69.73 | 3.47 → 3.94 | 13675 → 13527 |
