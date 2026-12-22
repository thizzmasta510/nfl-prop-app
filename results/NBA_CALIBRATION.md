# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 12622 graded picks over 21 days (2026-11-17 to 2026-12-21). Voids (did not play) are left out. Updated 2026-12-22T20:30:53.613Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 186 | 52.6% | 54.9% | 54.3% | -3.9% |
| 55-60% | 235 | 57.6% | 59.4% | 55.7% | -8.7% |
| 60-65% | 296 | 62.6% | 63.4% | 61.5% | -6.1% |
| 65-70% | 426 | 67.6% | 68.7% | 68.5% | -1.8% |
| 70-75% | 678 | 72.7% | 74.5% | 77.1% | 1.9% |
| 75-80% | 1269 | 77.7% | 80.1% | 80.4% | -0.9% |
| 80-85% | 2202 | 82.7% | 84.6% | 84.6% | -1.1% |
| 85-90% | 3008 | 87.6% | 88.5% | 88.0% | -1.3% |
| 90-100% | 2906 | 92.9% | 91.6% | 90.6% | -1.7% |

Brier score (lower is better): model 0.1348, market price 0.1327, blend 25% model 0.1327.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 956 | 71.8% | 71.2% | 71.5% | -1.5% |
| +EV (30-65c, EV 3%+) | 370 | 63.8% | 55.2% | 58.1% | 2.0% |
|   +EV flagged by the filter | 46 | 47.2% | 39.2% | 43.5% | 9.5% |
|   +EV kept by the filter | 324 | 66.2% | 57.4% | 60.2% | 0.9% |
|   30-65c, EV 0-3% | 88 | 57.5% | 55.0% | 46.6% | -19.6% |
|   30-65c, EV 3-8% | 121 | 61.6% | 56.9% | 56.2% | -6.2% |
|   30-65c, EV 8-15% | 131 | 63.6% | 55.6% | 56.5% | -0.8% |
|   30-65c, EV 15-up | 119 | 66.5% | 52.9% | 62.2% | 13.9% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1718 | 65.9% | 66.8% | 68.0% | 0.6% |
| points Under | 1687 | 84.8% | 86.1% | 85.0% | -2.2% |
| rebounds Over | 1678 | 75.7% | 77.0% | 75.4% | -4.7% |
| rebounds Under | 1655 | 81.3% | 82.8% | 83.7% | 0.2% |
| assists Over | 1498 | 63.9% | 64.3% | 66.2% | 0.4% |
| assists Under | 1441 | 80.3% | 82.3% | 81.2% | -3.6% |
| threes Over | 1467 | 72.2% | 72.9% | 72.4% | -2.6% |
| threes Under | 1478 | 86.8% | 89.0% | 88.1% | -1.7% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
