# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 10558 graded picks over 19 days (2026-11-17 to 2026-12-17). Voids (did not play) are left out. Updated 2026-12-18T19:13:35.608Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 166 | 52.6% | 55.0% | 51.8% | -8.6% |
| 55-60% | 194 | 57.5% | 59.2% | 55.7% | -8.5% |
| 60-65% | 246 | 62.5% | 63.3% | 61.8% | -5.5% |
| 65-70% | 369 | 67.6% | 68.9% | 68.8% | -1.5% |
| 70-75% | 583 | 72.7% | 74.6% | 77.2% | 1.9% |
| 75-80% | 1078 | 77.6% | 80.1% | 80.4% | -0.8% |
| 80-85% | 1831 | 82.7% | 84.6% | 84.6% | -1.1% |
| 85-90% | 2516 | 87.6% | 88.5% | 87.8% | -1.6% |
| 90-100% | 2367 | 92.9% | 91.6% | 90.2% | -2.1% |

Brier score (lower is better): model 0.1369, market price 0.1347, blend 25% model 0.1348.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 813 | 71.7% | 71.2% | 71.5% | -1.7% |
| +EV (30-65c, EV 3%+) | 306 | 64.2% | 55.4% | 59.2% | 3.3% |
|   +EV flagged by the filter | 35 | 47.9% | 39.7% | 40.0% | 1.0% |
|   +EV kept by the filter | 271 | 66.3% | 57.4% | 61.6% | 3.6% |
|   30-65c, EV 0-3% | 71 | 57.0% | 54.5% | 42.3% | -26.5% |
|   30-65c, EV 3-8% | 95 | 61.9% | 57.1% | 55.8% | -8.1% |
|   30-65c, EV 8-15% | 110 | 63.8% | 55.8% | 58.2% | 1.6% |
|   30-65c, EV 15-up | 102 | 66.9% | 53.4% | 63.7% | 16.4% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1441 | 65.9% | 66.9% | 67.9% | -0.7% |
| points Under | 1413 | 84.5% | 86.0% | 84.5% | -2.4% |
| rebounds Over | 1406 | 75.1% | 76.4% | 75.1% | -3.9% |
| rebounds Under | 1382 | 81.1% | 82.8% | 83.8% | 0.8% |
| assists Over | 1243 | 64.1% | 64.4% | 66.7% | 1.1% |
| assists Under | 1197 | 79.3% | 81.6% | 80.1% | -4.0% |
| threes Over | 1232 | 72.0% | 72.7% | 71.6% | -2.5% |
| threes Under | 1244 | 86.5% | 88.9% | 87.7% | -2.0% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
