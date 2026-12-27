# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| green | 320 | 211 | 75.53 | 88.04% | 2678 | 0.00 |
| balanced | 320 | 169 | 75.85 | 83.60% | 3372 | 0.10 |
| services | 320 | 125 | 74.95 | 77.00% | 2834 | 7.61 |
| austerity | 320 | 39 | 74.20 | 57.15% | 2467 | 0.00 |
| industry | 320 | 29 | 74.98 | 34.49% | 3396 | 0.00 |
| transit | 320 | 25 | 74.23 | 35.81% | 2879 | 0.00 |
| caretaker | 320 | 10 | 73.26 | 23.91% | 2400 | 0.00 |
| growth | 320 | 0 | 70.88 | 0.00% | 2772 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| green | 44 | 18 | 17 | 23 | 31 | 36 | 42 |
| balanced | 39 | 15 | 23 | 24 | 23 | 24 | 21 |
| services | 52 | 22 | 20 | 17 | 10 | 4 | 0 |
| austerity | 31 | 4 | 3 | 0 | 0 | 0 | 1 |
| industry | 26 | 3 | 0 | 0 | 0 | 0 | 0 |
| transit | 24 | 1 | 0 | 0 | 0 | 0 | 0 |
| caretaker | 8 | 1 | 1 | 0 | 0 | 0 | 0 |
| growth | 0 | 0 | 0 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 24 | 20 | -0.40 | 11 |
| no-transport | 8 | 64 | 0 | 0 | -0.22 | 25 |
| no-flats | 2 | 56 | 24 | 26 | 1.29 | 52 |
| no-flats | 8 | 64 | 0 | 0 | 0.67 | 60 |
| cautious | 2 | 56 | 39 | 41 | -0.90 | 10 |
| cautious | 8 | 64 | 21 | 19 | -0.41 | 19 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 0. The cautious balanced script won 14.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 69.72 | 9303 | 0.93 |
| 4 | 16 | 69.69 | 11577 | 1.60 |
| 8 | 16 | 69.29 | 13276 | 3.69 |

## Council and civic activity

Totals over baseline starts only. Agreements count signatories. Open cases are measured at year 100. Outreach counts funded city-years. Net payments are sponsor receipts less dues, in credits.

| Script | Letters | Diary entries | Agreements | Offers | Signed | Net payments | Outreach | Crimes | Solved | Open | Fires | Contained |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| caretaker | 0 | 0 | 0 | 4820 | 0 | 0.00 | 0 | 852660 | 834865 | 17795 | 116843 | 105202 |
| growth | 0 | 6400 | 890 | 4807 | 1581 | -1677.30 | 0 | 1080835 | 949459 | 131376 | 139827 | 121637 |
| industry | 0 | 6400 | 0 | 4733 | 1859 | 979.70 | 0 | 972754 | 960912 | 11842 | 124666 | 114420 |
| services | 5920 | 6400 | 1395 | 4812 | 120 | 287.12 | 6305 | 775657 | 775256 | 401 | 121038 | 112607 |
| green | 0 | 6400 | 1369 | 4798 | 831 | -563.84 | 15945 | 849087 | 839467 | 9620 | 112903 | 102904 |
| transit | 5920 | 6400 | 608 | 4838 | 863 | -753.24 | 0 | 946294 | 934179 | 12115 | 131687 | 119329 |
| austerity | 0 | 6400 | 0 | 4775 | 2189 | 5015.69 | 0 | 847555 | 827648 | 19907 | 114526 | 102810 |
| balanced | 5920 | 6400 | 2780 | 4783 | 1682 | 550.19 | 16640 | 949450 | 933183 | 16267 | 117987 | 107763 |
| All | 17760 | 44800 | 7042 | 38366 | 9125 | 3838.32 | 38890 | 7274292 | 7054969 | 219323 | 979477 | 886672 |
