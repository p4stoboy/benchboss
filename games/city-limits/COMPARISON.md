# City Limits balance comparison

1.2.0 → 1.3.0 across 1080 paired matches and 5168 paired city histories. Each pair has the same scenario, seed and seat order. Counts include reversed seats and are correlated.

The standard study changes the referee and Growth policy together. See [the attribution study](ATTRIBUTION.md) for separate council comparisons.

## Baseline strategies

320 starts per script. Wins include shared first. Opponents beaten gives half credit for ties. Rank changes count paired starts in which the new placement was better, unchanged or worse. Residents are measured at year 100. Shortfalls count years with insufficient operating funds.

| Script | Wins | Opponents beaten (%) | Rank ↑ / = / ↓ | Mean score | Mean residents | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| caretaker | 10 → 21 | 23.91 → 27.32 | 104 / 116 / 100 | 73.26 → 74.65 | 2400 → 2332 | 0.00 → 0.00 |
| growth | 0 → 59 | 0.00 → 51.06 | 257 / 63 / 0 | 70.88 → 75.41 | 2772 → 3053 | 0.00 → 0.00 |
| industry | 29 → 30 | 34.49 → 45.31 | 151 / 115 / 54 | 74.98 → 76.56 | 3396 → 3049 | 0.00 → 0.00 |
| services | 125 → 33 | 77.00 → 30.73 | 15 / 46 / 259 | 74.95 → 75.34 | 2834 → 2943 | 7.61 → 4.00 |
| green | 211 → 126 | 88.04 → 76.64 | 43 / 127 / 150 | 75.53 → 75.73 | 2678 → 2567 | 0.00 → 0.00 |
| transit | 25 → 2 | 35.81 → 7.72 | 15 / 86 / 219 | 74.23 → 75.29 | 2879 → 2934 | 0.00 → 0.00 |
| austerity | 39 → 119 | 57.15 → 73.06 | 165 / 91 / 64 | 74.20 → 75.34 | 2467 → 2422 | 0.00 → 0.00 |
| balanced | 169 → 218 | 83.60 → 88.16 | 110 / 145 / 65 | 75.85 → 76.56 | 3372 → 3223 | 0.10 → 0.03 |

## Baseline population and finances

Population thresholds count cities at year 100. Jobs and treasury balances are per-city means at that point. Total shortfall years sum the years of insufficient operating funds across all starts in the row.

| Script | Below 500 | Above 2,500 | Mean jobs | Mean credits | Total shortfall years |
| --- | --- | --- | --- | --- | --- |
| caretaker | 1 → 3 | 139 → 132 | 893 → 846 | 886.81 → 893.55 | 0 → 0 |
| growth | 1 → 1 | 250 → 286 | 1037 → 1181 | 206.36 → 137.76 | 0 → 0 |
| industry | 0 → 0 | 320 → 315 | 1556 → 1316 | 672.57 → 565.93 | 0 → 0 |
| services | 0 → 0 | 273 → 295 | 1226 → 1177 | 21.56 → 28.22 | 2434 → 1281 |
| green | 4 → 3 | 246 → 222 | 989 → 947 | 240.69 → 117.07 | 0 → 0 |
| transit | 0 → 0 | 291 → 302 | 1291 → 1296 | 388.23 → 303.54 | 0 → 0 |
| austerity | 3 → 3 | 180 → 169 | 921 → 892 | 775.37 → 651.52 | 0 → 0 |
| balanced | 0 → 0 | 307 → 311 | 1370 → 1319 | 213.79 → 97.01 | 33 → 8 |
| All | 9 → 10 | 2006 → 2032 | 1160 → 1122 | 425.67 → 349.33 | 2467 → 1289 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| caretaker | 8 → 18 | 1 → 2 | 1 → 0 | 0 → 1 | 0 → 0 | 0 → 0 | 0 → 0 |
| growth | 0 → 26 | 0 → 10 | 0 → 5 | 0 → 3 | 0 → 6 | 0 → 2 | 0 → 7 |
| industry | 26 → 24 | 3 → 1 | 0 → 3 | 0 → 1 | 0 → 1 | 0 → 0 | 0 → 0 |
| services | 52 → 19 | 22 → 7 | 20 → 3 | 17 → 0 | 10 → 1 | 4 → 3 | 0 → 0 |
| green | 44 → 41 | 18 → 15 | 17 → 14 | 23 → 14 | 31 → 16 | 36 → 16 | 42 → 10 |
| transit | 24 → 2 | 1 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| austerity | 31 → 43 | 4 → 11 | 3 → 16 | 0 → 19 | 0 → 11 | 0 → 8 | 1 → 11 |
| balanced | 39 → 51 | 15 → 18 | 23 → 23 | 24 → 26 | 23 → 29 | 24 → 35 | 21 → 36 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Baseline outcomes

Ratings are mean percentages under each revision's definitions. Gross moves count direct outbound person-moves, including repeat movers. Commuting counts worker-years across city borders. Means give each city history equal weight.

