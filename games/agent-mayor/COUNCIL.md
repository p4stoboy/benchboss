# Agent Mayor simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 320 | 184 | 77.66 | 83.20% | 2968 | 0.00 |
| services | 320 | 162 | 78.27 | 81.32% | 3514 | 0.00 |
| balanced | 320 | 92 | 77.55 | 68.74% | 3264 | 0.03 |
| industry | 320 | 57 | 78.24 | 53.32% | 3320 | 0.00 |
| growth | 320 | 47 | 76.56 | 46.78% | 2893 | 0.00 |
| austerity | 320 | 26 | 75.66 | 28.12% | 2361 | 0.00 |
| green | 320 | 24 | 76.15 | 30.49% | 2586 | 0.00 |
| caretaker | 320 | 16 | 74.96 | 8.02% | 2334 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 50 | 18 | 20 | 18 | 24 | 26 | 28 |
| services | 43 | 13 | 16 | 20 | 23 | 22 | 25 |
| balanced | 37 | 14 | 8 | 10 | 8 | 8 | 7 |
| industry | 26 | 7 | 8 | 7 | 4 | 3 | 2 |
| growth | 23 | 3 | 5 | 6 | 3 | 5 | 2 |
| austerity | 19 | 2 | 4 | 1 | 0 | 0 | 0 |
| green | 14 | 5 | 1 | 2 | 2 | 0 | 0 |
| caretaker | 12 | 2 | 2 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 50 | 48 | 0.21 | 33 |
| no-transport | 8 | 64 | 28 | 9 | -0.25 | 22 |
| no-flats | 2 | 56 | 50 | 44 | -0.19 | 29 |
| no-flats | 8 | 64 | 28 | 29 | 0.05 | 33 |
| cautious | 2 | 56 | 37 | 23 | -0.96 | 11 |
| cautious | 8 | 64 | 7 | 0 | -0.99 | 7 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 18. The cautious balanced script won 1.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 70.98 | 9108 | 0.71 |
| 4 | 16 | 70.35 | 11765 | 2.56 |
| 8 | 16 | 69.85 | 13431 | 3.16 |

## Council and civic activity

Totals over baseline starts only. Agreements count signatories. Open cases are measured at year 100. Outreach counts funded city-years. Net payments are sponsor receipts less dues, in credits.

| Script | Letters | Diary entries | Agreements | Offers | Signed | Net payments | Outreach | Crimes | Solved | Open | Fires | Contained |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| caretaker | 0 | 0 | 0 | 4820 | 0 | 0.00 | 0 | 858261 | 842037 | 16224 | 120006 | 107968 |
| growth | 0 | 6400 | 920 | 4807 | 1584 | -1666.97 | 0 | 1059368 | 967649 | 91719 | 134649 | 119429 |
| industry | 0 | 6400 | 0 | 4733 | 1844 | 958.75 | 0 | 989957 | 972055 | 17902 | 126697 | 118254 |
| services | 5920 | 6400 | 1679 | 4812 | 2 | 4.64 | 14550 | 880695 | 877259 | 3436 | 118739 | 109662 |
| green | 0 | 6400 | 1520 | 4798 | 816 | -595.04 | 15780 | 845694 | 838232 | 7462 | 115927 | 105750 |
| transit | 5920 | 6400 | 570 | 4838 | 833 | -810.38 | 0 | 947345 | 916427 | 30918 | 123825 | 111639 |
| austerity | 0 | 6400 | 0 | 4775 | 2189 | 5030.70 | 0 | 854291 | 837798 | 16493 | 119052 | 107153 |
| balanced | 5920 | 6400 | 2849 | 4783 | 1690 | 591.78 | 15640 | 929100 | 921966 | 7134 | 119026 | 108958 |
| All | 17760 | 44800 | 7538 | 38366 | 8958 | 3513.47 | 45970 | 7364711 | 7173423 | 191288 | 977921 | 888813 |
