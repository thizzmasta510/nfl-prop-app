# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 17549 graded picks over 28 days (2026-11-17 to 2026-12-30). Voids (did not play) are left out. Updated 2026-12-31T21:00:50.605Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 246 | 52.6% | 54.6% | 52.8% | -6.2% |
| 55-60% | 330 | 57.6% | 59.1% | 57.6% | -4.7% |
| 60-65% | 421 | 62.6% | 63.4% | 62.0% | -4.9% |
| 65-70% | 584 | 67.6% | 69.0% | 67.1% | -4.5% |
| 70-75% | 924 | 72.7% | 74.4% | 75.6% | 0.1% |
| 75-80% | 1721 | 77.7% | 80.1% | 79.9% | -1.7% |
| 80-85% | 2981 | 82.7% | 84.5% | 84.7% | -0.8% |
| 85-90% | 4184 | 87.6% | 88.3% | 87.9% | -1.3% |
| 90-100% | 4134 | 92.9% | 91.5% | 90.8% | -1.4% |

Brier score (lower is better): model 0.1344, market price 0.1319, blend 25% model 0.1321.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1315 | 71.7% | 71.1% | 70.3% | -3.2% |
| +EV (30-65c, EV 3%+) | 494 | 63.8% | 55.2% | 57.5% | 1.0% |
|   +EV flagged by the filter | 52 | 47.3% | 39.4% | 44.2% | 9.8% |
|   +EV kept by the filter | 442 | 65.7% | 57.1% | 59.0% | -0.1% |
|   30-65c, EV 0-3% | 119 | 57.2% | 54.7% | 49.6% | -13.6% |
|   30-65c, EV 3-8% | 168 | 61.3% | 56.6% | 57.7% | -2.0% |
|   30-65c, EV 8-15% | 176 | 63.6% | 55.6% | 55.7% | -1.7% |
|   30-65c, EV 15-up | 172 | 68.6% | 52.5% | 57.6% | 5.9% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2384 | 65.7% | 66.5% | 67.0% | -1.3% |
| points Under | 2343 | 84.6% | 86.0% | 84.9% | -2.0% |
| rebounds Over | 2342 | 75.3% | 76.7% | 75.5% | -4.7% |
| rebounds Under | 2312 | 81.3% | 82.7% | 83.3% | -1.2% |
| assists Over | 2091 | 63.3% | 63.8% | 65.3% | -0.4% |
| assists Under | 2022 | 80.8% | 82.6% | 81.7% | -3.4% |
| threes Over | 2015 | 72.0% | 72.7% | 72.5% | -1.6% |
| threes Under | 2040 | 86.8% | 88.8% | 88.2% | -1.1% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