| Script | Housing | Mobility | Growth | Gross moves per year | Commuter years per century |
| --- | --- | --- | --- | --- | --- |
| caretaker | 58.47 → 55.63 | 66.39 → 68.19 | 24.11 → 23.60 | 111.85 → 107.30 | 0.00 → 0.00 |
| growth | 59.24 → 62.72 | 65.37 → 71.20 | 33.01 → 46.05 | 161.02 → 112.85 | 0.00 → 0.00 |
| industry | 74.85 → 64.82 | 74.28 → 75.30 | 46.98 → 44.86 | 103.73 → 91.68 | 0.00 → 0.00 |
| services | 76.32 → 63.05 | 76.03 → 73.60 | 36.24 → 42.07 | 124.99 → 130.01 | 0.00 → 0.00 |
| green | 59.54 → 57.11 | 66.51 → 68.58 | 29.71 → 28.80 | 118.02 → 111.72 | 0.00 → 0.00 |
| transit | 76.50 → 63.49 | 75.73 → 72.53 | 36.85 → 39.42 | 118.41 → 102.18 | 187.74 → 139.98 |
| austerity | 59.06 → 56.57 | 65.67 → 67.66 | 25.26 → 24.75 | 112.77 → 108.21 | 0.00 → 0.00 |
| balanced | 67.65 → 60.96 | 71.65 → 74.12 | 45.32 → 44.32 | 111.15 → 100.41 | 740.78 → 555.26 |
| All | 66.45 → 60.54 | 70.20 → 71.40 | 34.68 → 36.73 | 120.24 → 108.05 | 116.07 → 86.91 |

## Regional activity

Baseline totals. Orders count submissions including unmatched offers. Commuting cities count starts with at least one outbound commuter.

| Script | Rail proposals | Care proposals | Power buy orders | Power offers | Export bids | Commuting cities | Commuter years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| growth | 0 → 0 | 918 → 920 | 382 → 26 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| industry | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 6400 → 6400 | 0 → 0 | 0 → 0 |
| services | 0 → 0 | 5212 → 5571 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 |
| green | 0 → 0 | 1520 → 1520 | 0 → 0 | 5440 → 5440 | 0 → 0 | 0 → 0 | 0 → 0 |
| transit | 608 → 608 | 0 → 0 | 0 → 0 | 0 → 0 | 0 → 0 | 38 → 38 | 60076 → 44795 |
| balanced | 608 → 608 | 5908 → 5912 | 0 → 0 | 0 → 0 | 0 → 0 | 38 → 38 | 237051 → 177683 |
| All | 1216 → 1216 | 13558 → 13923 | 382 → 26 | 5440 → 5440 | 6400 → 6400 | 76 → 76 | 297127 → 222478 |

## Paired policy controls

Score changes compare each altered strategy with its own baseline in the same revision, seed and seat. Faceoff changes both strategies together.

| Scenario | Script | Seats | Starts | Wins | Mean score change | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- |
| no-transport | transit | 2 | 56 | 20 → 0 | -0.40 → -0.11 | 0.00 → 0.00 |
| no-transport | transit | 8 | 64 | 0 → 0 | -0.22 → -0.17 | 0.00 → 0.00 |
| no-flats | transit | 2 | 56 | 26 → 5 | 1.29 → 0.29 | 0.00 → 0.00 |
| no-flats | transit | 8 | 64 | 0 → 0 | 0.67 → 0.20 | 0.00 → 0.00 |
| cautious | balanced | 2 | 56 | 41 → 46 | -0.90 → -1.23 | 0.00 → 0.00 |
| cautious | balanced | 8 | 64 | 19 → 28 | -0.41 → -0.41 | 0.00 → 0.00 |
| faceoff | transit | 8 | 64 | 0 → 0 | -0.28 → -0.29 | 0.00 → 0.00 |
| faceoff | balanced | 8 | 64 | 14 → 29 | -0.36 → -0.21 | 0.00 → 0.00 |

## Eight-player operating reserves

The same Balanced seats play each field twice per revision. Cautious holds a larger cash buffer and limits the upkeep of new projects. Both rows keep all seven rival strategies unchanged.

| Policy | Starts | Wins | Mean residents | Below 500 | Above 2,500 | Mean credits | Mean shortfall years |
| --- | --- | --- | --- | --- | --- | --- | --- |
| Balanced | 64 | 21 → 36 | 3495 → 3285 | 0 → 0 | 63 → 63 | 231.47 → 106.79 | 0.00 → 0.00 |
| Cautious | 64 | 19 → 28 | 3443 → 3279 | 0 → 0 | 64 → 64 | 302.33 → 251.20 | 0.00 → 0.00 |

## All-caretaker controls

| Seats | Matches | Mean score | Mean winner to last gap | Mean direct moves per city per century |
| --- | --- | --- | --- | --- |
| 2 | 16 | 69.72 → 70.86 | 0.93 → 0.66 | 9303 → 9238 |
| 4 | 16 | 69.69 → 70.40 | 1.60 → 1.73 | 11577 → 11592 |
| 8 | 16 | 69.29 → 69.83 | 3.69 → 3.47 | 13276 → 13675 |
