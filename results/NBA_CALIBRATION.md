# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 14918 graded picks over 24 days (2026-11-17 to 2026-12-25). Voids (did not play) are left out. Updated 2026-12-26T19:04:44.296Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 212 | 52.6% | 54.7% | 52.8% | -6.7% |
| 55-60% | 277 | 57.5% | 59.0% | 58.1% | -3.6% |
| 60-65% | 358 | 62.6% | 63.3% | 62.0% | -5.0% |
| 65-70% | 498 | 67.6% | 68.9% | 68.3% | -2.5% |
| 70-75% | 799 | 72.7% | 74.3% | 76.2% | 1.1% |
| 75-80% | 1462 | 77.7% | 80.0% | 80.0% | -1.3% |
| 80-85% | 2568 | 82.7% | 84.6% | 84.6% | -1.0% |
| 85-90% | 3536 | 87.6% | 88.4% | 87.9% | -1.3% |
| 90-100% | 3463 | 92.8% | 91.5% | 90.7% | -1.5% |

Brier score (lower is better): model 0.1349, market price 0.1325, blend 25% model 0.1326.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1127 | 71.8% | 71.1% | 71.1% | -2.1% |
| +EV (30-65c, EV 3%+) | 433 | 63.8% | 55.1% | 58.0% | 1.8% |
|   +EV flagged by the filter | 51 | 47.3% | 39.5% | 45.1% | 12.0% |
|   +EV kept by the filter | 382 | 66.1% | 57.2% | 59.7% | 0.5% |
|   30-65c, EV 0-3% | 102 | 57.2% | 54.7% | 52.0% | -8.7% |
|   30-65c, EV 3-8% | 140 | 61.2% | 56.5% | 56.4% | -4.6% |
|   30-65c, EV 8-15% | 156 | 63.6% | 55.6% | 56.4% | -0.9% |
|   30-65c, EV 15-up | 159 | 68.7% | 52.3% | 59.1% | 9.3% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2033 | 65.6% | 66.4% | 67.1% | -0.7% |
| points Under | 1996 | 84.7% | 85.9% | 85.0% | -2.0% |
| rebounds Over | 1998 | 74.8% | 76.3% | 74.8% | -5.0% |
| rebounds Under | 1962 | 81.2% | 82.6% | 83.1% | -0.6% |
| assists Over | 1775 | 63.4% | 63.8% | 65.3% | -0.5% |
| assists Under | 1698 | 80.4% | 82.4% | 81.7% | -3.2% |
| threes Over | 1723 | 71.9% | 72.5% | 72.4% | -1.0% |
| threes Under | 1733 | 86.9% | 89.0% | 88.3% | -1.2% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
