# Results report

Rows: 137 (graded 78, pending 58).

## Running record (baseline + ledger rows after it)

Baseline through 2026-12-21 (rebuilt from chat history), plus ledger rows marked counted.

- NBA props since Oct 31: 170-107 (61.4%)
- NFL props since Week 5: 153-90 (63.0%)
- Combined: 323-197 (62.1%)

- NFL spreads/totals (separate): 18-11

## Edge by list (ledger rows with a price; includes pre-ledger research rows)

The priced lists replaced the probable lists on 2026-12-26. They are graded here but are not picks, so they are not in the running record. Edge = hit rate minus average buy price. Interval resamples whole games. Brier: lower is better. The model column is the raw model.

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| NBA probable | 30-11 | 73.2% | 71.6% | +1.6 | -9.7 to +13.8 | 0.4% | 0.221 | 0.197 |
| NBA +EV | 12-19 (1v) | 38.7% | 52.5% | -13.7 | -27.7 to -0.1 | -27.1% | 0.343 | 0.270 |
| NFL probable | 2-1 | 66.7% | 72.7% | -6.0 | - | -11.8% | 0.279 | 0.208 |
| NFL +EV | 1-2 | 33.3% | 56.3% | -23.0 | - | -51.8% | 0.375 | 0.225 |
| NBA priced 50-66c (reference) | 0 | - | - | - | - | - | - | - |
| NBA priced 67-75c, before 2026-12-27.1 (reference) | 0 | - | - | - | - | - | - | - |
| NFL priced 50-66c (reference) | 0 | - | - | - | - | - | - | - |
| NFL priced 67-75c, before 2026-12-27.1 (reference) | 0 | - | - | - | - | - | - | - |

### Side by side: +EV clean vs flagged (Under with a 20+ minute teammate out), and all vs filtered (no Overs under 45c)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| +EV clean | 8-12 | 40.0% | 55.6% | -15.6 | -34.0 to +2.6 | -30.8% | 0.339 | 0.267 |
| +EV flagged | 5-9 (1v) | 35.7% | 48.7% | -13.0 | -37.3 to +6.5 | -27.2% | 0.356 | 0.264 |
| +EV all | 13-21 (1v) | 38.2% | 52.8% | -14.6 | -26.8 to -1.5 | -29.3% | 0.346 | 0.266 |
| +EV filtered | 13-20 (1v) | 39.4% | 53.1% | -13.7 | -26.1 to -0.3 | -27.0% | 0.345 | 0.268 |

### Picks marked "role changed" (still counted in the record)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| Role changed | 3-2 | 60.0% | 68.6% | -8.6 | - | -17.4% | 0.315 | 0.222 |

## Holdout: EV 15%+ group (pre-registered)

Holdout days: 2026-12-15 onward. Screens: price 30-65c, model gap under 25 pts, last-10 hit share 55%+, model 55%+. Edge = hit rate minus buy price, interval clustered by game.

| Group | Picks | Hit | Price | Edge | 95% interval (pts) | ROI |
|---|---|---|---|---|---|---|
| EV 15%+ | 38 | 63.2% | 56.3% | +6.9 pts | -8.8 to 22.6 | 6.3% |
| EV 3-15% (comparison) | 80 | 56.3% | 59.2% | -2.9 pts | -12.5 to 6.7 | -8.2% |

**Not settled yet (38 of 150 picks).**

Before the holdout (training days, for reference): EV 15%+ edge was about +9 pts on roughly 70 picks (interval about +/-10), same sign in both halves.

## Spreads / totals (separate tracker)

| List | W-L |
|---|---|
| spread_probable | 0-0 |
| spread_tilt | 0-0 |
| total | 0-0 |

## Closing-line value

61 picks with a later price: average ask moved -0.1 pts from list time to the last snapshot before tip. Positive = the market moved toward our side.

## Calendar (daily record, props, counted rows only)

- 2026-12-23: 15-15
- 2026-12-24: 3-3
- 2026-12-25: 10-9 (17 pending/void)
- 2026-12-26: 17-6 (12 pending/void)
