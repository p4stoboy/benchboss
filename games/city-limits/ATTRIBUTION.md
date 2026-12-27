# City Limits council attribution

| Arm | Referee | Balanced and Services scripts |
| --- | --- | --- |
| A | `d47facc` | `adaptive` |
| B | `d47facc` | `responsive` |
| C | Updated | `adaptive` |
| D | Updated | `responsive` |

Each arm uses the same seeds and seat orders. B and C rerun the 452 matches containing Balanced or Services. The remaining 156 use A and D respectively. Script contributions for unchanged strategies such as Transit measure their response to revised opponents.

Each start counts equally. Shared firsts count as wins. Opponents beaten gives half credit for ties. Score margin subtracts the mean rival score in the same match. Reversed seats share seeds.

The script contribution averages B − A and D − C. The rule contribution averages C − A and D − B. These two contributions sum to the total change D − A before rounding. The interaction (D − C) − (B − A) measures how the script effect changes under the new rules. Each contribution already includes half the interaction.

## All field sizes · 608 matches · 320 starts per strategy

### Wins

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 229 | 196 | 227 | 184 | -38 | -7 | -10 | -45 |
| balanced | 56 | 85 | 67 | 92 | 27 | 9 | -4 | 36 |
| services | 61 | 150 | 77 | 162 | 87 | 14 | -4 | 101 |
| caretaker | 20 | 16 | 19 | 16 | -3.5 | -0.5 | 1 | -4 |
| growth | 58 | 52 | 55 | 47 | -7 | -4 | -2 | -11 |
| industry | 94 | 57 | 96 | 57 | -38 | 1 | -2 | -37 |
| green | 42 | 23 | 33 | 24 | -14 | -4 | 10 | -18 |
| austerity | 48 | 29 | 34 | 26 | -13.5 | -8.5 | 11 | -22 |

### Opponents beaten (%) · changes in percentage points

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 90.17 | 85.61 | 88.86 | 83.20 | -5.11 | -1.86 | -1.09 | -6.97 |
| balanced | 49.99 | 67.22 | 53.35 | 68.74 | 16.32 | 2.44 | -1.84 | 18.76 |
| services | 49.52 | 78.46 | 59.89 | 81.32 | 25.19 | 6.61 | -7.52 | 31.80 |
| caretaker | 15.48 | 9.08 | 12.38 | 8.02 | -5.38 | -2.08 | 2.05 | -7.46 |
| growth | 47.75 | 47.16 | 47.20 | 46.78 | -0.50 | -0.47 | 0.17 | -0.96 |
| industry | 63.26 | 50.88 | 64.12 | 53.32 | -11.59 | 1.65 | 1.59 | -9.94 |
| green | 42.62 | 30.81 | 38.09 | 30.49 | -9.70 | -2.42 | 4.21 | -12.12 |
| austerity | 41.22 | 30.78 | 36.12 | 28.12 | -9.22 | -3.88 | 2.44 | -13.10 |

### Mean score margin over rivals (points)

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 1.00 | 0.86 | 0.94 | 0.83 | -0.13 | -0.04 | 0.03 | -0.17 |
| balanced | -0.04 | 0.44 | 0.10 | 0.52 | 0.45 | 0.11 | -0.06 | 0.56 |
| services | 0.06 | 0.72 | 0.26 | 0.77 | 0.59 | 0.12 | -0.14 | 0.71 |
| caretaker | -0.92 | -1.27 | -1.10 | -1.41 | -0.33 | -0.16 | 0.04 | -0.49 |
| growth | -0.12 | -0.08 | -0.15 | -0.07 | 0.06 | -0.01 | 0.03 | 0.05 |
| industry | 0.35 | 0.16 | 0.37 | 0.21 | -0.18 | 0.03 | 0.03 | -0.14 |
| green | -0.12 | -0.38 | -0.14 | -0.30 | -0.21 | 0.03 | 0.09 | -0.18 |
| austerity | -0.20 | -0.44 | -0.28 | -0.54 | -0.25 | -0.09 | -0.02 | -0.33 |

## Transit against Balanced and Services

Only matches containing both mayors count, across all field sizes. Each outcome contributes its weighted mean difference in score points. Positive values favour Transit. The outcomes sum to the margin before rounding.

