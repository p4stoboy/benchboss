# City Limits council attribution

| Arm | Referee | Transit and Services scripts |
| --- | --- | --- |
| A | 1.3.0 | Original |
| B | 1.3.0 | Revised |
| C | 1.4.0 | Original |
| D | 1.4.0 | Revised |

Each arm uses the same seeds and seat orders. B and C rerun the 424 matches containing Transit or Services. The remaining 184 use A and D respectively. The two scripts change together. Script contributions for unchanged strategies such as Balanced measure their response to revised opponents.

Each start counts equally. Shared firsts count as wins. Opponents beaten gives half credit for ties. Score margin subtracts the mean rival score in the same match. Reversed seats share seeds.

The script contribution averages B − A and D − C. The rule contribution averages C − A and D − B. These two contributions sum to the total change D − A before rounding. The interaction (D − C) − (B − A) measures how the script effect changes under the new rules. Each contribution already includes half the interaction.

## All field sizes · 608 matches · 320 starts per strategy

### Wins

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 218 | 130 | 245 | 147 | -93 | 22 | -10 | -71 |
| transit | 2 | 143 | 1 | 167 | 153.5 | 11.5 | 25 | 165 |
| services | 33 | 120 | 57 | 106 | 68 | 5 | -38 | 73 |
| caretaker | 21 | 16 | 23 | 22 | -3 | 4 | 4 | 1 |
| growth | 59 | 18 | 55 | 23 | -36.5 | 0.5 | 9 | -36 |
| industry | 30 | 9 | 28 | 11 | -19 | 0 | 4 | -19 |
| green | 126 | 79 | 110 | 72 | -42.5 | -11.5 | 9 | -54 |
| austerity | 119 | 93 | 89 | 60 | -27.5 | -31.5 | -3 | -59 |

### Opponents beaten (%) · changes in percentage points

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 88.16 | 68.41 | 90.23 | 70.49 | -19.74 | 2.08 | 0.02 | -17.67 |
| transit | 7.72 | 74.03 | 6.05 | 80.40 | 70.33 | 2.35 | 8.04 | 72.68 |
| services | 30.73 | 69.34 | 46.78 | 65.53 | 28.68 | 6.12 | -19.86 | 34.81 |
| caretaker | 27.32 | 20.30 | 24.75 | 20.90 | -5.44 | -0.99 | 3.17 | -6.42 |
| growth | 51.06 | 21.22 | 49.93 | 24.70 | -27.54 | 1.18 | 4.60 | -26.36 |
| industry | 45.31 | 25.22 | 40.98 | 23.97 | -18.55 | -2.79 | 3.08 | -21.34 |
| green | 76.64 | 62.31 | 75.64 | 60.47 | -14.75 | -1.42 | -0.84 | -16.17 |
| austerity | 73.06 | 59.17 | 65.63 | 53.54 | -12.99 | -6.53 | 1.79 | -19.52 |

### Mean score margin over rivals (points)

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 0.93 | 0.43 | 0.96 | 0.43 | -0.51 | 0.02 | -0.02 | -0.50 |
| transit | -0.92 | 0.60 | -0.91 | 0.75 | 1.59 | 0.08 | 0.14 | 1.67 |
| services | -0.39 | 0.43 | -0.08 | 0.38 | 0.64 | 0.14 | -0.36 | 0.78 |
| caretaker | -0.42 | -0.63 | -0.46 | -0.62 | -0.19 | -0.02 | 0.05 | -0.21 |
| growth | -0.03 | -0.70 | -0.09 | -0.70 | -0.64 | -0.02 | 0.06 | -0.66 |
| industry | -0.12 | -0.49 | -0.19 | -0.53 | -0.35 | -0.06 | 0.03 | -0.41 |
| green | 0.57 | 0.31 | 0.51 | 0.20 | -0.28 | -0.09 | -0.05 | -0.37 |
| austerity | 0.38 | 0.05 | 0.27 | 0.08 | -0.26 | -0.04 | 0.14 | -0.30 |

