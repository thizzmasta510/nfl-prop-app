# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 8856 graded picks over 16 days (2026-11-17 to 2026-12-14). Voids (did not play) are left out. Updated 2026-12-15T12:30:59.334Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 141 | 52.6% | 55.3% | 51.1% | -10.7% |
| 55-60% | 165 | 57.5% | 59.3% | 55.8% | -8.6% |
| 60-65% | 205 | 62.6% | 63.5% | 61.5% | -6.5% |
| 65-70% | 307 | 67.6% | 69.0% | 68.1% | -2.7% |
| 70-75% | 479 | 72.8% | 74.7% | 76.8% | 1.3% |
| 75-80% | 904 | 77.6% | 80.0% | 80.0% | -1.3% |
| 80-85% | 1540 | 82.7% | 84.6% | 84.5% | -1.2% |
| 85-90% | 2086 | 87.5% | 88.6% | 87.2% | -2.3% |
| 90-100% | 1946 | 92.9% | 91.5% | 89.9% | -2.3% |

Brier score (lower is better): model 0.1402, market price 0.1379, blend 25% model 0.1380.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 672 | 71.7% | 71.3% | 71.7% | -1.5% |
| +EV (30-65c, EV 3%+) | 260 | 64.3% | 55.4% | 58.8% | 2.9% |
|   +EV flagged by the filter | 30 | 47.7% | 39.4% | 40.0% | 3.2% |
|   +EV kept by the filter | 230 | 66.5% | 57.5% | 61.3% | 2.9% |
|   30-65c, EV 0-3% | 57 | 56.7% | 54.2% | 33.3% | -41.5% |
|   30-65c, EV 3-8% | 82 | 61.7% | 57.0% | 54.9% | -9.4% |
|   30-65c, EV 8-15% | 90 | 64.2% | 56.1% | 57.8% | -0.1% |
|   30-65c, EV 15-up | 89 | 67.1% | 53.3% | 64.0% | 18.0% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1206 | 65.1% | 66.2% | 67.7% | 1.4% |
| points Under | 1180 | 84.7% | 86.0% | 84.6% | -2.2% |
| rebounds Over | 1181 | 73.9% | 75.4% | 73.6% | -4.0% |
| rebounds Under | 1154 | 80.8% | 82.4% | 83.0% | 0.2% |
| assists Over | 1047 | 63.1% | 63.6% | 66.4% | 2.5% |
| assists Under | 1003 | 78.7% | 80.9% | 79.2% | -4.2% |
| threes Over | 1038 | 71.5% | 72.4% | 70.6% | -3.1% |
| threes Under | 1047 | 86.6% | 89.0% | 87.1% | -2.7% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
