# Results report

Rows: 107 (graded 55, pending 51).

## Running record (baseline + ledger rows after it)

Baseline through 2026-12-21 (rebuilt from chat history), plus ledger rows marked counted.

- NBA props since Oct 31: 153-101 (60.2%)
- NFL props since Week 5: 153-90 (63.0%)
- Combined: 306-191 (61.6%)

- NFL spreads/totals (separate): 18-11

## Edge by list (ledger rows with a price; includes pre-ledger research rows)

Edge = hit rate minus average buy price. Interval resamples whole games. Brier: lower is better; model vs price tells you if the model adds anything.

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| NBA probable | 17-10 | 63.0% | 71.7% | -8.7 | -21.9 to +5.8 | -14.1% | 0.269 | 0.241 |
| NBA +EV | 8-14 (1v) | 36.4% | 52.4% | -16.0 | -33.7 to +0.6 | -32.6% | 0.347 | 0.265 |
| NFL probable | 2-1 | 66.7% | 72.7% | -6.0 | - | -11.8% | 0.279 | 0.208 |
| NFL +EV | 1-2 | 33.3% | 56.3% | -23.0 | - | -51.8% | 0.375 | 0.225 |

### Side by side: +EV clean vs flagged (Under with a 20+ minute teammate out), and all vs filtered (no Overs under 45c)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| +EV clean | 6-9 | 40.0% | 55.1% | -15.1 | -39.8 to +8.3 | -31.5% | 0.331 | 0.258 |
| +EV flagged | 3-7 (1v) | 30.0% | 49.4% | -19.4 | -43.3 to +5.1 | -40.1% | 0.379 | 0.265 |
| +EV all | 9-16 (1v) | 36.0% | 52.8% | -16.8 | -33.6 to -0.7 | -34.9% | 0.350 | 0.261 |
| +EV filtered | 9-15 (1v) | 37.5% | 53.2% | -15.7 | -33.1 to +0.6 | -32.1% | 0.349 | 0.263 |

### Picks marked "role changed" (still counted in the record)

| List | W-L | Hit | Avg price | Edge (pts) | 95% interval (pts) | ROI after fee | Brier model | Brier price |
|---|---|---|---|---|---|---|---|---|
| Role changed | 3-2 | 60.0% | 68.6% | -8.6 | - | -17.4% | 0.315 | 0.222 |

## Holdout: EV 15%+ group (pre-registered)

Holdout days: 2026-12-15 onward. Screens: price 30-65c, model gap under 25 pts, last-10 hit share 55%+, model 55%+. Edge = hit rate minus buy price, interval clustered by game.

| Group | Picks | Hit | Price | Edge | 95% interval (pts) | ROI |
|---|---|---|---|---|---|---|
| EV 15%+ | 24 | 62.5% | 57.0% | +5.5 pts | -17.0 to 28.0 | 3.5% |
| EV 3-15% (comparison) | 70 | 52.9% | 59.3% | -6.4 pts | -16.6 to 3.7 | -14.4% |

**Not settled yet (24 of 150 picks).**

Before the holdout (training days, for reference): EV 15%+ edge was about +9 pts on roughly 70 picks (interval about +/-10), same sign in both halves.

## Spreads / totals (separate tracker)

| List | W-L |
|---|---|
| spread_probable | 0-0 |
| spread_tilt | 0-0 |
| total | 0-0 |

## Closing-line value

32 picks with a later price: average ask moved +0.3 pts from list time to the last snapshot before tip. Positive = the market moved toward our side.

## Calendar (daily record, props, counted rows only)

- 2026-12-23: 15-15
- 2026-12-24: 3-3
- 2026-12-25: 10-9 (17 pending/void)
- 2026-12-26: 0-0 (35 pending/void)