## Eight seats · 64 matches · 64 starts per strategy

### Wins

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 36 | 13 | 47 | 22 | -24 | 10 | -2 | -14 |
| transit | 0 | 22 | 0 | 23 | 22.5 | 0.5 | 1 | 23 |
| services | 0 | 16 | 2 | 10 | 12 | -2 | -8 | 10 |
| caretaker | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| growth | 7 | 0 | 5 | 0 | -6 | -1 | 2 | -7 |
| industry | 0 | 0 | 0 | 1 | 0.5 | 0.5 | 1 | 1 |
| green | 10 | 6 | 6 | 5 | -2.5 | -2.5 | 3 | -5 |
| austerity | 11 | 7 | 4 | 3 | -2.5 | -5.5 | 3 | -8 |

### Opponents beaten (%) · changes in percentage points

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 88.17 | 63.39 | 93.97 | 74.78 | -21.99 | 8.59 | 5.58 | -13.39 |
| transit | 11.61 | 75.45 | 8.71 | 83.71 | 69.42 | 2.68 | 11.16 | 72.10 |
| services | 22.77 | 71.21 | 39.29 | 65.18 | 37.17 | 5.25 | -22.54 | 42.41 |
| caretaker | 27.68 | 22.77 | 22.77 | 15.40 | -6.14 | -6.14 | -2.46 | -12.28 |
| growth | 57.59 | 18.30 | 59.15 | 18.75 | -39.84 | 1.00 | -1.12 | -38.84 |
| industry | 46.43 | 29.46 | 38.62 | 29.69 | -12.95 | -3.79 | 8.04 | -16.74 |
| green | 75.67 | 64.29 | 73.66 | 59.38 | -12.83 | -3.46 | -2.90 | -16.29 |
| austerity | 70.09 | 55.13 | 63.84 | 53.13 | -12.83 | -4.13 | 4.24 | -16.96 |

### Mean score margin over rivals (points)

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 0.88 | 0.36 | 1.05 | 0.55 | -0.51 | 0.19 | 0.02 | -0.32 |
| transit | -0.73 | 0.60 | -0.78 | 0.76 | 1.43 | 0.05 | 0.20 | 1.49 |
| services | -0.54 | 0.42 | -0.22 | 0.32 | 0.75 | 0.11 | -0.41 | 0.86 |
| caretaker | -0.41 | -0.68 | -0.58 | -0.78 | -0.23 | -0.14 | 0.08 | -0.37 |
| growth | 0.10 | -0.74 | 0.14 | -0.77 | -0.88 | 0.01 | -0.07 | -0.87 |
| industry | -0.11 | -0.35 | -0.25 | -0.36 | -0.17 | -0.08 | 0.14 | -0.25 |
| green | 0.46 | 0.34 | 0.44 | 0.23 | -0.16 | -0.07 | -0.08 | -0.23 |
| austerity | 0.34 | 0.05 | 0.20 | 0.04 | -0.23 | -0.08 | 0.13 | -0.30 |

## Holdout at eight seats · 32 matches · 32 starts per strategy

### Wins

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 24 | 5 | 23 | 6 | -18 | 0 | 2 | -18 |
| transit | 0 | 9 | 0 | 11 | 10 | 1 | 2 | 11 |
| services | 0 | 8 | 0 | 11 | 9.5 | 1.5 | 3 | 11 |
| caretaker | 0 | 0 | 0 | 1 | 0.5 | 0.5 | 1 | 1 |
| growth | 1 | 0 | 1 | 0 | -1 | 0 | 0 | -1 |
| industry | 0 | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| green | 4 | 7 | 7 | 0 | -2 | -2 | -10 | -4 |
| austerity | 3 | 3 | 1 | 3 | 1 | -1 | 2 | 0 |

