# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 18557 graded picks over 29 days (2026-11-17 to 2026-12-31). Voids (did not play) are left out. Updated 2027-01-01T21:27:11.557Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 266 | 52.6% | 54.0% | 53.0% | -3.5% |
| 55-60% | 355 | 57.6% | 58.3% | 57.5% | -4.2% |
| 60-65% | 440 | 62.6% | 63.2% | 61.1% | -5.5% |
| 65-70% | 620 | 67.6% | 68.6% | 66.6% | -4.7% |
| 70-75% | 978 | 72.7% | 74.0% | 75.5% | 0.2% |
| 75-80% | 1828 | 77.7% | 79.9% | 80.0% | -1.4% |
| 80-85% | 3112 | 82.7% | 84.4% | 84.6% | -0.6% |
| 85-90% | 4385 | 87.6% | 88.3% | 87.8% | -1.3% |
| 90-100% | 4363 | 92.9% | 91.4% | 90.9% | -1.3% |

Brier score (lower is better): model 0.1348, market price 0.1318, blend 25% model 0.1319.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1378 | 71.8% | 71.1% | 70.5% | -2.9% |
| +EV (30-65c, EV 3%+) | 541 | 63.8% | 54.9% | 57.5% | 2.0% |
|   +EV flagged by the filter | 60 | 48.0% | 38.9% | 45.0% | 13.6% |
|   +EV kept by the filter | 481 | 65.8% | 56.9% | 59.0% | 0.6% |
|   30-65c, EV 0-3% | 124 | 57.0% | 54.5% | 50.0% | -12.3% |
|   30-65c, EV 3-8% | 179 | 61.0% | 56.3% | 57.5% | -2.1% |
|   30-65c, EV 8-15% | 186 | 63.7% | 55.7% | 55.9% | -1.5% |
|   30-65c, EV 15-up | 218 | 69.1% | 51.0% | 54.6% | 3.6% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2523 | 65.3% | 65.8% | 66.5% | -0.9% |
| points Under | 2466 | 84.5% | 85.7% | 84.5% | -2.2% |
| rebounds Over | 2490 | 74.8% | 76.1% | 74.9% | -5.1% |
| rebounds Under | 2437 | 81.2% | 82.6% | 83.2% | -1.3% |
| assists Over | 2220 | 63.1% | 63.3% | 64.8% | -0.4% |
| assists Under | 2133 | 80.9% | 82.6% | 81.5% | -3.7% |
| threes Over | 2140 | 71.4% | 71.7% | 72.0% | -0.5% |
| threes Under | 2148 | 86.8% | 88.8% | 88.1% | -1.2% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
