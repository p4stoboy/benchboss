# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 320 | 167 | 75.95 | 80.40% | 2786 | 0.00 |
| balanced | 320 | 147 | 75.99 | 70.49% | 3043 | 0.00 |
| services | 320 | 106 | 76.05 | 65.53% | 3103 | 0.03 |
| green | 320 | 72 | 75.23 | 60.47% | 2465 | 0.00 |
| austerity | 320 | 60 | 74.83 | 53.54% | 2219 | 0.00 |
| growth | 320 | 23 | 74.65 | 24.70% | 2728 | 0.00 |
| caretaker | 320 | 22 | 74.30 | 20.90% | 2171 | 0.00 |
| industry | 320 | 11 | 76.33 | 23.97% | 3035 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 46 | 13 | 21 | 24 | 19 | 21 | 23 |
| balanced | 41 | 11 | 15 | 9 | 19 | 30 | 22 |
| services | 35 | 13 | 11 | 14 | 14 | 9 | 10 |
| green | 36 | 9 | 7 | 7 | 8 | 0 | 5 |
| austerity | 27 | 11 | 8 | 7 | 2 | 2 | 3 |
| growth | 15 | 4 | 0 | 1 | 1 | 2 | 0 |
| caretaker | 15 | 2 | 2 | 2 | 1 | 0 | 0 |
| industry | 9 | 1 | 0 | 0 | 0 | 0 | 1 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 46 | 51 | 1.28 | 46 |
| no-transport | 8 | 64 | 23 | 42 | 0.25 | 37 |
| no-flats | 2 | 56 | 46 | 47 | 0.00 | 27 |
| no-flats | 8 | 64 | 23 | 22 | -0.09 | 29 |
| cautious | 2 | 56 | 41 | 38 | -0.80 | 18 |
| cautious | 8 | 64 | 22 | 9 | -0.47 | 17 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 39. The cautious balanced script won 10.

## All-caretaker controls

| Seats | Seeds | Mean score | Mean gross direct moves per city | Mean winner to last gap |
| --- | ---: | ---: | ---: | ---: |
| 2 | 16 | 71.14 | 9004 | 0.72 |
| 4 | 16 | 70.32 | 11872 | 2.04 |
| 8 | 16 | 69.73 | 13527 | 3.94 |

## Council and civic activity

Totals over baseline starts only. Agreements count signatories. Open cases are measured at year 100. Outreach counts funded city-years. Net payments are sponsor receipts less dues, in credits.

| Script | Letters | Diary entries | Agreements | Offers | Signed | Net payments | Outreach | Crimes | Solved | Open | Fires | Contained |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| caretaker | 0 | 0 | 0 | 4820 | 0 | 0.00 | 0 | 847222 | 826834 | 20388 | 117165 | 105190 |
| growth | 0 | 6400 | 920 | 4807 | 1589 | -1657.71 | 0 | 1004610 | 911180 | 93430 | 130062 | 116144 |
| industry | 0 | 6400 | 0 | 4733 | 1842 | 925.51 | 0 | 953209 | 945320 | 7889 | 125785 | 115274 |
| services | 5920 | 6400 | 1680 | 4812 | 29 | 63.39 | 15710 | 846259 | 832703 | 13556 | 113064 | 103989 |
| green | 0 | 6400 | 1520 | 4798 | 829 | -569.14 | 15970 | 835470 | 824624 | 10846 | 113451 | 103067 |
| transit | 5920 | 6400 | 570 | 4838 | 866 | -740.07 | 0 | 932276 | 892485 | 39791 | 121551 | 109085 |
| austerity | 0 | 6400 | 0 | 4775 | 2189 | 4998.86 | 0 | 842682 | 821011 | 21671 | 116177 | 104116 |
| balanced | 5920 | 6400 | 2850 | 4783 | 1694 | 609.22 | 16745 | 925972 | 909002 | 16970 | 119037 | 108192 |
| All | 17760 | 44800 | 7540 | 38366 | 9038 | 3630.07 | 48425 | 7187700 | 6963159 | 224541 | 956292 | 865057 |