| Transit minus rival | Balanced A | Balanced D | Services A | Services D |
| --- | ---: | ---: | ---: | ---: |
| Shared starts | 208 | 208 | 216 | 216 |
| Transit ahead | 193 | 154 | 191 | 116 |
| Ties | 0 | 0 | 0 | 0 |
| Mean margin | 0.93 | 0.28 | 0.78 | 0.03 |
| Housing | -0.12 | -0.14 | -0.12 | -0.35 |
| Livelihoods | -0.25 | -0.36 | -0.57 | -0.94 |
| Healthcare | 0.00 | 0.49 | 0.38 | 0.93 |
| Education | 0.67 | 0.00 | -0.08 | 0.01 |
| Mobility | 0.10 | -0.03 | -0.17 | -0.34 |
| Safety | 0.06 | 0.07 | 0.12 | 0.42 |
| Utilities | -0.02 | -0.01 | 0.00 | -0.02 |
| Culture | 0.16 | 0.25 | 0.35 | 0.37 |
| Environment | 0.09 | 0.13 | 0.49 | 0.23 |
| Growth | -0.28 | -0.40 | -0.31 | -0.61 |
| Finances | 0.29 | 0.10 | 0.43 | 0.09 |
| Life expectancy | 0.07 | 0.15 | 0.23 | 0.28 |
| Sustainability | 0.17 | 0.06 | 0.06 | 0.03 |
| Retention | 0.00 | -0.03 | -0.03 | -0.06 |

## Eight seats · 64 matches · 64 starts per strategy

### Wins

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 30 | 30 | 40 | 28 | -6 | 4 | -12 | -2 |
| balanced | 3 | 5 | 3 | 7 | 3 | 1 | 2 | 4 |
| services | 6 | 24 | 5 | 25 | 19 | 0 | 2 | 19 |
| caretaker | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| growth | 7 | 0 | 3 | 2 | -4 | -1 | 6 | -5 |
| industry | 17 | 5 | 11 | 2 | -10.5 | -4.5 | 3 | -15 |
| green | 0 | 0 | 2 | 0 | -1 | 1 | -2 | 0 |
| austerity | 1 | 0 | 0 | 0 | -0.5 | -0.5 | 1 | -1 |

### Opponents beaten (%) · changes in percentage points

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 88.39 | 81.92 | 88.39 | 82.14 | -6.36 | 0.11 | 0.22 | -6.25 |
| balanced | 46.65 | 69.87 | 54.02 | 70.54 | 19.87 | 4.02 | -6.70 | 23.88 |
| services | 52.46 | 81.70 | 60.27 | 83.71 | 26.34 | 4.91 | -5.80 | 31.25 |
| caretaker | 8.71 | 2.90 | 5.58 | 2.46 | -4.46 | -1.79 | 2.68 | -6.25 |
| growth | 52.46 | 42.63 | 49.11 | 50.45 | -4.24 | 2.23 | 11.16 | -2.01 |
| industry | 71.65 | 59.15 | 71.65 | 57.81 | -13.17 | -0.67 | -1.34 | -13.84 |
| green | 42.63 | 31.47 | 38.84 | 27.46 | -11.27 | -3.91 | -0.22 | -15.18 |
| austerity | 37.05 | 30.36 | 32.14 | 25.45 | -6.70 | -4.91 | 0.00 | -11.61 |

### Mean score margin over rivals (points)

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 0.90 | 0.78 | 0.83 | 0.78 | -0.09 | -0.04 | 0.07 | -0.13 |
| balanced | -0.07 | 0.47 | 0.14 | 0.54 | 0.48 | 0.14 | -0.14 | 0.61 |
| services | 0.04 | 0.79 | 0.23 | 0.79 | 0.65 | 0.09 | -0.19 | 0.75 |
| caretaker | -0.93 | -1.40 | -1.14 | -1.45 | -0.39 | -0.14 | 0.16 | -0.53 |
| growth | 0.00 | -0.05 | 0.00 | 0.10 | 0.02 | 0.08 | 0.16 | 0.10 |
| industry | 0.52 | 0.21 | 0.44 | 0.22 | -0.27 | -0.04 | 0.08 | -0.31 |
| green | -0.12 | -0.37 | -0.17 | -0.40 | -0.24 | -0.05 | 0.02 | -0.29 |
| austerity | -0.36 | -0.44 | -0.33 | -0.57 | -0.17 | -0.05 | -0.16 | -0.21 |

## Operating measurements at eight seats

Means at years 5, 10, …, 100 across 64 matches per side. Transport counts only new bus and metro lines. Seats include both directions. Factories include starter sites. Homes count dwellings, including vacancies. Funded sites are health, education or safety expansions with positive municipal spend. Unstaffed sites have zero hires.

