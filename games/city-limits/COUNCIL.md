# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 320 | 218 | 76.56 | 88.16% | 3223 | 0.03 |
| green | 320 | 126 | 75.73 | 76.64% | 2567 | 0.00 |
| austerity | 320 | 119 | 75.34 | 73.06% | 2422 | 0.00 |
| growth | 320 | 59 | 75.41 | 51.06% | 3053 | 0.00 |
| services | 320 | 33 | 75.34 | 30.73% | 2943 | 4.00 |
| industry | 320 | 30 | 76.56 | 45.31% | 3049 | 0.00 |
| caretaker | 320 | 21 | 74.65 | 27.32% | 2332 | 0.00 |
| transit | 320 | 2 | 75.29 | 7.72% | 2934 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| balanced | 51 | 18 | 23 | 26 | 29 | 35 | 36 |
| green | 41 | 15 | 14 | 14 | 16 | 16 | 10 |
| austerity | 43 | 11 | 16 | 19 | 11 | 8 | 11 |
| growth | 26 | 10 | 5 | 3 | 6 | 2 | 7 |
| services | 19 | 7 | 3 | 0 | 1 | 3 | 0 |
| industry | 24 | 1 | 3 | 1 | 1 | 0 | 0 |
| caretaker | 18 | 2 | 0 | 1 | 0 | 0 | 0 |
| transit | 2 | 0 | 0 | 0 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 2 | 0 | -0.11 | 25 |
| no-transport | 8 | 64 | 0 | 0 | -0.17 | 24 |
| no-flats | 2 | 56 | 2 | 5 | 0.29 | 38 |
| no-flats | 8 | 64 | 0 | 0 | 0.20 | 41 |
| cautious | 2 | 56 | 51 | 46 | -1.23 | 7 |
| cautious | 8 | 64 | 36 | 28 | -0.41 | 20 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 0. The cautious balanced script won 29.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 70.86 | 9238 | 0.66 |
| 4 | 16 | 70.40 | 11592 | 1.73 |
| 8 | 16 | 69.83 | 13675 | 3.47 |

## Council and civic activity

Totals over baseline starts only. Agreements count signatories. Open cases are measured at year 100. Outreach counts funded city-years. Net payments are sponsor receipts less dues, in credits.

| Script | Letters | Diary entries | Agreements | Offers | Signed | Net payments | Outreach | Crimes | Solved | Open | Fires | Contained |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| caretaker | 0 | 0 | 0 | 4820 | 0 | 0.00 | 0 | 861437 | 843473 | 17964 | 119095 | 107200 |
| growth | 0 | 6400 | 907 | 4807 | 1592 | -1649.12 | 0 | 1018481 | 941397 | 77084 | 132850 | 119510 |
| industry | 0 | 6400 | 0 | 4733 | 1845 | 925.78 | 0 | 949461 | 942702 | 6759 | 126341 | 115945 |
| services | 5920 | 6400 | 1548 | 4812 | 23 | 53.98 | 8600 | 821766 | 820900 | 866 | 120695 | 112297 |
| green | 0 | 6400 | 1461 | 4798 | 812 | -604.98 | 15630 | 849453 | 841310 | 8143 | 115127 | 104925 |
| transit | 5920 | 6400 | 608 | 4838 | 858 | -775.64 | 0 | 980109 | 950527 | 29582 | 130329 | 118306 |
| austerity | 0 | 6400 | 0 | 4775 | 2189 | 5028.16 | 0 | 857029 | 838583 | 18446 | 117982 | 106453 |
| balanced | 5920 | 6400 | 2816 | 4783 | 1702 | 647.89 | 16380 | 939665 | 927057 | 12608 | 120451 | 109873 |
| All | 17760 | 44800 | 7340 | 38366 | 9021 | 3626.07 | 40610 | 7277401 | 7105949 | 171452 | 982870 | 894509 |
