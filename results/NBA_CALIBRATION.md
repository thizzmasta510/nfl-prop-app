# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 11725 graded picks over 20 days (2026-11-17 to 2026-12-18). Voids (did not play) are left out. Updated 2026-12-19T18:45:14.730Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 180 | 52.6% | 54.9% | 53.9% | -4.4% |
| 55-60% | 217 | 57.5% | 59.3% | 55.3% | -9.3% |
| 60-65% | 276 | 62.6% | 63.3% | 60.9% | -6.9% |
| 65-70% | 402 | 67.6% | 68.9% | 68.7% | -1.6% |
| 70-75% | 641 | 72.7% | 74.5% | 77.2% | 2.0% |
| 75-80% | 1180 | 77.7% | 80.1% | 80.4% | -0.9% |
| 80-85% | 2052 | 82.7% | 84.6% | 84.5% | -1.2% |
| 85-90% | 2800 | 87.6% | 88.5% | 88.0% | -1.3% |
| 90-100% | 2668 | 92.8% | 91.6% | 90.4% | -1.9% |

Brier score (lower is better): model 0.1357, market price 0.1336, blend 25% model 0.1337.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 891 | 71.7% | 71.2% | 71.4% | -1.8% |
| +EV (30-65c, EV 3%+) | 345 | 64.0% | 55.2% | 58.6% | 2.8% |
|   +EV flagged by the filter | 41 | 47.6% | 39.2% | 43.9% | 11.7% |
|   +EV kept by the filter | 304 | 66.2% | 57.4% | 60.5% | 1.6% |
|   30-65c, EV 0-3% | 80 | 57.1% | 54.6% | 43.8% | -23.4% |
|   30-65c, EV 3-8% | 106 | 61.9% | 57.1% | 53.8% | -11.2% |
|   30-65c, EV 8-15% | 126 | 63.7% | 55.7% | 57.9% | 2.0% |
|   30-65c, EV 15-up | 114 | 66.6% | 53.1% | 64.0% | 17.5% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1597 | 66.2% | 67.2% | 68.5% | 0.4% |
| points Under | 1565 | 84.8% | 86.2% | 84.7% | -2.4% |
| rebounds Over | 1561 | 75.6% | 76.9% | 75.4% | -4.4% |
| rebounds Under | 1537 | 81.2% | 82.8% | 83.8% | 0.6% |
| assists Over | 1391 | 63.9% | 64.3% | 66.5% | 0.8% |
| assists Under | 1339 | 79.9% | 82.0% | 80.8% | -3.8% |
| threes Over | 1362 | 72.3% | 72.9% | 72.2% | -2.4% |
| threes Under | 1373 | 86.6% | 89.0% | 87.9% | -1.9% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
