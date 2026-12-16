# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 9034 graded picks over 17 days (2026-11-17 to 2026-12-15). Voids (did not play) are left out. Updated 2026-12-16T22:19:15.131Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 144 | 52.6% | 55.2% | 52.1% | -8.4% |
| 55-60% | 171 | 57.5% | 59.4% | 56.1% | -7.9% |
| 60-65% | 211 | 62.6% | 63.4% | 60.7% | -7.6% |
| 65-70% | 316 | 67.6% | 69.1% | 68.0% | -2.9% |
| 70-75% | 490 | 72.7% | 74.7% | 77.3% | 1.9% |
| 75-80% | 918 | 77.6% | 80.0% | 80.0% | -1.3% |
| 80-85% | 1570 | 82.7% | 84.6% | 84.5% | -1.2% |
| 85-90% | 2142 | 87.5% | 88.6% | 87.3% | -2.2% |
| 90-100% | 1982 | 92.9% | 91.5% | 90.1% | -2.2% |

Brier score (lower is better): model 0.1396, market price 0.1374, blend 25% model 0.1375.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 690 | 71.7% | 71.3% | 71.4% | -1.8% |
| +EV (30-65c, EV 3%+) | 263 | 64.3% | 55.4% | 58.9% | 3.2% |
|   +EV flagged by the filter | 30 | 47.7% | 39.4% | 40.0% | 3.2% |
|   +EV kept by the filter | 233 | 66.4% | 57.5% | 61.4% | 3.2% |
|   30-65c, EV 0-3% | 60 | 56.7% | 54.2% | 36.7% | -35.3% |
|   30-65c, EV 3-8% | 83 | 61.7% | 57.0% | 54.2% | -10.5% |
|   30-65c, EV 8-15% | 92 | 64.0% | 56.0% | 58.7% | 2.0% |
|   30-65c, EV 15-up | 89 | 67.1% | 53.3% | 64.0% | 18.0% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1229 | 65.3% | 66.3% | 68.0% | 1.4% |
| points Under | 1203 | 84.5% | 85.9% | 84.5% | -2.3% |
| rebounds Over | 1204 | 74.1% | 75.6% | 73.8% | -3.9% |
| rebounds Under | 1177 | 80.9% | 82.5% | 83.0% | 0.1% |
| assists Over | 1069 | 63.2% | 63.7% | 66.3% | 2.3% |
| assists Under | 1025 | 78.8% | 81.0% | 79.4% | -4.0% |
| threes Over | 1059 | 71.7% | 72.6% | 70.8% | -3.1% |
| threes Under | 1068 | 86.6% | 89.0% | 87.2% | -2.7% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
