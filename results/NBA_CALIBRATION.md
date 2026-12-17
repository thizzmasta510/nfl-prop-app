# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 10271 graded picks over 18 days (2026-11-17 to 2026-12-16). Voids (did not play) are left out. Updated 2026-12-17T19:15:42.188Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 162 | 52.6% | 54.9% | 53.1% | -6.3% |
| 55-60% | 193 | 57.5% | 59.2% | 55.4% | -8.8% |
| 60-65% | 240 | 62.6% | 63.2% | 62.5% | -4.3% |
| 65-70% | 363 | 67.6% | 69.0% | 69.1% | -1.0% |
| 70-75% | 558 | 72.7% | 74.6% | 76.9% | 1.6% |
| 75-80% | 1054 | 77.6% | 80.1% | 80.6% | -0.5% |
| 80-85% | 1791 | 82.7% | 84.6% | 85.0% | -0.6% |
| 85-90% | 2450 | 87.6% | 88.5% | 87.7% | -1.7% |
| 90-100% | 2288 | 92.8% | 91.6% | 90.0% | -2.3% |

Brier score (lower is better): model 0.1368, market price 0.1347, blend 25% model 0.1348.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 786 | 71.7% | 71.2% | 71.9% | -1.1% |
| +EV (30-65c, EV 3%+) | 303 | 64.1% | 55.3% | 59.4% | 3.8% |
|   +EV flagged by the filter | 35 | 47.9% | 39.7% | 40.0% | 1.0% |
|   +EV kept by the filter | 268 | 66.2% | 57.4% | 61.9% | 4.2% |
|   30-65c, EV 0-3% | 71 | 57.0% | 54.5% | 42.3% | -26.5% |
|   30-65c, EV 3-8% | 95 | 61.9% | 57.1% | 55.8% | -8.1% |
|   30-65c, EV 8-15% | 108 | 63.7% | 55.7% | 58.3% | 2.1% |
|   30-65c, EV 15-up | 101 | 66.9% | 53.3% | 64.4% | 17.6% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 1402 | 66.2% | 67.1% | 68.7% | 0.3% |
| points Under | 1374 | 84.4% | 85.9% | 84.4% | -2.4% |
| rebounds Over | 1370 | 75.0% | 76.3% | 75.1% | -3.6% |
| rebounds Under | 1345 | 80.9% | 82.6% | 83.5% | 0.6% |
| assists Over | 1209 | 64.2% | 64.5% | 66.9% | 1.4% |
| assists Under | 1163 | 79.1% | 81.4% | 79.8% | -4.3% |
| threes Over | 1198 | 72.1% | 72.8% | 71.9% | -2.5% |
| threes Under | 1210 | 86.5% | 88.9% | 87.5% | -2.4% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
