# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 16942 graded picks over 27 days (2026-11-17 to 2026-12-29). Voids (did not play) are left out. Updated 2026-12-30T20:52:06.185Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 236 | 52.6% | 54.5% | 53.4% | -5.1% |
| 55-60% | 318 | 57.6% | 59.0% | 57.9% | -4.1% |
| 60-65% | 407 | 62.6% | 63.4% | 62.4% | -4.2% |
| 65-70% | 563 | 67.6% | 69.0% | 67.1% | -4.4% |
| 70-75% | 895 | 72.7% | 74.4% | 76.0% | 0.6% |
| 75-80% | 1666 | 77.7% | 80.1% | 79.8% | -1.7% |
| 80-85% | 2905 | 82.7% | 84.5% | 84.6% | -0.9% |
| 85-90% | 4040 | 87.6% | 88.4% | 87.8% | -1.4% |
| 90-100% | 3971 | 92.8% | 91.6% | 90.7% | -1.5% |

Brier score (lower is better): model 0.1349, market price 0.1325, blend 25% model 0.1326.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1275 | 71.8% | 71.1% | 70.3% | -3.2% |
| +EV (30-65c, EV 3%+) | 483 | 63.8% | 55.2% | 58.2% | 2.2% |
|   +EV flagged by the filter | 52 | 47.3% | 39.4% | 44.2% | 9.8% |
|   +EV kept by the filter | 431 | 65.8% | 57.1% | 59.9% | 1.3% |
|   30-65c, EV 0-3% | 113 | 57.2% | 54.7% | 52.2% | -8.9% |
|   30-65c, EV 3-8% | 164 | 61.4% | 56.6% | 57.9% | -2.0% |
|   30-65c, EV 8-15% | 172 | 63.5% | 55.5% | 57.0% | 0.7% |
|   30-65c, EV 15-up | 169 | 68.6% | 52.4% | 58.0% | 6.9% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2302 | 65.8% | 66.6% | 67.1% | -0.9% |
| points Under | 2266 | 84.6% | 86.0% | 85.0% | -1.9% |
| rebounds Over | 2260 | 75.6% | 77.0% | 75.6% | -4.8% |
| rebounds Under | 2231 | 81.2% | 82.7% | 83.1% | -1.3% |
| assists Over | 2014 | 63.6% | 64.0% | 65.7% | -0.1% |
| assists Under | 1944 | 80.6% | 82.5% | 81.5% | -3.7% |
| threes Over | 1952 | 72.0% | 72.6% | 72.4% | -1.6% |
| threes Under | 1973 | 86.8% | 88.8% | 88.2% | -1.0% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