| Mayor | Per sampled year | A | D |
| --- | --- | ---: | ---: |
| transit | Funded sites | 4.38 | 4.43 |
| transit | Unstaffed sites | 0.96 | 0.80 |
| transit | Credits spent on unstaffed sites | 0.42 | 0.35 |
| balanced | Funded sites | 6.48 | 6.78 |
| balanced | Unstaffed sites | 1.09 | 0.50 |
| balanced | Credits spent on unstaffed sites | 0.48 | 0.22 |
| services | Funded sites | 10.62 | 11.42 |
| services | Unstaffed sites | 2.24 | 0.78 |
| services | Credits spent on unstaffed sites | 0.99 | 0.34 |
| transit | Bus and metro lines | 2.12 | 2.25 |
| transit | Powered seats | 166.65 | 183.85 |
| transit | Boardings | 38.27 | 39.17 |
| transit | Power units | 18.92 | 20.89 |
| transit | Staff | 2.74 | 3.04 |
| transit | Operating credits | 0.69 | 0.73 |
| growth | Available homes | 1190.38 | 1202.60 |
| growth | Serviced homes | 1183.96 | 1201.12 |
| growth | Homes without full service | 6.42 | 1.48 |
| industry | Factory capacity | 520.00 | 520.00 |
| industry | Factory jobs filled | 410.27 | 414.08 |
| industry | Freight units shipped | 158.91 | 159.98 |

## Holdout at eight seats · 32 matches · 32 starts per strategy

### Wins

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 17 | 17 | 15 | 8 | -3.5 | -5.5 | -7 | -9 |
| balanced | 4 | 2 | 4 | 2 | -2 | 0 | 0 | -2 |
| services | 3 | 10 | 2 | 17 | 11 | 3 | 8 | 14 |
| caretaker | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| growth | 3 | 2 | 3 | 2 | -1 | 0 | 0 | -1 |
| industry | 4 | 0 | 8 | 3 | -4.5 | 3.5 | -1 | -1 |
| green | 1 | 1 | 0 | 0 | 0 | -1 | 0 | -1 |
| austerity | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |

### Opponents beaten (%) · changes in percentage points

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 90.63 | 86.61 | 81.70 | 78.13 | -3.79 | -8.71 | 0.45 | -12.50 |
| balanced | 52.68 | 66.52 | 62.05 | 68.75 | 10.27 | 5.80 | -7.14 | 16.07 |
| services | 53.12 | 81.25 | 55.80 | 87.95 | 30.13 | 4.69 | 4.02 | 34.82 |
| caretaker | 6.70 | 1.79 | 3.12 | 0.89 | -3.57 | -2.23 | 2.68 | -5.80 |
| growth | 51.79 | 40.63 | 52.68 | 54.46 | -4.69 | 7.37 | 12.95 | 2.68 |
| industry | 68.30 | 54.91 | 79.02 | 59.37 | -16.52 | 7.59 | -6.25 | -8.93 |
| green | 46.87 | 39.29 | 35.27 | 28.13 | -7.37 | -11.38 | 0.45 | -18.75 |
| austerity | 29.91 | 29.02 | 30.36 | 22.32 | -4.46 | -3.13 | -7.14 | -7.59 |

### Mean score margin over rivals (points)

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 0.94 | 0.85 | 0.69 | 0.65 | -0.07 | -0.23 | 0.05 | -0.30 |
| balanced | 0.00 | 0.43 | 0.28 | 0.46 | 0.31 | 0.16 | -0.24 | 0.46 |
| services | 0.05 | 0.72 | 0.23 | 0.88 | 0.66 | 0.16 | -0.02 | 0.83 |
| caretaker | -1.02 | -1.42 | -1.33 | -1.48 | -0.28 | -0.19 | 0.25 | -0.47 |
| growth | 0.05 | -0.14 | 0.16 | 0.14 | -0.10 | 0.20 | 0.17 | 0.09 |
| industry | 0.38 | 0.17 | 0.62 | 0.27 | -0.28 | 0.17 | -0.15 | -0.11 |
| green | -0.06 | -0.23 | -0.27 | -0.40 | -0.15 | -0.19 | 0.05 | -0.34 |
| austerity | -0.35 | -0.37 | -0.36 | -0.52 | -0.09 | -0.08 | -0.13 | -0.17 |

### Transit on holdout seeds, full plan → omit new transport

| Arm | Wins | Mean score | Δ score |
| --- | ---: | ---: | ---: |
| A | 17 → 16 | 76.62 → 76.63 | 0.00 |
| D | 8 → 12 | 77.85 → 77.83 | -0.01 |

## Rule and policy controls at eight seats

Each control uses the same 64 starts.

### Changing one rule with the original scripts

Cells show wins and the share of opponents beaten. College combines both applicant groups in one queue. Safety counts open cases from previous years.

