# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 15625 graded picks over 25 days (2026-11-17 to 2026-12-26). Voids (did not play) are left out. Updated 2026-12-27T19:05:25.936Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 221 | 52.6% | 54.6% | 52.9% | -6.5% |
| 55-60% | 287 | 57.5% | 59.0% | 58.2% | -3.5% |
| 60-65% | 376 | 62.6% | 63.4% | 61.7% | -5.5% |
| 65-70% | 518 | 67.6% | 69.0% | 67.8% | -3.4% |
| 70-75% | 834 | 72.8% | 74.4% | 76.3% | 1.0% |
| 75-80% | 1525 | 77.7% | 80.0% | 79.7% | -1.8% |
| 80-85% | 2682 | 82.7% | 84.5% | 84.5% | -1.1% |
| 85-90% | 3723 | 87.6% | 88.4% | 87.9% | -1.3% |
| 90-100% | 3643 | 92.8% | 91.5% | 90.7% | -1.6% |

Brier score (lower is better): model 0.1352, market price 0.1328, blend 25% model 0.1329.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1179 | 71.8% | 71.1% | 70.8% | -2.5% |
| +EV (30-65c, EV 3%+) | 445 | 63.8% | 55.1% | 57.5% | 1.0% |
|   +EV flagged by the filter | 51 | 47.3% | 39.5% | 45.1% | 12.0% |
|   +EV kept by the filter | 394 | 65.9% | 57.1% | 59.1% | -0.4% |
|   30-65c, EV 0-3% | 106 | 57.2% | 54.7% | 50.9% | -10.8% |
|   30-65c, EV 3-8% | 150 | 61.1% | 56.4% | 55.3% | -6.4% |
|   30-65c, EV 8-15% | 157 | 63.6% | 55.6% | 56.1% | -1.5% |
|   30-65c, EV 15-up | 160 | 68.7% | 52.3% | 59.4% | 9.7% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2127 | 65.6% | 66.4% | 66.9% | -0.7% |
| points Under | 2090 | 84.7% | 86.0% | 84.9% | -1.9% |
| rebounds Over | 2092 | 75.1% | 76.6% | 75.1% | -4.8% |
| rebounds Under | 2055 | 81.4% | 82.8% | 83.1% | -0.9% |
| assists Over | 1862 | 63.4% | 63.8% | 65.5% | -0.7% |
| assists Under | 1785 | 80.5% | 82.4% | 81.7% | -3.0% |
| threes Over | 1802 | 71.9% | 72.5% | 72.3% | -1.5% |
| threes Under | 1812 | 86.8% | 88.9% | 88.5% | -0.8% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
