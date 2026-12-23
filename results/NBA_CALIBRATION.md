# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 12913 graded picks over 22 days (2026-11-17 to 2026-12-22). Voids (did not play) are left out. Updated 2026-12-23T21:07:28.027Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 188 | 52.6% | 54.9% | 54.8% | -3.0% |
| 55-60% | 239 | 57.6% | 59.4% | 55.6% | -8.9% |
| 60-65% | 305 | 62.5% | 63.5% | 62.0% | -5.4% |
| 65-70% | 430 | 67.6% | 68.8% | 68.6% | -1.7% |
| 70-75% | 698 | 72.7% | 74.5% | 77.2% | 2.1% |
| 75-80% | 1291 | 77.7% | 80.1% | 80.5% | -0.8% |
| 80-85% | 2248 | 82.7% | 84.6% | 84.5% | -1.1% |
| 85-90% | 3081 | 87.6% | 88.5% | 88.0% | -1.2% |
| 90-100% | 2984 | 92.8% | 91.6% | 90.6% | -1.7% |

Brier score (lower is better): model 0.1347, market price 0.1325, blend 25% model 0.1326.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 975 | 71.7% | 71.2% | 71.6% | -1.4% |
| +EV (30-65c, EV 3%+) | 373 | 63.8% | 55.2% | 58.2% | 2.0% |
|   +EV flagged by the filter | 47 | 47.1% | 39.2% | 42.6% | 7.1% |
|   +EV kept by the filter | 326 | 66.2% | 57.5% | 60.4% | 1.3% |
|   30-65c, EV 0-3% | 89 | 57.5% | 55.0% | 47.2% | -18.5% |
|   30-65c, EV 3-8% | 123 | 61.5% | 56.7% | 56.1% | -6.3% |
|   30-65c, EV 8-15% | 132 | 63.7% | 55.7% | 56.8% | -0.4% |
|   30-65c, EV 15-up | 119 | 66.5% | 52.9% | 62.2% | 13.9% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1757 | 65.8% | 66.8% | 68.2% | 1.0% |
| points Under | 1726 | 84.9% | 86.2% | 85.0% | -2.3% |
| rebounds Over | 1715 | 75.6% | 77.0% | 75.6% | -4.3% |
| rebounds Under | 1693 | 81.4% | 82.9% | 83.7% | 0.0% |
| assists Over | 1533 | 63.9% | 64.3% | 66.3% | 0.2% |
| assists Under | 1476 | 80.4% | 82.4% | 81.3% | -3.6% |
| threes Over | 1501 | 72.1% | 72.9% | 72.6% | -1.8% |
| threes Under | 1512 | 86.8% | 89.0% | 88.0% | -1.9% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
