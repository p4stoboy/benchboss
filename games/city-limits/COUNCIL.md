# City Limits simulation results

1080 matches · 5168 city histories · 100 years each. All population totals, weighted outcomes and placements reconciled.

See [the experiment](BALANCE.md) for strategy definitions, limitations and interpretation.

## Baseline

608 matches over 304 seeds. Every field also plays in reverse seat order. Wins count outright and shared first places. Mean opponent share measures the fraction of rivals beaten, awarding half for ties.

| Script | Starts | Wins | Mean score | Opponents beaten | Final residents | Years short of funds |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 320 | 229 | 76.35 | 90.17% | 2808 | 0.00 |
| industry | 320 | 94 | 77.20 | 63.26% | 3382 | 0.00 |
| services | 320 | 61 | 75.83 | 49.52% | 3148 | 0.04 |
| growth | 320 | 58 | 75.30 | 47.75% | 2791 | 0.00 |
| balanced | 320 | 56 | 75.74 | 49.99% | 2996 | 0.06 |
| austerity | 320 | 48 | 74.67 | 41.22% | 2234 | 0.00 |
| green | 320 | 42 | 75.05 | 42.62% | 2517 | 0.00 |
| caretaker | 320 | 20 | 74.17 | 15.48% | 2258 | 0.00 |

## Wins by player count

| Script | 2 | 3 | 4 | 5 | 6 | 7 | 8 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| transit | 52 | 23 | 25 | 28 | 34 | 37 | 30 |
| industry | 25 | 5 | 10 | 11 | 13 | 13 | 17 |
| services | 29 | 8 | 4 | 8 | 4 | 2 | 6 |
| growth | 23 | 6 | 11 | 5 | 2 | 4 | 7 |
| balanced | 35 | 7 | 2 | 2 | 3 | 4 | 3 |
| austerity | 18 | 9 | 7 | 7 | 4 | 2 | 1 |
| green | 29 | 3 | 2 | 2 | 4 | 2 | 0 |
| caretaker | 13 | 3 | 3 | 1 | 0 | 0 | 0 |
| Starts per script | 56 | 24 | 32 | 40 | 48 | 56 | 64 |

## Same-seed controls

| Change | Seats | Pairs | Wins before | Wins after | Mean score change | Improved |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| no-transport | 2 | 56 | 52 | 53 | 0.23 | 29 |
| no-transport | 8 | 64 | 30 | 34 | -0.02 | 34 |
| no-flats | 2 | 56 | 52 | 51 | -0.21 | 27 |
| no-flats | 8 | 64 | 30 | 41 | 0.02 | 34 |
| cautious | 2 | 56 | 35 | 31 | -0.90 | 13 |
| cautious | 8 | 64 | 3 | 1 | -0.33 | 22 |

In 64 eight-player matches combining no-transport with cautious, the transit script without transport won 36. The cautious balanced script won 1.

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
| caretaker | 0 | 0 | 0 | 4820 | 0 | 0.00 | 0 | 850701 | 829649 | 21052 | 117473 | 105612 |
| growth | 0 | 6400 | 918 | 4807 | 1591 | -1651.85 | 0 | 1054856 | 941107 | 113749 | 131391 | 115023 |
| industry | 0 | 6400 | 0 | 4733 | 1845 | 945.78 | 0 | 997045 | 969964 | 27081 | 125795 | 117203 |
| services | 5920 | 6400 | 1673 | 4812 | 24 | 52.17 | 16155 | 852013 | 836455 | 15558 | 112631 | 103689 |
| green | 0 | 6400 | 1517 | 4798 | 823 | -580.90 | 16125 | 841518 | 831404 | 10114 | 113286 | 103045 |
| transit | 5920 | 6400 | 568 | 4838 | 831 | -818.65 | 0 | 943284 | 896782 | 46502 | 121516 | 108651 |
| austerity | 0 | 6400 | 0 | 4775 | 2189 | 5014.15 | 0 | 847152 | 823422 | 23730 | 116258 | 104013 |
| balanced | 5920 | 6400 | 2836 | 4783 | 1716 | 639.91 | 16780 | 928258 | 911163 | 17095 | 118699 | 107998 |
| All | 17760 | 44800 | 7512 | 38366 | 9019 | 3600.61 | 49060 | 7314827 | 7039946 | 274881 | 957049 | 865234 |
