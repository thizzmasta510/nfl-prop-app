# NBA calibration (auto-graded)

Every candidate on each day's board, graded against final box scores. 19108 graded picks over 30 days (2026-11-17 to 2027-01-01). Voids (did not play) are left out. Updated 2027-01-02T19:38:28.018Z.

Hit rate is vs the Kalshi buy price at the snapshot. ROI per $ of price, with the Kalshi fee 0.07 x price x (1 - price) charged on every contract.

## By model estimate

| Estimate | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| 50-55% | 274 | 52.6% | 53.9% | 53.3% | -3.0% |
| 55-60% | 364 | 57.6% | 58.3% | 57.4% | -4.3% |
| 60-65% | 452 | 62.6% | 63.3% | 60.6% | -6.3% |
| 65-70% | 631 | 67.6% | 68.6% | 67.0% | -4.1% |
| 70-75% | 1006 | 72.7% | 74.1% | 75.5% | 0.2% |
| 75-80% | 1876 | 77.7% | 80.0% | 80.0% | -1.5% |
| 80-85% | 3201 | 82.7% | 84.4% | 84.5% | -0.7% |
| 85-90% | 4491 | 87.6% | 88.3% | 87.8% | -1.4% |
| 90-100% | 4522 | 92.9% | 91.4% | 90.8% | -1.4% |

Brier score (lower is better): model 0.1350, market price 0.1320, blend 25% model 0.1322.

## Lists

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| Probable (buy 66-75%) | 1413 | 71.8% | 71.1% | 70.3% | -3.1% |
| +EV (30-65c, EV 3%+) | 548 | 63.7% | 54.9% | 57.5% | 2.0% |
|   +EV flagged by the filter | 61 | 48.1% | 38.9% | 44.3% | 11.7% |
|   +EV kept by the filter | 487 | 65.7% | 56.9% | 59.1% | 0.8% |
|   30-65c, EV 0-3% | 127 | 57.0% | 54.5% | 51.2% | -10.0% |
|   30-65c, EV 3-8% | 183 | 60.9% | 56.2% | 58.5% | -0.2% |
|   30-65c, EV 8-15% | 187 | 63.6% | 55.7% | 55.6% | -2.0% |
|   30-65c, EV 15-up | 220 | 69.0% | 51.0% | 54.1% | 2.7% |

## By stat and side

| Group | Picks | Model avg | Price avg | Actual hit | ROI |
|---|---|---|---|---|---|
| points Over | 2596 | 65.0% | 65.6% | 66.4% | -0.4% |
| points Under | 2540 | 84.6% | 85.8% | 84.4% | -2.4% |
| rebounds Over | 2561 | 74.6% | 75.9% | 74.8% | -5.4% |
| rebounds Under | 2508 | 81.4% | 82.8% | 83.3% | -1.3% |
| assists Over | 2285 | 62.9% | 63.2% | 64.7% | -0.5% |
| assists Under | 2198 | 81.0% | 82.7% | 81.5% | -3.8% |
| threes Over | 2205 | 71.3% | 71.7% | 71.7% | -1.0% |
| threes Under | 2215 | 86.9% | 88.8% | 88.1% | -1.2% |

Notes: no injury screening and a slightly simpler model (last 20 games, no longer history or shot-volume adjustment) than the live board. The best side per player and stat is kept, so rows are not fully independent.
