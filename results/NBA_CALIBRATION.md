# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 14219 graded picks over 23 days (2026-11-17 to 2026-12-23). Voids (did not play) are left out. Updated 2026-12-25T20:04:34.687Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 194 | 52.6% | 55.0% | 53.6% | -5.2% |
| 55-60% | 259 | 57.6% | 59.2% | 56.8% | -6.7% |
| 60-65% | 336 | 62.6% | 63.5% | 61.6% | -5.9% |
| 65-70% | 474 | 67.6% | 68.9% | 68.8% | -1.6% |
| 70-75% | 758 | 72.7% | 74.5% | 76.6% | 1.2% |
| 75-80% | 1418 | 77.7% | 80.1% | 80.2% | -1.2% |
| 80-85% | 2465 | 82.7% | 84.6% | 84.5% | -1.2% |
| 85-90% | 3415 | 87.6% | 88.5% | 87.9% | -1.3% |
| 90-100% | 3311 | 92.8% | 91.6% | 90.5% | -1.7% |

Brier score (lower is better): model 0.1349, market price 0.1328, blend 25% model 0.1328.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1077 | 71.7% | 71.1% | 71.3% | -1.8% |
| +EV (30-65c, EV 3%+) | 400 | 63.8% | 55.3% | 57.5% | 0.8% |
|   +EV flagged by the filter | 48 | 47.1% | 39.3% | 43.8% | 9.6% |
|   +EV kept by the filter | 352 | 66.1% | 57.4% | 59.4% | -0.4% |
|   30-65c, EV 0-3% | 99 | 57.3% | 54.8% | 50.5% | -11.8% |
|   30-65c, EV 3-8% | 132 | 61.4% | 56.7% | 56.1% | -6.0% |
|   30-65c, EV 8-15% | 146 | 63.9% | 55.9% | 55.5% | -2.9% |
|   30-65c, EV 15-up | 123 | 66.5% | 53.0% | 61.8% | 12.9% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1932 | 66.0% | 67.0% | 68.0% | 0.3% |
| points Under | 1902 | 84.8% | 86.1% | 85.0% | -2.2% |
| rebounds Over | 1890 | 75.7% | 77.1% | 75.4% | -4.9% |
| rebounds Under | 1867 | 81.5% | 83.1% | 83.7% | -0.1% |
| assists Over | 1692 | 63.9% | 64.3% | 66.0% | 0.3% |
| assists Under | 1628 | 80.5% | 82.5% | 81.4% | -3.6% |
| threes Over | 1649 | 72.2% | 73.0% | 72.8% | -1.5% |
| threes Under | 1659 | 86.9% | 89.0% | 88.1% | -1.7% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
