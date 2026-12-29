# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 16037 graded picks over 26 days (2026-11-17 to 2026-12-28). Voids (did not play) are left out. Updated 2026-12-29T21:29:40.518Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 225 | 52.6% | 54.6% | 52.9% | -6.5% |
| 55-60% | 299 | 57.5% | 59.1% | 57.9% | -4.1% |
| 60-65% | 391 | 62.6% | 63.4% | 62.7% | -3.9% |
| 65-70% | 528 | 67.6% | 69.0% | 67.6% | -3.7% |
| 70-75% | 853 | 72.7% | 74.4% | 76.3% | 1.1% |
| 75-80% | 1556 | 77.7% | 80.0% | 79.7% | -1.7% |
| 80-85% | 2751 | 82.7% | 84.6% | 84.6% | -1.0% |
| 85-90% | 3833 | 87.6% | 88.4% | 87.8% | -1.4% |
| 90-100% | 3751 | 92.9% | 91.5% | 90.6% | -1.6% |

Brier score (lower is better): model 0.1352, market price 0.1328, blend 25% model 0.1329.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1201 | 71.7% | 71.1% | 70.9% | -2.4% |
| +EV (30-65c, EV 3%+) | 459 | 63.8% | 55.2% | 58.0% | 1.6% |
|   +EV flagged by the filter | 51 | 47.3% | 39.5% | 45.1% | 12.0% |
|   +EV kept by the filter | 408 | 65.9% | 57.2% | 59.6% | 0.3% |
|   30-65c, EV 0-3% | 107 | 57.2% | 54.7% | 51.4% | -10.0% |
|   30-65c, EV 3-8% | 154 | 61.3% | 56.6% | 56.5% | -4.8% |
|   30-65c, EV 8-15% | 165 | 63.6% | 55.6% | 57.0% | 0.2% |
|   30-65c, EV 15-up | 162 | 68.8% | 52.4% | 58.6% | 8.3% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2185 | 65.6% | 66.4% | 67.0% | -0.7% |
| points Under | 2148 | 84.7% | 86.0% | 84.9% | -2.0% |
| rebounds Over | 2148 | 75.3% | 76.7% | 75.3% | -4.7% |
| rebounds Under | 2113 | 81.3% | 82.7% | 83.0% | -1.1% |
| assists Over | 1908 | 63.5% | 63.9% | 65.7% | -0.4% |
| assists Under | 1832 | 80.6% | 82.5% | 81.7% | -3.1% |
| threes Over | 1846 | 72.0% | 72.6% | 72.4% | -1.6% |
| threes Under | 1857 | 86.9% | 88.9% | 88.4% | -0.9% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