| Strategy | A · original rules | College only | Safety only | C · both changes |
| --- | ---: | ---: | ---: | ---: |
| transit | 30 · 88.39% | 37 · 88.17% | 28 · 84.15% | 40 · 88.39% |
| balanced | 3 · 46.65% | 7 · 54.46% | 6 · 48.88% | 3 · 54.02% |
| services | 6 · 52.46% | 5 · 57.14% | 8 · 56.70% | 5 · 60.27% |
| caretaker | 0 · 8.71% | 0 · 2.90% | 0 · 10.94% | 0 · 5.58% |
| growth | 7 · 52.46% | 5 · 56.25% | 3 · 45.76% | 3 · 49.11% |
| industry | 17 · 71.65% | 10 · 71.87% | 16 · 65.40% | 11 · 71.65% |
| green | 0 · 42.63% | 0 · 39.51% | 2 · 45.76% | 2 · 38.84% |
| austerity | 1 · 37.05% | 0 · 29.69% | 1 · 42.41% | 0 · 32.14% |

### Removing specific orders from A

Omissions remove orders after planning, leaving the slot unused for that turn. All mayors can adapt later. Positive changes favour omitting those orders. Mobility and finances show contributions to the mean score in points.

| Policy | Orders removed | Wins | Opponents beaten | Δ score | Δ mobility | Δ finances |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| transit | income_tax | 30 → 30 | 88.39% → 81.03% | -0.08 | 0.01 | -0.05 |
| services | income_tax | 6 → 3 | 52.46% → 51.34% | -0.01 | 0.01 | -0.05 |
| transit | park | 30 → 20 | 88.39% → 76.56% | -0.28 | 0.03 | -0.02 |
| transit | retrofit | 30 → 24 | 88.39% → 80.36% | -0.27 | 0.03 | -0.01 |
| transit | fare_relief | 30 → 28 | 88.39% → 88.84% | 0.04 | 0.02 | -0.01 |
| transit | school | 30 → 4 | 88.39% → 60.27% | -0.63 | -0.06 | 0.08 |
| transit | elder_care | 30 → 24 | 88.39% → 79.02% | -0.15 | -0.21 | 0.22 |
| balanced | flats | 3 → 6 | 46.65% → 58.93% | 0.34 | 0.05 | -0.02 |
| balanced | rail_pact, station | 3 → 5 | 46.65% → 53.13% | 0.20 | 0.00 | 0.09 |
| balanced | care_pact | 3 → 4 | 46.65% → 49.33% | 0.10 | 0.00 | 0.03 |
| services | welfare | 6 → 6 | 52.46% → 47.54% | -0.07 | -0.02 | -0.15 |
| services | community_outreach | 6 → 5 | 52.46% → 58.93% | 0.22 | 0.00 | 0.06 |
| services | field_clinic | 6 → 4 | 52.46% → 48.88% | 0.06 | 0.01 | 0.02 |

### Changing one script under the updated rules

Each cell shows wins and the share of opponents beaten. C keeps the original scripts. The next two rows each update one script. D updates both.

| Configuration | Transit | Balanced | Services |
| --- | ---: | ---: | ---: |
| C · original scripts | 40 · 88.39% | 3 · 54.02% | 5 · 60.27% |
| Balanced only | 24 · 81.47% | 19 · 78.79% | 4 · 56.03% |
| Services only | 27 · 81.47% | 1 · 52.23% | 30 · 88.39% |
| D · updated scripts | 28 · 82.14% | 7 · 70.54% | 25 · 83.71% |

### Removing all new transport orders

Only Transit omits the transport orders. Its starter network stays in place. Each row compares the full plan with the omission under the same rules and scripts.

| Arm | Wins | Mean score | Δ score | Δ mobility | Δ finances |
| --- | ---: | ---: | ---: | ---: | ---: |
| A | 30 → 34 | 76.48 → 76.46 | -0.02 | -0.07 | 0.15 |
| B | 30 → 15 | 77.24 → 77.12 | -0.11 | -0.07 | 0.11 |
| C | 40 → 22 | 77.11 → 77.00 | -0.11 | -0.06 | 0.10 |
| D | 28 → 9 | 77.95 → 77.70 | -0.25 | -0.07 | 0.06 |

The same attribution formula applies to the advantage of skipping transport. Negative contributions narrow that advantage.

| Omission effect | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Wins | 4 | -15 | -18 | -19 | -10 | -13 | 18 | -23 |
| Mean score | -0.02 | -0.11 | -0.11 | -0.25 | -0.12 | -0.11 | -0.05 | -0.23 |