### Opponents beaten (%) · changes in percentage points

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 92.41 | 52.23 | 93.75 | 66.07 | -33.93 | 7.59 | 12.50 | -26.34 |
| transit | 8.48 | 74.55 | 13.39 | 79.02 | 65.85 | 4.69 | -0.45 | 70.54 |
| services | 24.55 | 70.54 | 33.48 | 73.21 | 42.86 | 5.80 | -6.25 | 48.66 |
| caretaker | 33.93 | 21.88 | 20.98 | 21.43 | -5.80 | -6.70 | 12.50 | -12.50 |
| growth | 56.70 | 16.52 | 39.29 | 16.96 | -31.25 | -8.48 | 17.86 | -39.73 |
| industry | 39.29 | 34.82 | 49.11 | 28.13 | -12.72 | 1.56 | -16.52 | -11.16 |
| green | 76.34 | 73.66 | 78.57 | 62.50 | -9.38 | -4.46 | -13.39 | -13.84 |
| austerity | 68.30 | 55.80 | 71.43 | 52.68 | -15.63 | 0.00 | -6.25 | -15.63 |

### Mean score margin over rivals (points)

| Strategy | A | B | C | D | Scripts | Rules | Interaction | Total change |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 1.03 | 0.14 | 1.09 | 0.42 | -0.78 | 0.17 | 0.22 | -0.61 |
| transit | -0.86 | 0.59 | -0.74 | 0.66 | 1.43 | 0.10 | -0.06 | 1.52 |
| services | -0.52 | 0.44 | -0.37 | 0.49 | 0.91 | 0.10 | -0.11 | 1.00 |
| caretaker | -0.44 | -0.64 | -0.56 | -0.60 | -0.12 | -0.04 | 0.17 | -0.16 |
| growth | 0.11 | -0.85 | -0.28 | -0.80 | -0.74 | -0.17 | 0.45 | -0.91 |
| industry | -0.18 | -0.23 | -0.14 | -0.41 | -0.16 | -0.07 | -0.22 | -0.23 |
| green | 0.51 | 0.47 | 0.54 | 0.29 | -0.15 | -0.07 | -0.21 | -0.23 |
| austerity | 0.34 | 0.09 | 0.46 | -0.05 | -0.38 | -0.01 | -0.25 | -0.39 |

## Policy and rule checks at eight seats

Each control uses the same 64 starts. Omissions remove chosen orders after planning under 1.3.0. The mayor can respond next turn.

| Original policy | Orders removed | Wins before → after | Opponents beaten before → after |
| --- | --- | ---: | ---: |
| services | welfare | 0 → 3 | 22.77% → 54.69% |
| services | childcare | 0 → 40 | 22.77% → 90.85% |
| transit | station, rail_pact | 0 → 0 | 11.61% → 7.37% |
| balanced | clinic, school, childcare, elder_care | 36 → 1 | 88.17% → 43.08% |
| balanced | retrofit | 36 → 26 | 88.17% → 81.47% |

Each cell shows wins and opponents beaten. Rows from B to D add rule changes in sequence with the revised scripts fixed. These increments depend on the order. The final two rows change one policy at a time under the new rules.

| Configuration | Balanced | Transit | Services |
| --- | ---: | ---: | ---: |
| B · original referee | 13 · 63.39% | 22 · 75.45% | 16 · 71.21% |
| Add routing and vehicle traffic | 12 · 63.62% | 30 · 82.37% | 10 · 66.52% |
| Add municipal fare recovery | 19 · 71.65% | 27 · 82.37% | 8 · 68.08% |
| D · add current-year welfare | 22 · 74.78% | 23 · 83.71% | 10 · 65.18% |
| C · new referee with original policies | 47 · 93.97% | 0 · 8.71% | 2 · 39.29% |
| New referee with only Transit revised | 29 · 80.58% | 26 · 86.61% | 1 · 31.25% |
| New referee with only Services revised | 30 · 83.71% | 0 · 7.37% | 23 · 80.80% |
